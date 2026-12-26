begin;
alter table public.spare_parts add column stock_actor uuid references public.user_profiles(id),
  add column reserved_quantity integer not null default 0
    check (reserved_quantity between 0 and stock_quantity);

create table public.stock_movements (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('vehicle','part')),
  item_id uuid not null,
  code text not null,
  from_units integer not null,
  to_units integer not null,
  from_reserved integer not null default 0,
  to_reserved integer not null default 0,
  event text not null,
  actor uuid,
  job_id uuid,
  recorded_at timestamptz not null default clock_timestamp()
);
create index stock_movements_item_idx on public.stock_movements(item_id,id desc);
alter table public.stock_movements enable row level security;
revoke all on public.stock_movements from public,anon,authenticated,service_role;
grant select on public.stock_movements to service_role;

create function public.log_stock_movement() returns trigger
language plpgsql security definer set search_path='' as $$
declare
  part boolean := tg_table_name='spare_parts';
  prev jsonb := coalesce(to_jsonb(old),'{}'::jsonb);
  curr jsonb := coalesce(to_jsonb(new),'{}'::jsonb);
  field text := case when part then 'stock_quantity' else 'quantity' end;
  item jsonb := case when tg_op='DELETE' then prev else curr end;
begin
  if tg_op='UPDATE' and (prev->field,prev->'reserved_quantity',prev->'status',prev->'is_active')
    is not distinct from (curr->field,curr->'reserved_quantity',curr->'status',curr->'is_active') then
    return null;
  end if;
  insert into public.stock_movements(kind,item_id,code,from_units,to_units,from_reserved,to_reserved,event,actor,job_id)
  values(case when part then 'part' else 'vehicle' end,(item->>'id')::uuid,
    coalesce(item->>'part_code',item->>'stock_code',item->>'model'),
    coalesce((prev->>field)::integer,0),coalesce((curr->>field)::integer,0),
    coalesce((prev->>'reserved_quantity')::integer,0),coalesce((curr->>'reserved_quantity')::integer,0),
    case when tg_op='INSERT' then 'Opening' when tg_op='DELETE' then 'Removed'
      when part then coalesce(nullif(current_setting('yamaha.stock_event',true),''),'Adjustment')
      else curr->>'status' end,
    case when tg_op='DELETE' then null when part and tg_op='INSERT' then (curr->>'created_by')::uuid
      when part then (curr->>'stock_actor')::uuid else (curr->>'updated_by')::uuid end,
    case when part then nullif(current_setting('yamaha.stock_job',true),'')::uuid end);
  return null;
end $$;
revoke all on function public.log_stock_movement() from public,anon,authenticated,service_role;
create trigger log_part_stock after insert or update or delete on public.spare_parts
  for each row execute function public.log_stock_movement();
create trigger log_vehicle_stock after insert or update or delete on public.vehicle_inventory
  for each row execute function public.log_stock_movement();
insert into public.stock_movements(kind,item_id,code,from_units,to_units,event)
  select 'vehicle',id,coalesce(stock_code,model),quantity,quantity,'Baseline' from public.vehicle_inventory
  union all select 'part',id,part_code,stock_quantity,stock_quantity,'Baseline' from public.spare_parts;

create view public.inventory_overview with (security_invoker=true) as
select (select coalesce(sum(quantity),0) from public.vehicle_inventory where status='available') as vehicles,
  coalesce(sum(stock_quantity),0) as units, coalesce(sum(reserved_quantity),0) as reserved,
  count(*) filter (where stock_quantity-reserved_quantity<=reorder_level) as low
from public.spare_parts where is_active;
revoke all on public.inventory_overview from public,anon,authenticated;
grant select on public.inventory_overview to service_role;
commit;
