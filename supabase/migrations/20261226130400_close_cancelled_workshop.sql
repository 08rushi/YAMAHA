begin;
-- Service advisors can cancel a visit without opening the mechanic's card.
-- Close the linked card in the same transaction so the stock release trigger runs.
create function public.cancel_linked_workshop() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  update public.workshop_job_cards set status='cancelled',updated_at=clock_timestamp()
    where appointment_id=new.id and status not in ('completed','cancelled');
  return null;
end $$;
revoke all on function public.cancel_linked_workshop() from public,anon,authenticated,service_role;
create trigger cancel_linked_workshop after update of status on public.service_appointments
  for each row when(new.status='cancelled' and old.status is distinct from new.status)
  execute function public.cancel_linked_workshop();

-- A direct appointment close must not strand reservations on an assigned job.
-- Mechanic completion already has a completed job when it updates the visit.
create function public.check_assigned_completion() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  perform 1 from public.workshop_job_cards where appointment_id=new.id
    and assigned_mechanic is not null and status not in ('completed','cancelled') for update;
  if found then raise exception 'Complete the assigned job first' using errcode='P1702'; end if;
  return new;
end $$;
revoke all on function public.check_assigned_completion() from public,anon,authenticated,service_role;
create trigger check_assigned_completion before update of status on public.service_appointments
  for each row when(new.status='completed' and old.status is distinct from new.status)
  execute function public.check_assigned_completion();
commit;
