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

set local role service_role;

do $verify$
declare
  v_invoice uuid;
  v_first uuid;
  v_second uuid;
  v_key uuid := gen_random_uuid();
  v_other_key uuid := gen_random_uuid();
begin
  v_invoice := public.create_invoice_with_item(
    'QA-' || gen_random_uuid(), 'Synthetic retry fixture', '', null, 'service',
    current_date, null, 'Synthetic line', 1, 80, 0, '', null
  );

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
