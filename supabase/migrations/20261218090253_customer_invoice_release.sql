-- CUST-10. Existing invoice numbers and private historical rows are preserved.
create table public.invoice_counters (
  start_year integer primary key,
  last_value integer not null check (last_value between 1 and 999999)
);
alter table public.invoice_counters enable row level security;
revoke all on public.invoice_counters from public, anon, authenticated, service_role;

alter table public.invoices
  add column issue_request uuid unique,
  add column issue_digest bytea,
  add column review_version integer not null default 0,
  add column verified_account uuid references public.user_profiles(id) on delete set null,
  add column verified_visit uuid references public.service_appointments(id) on delete set null,
  add column released_at timestamptz;

create table public.invoice_reviews (
  invoice_id uuid not null references public.invoices(id),
  revision integer not null,
  action text not null check (action in ('verify','release','withdraw')),
  actor uuid not null,
  account uuid,
  visit uuid,
  evidence text,
  reviewed_at timestamptz not null default now(),
  primary key (invoice_id, revision)
);
alter table public.invoice_reviews enable row level security;
revoke all on public.invoice_reviews from public, anon, authenticated, service_role;

-- Keep the existing calculation and line insert as an internal helper.
revoke execute on function public.create_invoice_with_item(text,text,text,uuid,text,date,date,text,numeric,numeric,numeric,text,uuid)
  from service_role;

create function public.issue_numbered_invoice(
  p_request_key uuid, p_customer_name text, p_phone text, p_invoice_type text,
  p_issue_date date, p_due_date date, p_description text, p_quantity numeric,
  p_unit_price numeric, p_tax_rate numeric, p_notes text, p_created_by uuid
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  fy integer := extract(year from p_issue_date - interval '3 months');
  prefix text := 'INV' || fy || '-';
  seq integer;
  result uuid;
  digest bytea;
  prior bytea;
begin
  if p_request_key is null or not exists (select 1 from public.user_profiles
     where id=p_created_by and role='accounting_manager' and is_active)
  then raise exception 'Accounting verification required' using errcode='42501'; end if;
  digest := sha256(convert_to(jsonb_build_array(p_customer_name,p_phone,p_invoice_type,p_issue_date,
    p_due_date,p_description,p_quantity,p_unit_price,p_tax_rate,p_notes,p_created_by)::text,'UTF8'));
  perform pg_advisory_xact_lock(hashtextextended(p_request_key::text, 10));
  select id,issue_digest into result,prior from public.invoices where issue_request=p_request_key;
  if found then
    if prior is distinct from digest then raise exception 'Request changed' using errcode='P1010'; end if;
    return result;
  end if;
  update public.invoice_counters set last_value=last_value+1 where start_year=fy
    returning last_value into seq;
  if not found then
    -- Only scan for matching historical numbers on first use of a series.
    insert into public.invoice_counters as c(start_year,last_value)
    values (fy, (select coalesce(max(right(invoice_number,6)::integer),0)+1
      from public.invoices where invoice_number ~ ('^'||prefix||'[0-9]{6}$')))
    on conflict (start_year) do update set last_value=c.last_value+1
    returning last_value into seq;
  end if;
  result := public.create_invoice_with_item(prefix||lpad(seq::text,6,'0'),p_customer_name,p_phone,
    null,p_invoice_type,p_issue_date,p_due_date,p_description,p_quantity,p_unit_price,p_tax_rate,p_notes,p_created_by);
  update public.invoices set issue_request=p_request_key,issue_digest=digest where id=result;
  return result;
end $$;
revoke all on function public.issue_numbered_invoice(uuid,text,text,text,date,date,text,numeric,numeric,numeric,text,uuid) from public, anon, authenticated;
grant execute on function public.issue_numbered_invoice(uuid,text,text,text,date,date,text,numeric,numeric,numeric,text,uuid) to service_role;

create function public.review_invoice(p_invoice uuid,p_revision integer,p_action text,p_actor uuid,
  p_account uuid,p_visit uuid,p_evidence text)
returns integer language plpgsql security definer set search_path='' as $$
declare
  bill public.invoices%rowtype;
begin
  if not exists (select 1 from public.user_profiles where id=p_actor and role='accounting_manager' and is_active)
  then raise exception 'Accounting required' using errcode='42501'; end if;
  select * into strict bill from public.invoices where id=p_invoice for update;
  if bill.review_version is distinct from p_revision or p_action is null or p_action not in ('verify','release','withdraw')
  then raise exception 'Refresh invoice' using errcode='P1011'; end if;
  if p_action='withdraw' then
    bill.released_at := null;
    bill.verified_account := null;
    bill.verified_visit := null;
  else
    if bill.status not in ('issued','partially_paid','paid','overdue') or bill.released_at is not null
    then raise exception 'Unavailable invoice' using errcode='P1011'; end if;
    if p_action='verify' then
      if length(btrim(coalesce(p_evidence,''))) not between 1 and 120 or p_account is null
      then raise exception 'Verification required' using errcode='P1011'; end if;
      bill.customer_id := p_account;
      bill.verified_account := p_account;
      bill.verified_visit := case when bill.invoice_type='service' then p_visit end;
    else
      bill.released_at := now();
    end if;
    if bill.customer_id is distinct from bill.verified_account or not exists (
        select 1 from public.user_profiles where id=bill.verified_account and role='customer' and is_active)
      or (bill.invoice_type='service' and not exists (select 1 from public.service_appointments
        where id=bill.verified_visit and customer_id=bill.verified_account and status='completed'))
    then raise exception 'Check account and completed visit' using errcode='P1011'; end if;
  end if;
  update public.invoices set customer_id=bill.customer_id, verified_account=bill.verified_account,
    verified_visit=bill.verified_visit,released_at=bill.released_at,review_version=p_revision+1
    where id=p_invoice;
  insert into public.invoice_reviews(invoice_id,revision,action,actor,account,visit,evidence)
    values (p_invoice,p_revision+1,p_action,p_actor,bill.customer_id,bill.verified_visit,
      case when p_action='verify' then btrim(p_evidence) end);
  return p_revision+1;
end $$;
revoke all on function public.review_invoice(uuid,integer,text,uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.review_invoice(uuid,integer,text,uuid,uuid,uuid,text) to service_role;

-- Revoke release on cancellation or changes to the customer-visible invoice.
create function public.invalidate_invoice_release() returns trigger
language plpgsql set search_path='' as $$
begin
  if (old.verified_account is not null or old.released_at is not null)
     and new.review_version=old.review_version then
    new.released_at := null;
    new.verified_account := null;
    new.verified_visit := null;
    new.review_version := old.review_version+1;
  end if;
  return new;
end $$;
revoke all on function public.invalidate_invoice_release() from public,anon,authenticated;
create trigger invoice_release_guard before update on public.invoices for each row
when (new.status in ('draft','cancelled') or
  (new.customer_id,new.invoice_number,new.invoice_type,new.issue_date,new.subtotal,new.tax_amount,new.total_amount)
  is distinct from
  (old.customer_id,old.invoice_number,old.invoice_type,old.issue_date,old.subtotal,old.tax_amount,old.total_amount))
execute function public.invalidate_invoice_release();

create function public.customer_released_invoices()
returns table (invoice_number text,invoice_type text,issue_date date,status text,
  subtotal numeric,tax_amount numeric,total_amount numeric)
language sql stable security definer set search_path='' as $$
  select i.invoice_number,i.invoice_type,i.issue_date,i.status,i.subtotal,i.tax_amount,i.total_amount
  from public.invoices i join public.user_profiles p on p.id=i.customer_id
  where p.id=(select auth.uid()) and p.is_active and p.role='customer'
    and i.verified_account=p.id and i.released_at is not null
    and i.status in ('issued','partially_paid','paid','overdue')
    and (i.invoice_type<>'service' or exists (select 1 from public.service_appointments a
      where a.id=i.verified_visit and a.customer_id=p.id and a.status='completed'))
  order by i.issue_date desc,i.invoice_number desc
$$;
revoke all on function public.customer_released_invoices() from public,anon;
grant execute on function public.customer_released_invoices() to authenticated;
