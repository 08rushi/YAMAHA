begin;
create table public.job_reservations (
  job_id uuid not null references public.workshop_job_cards(id),
  part_id uuid not null references public.spare_parts(id),
  units integer not null check (units > 0),
  primary key(job_id,part_id)
);
create table public.job_labour (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.workshop_job_cards(id),
  description text not null check(length(btrim(description)) between 1 and 160),
  units numeric(10,2) not null check(units>0),
  rate numeric(12,2) not null check(rate>=0),
  mechanic uuid not null references public.user_profiles(id),
  recorded_at timestamptz not null default clock_timestamp()
);
create index job_labour_job on public.job_labour(job_id);
create table public.job_operations (
  request_key uuid primary key,
  actor uuid not null,
  job_id uuid not null,
  payload jsonb not null,
  recorded_at timestamptz not null default clock_timestamp()
);
alter table public.job_reservations enable row level security;
alter table public.job_labour enable row level security;
alter table public.job_operations enable row level security;
revoke all on public.job_reservations,public.job_labour,public.job_operations from public,anon,authenticated,service_role;
grant select on public.job_reservations,public.job_labour to service_role;

-- Jobs are locked before parts. Reservations cannot be used by another job.
create function public.record_job_work(p_key uuid,p_actor uuid,p_job uuid,p_action text,
  p_part uuid,p_units numeric,p_description text,p_rate numeric)
returns uuid language plpgsql security definer set search_path='' as $$
declare
  job public.workshop_job_cards%rowtype;
  part public.spare_parts%rowtype;
  held integer := 0;
  delta integer;
  payload_in jsonb := jsonb_build_array(p_action,p_part,p_units,p_description,p_rate);
begin
  if not exists(select from public.user_profiles where id=p_actor and role='mechanic' and is_active)
    then raise exception 'Mechanic required' using errcode='42501'; end if;
  select * into job from public.workshop_job_cards where id=p_job for update;
  if not found or job.assigned_mechanic is distinct from p_actor
    then raise exception 'Assigned mechanic required' using errcode='42501'; end if;
  insert into public.job_operations(request_key,actor,job_id,payload)
    values(p_key,p_actor,p_job,payload_in) on conflict do nothing;
  if not found then
    if not exists(select from public.job_operations where request_key=p_key and actor=p_actor
      and job_id=p_job and payload=payload_in) then raise exception 'Changed retry' using errcode='P1010'; end if;
    return p_key;
  end if;
  if job.status in ('completed','cancelled') or p_units is null or p_units<=0 or p_units>10000
     or p_units<>round(p_units,2) then raise exception 'Invalid job or quantity' using errcode='22023'; end if;
  if p_action='labour' then
    if p_rate is null or p_rate<0 or p_rate>9999999999.99 or p_rate<>round(p_rate,2) then
      raise exception 'Invalid rate' using errcode='22023'; end if;
    insert into public.job_labour(job_id,description,units,rate,mechanic)
      values(p_job,btrim(p_description),p_units,p_rate,p_actor);
    return p_key;
  end if;
  if p_action is null or p_action not in ('reserve','release','issue') or p_units<>trunc(p_units)
    then raise exception 'Invalid operation' using errcode='22023'; end if;
  select * into part from public.spare_parts where id=p_part for update;
  if not found or (not part.is_active and p_action<>'release') then raise exception 'Unavailable part'; end if;
  select coalesce(sum(units),0) into held from public.job_reservations where job_id=p_job and part_id=p_part;
  delta := case p_action when 'reserve' then p_units when 'release' then -p_units else -least(held,p_units) end;
  if held+delta<0 or part.stock_quantity-part.reserved_quantity <
      (case p_action when 'issue' then p_units+delta else delta end) then
    raise exception 'Insufficient available stock or reservation' using errcode='P1701';
  end if;
  if held+delta=0 then
    delete from public.job_reservations where job_id=p_job and part_id=p_part;
  else
    insert into public.job_reservations values(p_job,p_part,held+delta)
      on conflict(job_id,part_id) do update set units=excluded.units;
  end if;
  perform set_config('yamaha.stock_event',p_action,true),set_config('yamaha.stock_job',p_job::text,true);
  update public.spare_parts set reserved_quantity=reserved_quantity+delta,
    stock_quantity=stock_quantity-case when p_action='issue' then p_units::integer else 0 end,
    stock_actor=p_actor,updated_at=clock_timestamp() where id=p_part;
  perform set_config('yamaha.stock_event','',true),set_config('yamaha.stock_job','',true);
  if p_action='issue' then
    insert into public.job_card_parts(job_card_id,spare_part_id,quantity,unit_price,added_by)
      values(p_job,p_part,p_units,part.unit_price,p_actor);
  end if;
  return p_key;
end $$;
revoke all on function public.record_job_work(uuid,uuid,uuid,text,uuid,numeric,text,numeric) from public,anon,authenticated;
grant execute on function public.record_job_work(uuid,uuid,uuid,text,uuid,numeric,text,numeric) to service_role;

create function public.release_job_reservations() returns trigger
language plpgsql security definer set search_path='' as $$
declare r record;
begin
  perform set_config('yamaha.stock_event','Job closed',true),set_config('yamaha.stock_job',new.id::text,true);
  for r in select part_id,units from public.job_reservations where job_id=new.id order by part_id loop
    update public.spare_parts set reserved_quantity=reserved_quantity-r.units,
      stock_actor=null,updated_at=clock_timestamp() where id=r.part_id;
  end loop;
  delete from public.job_reservations where job_id=new.id;
  perform set_config('yamaha.stock_event','',true),set_config('yamaha.stock_job','',true);
  return null;
end $$;
revoke all on function public.release_job_reservations() from public,anon,authenticated,service_role;
create trigger release_job_stock after update of status on public.workshop_job_cards
  for each row when (new.status in ('completed','cancelled') and old.status<>new.status)
  execute function public.release_job_reservations();
commit;
