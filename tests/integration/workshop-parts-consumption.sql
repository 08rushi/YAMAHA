-- Run with psql -f against an approved Yamaha database with workshop migrations applied.
-- Requires an existing active mechanic. All synthetic job, part and usage rows roll back.
\set ON_ERROR_STOP on

begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';
set local role service_role;

do $verify$
declare
  v_mechanic uuid;
  v_job uuid;
  v_part uuid;
  v_usage uuid;
begin
  select id into v_mechanic
    from public.user_profiles
    where role = 'mechanic' and is_active
    order by id limit 1;
  if not found then
    raise exception 'This regression requires an existing active mechanic';
  end if;

  insert into public.workshop_job_cards (customer_name, phone, vehicle_model, complaint, assigned_mechanic)
  values ('Synthetic parts fixture', '', 'Test vehicle', 'Parts verification', v_mechanic)
  returning id into v_job;

  insert into public.spare_parts (part_code, name, unit_price, stock_quantity)
  values ('QA-' || gen_random_uuid(), 'Synthetic part', 24.50, 3)
  returning id into v_part;

  v_usage := public.consume_job_card_part(v_job, v_part, 2, v_mechanic);
  if not exists (
    select 1 from public.job_card_parts
    where id = v_usage and job_card_id = v_job and spare_part_id = v_part
      and quantity = 2 and unit_price = 24.50 and added_by = v_mechanic
  ) then
    raise exception 'Part issuance did not record the expected usage and price';
  end if;

  begin
    perform public.consume_job_card_part(v_job, v_part, 2, v_mechanic);
    raise exception 'Overdraw was accepted';
  exception when raise_exception then
    if sqlerrm <> 'Insufficient spare-part stock' then
      raise;
    end if;
  end;

  if (select stock_quantity from public.spare_parts where id = v_part) is distinct from 1
     or (select count(*) from public.job_card_parts where job_card_id = v_job) <> 1 then
    raise exception 'Stock or usage was inconsistent after the rejected issue';
  end if;

  update public.spare_parts set unit_price = 31.00, is_active = false where id = v_part;
  begin
    perform public.consume_job_card_part(v_job, v_part, 1, v_mechanic);
    raise exception 'Inactive part issued';
  exception when raise_exception then
    if sqlerrm <> 'Active spare part not found' then raise; end if;
  end;
  update public.spare_parts set is_active = true where id = v_part;
  begin
    perform public.consume_job_card_part(v_job, v_part, 1, gen_random_uuid());
    raise exception 'Unassigned caller issued a part';
  exception when raise_exception then
    if sqlerrm <> 'Only the assigned mechanic may issue parts to this job card' then raise; end if;
  end;
  update public.workshop_job_cards set status = 'cancelled' where id = v_job;
  begin
    perform public.consume_job_card_part(v_job, v_part, 1, v_mechanic);
    raise exception 'Cancelled job accepted an issue';
  exception when raise_exception then
    if sqlerrm <> 'Active job card not found' then raise; end if;
  end;
  if not exists (select from public.job_card_parts where id = v_usage and unit_price = 24.50)
     or (select stock_quantity from public.spare_parts where id = v_part) is distinct from 1
     or (select count(*) from public.job_card_parts where job_card_id = v_job) <> 1 then
    raise exception 'Price snapshot, stock or usage changed unexpectedly';
  end if;
end;
$verify$;

rollback;
