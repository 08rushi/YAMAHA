begin;
alter table public.invoices
  add column workshop_job uuid unique references public.workshop_job_cards(id),
  add column credited numeric(12,2) not null default 0 check(credited between 0 and total_amount);
create view public.job_charges with (security_invoker=true) as
  select l.id,l.job_id,l.description,l.units as quantity,l.rate as unit_price from public.job_labour l
  union all
  select u.id,u.job_card_id,left(p.part_code||' · '||p.name,200),u.quantity,u.unit_price
    from public.job_card_parts u join public.spare_parts p on p.id=u.spare_part_id;
revoke all on public.job_charges from public,anon,authenticated;
grant select on public.job_charges to service_role;

-- For a workshop bill the browser supplies only the charge IDs and entered rates.
-- Resolve the entire charge set under the completed job lock, including any repeated part usage.
create function public.issue_itemized_invoice(p_key uuid,p_actor uuid,p_job uuid,p_name text,
  p_phone text,p_kind text,p_date date,p_due date,p_lines jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare
  job public.workshop_job_cards%rowtype;
  bill uuid;
  prior bytea;
  fingerprint bytea;
  line jsonb;
  charge record;
  label text;
  qty numeric;
  price numeric;
  tax numeric;
  base numeric;
  levy numeric;
  net numeric := 0;
  taxes numeric := 0;
begin
  if p_key is null or not exists(select from public.user_profiles where id=p_actor and is_active and role='accounting_manager')
    then raise exception 'Accounting required' using errcode='42501'; end if;
  if p_date is null or p_due<p_date or jsonb_typeof(p_lines) is distinct from 'array'
    or jsonb_array_length(p_lines) not between 1 and 250 then raise exception 'Invalid bill' using errcode='22023'; end if;
  fingerprint := sha256(convert_to(jsonb_build_array('itemized',p_actor,p_job,p_name,p_phone,p_kind,p_date,p_due,p_lines)::text,'UTF8'));
  perform pg_advisory_xact_lock(hashtextextended(p_key::text,10));
  select id,issue_digest into bill,prior from public.invoices where issue_request=p_key;
  if found then
    if prior is distinct from fingerprint then raise exception 'Changed retry' using errcode='P1010'; end if;
    return bill;
  end if;
  if p_job is not null then
    select * into strict job from public.workshop_job_cards where id=p_job and status='completed' for update;
    if exists(select from public.invoices where workshop_job=p_job) then raise exception 'Already billed' using errcode='P1910'; end if;
    p_name:=job.customer_name; p_phone:=job.phone; p_kind:='service';
    if (select count(*) from public.job_charges where job_id=p_job)<>jsonb_array_length(p_lines)
       or (select count(distinct (x->>'id')::uuid) from jsonb_array_elements(p_lines) x)<>jsonb_array_length(p_lines)
       then raise exception 'Review job lines' using errcode='P1910'; end if;
  end if;
  if length(btrim(coalesce(p_name,''))) not between 1 and 120 or length(p_phone)>30
    or p_kind is null or p_kind not in ('service','parts','vehicle','other') then raise exception 'Invalid details'; end if;
  for line in select * from jsonb_array_elements(p_lines) loop
    if p_job is not null then
      select * into strict charge from public.job_charges where job_id=p_job and id=(line->>'id')::uuid;
      label:=charge.description; qty:=charge.quantity; price:=charge.unit_price;
    else
      label:=btrim(line->>'description'); qty:=(line->>'quantity')::numeric; price:=(line->>'price')::numeric;
    end if;
    tax:=(line->>'tax')::numeric;
    if length(coalesce(label,'')) not between 1 and 200 or qty is null or qty<=0 or qty>9999999999.99
      or price is null or price<0 or price>9999999999.99 or tax is null or tax not between 0 and 100
      or qty<>round(qty,2) or price<>round(price,2) or tax<>round(tax,2)
      then raise exception 'Invalid line' using errcode='22023'; end if;
    base:=round(qty*price,2); levy:=round(base*tax/100,2);
    if bill is null then
      bill:=public.issue_numbered_invoice(p_key,p_name,p_phone,p_kind,p_date,p_due,label,qty,price,tax,'',p_actor);
    else
      insert into public.invoice_items(invoice_id,description,quantity,unit_price,tax_rate,line_total)
        values(bill,label,qty,price,tax,base+levy);
    end if;
    net:=net+base; taxes:=taxes+levy;
  end loop;
  update public.invoices set subtotal=net,tax_amount=taxes,total_amount=net+taxes,
    workshop_job=p_job,issue_digest=fingerprint where id=bill;
  return bill;
end $$;
revoke all on function public.issue_itemized_invoice(uuid,uuid,uuid,text,text,text,date,date,jsonb) from public,anon,authenticated;
grant execute on function public.issue_itemized_invoice(uuid,uuid,uuid,text,text,text,date,date,jsonb) to service_role;

create function public.check_billed_visit() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.workshop_job is not null and new.verified_visit is not null and not exists(
    select from public.workshop_job_cards where id=new.workshop_job and appointment_id=new.verified_visit
  ) then raise exception 'Wrong service visit' using errcode='P1011'; end if;
  return new;
end $$;
revoke all on function public.check_billed_visit() from public,anon,authenticated,service_role;
create trigger check_billed_visit before update of verified_visit,workshop_job on public.invoices
  for each row execute function public.check_billed_visit();

create table public.invoice_credits (
  id uuid primary key,
  credit_number bigint generated always as identity unique,
  invoice_id uuid not null references public.invoices(id),
  amount numeric(12,2) not null check(amount>0),
  reason text not null check(length(btrim(reason)) between 1 and 200),
  actor uuid not null references public.user_profiles(id),
  posted_at timestamptz not null default clock_timestamp()
);
create index credits_invoice on public.invoice_credits(invoice_id);
create table public.receipt_matches (
  payment_id uuid primary key references public.payments(id),
  reference text unique not null check(length(btrim(reference)) between 1 and 120),
  amount numeric(12,2) not null,
  actor uuid not null references public.user_profiles(id),
  matched_at timestamptz not null default clock_timestamp()
);
alter table public.invoice_credits enable row level security;
alter table public.receipt_matches enable row level security;
revoke all on public.invoice_credits,public.receipt_matches from public,anon,authenticated,service_role;
grant select on public.invoice_credits,public.receipt_matches to service_role;

create function public.post_invoice_credit(p_key uuid,p_actor uuid,p_invoice uuid,p_amount numeric,p_reason text)
returns uuid language plpgsql security definer set search_path='' as $$
declare bill public.invoices%rowtype; due numeric;
begin
  if not exists(select from public.user_profiles where id=p_actor and role='accounting_manager' and is_active)
    then raise exception 'Accounting required' using errcode='42501'; end if;
  select * into strict bill from public.invoices where id=p_invoice for update;
  if exists(select from public.invoice_credits where id=p_key) then
    if exists(select from public.invoice_credits where id=p_key and invoice_id=p_invoice and actor=p_actor
      and amount=p_amount and reason=btrim(p_reason)) then return p_key; end if;
    raise exception 'Changed retry' using errcode='P1010';
  end if;
  select bill.total_amount-bill.credited-coalesce(sum(amount),0) into due from public.payments
    where invoice_id=p_invoice and status='recorded';
  if bill.status not in ('issued','partially_paid','overdue') or p_amount is null or p_amount<=0
    or p_amount<>round(p_amount,2) or p_amount>due then raise exception 'Invalid credit' using errcode='P1911'; end if;
  insert into public.invoice_credits(id,invoice_id,amount,reason,actor)
    values(p_key,p_invoice,p_amount,btrim(p_reason),p_actor);
  update public.invoices set credited=credited+p_amount,updated_at=clock_timestamp(),
    status=case when due=p_amount then 'paid' else status end where id=p_invoice;
  return p_key;
end $$;

create function public.match_receipt(p_payment uuid,p_actor uuid,p_amount numeric,p_reference text)
returns uuid language plpgsql security definer set search_path='' as $$
begin
  if not exists(select from public.user_profiles where id=p_actor and role='accounting_manager' and is_active)
    then raise exception 'Accounting required' using errcode='42501'; end if;
  perform 1 from public.payments where id=p_payment and status='recorded' and amount=p_amount for update;
  if not found then raise exception 'Receipt mismatch' using errcode='P1912'; end if;
  insert into public.receipt_matches(payment_id,reference,amount,actor)
    values(p_payment,upper(btrim(p_reference)),p_amount,p_actor) on conflict do nothing;
  if not exists(select from public.receipt_matches where payment_id=p_payment and reference=upper(btrim(p_reference))
     and amount=p_amount and actor=p_actor) then raise exception 'Already matched' using errcode='P1912'; end if;
  return p_payment;
end $$;
revoke all on function public.post_invoice_credit(uuid,uuid,uuid,numeric,text),public.match_receipt(uuid,uuid,numeric,text)
  from public,anon,authenticated;
grant execute on function public.post_invoice_credit(uuid,uuid,uuid,numeric,text),public.match_receipt(uuid,uuid,numeric,text)
  to service_role;
create or replace function public.record_invoice_payment_once(
  p_invoice_id uuid,
  p_amount numeric,
  p_payment_date date,
  p_method text,
  p_reference text,
  p_notes text,
  p_recorded_by uuid,
  p_request_key uuid
) returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_total numeric(12,2);
  v_paid numeric(12,2);
  v_payment_id uuid;
  v_invoice_status text;
  v_existing public.payments%rowtype;
begin
  if p_request_key is null then
    raise exception 'Payment request key is required';
  end if;
  if p_amount is null or p_amount <= 0 or p_amount <> round(p_amount, 2) then
    raise exception 'Payment amount must be positive with at most two decimal places';
  end if;
  if p_method not in ('cash','upi','card','bank_transfer','cheque','other') then
    raise exception 'Invalid payment method';
  end if;

  select total_amount-credited, status into v_total, v_invoice_status
    from public.invoices
    where id = p_invoice_id
    for update;
  if not found then
    raise exception 'Invoice not found or cancelled';
  end if;

  select * into v_existing
    from public.payments
    where invoice_id = p_invoice_id and request_key = p_request_key;
  if found then
    if v_existing.amount is distinct from p_amount
      or v_existing.payment_date is distinct from p_payment_date
      or v_existing.method is distinct from p_method
      or v_existing.reference is distinct from nullif(p_reference, '')
      or v_existing.notes is distinct from nullif(p_notes, '')
      or v_existing.recorded_by is distinct from p_recorded_by then
      raise exception 'Payment request key already used with different details';
    end if;
    return v_existing.id;
  end if;

  if v_invoice_status in ('cancelled','draft') then
    raise exception 'Invoice not found or cancelled';
  end if;

  select coalesce(sum(amount), 0) into v_paid
    from public.payments
    where invoice_id = p_invoice_id and status = 'recorded';

  if v_paid + p_amount > v_total then
    raise exception 'Payment exceeds the outstanding invoice balance';
  end if;

  insert into public.payments(invoice_id, amount, payment_date, method, reference, notes, recorded_by, request_key)
  values (p_invoice_id, p_amount, p_payment_date, p_method, nullif(p_reference, ''), nullif(p_notes, ''), p_recorded_by, p_request_key)
  returning id into v_payment_id;

  update public.invoices
    set status = case when v_paid + p_amount >= v_total then 'paid' else 'partially_paid' end,
        updated_at = now()
    where id = p_invoice_id;

  return v_payment_id;
end;
$$;

revoke all on function public.record_invoice_payment_once(uuid,numeric,date,text,text,text,uuid,uuid)
  from public, anon, authenticated;
grant execute on function public.record_invoice_payment_once(uuid,numeric,date,text,text,text,uuid,uuid)
  to service_role;

drop function public.customer_released_invoices();
create function public.customer_released_invoices()
returns table (invoice_number text,invoice_type text,issue_date date,status text,
  subtotal numeric,tax_amount numeric,total_amount numeric,credited numeric,outstanding numeric)
language sql stable security definer set search_path='' as $$
  select i.invoice_number,i.invoice_type,i.issue_date,i.status,i.subtotal,i.tax_amount,i.total_amount,i.credited,greatest(0,i.total_amount-i.credited-coalesce((select sum(paid.amount) from public.payments paid where paid.invoice_id=i.id and paid.status='recorded'),0))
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

create view public.billing_overview with (security_invoker=true) as
with receipts as (
  select p.invoice_id,sum(p.amount) received,
    sum(case when m.amount=p.amount then p.amount else 0 end) reconciled
  from public.payments p left join public.receipt_matches m on m.payment_id=p.id
  where p.status='recorded' group by p.invoice_id
)
select coalesce(sum(i.total_amount),0) billed, coalesce(sum(i.tax_amount),0) tax,
  coalesce(sum(i.credited),0) credits,coalesce(sum(r.received),0) received,
  coalesce(sum(r.reconciled),0) reconciled,coalesce(sum(r.received-r.reconciled),0) unmatched,
  coalesce(sum(greatest(0,i.total_amount-i.credited-coalesce(r.received,0))),0) outstanding,
  coalesce(sum(greatest(0,i.total_amount-i.credited-coalesce(r.received,0)))
    filter(where i.due_date<(now() at time zone 'Asia/Kolkata')::date),0) overdue
from public.invoices i left join receipts r on r.invoice_id=i.id where i.status not in ('draft','cancelled');
revoke all on public.billing_overview from public,anon,authenticated;
grant select on public.billing_overview to service_role;
commit;
