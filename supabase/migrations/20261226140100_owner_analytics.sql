begin;
create index if not exists owner_jobs_done on public.workshop_job_cards(completed_at) where status='completed';
create index if not exists owner_income_date on public.payments(payment_date) where status='recorded';
create index if not exists owner_billing_date on public.invoices(issue_date);
create index if not exists owner_credit_date on public.invoice_credits(posted_at);
create index if not exists owner_stock_date on public.stock_movements(recorded_at);
create index if not exists owner_lead_date on public.sales_leads(created_at);

-- All money uses ledger dates. Timestamp events use half-open Indian calendar days.
create function public.owner_operating_report(p_start date,p_end date,p_page integer default 1)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
  first_day date;
  lo timestamptz;
  hi timestamptz;
  result jsonb;
begin
  if not exists(select from public.user_profiles where id=auth.uid() and role='owner' and is_active)
    then raise exception 'Owner required' using errcode='42501'; end if;
  if p_start is null or p_end is null or p_end-p_start not between 0 and 365
    or p_start<date '1900-01-01' or p_end>date '9999-12-31'
    or p_page is null or p_page not between 1 and 1000000
    then raise exception 'Invalid report period or page' using errcode='22023'; end if;
  first_day:=p_start-(p_end-p_start+1);
  lo:=first_day::timestamp at time zone 'Asia/Kolkata';
  hi:=(p_end+1)::timestamp at time zone 'Asia/Kolkata';
  with events(day,metric,amount,actor) as materialized (
    select (l.created_at at time zone 'Asia/Kolkata')::date,m.k,m.v::numeric,l.assigned_to
      from public.sales_leads l cross join lateral (values ('leads',1),('converted',(l.status='converted')::int)) m(k,v)
      where l.created_at>=lo and l.created_at<hi
    union all select service_date,'visits',1,null from public.service_appointments where service_date between first_day and p_end
    union all select service_date,'cancelled',1,null from public.service_appointments where service_date between first_day and p_end and status='cancelled'
    union all select (completed_at at time zone 'Asia/Kolkata')::date,'completed',1,assigned_mechanic
      from public.workshop_job_cards where completed_at>=lo and completed_at<hi and status='completed'
    union all select issue_date,'billed',total_amount,created_by from public.invoices
      where issue_date between first_day and p_end and status not in ('cancelled','draft')
    union all select payment_date,'receipts',p.amount,p.recorded_by from public.payments p
      join public.invoices i on i.id=p.invoice_id where payment_date between first_day and p_end
      and p.status='recorded' and i.status not in ('cancelled','draft')
    union all select (c.posted_at at time zone 'Asia/Kolkata')::date,'credits',c.amount,c.actor
      from public.invoice_credits c join public.invoices i on i.id=c.invoice_id
      where c.posted_at>=lo and c.posted_at<hi and i.status not in ('cancelled','draft')
    union all select (recorded_at at time zone 'Asia/Kolkata')::date,'issued',from_units-to_units,actor
      from public.stock_movements where recorded_at>=lo and recorded_at<hi and event='issue'
  ), daily as (
    select day,jsonb_object_agg(metric,total) as amounts from (
      select day,metric,sum(amount) total from events group by day,metric
    ) t group by day
  ), totals as (
    select metric,coalesce(sum(amount) filter(where day>=p_start),0) current_value,
      coalesce(sum(amount) filter(where day<p_start),0) prior_value from events group by metric
  ), staff as (
    select actor,jsonb_object_agg(metric,total) as amounts from (
      select actor,metric,sum(amount) total from events where actor is not null and day>=p_start group by actor,metric
    ) t group by actor
  ), team as (
    select coalesce(nullif(btrim(u.full_name),''),'Unnamed staff') as name,u.role,u.is_active,
      coalesce(s.amounts,'{}'::jsonb) amounts,count(*) over() team_size
    from public.user_profiles u left join staff s on u.id=s.actor
    where u.role<>'customer' and (u.is_active or s.actor is not null)
    order by u.full_name nulls last,u.id limit 20 offset (p_page-1)*20
  ), sources as (
    select source,count(*) leads,count(*) filter(where status='converted') converted from public.sales_leads
      where created_at>=p_start::timestamp at time zone 'Asia/Kolkata' and created_at<hi
      group by source order by leads desc,source limit 10
  )
  select jsonb_build_object(
    'current',coalesce((select jsonb_object_agg(metric,current_value) from totals),'{}'),
    'prior',coalesce((select jsonb_object_agg(metric,prior_value) from totals),'{}'),
    'days',(select jsonb_agg(jsonb_build_object('day',p_start+n,'amounts',coalesce(d.amounts,'{}')) order by n)
      from generate_series(0,p_end-p_start) n left join daily d on d.day=p_start+n),
    'team',coalesce((select jsonb_agg(team) from team),'[]'),
    'sources',coalesce((select jsonb_agg(sources) from sources),'[]'),
    'inventory',(select to_jsonb(v) from public.inventory_overview v),
    'accounts',(select to_jsonb(v) from public.billing_overview v),
    'alerts',jsonb_build_object(
      'unassigned',(select count(*) from public.sales_leads where assigned_to is null and status not in ('converted','closed')),
      'pending',(select count(*) from public.service_appointments where status='requested'),
      'waiting',(select count(*) from public.workshop_job_cards where status='waiting_for_parts'),
      'low',(select coalesce(jsonb_agg(t),'[]') from (
        select part_code,name,stock_quantity-reserved_quantity as available,reorder_level from public.spare_parts
        where is_active and stock_quantity-reserved_quantity<=reorder_level
        order by stock_quantity-reserved_quantity-reorder_level,part_code limit 10) t)
    )
  ) into result;
  return result;
end $$;
revoke all on function public.owner_operating_report(date,date,integer) from public,anon,authenticated,service_role;
grant execute on function public.owner_operating_report(date,date,integer) to authenticated;
commit;
