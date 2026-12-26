-- Run with psql -f on the approved Yamaha database after provisioning the two tagged QA Customers.
-- Uses transaction-local claims and rolls back the booking, history and workshop card.
\set ON_ERROR_STOP on

begin;
set local lock_timeout='5s';
set local statement_timeout='20s';
do $setup$
declare a uuid; b uuid;
begin
  select id into strict a from public.user_profiles where email='qa-20261216-7e91-a@example.invalid' and role='customer' and is_active;
  select id into strict b from public.user_profiles where email='qa-20261216-7e91-b@example.invalid' and role='customer' and is_active;
  perform set_config('qa.customer_a',a::text,true);
  perform set_config('qa.customer_b',b::text,true);
  perform set_config('request.jwt.claim.sub',a::text,true);
end;
$setup$;
set local role authenticated;
do $request$
declare booking jsonb;
begin
  booking := public.submit_customer_service_request('9000000000','QA-20261216-7E91 Customer test',(now() at time zone 'Asia/Kolkata')::date+1,'10:00-11:00','Synthetic rollback test. Do not contact.',gen_random_uuid());
  if booking->>'success' is distinct from 'true' then raise exception 'Fixture submission failed'; end if;
  perform set_config('qa.appointment',booking->>'appointment_id',true);
  perform set_config('qa.history',booking->>'record_id',true);
  if not exists(select id from public.service_appointments where id=current_setting('qa.appointment')::uuid and customer_id=current_setting('qa.customer_a')::uuid and status='requested')
    or not exists(select id from public.customer_records where id=current_setting('qa.history')::uuid and customer_id=current_setting('qa.customer_a')::uuid and service_appointment_id=current_setting('qa.appointment')::uuid)
  then raise exception 'Customer A cannot read linked fixture records'; end if;
  if has_column_privilege(current_user,'public.service_appointments','notes','select') then raise exception 'Appointment notes are readable'; end if;
  perform set_config('request.jwt.claim.sub',current_setting('qa.customer_b'),true);
  if exists(select id from public.service_appointments where id=current_setting('qa.appointment')::uuid)
    or exists(select id from public.customer_records where id=current_setting('qa.history')::uuid)
  then raise exception 'Customer B can read Customer A fixture records'; end if;
end;
$request$;
reset role;
do $staff_status$
begin
  update public.service_appointments set status='confirmed' where id=current_setting('qa.appointment')::uuid and customer_id=current_setting('qa.customer_a')::uuid and status='requested';
  if not found then raise exception 'Fixture confirmation failed'; end if;
end;
$staff_status$;
set local role authenticated;
do $confirm$
begin
  perform set_config('request.jwt.claim.sub',current_setting('qa.customer_a'),true);
  if not exists(select id from public.service_appointments where id=current_setting('qa.appointment')::uuid and status='confirmed') then raise exception 'Customer A cannot see confirmed status'; end if;
  if has_column_privilege('anon','public.service_appointments','id','select') or has_table_privilege('anon','public.customer_records','select') then raise exception 'Anonymous read grant present'; end if;
end;
$confirm$;
rollback;
select true as own_records_visible,true as other_customer_denied,true as private_notes_denied,true as confirmation_visible,true as anonymous_grants_denied;
