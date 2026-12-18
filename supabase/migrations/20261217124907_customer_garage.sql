-- Saved vehicles are account entries, not evidence of legal ownership.
set local lock_timeout = '5s';

create table public.customer_vehicles (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.user_profiles(id) on delete cascade,
  model text not null check (model = btrim(model) and length(model) between 1 and 100),
  nickname text not null check (nickname = btrim(nickname) and length(nickname) between 1 and 48),
  status text not null default 'pending' check (status in ('pending','approved','archived')),
  revision integer not null default 1 check (revision > 0),
  reviewed_by uuid references public.user_profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  unique(id, customer_id)
);
create index customer_vehicles_account_idx on public.customer_vehicles(customer_id, status);
create index customer_vehicles_review_idx on public.customer_vehicles(lower(model), status)
  where status <> 'archived';

alter table public.customer_vehicles enable row level security;
revoke all on public.customer_vehicles from public, anon, authenticated;
grant select (id, customer_id, model, nickname, status, revision) on public.customer_vehicles to authenticated;
create policy garage_read_own on public.customer_vehicles for select to authenticated
  using (customer_id = (select auth.uid()) and exists (
    select from public.user_profiles where id = (select auth.uid()) and role = 'customer' and is_active
  ));

alter table public.service_appointments
  add column vehicle_id uuid,
  add constraint service_appointment_vehicle_owner_fkey foreign key (vehicle_id, customer_id)
    references public.customer_vehicles(id, customer_id) on delete set null (vehicle_id);
create index service_appointments_vehicle_idx on public.service_appointments(vehicle_id, customer_id)
  where vehicle_id is not null;
grant select (vehicle_id) on public.service_appointments to authenticated;

-- Keep mutation privileges behind narrowly scoped functions. A Customer can
-- never set the owner or approve a vehicle by changing form parameters.
create function public.save_garage_vehicle(
  p_operation text, p_vehicle_id uuid, p_revision integer, p_model text, p_nickname text
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  saved uuid;
  clean_model text := btrim(p_model);
  clean_name text := btrim(p_nickname);
begin
  if not exists (select from public.user_profiles where id=actor and role='customer' and is_active)
  then raise exception 'Customer required' using errcode='42501'; end if;
  if p_operation in ('add','edit') and (
    clean_model is null or length(clean_model) not between 1 and 100 or clean_model !~ '[^[:space:]]'
    or clean_name is null or length(clean_name) not between 1 and 48 or clean_name !~ '[^[:space:]]'
  ) then raise exception 'Invalid vehicle' using errcode='22023'; end if;

  if p_operation='add' then
    insert into public.customer_vehicles(customer_id,model,nickname)
      values(actor,clean_model,clean_name) returning id into saved;
  elsif p_operation='edit' then
    update public.customer_vehicles
       set model=clean_model, nickname=clean_name, revision=revision+1,
           status=case when model<>clean_model then 'pending' else status end,
           reviewed_at=case when model=clean_model then reviewed_at end,
           reviewed_by=case when model=clean_model then reviewed_by end
     where id=p_vehicle_id and customer_id=actor and revision=p_revision and status<>'archived'
     returning id into saved;
  elsif p_operation='archive' then
    update public.customer_vehicles set status='archived', revision=revision+1
     where id=p_vehicle_id and customer_id=actor and revision=p_revision and status<>'archived'
     returning id into saved;
  end if;
  if saved is null then raise exception 'Vehicle unavailable' using errcode='P0810'; end if;
  return saved;
end $$;

-- Only show approved transfer candidates for a pending model on another account.
create function public.garage_review_queue()
returns table(id uuid, customer_id uuid, customer_name text, model text, nickname text,
              status text, revision integer, duplicate boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select from public.user_profiles p where p.id=auth.uid() and p.role='service_advisor' and p.is_active)
  then raise exception 'Service Advisor required' using errcode='42501'; end if;
  return query
    select v.id,v.customer_id,coalesce(nullif(p.full_name,''),'Customer'),v.model,v.nickname,v.status,v.revision,
      exists (select from public.customer_vehicles d where d.customer_id=v.customer_id
        and d.id<>v.id and d.status<>'archived' and lower(d.model)=lower(v.model))
    from public.customer_vehicles v join public.user_profiles p on p.id=v.customer_id
    where p.role='customer' and p.is_active and (v.status='pending' or
      (v.status='approved' and exists (select from public.customer_vehicles t
        join public.user_profiles u on u.id=t.customer_id
        where t.status='pending' and u.is_active and u.role='customer'
          and t.customer_id<>v.customer_id and lower(t.model)=lower(v.model))))
    order by v.created_at,v.id;
end $$;

create function public.review_garage_vehicle(
  p_operation text, p_vehicle_id uuid, p_revision integer, p_duplicate_checked boolean,
  p_source_id uuid, p_source_revision integer
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  target public.customer_vehicles%rowtype;
begin
  if not exists (select from public.user_profiles where id=actor and role='service_advisor' and is_active)
  then raise exception 'Service Advisor required' using errcode='42501'; end if;
  select v.* into target from public.customer_vehicles v
    join public.user_profiles p on p.id=v.customer_id
    where v.id=p_vehicle_id and v.revision=p_revision and v.status='pending'
      and p.role='customer' and p.is_active for update of v;
  if not found or p_operation is null or p_operation not in ('approve','reject','transfer')
  then raise exception 'Review unavailable' using errcode='P0810'; end if;
  if p_operation<>'reject' and p_duplicate_checked is not true and exists (
    select from public.customer_vehicles d where d.customer_id=target.customer_id
      and d.id<>target.id and d.status<>'archived' and lower(d.model)=lower(target.model)
  ) then raise exception 'Duplicate review required' using errcode='P0811'; end if;

  if p_operation='transfer' then
    -- Never move a vehicle row or old appointments between customers.
    update public.customer_vehicles v set status='archived',revision=revision+1,
      reviewed_by=actor,reviewed_at=now()
    where v.id=p_source_id and v.revision=p_source_revision and v.status='approved'
      and v.customer_id<>target.customer_id and lower(v.model)=lower(target.model)
      and exists (select from public.user_profiles p where p.id=v.customer_id and p.role='customer' and p.is_active);
    if not found then raise exception 'Source unavailable' using errcode='P0810'; end if;
  end if;
  update public.customer_vehicles set status=case when p_operation='reject' then 'archived' else 'approved' end,
    revision=revision+1, reviewed_by=actor,reviewed_at=now() where id=target.id;
  return target.id;
end $$;

-- Reuse the deployed booking RPC and its validation. The row lock prevents
-- edits, transfers or archiving between approval verification and linking.
create function public.submit_garage_service_request(
  p_vehicle_id uuid, p_revision integer, p_phone text, p_service_date date, p_service_slot text, p_notes text
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  snapshot_model text;
  booking jsonb;
begin
  select model into snapshot_model from public.customer_vehicles
    where id=p_vehicle_id and customer_id=auth.uid() and revision=p_revision and status='approved'
    for update;
  if not found then raise exception 'Vehicle unavailable' using errcode='P0810'; end if;
  booking := public.submit_customer_service_request(p_phone,snapshot_model,p_service_date,p_service_slot,p_notes);
  update public.service_appointments set vehicle_id=p_vehicle_id
    where id=(booking->>'appointment_id')::uuid and customer_id=auth.uid() and vehicle_id is null;
  if not found then raise exception 'Booking could not be linked' using errcode='P0810'; end if;
  return booking;
end $$;

revoke all on function public.save_garage_vehicle(text,uuid,integer,text,text),
  public.garage_review_queue(), public.review_garage_vehicle(text,uuid,integer,boolean,uuid,integer),
  public.submit_garage_service_request(uuid,integer,text,date,text,text) from public, anon, authenticated, service_role;
grant execute on function public.save_garage_vehicle(text,uuid,integer,text,text),
  public.garage_review_queue(), public.review_garage_vehicle(text,uuid,integer,boolean,uuid,integer),
  public.submit_garage_service_request(uuid,integer,text,date,text,text) to authenticated;
