-- Two reservations per showroom hour. Requests remain provisional.
begin;
create table public.workshop_slot_usage (
  service_date date not null,
  service_slot text not null check (service_slot in (
    '10:00-11:00','11:00-12:00','12:00-13:00','13:00-14:00',
    '14:00-15:00','15:00-16:00','16:00-17:00','17:00-18:00')),
  reserved integer not null default 0 check (reserved >= 0),
  primary key (service_date,service_slot)
);
alter table public.workshop_slot_usage enable row level security;
revoke all on public.workshop_slot_usage from public,anon,authenticated,service_role;

-- Block writers only while initializing usage and installing the trigger.
lock table public.service_appointments in share row exclusive mode;
insert into public.workshop_slot_usage(service_date,service_slot,reserved)
  select service_date,service_slot,count(*) from public.service_appointments
  where status in ('confirmed','in_progress') group by service_date,service_slot;

-- Existing commitments are preserved even for previously overfull slots.
-- A slot above capacity cannot accept more reservations until space is free.
create function public.track_workshop_slot() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  was_active boolean := false;
  is_active boolean := false;
  usage_row public.workshop_slot_usage%rowtype;
begin
  if tg_op <> 'INSERT' then was_active := old.status in ('confirmed','in_progress'); end if;
  if tg_op <> 'DELETE' then is_active := new.status in ('confirmed','in_progress'); end if;
  if was_active and is_active and (old.service_date,old.service_slot) =
      (new.service_date,new.service_slot) then return null; end if;

  if was_active then
    update public.workshop_slot_usage set reserved=reserved-1
      where service_date=old.service_date and service_slot=old.service_slot;
    if not found then raise exception 'Missing workshop reservation'; end if;
  end if;
  if is_active then
    -- Atomic increment serializes competing confirmations including walk-ins.
    -- A failed move rolls back the old slot release and all appointment effects.
    insert into public.workshop_slot_usage as u(service_date,service_slot,reserved)
      values(new.service_date,new.service_slot,1)
      on conflict(service_date,service_slot) do update set reserved=u.reserved+1
      returning * into usage_row;
    if usage_row.reserved > 2 then
      raise exception 'Workshop slot full' using errcode='P0812';
    end if;
  end if;
  return null;
end $$;
revoke all on function public.track_workshop_slot() from public,anon,authenticated,service_role;
create trigger enforce_workshop_slot after insert or update of status,service_date,service_slot or delete
  on public.service_appointments for each row execute function public.track_workshop_slot();
commit;
