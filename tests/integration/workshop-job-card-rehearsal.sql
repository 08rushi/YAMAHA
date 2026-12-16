-- Run with psql -f against an approved disposable local PostgreSQL database.
-- Apply the pre-workshop Yamaha baseline first. This file rolls back its fixtures and DDL.
\set ON_ERROR_STOP on

begin;

do $preflight$
begin
  if inet_server_addr() is not null
     and not (inet_server_addr() <<= inet '127.0.0.0/8' or inet_server_addr() = inet '::1') then
    raise exception 'This rehearsal requires a local database';
  end if;
  if to_regclass('public.workshop_job_cards') is not null then
    raise exception 'This rehearsal requires the pre-workshop baseline';
  end if;
end;
$preflight$;

create temporary table workshop_rehearsal_cases (
  appointment_status text primary key,
  job_status text not null,
  backfill_id uuid not null default gen_random_uuid(),
  trigger_id uuid not null default gen_random_uuid()
) on commit drop;

insert into workshop_rehearsal_cases (appointment_status, job_status) values
  ('requested', 'queued'),
  ('confirmed', 'queued'),
  ('in_progress', 'in_progress'),
  ('completed', 'completed'),
  ('cancelled', 'cancelled');

insert into public.service_appointments
  (id, customer_name, phone, model, service_date, service_slot, status, notes)
select backfill_id, 'Workshop fixture', '9000000000', 'Test vehicle',
       date '2030-01-01', '10:00-11:00', appointment_status, 'Synthetic intake note'
from workshop_rehearsal_cases;

\ir ../../supabase/migrations/20261105082906_staff_operational_workflows.sql

insert into public.service_appointments
  (id, customer_name, phone, model, service_date, service_slot, status, notes)
select trigger_id, 'Workshop fixture', '9000000000', 'Test vehicle',
       date '2030-01-01', '10:00-11:00', appointment_status, 'Synthetic intake note'
from workshop_rehearsal_cases;

do $verify$
begin
  if exists (
    select 1
    from workshop_rehearsal_cases c
    cross join lateral (values (c.backfill_id), (c.trigger_id)) as fixture(id)
    left join public.service_appointments a on a.id = fixture.id
    left join public.workshop_job_cards j on j.appointment_id = fixture.id
    group by fixture.id, c.job_status, a.notes
    having count(j.id) <> 1
       or min(j.status) is distinct from c.job_status
       or min(j.complaint) is distinct from 'Service details pending advisor review'
       or a.notes is distinct from 'Synthetic intake note'
  ) then
    raise exception 'Workshop rehearsal failed job count, status, complaint or note retention';
  end if;
end;
$verify$;

rollback;
