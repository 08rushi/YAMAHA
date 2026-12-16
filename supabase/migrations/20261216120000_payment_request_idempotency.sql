alter table public.payments add column request_key uuid;

create unique index payments_invoice_request_key_uidx
  on public.payments (invoice_id, request_key)
  where request_key is not null;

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

  select total_amount, status into v_total, v_invoice_status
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

  if v_invoice_status = 'cancelled' then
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
