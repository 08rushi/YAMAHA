-- CUST-11. In-app only. No delivery destinations or outbound queue.
set local lock_timeout = '5s';

create table public.service_notice_events (
  id bigint generated always as identity primary key,
  appointment_id uuid not null references public.service_appointments(id) on delete cascade,
  customer_id uuid not null references public.user_profiles(id) on delete cascade,
  event_kind text not null check (event_kind in
    ('requested','confirmed','rescheduled','in_progress','completed','cancelled')),
  occurred_at timestamptz not null default clock_timestamp(),
  service_date date not null,
  service_slot text not null,
  confirmed boolean not null
);
create index service_events_customer_time_idx on public.service_notice_events(customer_id, occurred_at desc, id desc);
create index service_events_appointment_idx on public.service_notice_events(appointment_id);
create table public.service_reminder_preferences (
  customer_id uuid primary key references public.user_profiles(id) on delete cascade,
  enabled boolean not null default false
);
alter table public.service_notice_events enable row level security;
alter table public.service_reminder_preferences enable row level security;
revoke all on public.service_notice_events, public.service_reminder_preferences
  from public, anon, authenticated, service_role;

-- Row updates serialize on the appointment. Repeating a committed state does
-- nothing, while a later return to a former slot is a distinct transition.
create function public.capture_service_notice() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  kind text := new.status;
begin
  if new.customer_id is null then return new; end if;
  if tg_op='UPDATE' then
    if old.customer_id is distinct from new.customer_id then return new; end if;
    if old.status = new.status then
      if new.status not in ('requested','confirmed') or
         (old.service_date,old.service_slot) is not distinct from (new.service_date,new.service_slot)
      then return new; end if;
      kind := 'rescheduled';
    end if;
  end if;
  insert into public.service_notice_events
    (appointment_id,customer_id,event_kind,service_date,service_slot,confirmed)
  select new.id,new.customer_id,kind,new.service_date,new.service_slot,new.status='confirmed'
  from public.user_profiles where id=new.customer_id and role='customer' and is_active;
  return new;
end $$;
revoke all on function public.capture_service_notice() from public,anon,authenticated;
create trigger capture_service_notice after insert or update of status,service_date,service_slot
  on public.service_appointments for each row execute function public.capture_service_notice();

create function public.set_service_reminders(p_enabled boolean) returns boolean
language plpgsql security definer set search_path='' as $$
declare
  customer uuid := auth.uid();
begin
  if p_enabled is null or not exists (select 1 from public.user_profiles
    where id=customer and is_active and role='customer')
  then raise exception 'Active customer required' using errcode='42501'; end if;
  insert into public.service_reminder_preferences(customer_id,enabled) values(customer,p_enabled)
    on conflict (customer_id) do update set enabled=excluded.enabled;
  return p_enabled;
end $$;
revoke all on function public.set_service_reminders(boolean) from public,anon;
grant execute on function public.set_service_reminders(boolean) to authenticated;

-- Only recognized workshop slots can produce a reminder. The customer RPC
-- supplies database time, never a client-supplied clock.
create function public.service_reminder_due(visit date, slot text, at_time timestamptz)
returns boolean language sql stable strict set search_path='' as $$
  select case when slot in ('10:00-11:00','11:00-12:00','12:00-13:00','13:00-14:00',
    '14:00-15:00','15:00-16:00','16:00-17:00','17:00-18:00') then
    (at_time at time zone 'Asia/Kolkata') >= (visit-1) + time '09:00'
    and (at_time at time zone 'Asia/Kolkata') < visit + left(slot,5)::time
  else false end
$$;
revoke all on function public.service_reminder_due(date,text,timestamptz) from public,anon,authenticated;

create function public.customer_service_notices() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  customer uuid := auth.uid();
  enabled_now boolean;
  events jsonb;
  reminders jsonb := '[]';
  as_of timestamptz := statement_timestamp();
begin
  if not exists (select 1 from public.user_profiles where id=customer and is_active and role='customer')
  then raise exception 'Active customer required' using errcode='42501'; end if;
  enabled_now := exists (select 1 from public.service_reminder_preferences where customer_id=customer and enabled);
  select coalesce(jsonb_agg(jsonb_build_object('id',e.id::text,'kind',e.event_kind,'at',e.occurred_at,
    'date',e.service_date,'slot',e.service_slot,'confirmed',e.confirmed)
    order by e.occurred_at desc,e.id desc),'[]') into events
  from public.service_notice_events e join public.service_appointments a on a.id=e.appointment_id
  where e.customer_id=customer and a.customer_id=customer and e.occurred_at>=as_of-interval '2160 hours';
  if enabled_now then
    select coalesce(jsonb_agg(jsonb_build_object('date',a.service_date,'slot',a.service_slot)
      order by a.service_date,a.service_slot,a.id),'[]') into reminders
    from public.service_appointments a
    where a.customer_id=customer and a.status='confirmed'
      and public.service_reminder_due(a.service_date,a.service_slot,as_of);
  end if;
  return jsonb_build_object('enabled',enabled_now,'events',events,'reminders',reminders);
end $$;
revoke all on function public.customer_service_notices() from public,anon;
grant execute on function public.customer_service_notices() to authenticated;
