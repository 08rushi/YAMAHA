-- EX-16. Run only on a disposable local database with the Yamaha migrations.
-- With psql use -v ON_ERROR_STOP=1. All fixtures and the failure injection roll back.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  mechanic uuid := gen_random_uuid();
begin
  if inet_server_addr() is not null and not
    (inet_server_addr() <<= inet '127.0.0.0/8' or inet_server_addr() = inet '::1') then
    raise exception 'Local rehearsal only';
  end if;
  insert into auth.users(id,email) select id,id::text || '@example.invalid'
    from unnest(array[a,b,mechanic]) as ids(id);
  update public.user_profiles set role='mechanic' where id=mechanic;
  perform set_config('qa.a',a::text,true);
  perform set_config('qa.b',b::text,true);
  perform set_config('qa.mechanic',mechanic::text,true);
  perform set_config('request.jwt.claim.sub',a::text,true);
end $$;

set local role authenticated;
do $$
declare booking jsonb;
begin
  booking := public.submit_customer_service_request('9000000000','Workshop fixture',
    (now() at time zone 'Asia/Kolkata')::date + 1,'10:00-11:00',null);
  perform set_config('qa.visit',booking->>'appointment_id',true);
end $$;
reset role;

-- A transaction-local constraint forces a real insert failure after the appointment update.
set constraints all immediate;
alter table public.customer_records add constraint ex16_test_reject_history
  check (record_type <> 'service_history') not valid;
set local role service_role;
do $$
declare
  visit uuid := current_setting('qa.visit')::uuid;
  job uuid;
  reason text;
begin
  select id into strict job from public.workshop_job_cards
    where appointment_id=visit and status='queued';
  update public.workshop_job_cards set assigned_mechanic=current_setting('qa.mechanic')::uuid,
    status='quality_check', diagnosis='Private diagnosis', mechanic_notes='Private note' where id=job;
  begin
    update public.workshop_job_cards set status='completed',completed_at=now() where id=job;
    raise exception 'Requested appointment was skipped';
  exception when sqlstate 'P1610' then null;
  end;
  update public.service_appointments set status='confirmed' where id=visit;
  update public.service_appointments set status='in_progress' where id=visit;
  begin
    update public.workshop_job_cards set status='completed',completed_at=now() where id=job;
    raise exception 'Expected history insert failure';
  exception when check_violation then
    get stacked diagnostics reason = constraint_name;
    if reason <> 'ex16_test_reject_history' then raise; end if;
  end;
  if not exists (select from public.service_appointments where id=visit and status='in_progress')
     or not exists (select from public.workshop_job_cards where id=job and status='quality_check' and completed_at is null)
  then raise exception 'Completion failed to roll back'; end if;
end $$;
reset role;
alter table public.customer_records drop constraint ex16_test_reject_history;

set local role service_role;
do $$
declare
  visit uuid := current_setting('qa.visit')::uuid;
  walk_in uuid;
  cancelled uuid;
  finished timestamptz := clock_timestamp();
begin
  update public.workshop_job_cards set status='completed', completed_at=finished where appointment_id=visit;
  update public.workshop_job_cards set status='completed' where appointment_id=visit;
  if not exists (select from public.service_appointments where id=visit and status='completed')
     or not exists (select from public.customer_records where service_appointment_id=visit
       and record_type='service_history' and occurred_at=finished)
  then raise exception 'Linked completion missing'; end if;
  begin
    insert into public.customer_records(customer_id,service_appointment_id,record_type,title)
      values(current_setting('qa.a')::uuid,visit,'service_history','Duplicate');
    raise exception 'Duplicate history accepted';
  exception when unique_violation then null;
  end;
  insert into public.service_appointments(customer_name,phone,model,service_date,service_slot,status)
    values('Walk-in','9000000000','Fixture',current_date,'10:00-11:00','in_progress') returning id into walk_in;
  update public.workshop_job_cards set assigned_mechanic=current_setting('qa.mechanic')::uuid where appointment_id=walk_in;
  update public.workshop_job_cards set status='completed',completed_at=finished where appointment_id=walk_in;
  if not exists (select from public.service_appointments where id=walk_in and status='completed')
    or exists (select from public.customer_records where service_appointment_id=walk_in)
  then raise exception 'Walk-in completion incorrect'; end if;
  insert into public.service_appointments(customer_name,phone,model,service_date,service_slot,status,customer_id)
    values('Cancelled','9000000000','Fixture',current_date,'10:00-11:00','in_progress',current_setting('qa.a')::uuid)
    returning id into cancelled;
  update public.workshop_job_cards set assigned_mechanic=current_setting('qa.mechanic')::uuid where appointment_id=cancelled;
  update public.service_appointments set status='cancelled' where id=cancelled;
  begin
    update public.workshop_job_cards set status='completed',completed_at=finished where appointment_id=cancelled;
    raise exception 'Cancelled appointment completed';
  exception when sqlstate 'P1610' then null;
  end;
  if exists (select from public.customer_records where service_appointment_id=cancelled)
  then raise exception 'Cancelled appointment produced history'; end if;
end $$;
reset role;
set constraints all immediate;
set local role authenticated;
do $$
declare visit uuid := current_setting('qa.visit')::uuid;
begin
  if (select count(*) from public.customer_records where service_appointment_id=visit) <> 2
    or not exists (select from public.customer_records where service_appointment_id=visit and record_type='service_request')
    or not exists (select from public.customer_records where service_appointment_id=visit and record_type='service_history'
      and title='Workshop service completed' and summary='The workshop has completed this service visit.')
    or not exists (select id from public.service_appointments where id=visit and status='completed')
  then raise exception 'Customer request, status or safe history missing'; end if;
  perform set_config('request.jwt.claim.sub',current_setting('qa.b'),true);
  if exists (select from public.customer_records where service_appointment_id=visit)
    or exists (select id from public.service_appointments where id=visit)
  then raise exception 'Cross-customer disclosure'; end if;
end $$;
reset role;
rollback;
