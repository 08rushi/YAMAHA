-- Integration test for public.submit_customer_service_request rollback behavior.
-- Run ONLY against a disposable local/test Supabase database, never production.
-- Prerequisites: migrations applied, an active customer seeded in auth.users/user_profiles,
-- and a DB role allowed to create a trigger on public.customer_records.
-- All DDL/data changes are inside a transaction rolled back at the end.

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
      v_phone, v_model, v_service_date, '10:00-11:00', 'integration rollback test'
    );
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
