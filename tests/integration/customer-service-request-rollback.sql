-- Integration test for linked requests, ownership, and rollback behavior.
-- Run only on an approved target with the relationship migration applied.
-- Requires an active customer and a role allowed to create a trigger on customer_records.
-- All test writes and DDL are inside a transaction rolled back at the end.

begin;

do $preflight$
begin
  if not exists (
    select 1
    from public.user_profiles up
    join auth.users au on au.id = up.id
    where up.role = 'customer' and up.is_active is true
  ) then
    raise exception 'Seed an active customer account in the test database before running this test';
  end if;
end;
$preflight$;

do $linked_request$
declare
  v_customer_id uuid;
  v_other_profile_id uuid;
  v_result jsonb;
  v_appointment_id uuid;
  v_record_id uuid;
  v_phone text := '9' || lpad((floor(random() * 1000000000))::bigint::text, 9, '0');
  v_model text := 'TEST_LINK_' || substr(md5(random()::text), 1, 12);
begin
  select id into strict v_customer_id
  from public.user_profiles
  where role = 'customer' and is_active is true
  limit 1;
  select id into v_other_profile_id from public.user_profiles
  where id <> v_customer_id limit 1;

  perform set_config('request.jwt.claim.sub', v_customer_id::text, true);
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_customer_id::text, 'role', 'authenticated')::text, true);
  v_result := public.submit_customer_service_request(
    v_phone, v_model, (now() at time zone 'Asia/Kolkata')::date,
    '10:00-11:00', 'integration link test',gen_random_uuid());
  v_appointment_id := (v_result->>'appointment_id')::uuid;
  v_record_id := (v_result->>'record_id')::uuid;

  if not exists (select 1 from public.service_appointments
    where id = v_appointment_id and customer_id = v_customer_id and source = 'customer_portal')
    or not exists (select 1 from public.customer_records
      where id = v_record_id and customer_id = v_customer_id
        and service_appointment_id = v_appointment_id) then
    raise exception 'Linked customer request was not created consistently';
  end if;

  if v_other_profile_id is not null then
    begin
      insert into public.customer_records
        (customer_id, service_appointment_id, record_type, title)
      values (v_other_profile_id, v_appointment_id, 'account_notice', 'TEST_CROSS_OWNER');
      set constraints customer_records_appointment_owner_fkey immediate;
      raise exception 'Cross-customer appointment link unexpectedly succeeded';
    exception when foreign_key_violation then
      null;
    end;
  end if;
end;
$linked_request$;

create function public._test_fail_customer_record_insert()
returns trigger
language plpgsql
as $function$
begin
  if new.record_type = 'service_request'
     and new.title like 'Service Request: TEST_ROLLBACK_%' then
    raise exception 'Intentional integration-test failure on customer_records insert'
      using errcode = 'P0001';
  end if;
  return new;
end;
$function$;

create trigger _test_fail_customer_record_insert
before insert on public.customer_records
for each row execute function public._test_fail_customer_record_insert();

do $test$
declare
  v_customer_id uuid;
  v_phone text := '9' || lpad((floor(random() * 1000000000))::bigint::text, 9, '0');
  v_model text := 'TEST_ROLLBACK_' || substr(md5(random()::text), 1, 12);
  v_service_date date := (now() at time zone 'Asia/Kolkata')::date;
  v_appointment_count integer;
  v_failed boolean := false;
begin
  select up.id into strict v_customer_id
  from public.user_profiles up
  join auth.users au on au.id = up.id
  where up.role = 'customer' and up.is_active is true
  limit 1;

  perform set_config('request.jwt.claim.sub', v_customer_id::text, true);
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_customer_id::text, 'role', 'authenticated')::text, true);

  begin
    perform public.submit_customer_service_request(
      v_phone, v_model, v_service_date, '10:00-11:00', 'integration rollback test',gen_random_uuid());
  exception when others then
    if sqlerrm not like 'Intentional integration-test failure on customer_records insert%' then
      raise;
    end if;
    v_failed := true;
  end;

  if not v_failed then
    raise exception 'Expected injected customer_records failure did not occur';
  end if;

  select count(*) into v_appointment_count
  from public.service_appointments
  where phone = v_phone and model = v_model;

  if v_appointment_count <> 0 then
    raise exception 'Atomicity failure: % appointment row(s) remained after second insert failed',
      v_appointment_count;
  end if;

  raise notice 'PASS: second insert failed and no matching appointment row remained';
end;
$test$;

drop trigger _test_fail_customer_record_insert on public.customer_records;
drop function public._test_fail_customer_record_insert();

rollback;
