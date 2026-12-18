set local lock_timeout = '5s';

create unique index customer_records_one_history_per_appointment_idx
  on public.customer_records (service_appointment_id)
  where record_type = 'service_history' and service_appointment_id is not null;

-- The staff action checks the signed-in mechanic and the loaded job version.
-- This trigger uses the writer's privileges and never accepts a supplied customer ID.
create function public.finish_linked_workshop_visit()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  customer uuid;
begin
  if old.status = 'cancelled'
     or new.appointment_id is distinct from old.appointment_id
     or new.assigned_mechanic is distinct from old.assigned_mechanic
     or new.completed_at is null
     or not exists (
       select 1 from public.user_profiles
       where id = new.assigned_mechanic and role = 'mechanic' and is_active
     ) then
    raise exception 'Invalid linked workshop completion' using errcode = '23514';
  end if;

  -- The conditional update locks the appointment and rechecks eligibility
  -- after a competing update. Failure aborts the job change as well.
  update public.service_appointments
     set status = 'completed', updated_at = pg_catalog.clock_timestamp()
   where id = new.appointment_id and status = 'in_progress'
   returning customer_id into customer;
  if not found then
    raise exception 'Appointment must be in progress' using errcode = 'P1610';
  end if;

  -- Walk-ins can finish without a portal account.
  if customer is not null then
    insert into public.customer_records
      (customer_id, service_appointment_id, record_type, title, summary, occurred_at)
    values
      (customer, new.appointment_id, 'service_history', 'Workshop service completed',
       'The workshop has completed this service visit.', new.completed_at);
  end if;
  return new;
end;
$$;

revoke all on function public.finish_linked_workshop_visit() from public, anon, authenticated;

create trigger workshop_job_complete_visit
after update of status on public.workshop_job_cards
for each row
when (new.status = 'completed' and old.status <> 'completed'
      and (old.appointment_id is not null or new.appointment_id is not null))
execute function public.finish_linked_workshop_visit();
