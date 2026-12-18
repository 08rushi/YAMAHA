-- Run with psql -f on an approved test target with both accounting migrations applied.
-- Uses synthetic rows and rolls back the entire transaction.
\set ON_ERROR_STOP on

begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

do $grants$
declare
  v_rpc regprocedure := 'public.record_invoice_payment_once(uuid,numeric,date,text,text,text,uuid,uuid)'::regprocedure;
begin
  if has_function_privilege('anon', v_rpc, 'execute')
     or has_function_privilege('authenticated', v_rpc, 'execute')
     or not has_function_privilege('service_role', v_rpc, 'execute') then
    raise exception 'Unexpected payment RPC execute grants';
  end if;
end;
$grants$;

-- The migration owner seeds the private calculation helper. Payments use the app role.
do $verify$
declare
  v_invoice uuid;
  v_first uuid;
  v_second uuid;
  v_key uuid := gen_random_uuid();
  v_other_key uuid := gen_random_uuid();
  v_number text := 'QA-' || gen_random_uuid();
begin
  v_invoice := public.create_invoice_with_item(
    v_number, 'Synthetic retry fixture', '', null, 'service',
    current_date, null, 'Synthetic line', 2, 32, 25, '', null
  );
  if not exists (
    select from public.invoices i join public.invoice_items l on l.invoice_id = i.id
    where i.id = v_invoice and i.status = 'issued' and i.subtotal = 64
      and i.tax_amount = 16 and i.total_amount = 80 and l.line_total = 80
      and l.quantity = 2 and l.unit_price = 32 and l.tax_rate = 25
  ) then raise exception 'Issued invoice or line totals are incorrect'; end if;

  begin
    perform public.create_invoice_with_item(
      v_number, 'Duplicate fixture', '', null, 'service',
      current_date, null, 'Duplicate line', 1, 80, 0, '', null
    );
    raise exception 'Duplicate invoice number accepted';
  exception when unique_violation then null;
  end;
  begin
    perform public.create_invoice_with_item(
      v_number || '-invalid', 'Invalid line fixture', '', null, 'service',
      current_date, null, null, 1, 80, 0, '', null
    );
    raise exception 'Missing line description accepted';
  exception when not_null_violation then null;
  end;
  if exists (select from public.invoices where invoice_number = v_number || '-invalid')
    or (select count(*) from public.invoice_items where invoice_id = v_invoice) <> 1 then
    raise exception 'Rejected invoice left a partial write';
  end if;

  set local role service_role;
  v_first := public.record_invoice_payment_once(
    v_invoice, 40, current_date, 'cash', 'QA reference', '', null, v_key
  );
  if v_first is null or public.record_invoice_payment_once(
    v_invoice, 40, current_date, 'cash', 'QA reference', '', null, v_key
  ) is distinct from v_first then
    raise exception 'Identical retry did not return the first payment';
  end if;
  if (select count(*) from public.payments where invoice_id = v_invoice) <> 1
     or (select sum(amount) from public.payments where invoice_id = v_invoice) is distinct from 40::numeric then
    raise exception 'Identical retry changed the recorded balance';
  end if;

  begin
    perform public.record_invoice_payment_once(
      v_invoice, 41, current_date, 'cash', 'QA reference', '', null, v_key
    );
    raise exception using errcode = 'P9013', message = 'Changed details were accepted';
  exception when raise_exception then
    if sqlerrm <> 'Payment request key already used with different details' then
      raise;
    end if;
  end;

  begin
    perform public.record_invoice_payment_once(
      v_invoice, 40.01, current_date, 'cash', '', '', null, v_other_key
    );
    raise exception 'Overpayment accepted';
  exception when raise_exception then
    if sqlerrm <> 'Payment exceeds the outstanding invoice balance' then raise; end if;
  end;
  if not exists (
    select from public.invoices i where i.id = v_invoice and i.status = 'partially_paid'
      and i.total_amount - (select sum(amount) from public.payments
        where invoice_id = v_invoice and status = 'recorded') = 40
  ) then raise exception 'Rejected overpayment changed the outstanding balance'; end if;

  v_second := public.record_invoice_payment_once(
    v_invoice, 40, current_date, 'cash', 'QA reference', '', null, v_other_key
  );
  if v_second is null or v_second = v_first or public.record_invoice_payment_once(
    v_invoice, 40, current_date, 'cash', 'QA reference', '', null, v_other_key
  ) is distinct from v_second then
    raise exception 'Distinct payment or retry after settlement failed';
  end if;
  if (select count(*) from public.payments where invoice_id = v_invoice) <> 2
     or (select sum(amount) from public.payments where invoice_id = v_invoice) is distinct from 80::numeric
     or not exists (select 1 from public.invoices where id = v_invoice and status = 'paid') then
    raise exception 'Final payment count, total or invoice status was incorrect';
  end if;
end;
$verify$;

rollback;
