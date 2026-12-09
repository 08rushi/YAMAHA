-- Staff operational workflows: workshop job cards, spare parts, finance applications and accounting.
-- This migration is intentionally local-only until explicitly approved for a target database.

create table if not exists public.workshop_job_cards (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid references public.service_appointments(id) on delete set null,
  customer_name text not null,
  phone text not null,
  vehicle_model text not null,
  registration_number text,
  complaint text not null,
  diagnosis text,
  assigned_mechanic uuid references public.user_profiles(id) on delete set null,
  status text not null default 'queued'
    check (status in ('queued','diagnosing','waiting_for_parts','in_progress','quality_check','completed','cancelled')),
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  scheduled_for date,
  estimated_cost numeric(12,2) check (estimated_cost is null or estimated_cost >= 0),
  final_cost numeric(12,2) check (final_cost is null or final_cost >= 0),
  mechanic_notes text,
  started_at timestamptz,
  completed_at timestamptz,
  created_by uuid references public.user_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists workshop_job_cards_status_date_idx
  on public.workshop_job_cards(status, scheduled_for);
create index if not exists workshop_job_cards_mechanic_idx
  on public.workshop_job_cards(assigned_mechanic, status);

create table if not exists public.spare_parts (
  id uuid primary key default gen_random_uuid(),
  part_code text not null unique,
  name text not null,
  category text not null default 'General',
  compatible_models text[] not null default '{}',
  unit_price numeric(12,2) not null default 0 check (unit_price >= 0),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  reorder_level integer not null default 2 check (reorder_level >= 0),
  storage_location text,
  is_active boolean not null default true,
  created_by uuid references public.user_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists spare_parts_stock_idx on public.spare_parts(stock_quantity, reorder_level);

create table if not exists public.job_card_parts (
  id uuid primary key default gen_random_uuid(),
  job_card_id uuid not null references public.workshop_job_cards(id) on delete cascade,
  spare_part_id uuid not null references public.spare_parts(id) on delete restrict,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  added_by uuid references public.user_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists job_card_parts_job_idx on public.job_card_parts(job_card_id);

create table if not exists public.finance_applications (
  id uuid primary key default gen_random_uuid(),
  sales_lead_id uuid references public.sales_leads(id) on delete set null,
  customer_name text not null,
  phone text not null,
  email text,
  vehicle_model text not null,
  lender_name text,
  requested_amount numeric(12,2) not null check (requested_amount >= 0),
  down_payment numeric(12,2) not null default 0 check (down_payment >= 0 and down_payment <= requested_amount),
  tenure_months integer not null default 36 check (tenure_months between 1 and 120),
  status text not null default 'new'
    check (status in ('new','documents_pending','submitted','under_review','approved','rejected','disbursed','cancelled')),
  assigned_to uuid references public.user_profiles(id) on delete set null,
  notes text,
  created_by uuid references public.user_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists finance_applications_status_idx on public.finance_applications(status, created_at desc);
create index if not exists finance_applications_assignee_idx on public.finance_applications(assigned_to);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique,
  customer_id uuid references public.user_profiles(id) on delete set null,
  customer_name text not null,
  phone text,
  invoice_type text not null default 'service' check (invoice_type in ('vehicle','service','parts','other')),
  status text not null default 'draft'
    check (status in ('draft','issued','partially_paid','paid','overdue','cancelled')),
  issue_date date not null default current_date,
  due_date date,
  subtotal numeric(12,2) not null default 0 check (subtotal >= 0),
  tax_amount numeric(12,2) not null default 0 check (tax_amount >= 0),
  total_amount numeric(12,2) not null default 0 check (total_amount >= 0),
  notes text,
  created_by uuid references public.user_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (due_date is null or due_date >= issue_date)
);
create index if not exists invoices_status_due_idx on public.invoices(status, due_date);
create index if not exists invoices_customer_idx on public.invoices(customer_id, issue_date desc);

create table if not exists public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  description text not null,
  quantity numeric(12,2) not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  tax_rate numeric(5,2) not null default 0 check (tax_rate between 0 and 100),
  line_total numeric(12,2) not null check (line_total >= 0),
  created_at timestamptz not null default now()
);
create index if not exists invoice_items_invoice_idx on public.invoice_items(invoice_id);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete restrict,
  amount numeric(12,2) not null check (amount > 0),
  payment_date date not null default current_date,
  method text not null check (method in ('cash','upi','card','bank_transfer','cheque','other')),
  reference text,
  status text not null default 'recorded' check (status in ('recorded','reversed')),
  notes text,
  recorded_by uuid references public.user_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists payments_invoice_idx on public.payments(invoice_id, payment_date desc);

-- Privileged operations are performed only by server actions that verify the signed-in profile role.
-- Do not expose these tables to browser clients through authenticated/anonymous grants.
alter table public.workshop_job_cards enable row level security;
alter table public.spare_parts enable row level security;
alter table public.job_card_parts enable row level security;
alter table public.finance_applications enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;
alter table public.payments enable row level security;

revoke all on table public.workshop_job_cards, public.spare_parts, public.job_card_parts,
  public.finance_applications, public.invoices, public.invoice_items, public.payments
  from anon, authenticated;
grant all on table public.workshop_job_cards, public.spare_parts, public.job_card_parts,
  public.finance_applications, public.invoices, public.invoice_items, public.payments
  to service_role;

-- Atomic part consumption: lock the stock row, reject insufficient stock, then record usage.
create or replace function public.consume_job_card_part(
  p_job_card_id uuid,
  p_spare_part_id uuid,
  p_quantity integer,
  p_added_by uuid
) returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_stock integer;
  v_price numeric(12,2);
  v_record_id uuid;
  v_assigned_mechanic uuid;
  v_actor_role text;
  v_actor_active boolean;
begin
  if p_quantity is null or p_quantity <= 0 then
    raise exception 'Quantity must be greater than zero';
  end if;
  if p_added_by is null then
    raise exception 'Mechanic identity is required';
  end if;

  select assigned_mechanic into v_assigned_mechanic
    from public.workshop_job_cards
    where id = p_job_card_id and status not in ('completed','cancelled')
    for update;
  if not found then
    raise exception 'Active job card not found';
  end if;
  if v_assigned_mechanic is distinct from p_added_by then
    raise exception 'Only the assigned mechanic may issue parts to this job card';
  end if;

  select role, is_active into v_actor_role, v_actor_active
    from public.user_profiles
    where id = p_added_by;
  if not found or v_actor_role is distinct from 'mechanic' or v_actor_active is distinct from true then
    raise exception 'An active mechanic account is required';
  end if;

  select stock_quantity, unit_price into v_stock, v_price
    from public.spare_parts
    where id = p_spare_part_id and is_active = true
    for update;
  if not found then
    raise exception 'Active spare part not found';
  end if;
  if v_stock < p_quantity then
    raise exception 'Insufficient spare-part stock';
  end if;

  update public.spare_parts
    set stock_quantity = stock_quantity - p_quantity, updated_at = now()
    where id = p_spare_part_id;

  insert into public.job_card_parts(job_card_id, spare_part_id, quantity, unit_price, added_by)
    values (p_job_card_id, p_spare_part_id, p_quantity, v_price, p_added_by)
    returning id into v_record_id;

  return v_record_id;
end;
$$;

revoke all on function public.consume_job_card_part(uuid, uuid, integer, uuid) from public, anon, authenticated;
grant execute on function public.consume_job_card_part(uuid, uuid, integer, uuid) to service_role;

-- Atomic invoice creation with one initial line item for the staff form.
create or replace function public.create_invoice_with_item(
  p_invoice_number text,
  p_customer_name text,
  p_phone text,
  p_customer_id uuid,
  p_invoice_type text,
  p_issue_date date,
  p_due_date date,
  p_description text,
  p_quantity numeric,
  p_unit_price numeric,
  p_tax_rate numeric,
  p_notes text,
  p_created_by uuid
) returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_invoice_id uuid;
  v_subtotal numeric(12,2);
  v_tax numeric(12,2);
  v_total numeric(12,2);
begin
  if p_quantity <= 0 or p_unit_price < 0 or p_tax_rate < 0 or p_tax_rate > 100 then
    raise exception 'Invalid invoice line values';
  end if;
  v_subtotal := round(p_quantity * p_unit_price, 2);
  v_tax := round(v_subtotal * p_tax_rate / 100, 2);
  v_total := v_subtotal + v_tax;

  insert into public.invoices(
    invoice_number, customer_name, phone, customer_id, invoice_type, status,
    issue_date, due_date, subtotal, tax_amount, total_amount, notes, created_by
  ) values (
    p_invoice_number, p_customer_name, nullif(p_phone, ''), p_customer_id,
    p_invoice_type, 'issued', p_issue_date, p_due_date,
    v_subtotal, v_tax, v_total, nullif(p_notes, ''), p_created_by
  ) returning id into v_invoice_id;

  insert into public.invoice_items(invoice_id, description, quantity, unit_price, tax_rate, line_total)
  values (v_invoice_id, p_description, p_quantity, p_unit_price, p_tax_rate, v_total);

  return v_invoice_id;
end;
$$;

revoke all on function public.create_invoice_with_item(text,text,text,uuid,text,date,date,text,numeric,numeric,numeric,text,uuid)
  from public, anon, authenticated;
grant execute on function public.create_invoice_with_item(text,text,text,uuid,text,date,date,text,numeric,numeric,numeric,text,uuid)
  to service_role;

-- Atomic payment recording and invoice balance-state update.
create or replace function public.record_invoice_payment(
  p_invoice_id uuid,
  p_amount numeric,
  p_payment_date date,
  p_method text,
  p_reference text,
  p_notes text,
  p_recorded_by uuid
) returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_total numeric(12,2);
  v_paid numeric(12,2);
  v_payment_id uuid;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'Payment amount must be greater than zero';
  end if;
  if p_method not in ('cash','upi','card','bank_transfer','cheque','other') then
    raise exception 'Invalid payment method';
  end if;

  select total_amount into v_total
    from public.invoices
    where id = p_invoice_id and status <> 'cancelled'
    for update;
  if not found then
    raise exception 'Invoice not found or cancelled';
  end if;

  select coalesce(sum(amount), 0) into v_paid
    from public.payments
    where invoice_id = p_invoice_id and status = 'recorded';

  if v_paid + p_amount > v_total then
    raise exception 'Payment exceeds the outstanding invoice balance';
  end if;

  insert into public.payments(invoice_id, amount, payment_date, method, reference, notes, recorded_by)
  values (p_invoice_id, p_amount, p_payment_date, p_method, nullif(p_reference, ''), nullif(p_notes, ''), p_recorded_by)
  returning id into v_payment_id;

  update public.invoices
    set status = case when v_paid + p_amount >= v_total then 'paid' else 'partially_paid' end,
        updated_at = now()
    where id = p_invoice_id;

  return v_payment_id;
end;
$$;

revoke all on function public.record_invoice_payment(uuid,numeric,date,text,text,text,uuid)
  from public, anon, authenticated;
grant execute on function public.record_invoice_payment(uuid,numeric,date,text,text,text,uuid)
  to service_role;

-- Every service appointment, including customer self-bookings, receives a workshop job card.
create or replace function public.create_workshop_job_card_for_appointment()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  insert into public.workshop_job_cards(
    appointment_id, customer_name, phone, vehicle_model, complaint,
    scheduled_for, status, created_by
  ) values (
    new.id, new.customer_name, new.phone, new.model,
    coalesce(nullif(new.notes, ''), 'General service request'),
    new.service_date,
    case new.status
      when 'cancelled' then 'cancelled'
      when 'completed' then 'completed'
      when 'in_progress' then 'in_progress'
      else 'queued'
    end,
    auth.uid()
  )
  on conflict (appointment_id) where appointment_id is not null do nothing;
  return new;
end;
$$;

create unique index if not exists workshop_job_cards_appointment_uidx
  on public.workshop_job_cards(appointment_id)
  where appointment_id is not null;

revoke all on function public.create_workshop_job_card_for_appointment() from public, anon, authenticated;
drop trigger if exists service_appointment_create_job_card on public.service_appointments;
create trigger service_appointment_create_job_card
  after insert on public.service_appointments
  for each row execute function public.create_workshop_job_card_for_appointment();

-- Backfill job cards for appointments that existed before the trigger (idempotent via the unique index).
insert into public.workshop_job_cards(
  appointment_id, customer_name, phone, vehicle_model, complaint, scheduled_for, status
)
select a.id, a.customer_name, a.phone, a.model,
       'Service details pending advisor review',
       a.service_date,
       case a.status
         when 'cancelled' then 'cancelled'
         when 'completed' then 'completed'
         when 'in_progress' then 'in_progress'
         else 'queued'
       end
from public.service_appointments a
where not exists (select 1 from public.workshop_job_cards j where j.appointment_id = a.id);

-- Correct the display label while preserving the existing role key and permissions.
update public.app_roles
set label = 'Service Advisor', updated_at = now()
where role_key = 'service_advisor';

