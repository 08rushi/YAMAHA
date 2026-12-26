-- Only run in the fresh booking database created by guest-rehearsal.sh.
-- The included regressions each open and roll back their own transaction.
\set ON_ERROR_STOP on
do $$
begin
  if current_database() <> 'booking' or inet_server_addr() is null
     or inet_server_addr() not in (inet '127.0.0.1', inet '::1')
     or exists (select from auth.users) then
    raise exception 'An empty disposable booking database on loopback is required';
  end if;
end $$;

-- Exercise the Auth trigger, including a self-registration request with a role hint.
insert into auth.users(id, email, raw_user_meta_data) values
  (gen_random_uuid(), 'qa-20261216-7e91-a@example.invalid', '{"full_name":"Fixture A","role":"owner"}'),
  (gen_random_uuid(), 'qa-20261216-7e91-b@example.invalid', '{"full_name":"Fixture B"}');

do $$
begin
  if (select count(*) from public.user_profiles where role='customer' and is_active) <> 2 then
    raise exception 'Both synthetic signups must be active customers';
  end if;
end $$;

insert into public.customer_records(customer_id,record_type,title)
select id, 'service_history', 'Fixture history' from public.user_profiles;

\ir customer-contact-edit.sql
\ir customer-history-active-policy.sql
\ir customer-owned-records.sql
\ir customer-service-request-rollback.sql

-- Inspect the result as the database owner so row policies cannot conceal leftovers.
do $$
begin
  if exists (select from public.booking_receipts)
    or exists (select from public.service_appointments)
    or exists (select from public.workshop_job_cards)
    or exists (select from public.service_notice_events)
    or (select count(*) from public.customer_records) <> 2
    or exists (select from public.customer_records where record_type <> 'service_history')
    or exists (select from public.user_profiles where not is_active or phone is not null)
    or to_regprocedure('public._test_fail_customer_record_insert()') is not null then
    raise exception 'Customer booking checks left unexpected data or test objects';
  end if;
end $$;
\echo Passed customer signup, contact, history, ownership and booking rollback checks
