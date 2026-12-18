-- Disposable PostgreSQL only. All fixtures roll back.
begin;
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  actor uuid := gen_random_uuid();
  visit uuid := gen_random_uuid();
begin
  if inet_server_addr() is not null and not (inet_server_addr() <<= inet '127.0.0.0/8' or inet_server_addr()=inet '::1')
    then raise exception 'Local database required'; end if;
  insert into auth.users(id,email) select id,id::text||'@example.invalid' from unnest(array[a,b,actor]) ids(id);
  update public.user_profiles set role='accounting_manager' where id=actor;
  insert into public.service_appointments(id,customer_id,customer_name,phone,model,service_date,service_slot,status)
    values(visit,a,'Local fixture','9000000000','Fixture',current_date,'10:00-11:00','completed');
  perform set_config('qa.a',a::text,true),set_config('qa.b',b::text,true),
    set_config('qa.actor',actor::text,true),set_config('qa.visit',visit::text,true);
  if has_function_privilege('anon','public.customer_released_invoices()','execute')
    or has_table_privilege('authenticated','public.invoices','select')
    or has_function_privilege('authenticated','public.review_invoice(uuid,integer,text,uuid,uuid,uuid,text)','execute')
    or has_function_privilege('service_role','public.create_invoice_with_item(text,text,text,uuid,text,date,date,text,numeric,numeric,numeric,text,uuid)','execute')
    then raise exception 'Unexpected grants'; end if;
  perform public.create_invoice_with_item('INV2090-000007','Historical','',a,'parts','2091-03-31',null,'Line',1,5,0,'',actor);
end $$;
set local role service_role;
do $$
declare
  a uuid := current_setting('qa.a');
  b uuid := current_setting('qa.b');
  actor uuid := current_setting('qa.actor');
  visit uuid := current_setting('qa.visit');
  k uuid := gen_random_uuid();
  bill uuid;
  other_bill uuid;
begin
  bill := public.issue_numbered_invoice(k,'Private','','service','2091-03-31',null,'Line',2,32,25,'Private',actor);
  if bill is distinct from public.issue_numbered_invoice(k,'Private','','service','2091-03-31',null,'Line',2,32,25,'Private',actor)
    then raise exception 'Retry duplicated'; end if;
  begin
    perform public.issue_numbered_invoice(k,'Changed','','service','2091-03-31',null,'Line',2,32,25,'Private',actor);
    raise exception 'Changed retry accepted';
  exception when sqlstate 'P1010' then null; end;
  other_bill := public.issue_numbered_invoice(gen_random_uuid(),'Private','','parts','2091-04-01',null,'Line',1,1,0,'',actor);
  if not exists(select 1 from public.invoices where id=bill and invoice_number='INV2090-000008' and total_amount=80)
     or not exists(select 1 from public.invoices where id=other_bill and invoice_number='INV2091-000001')
    then raise exception 'Wrong financial year or totals'; end if;
  begin
    perform public.review_invoice(bill,0,'verify',actor,b,visit,'Fixture');
    raise exception 'Cross-customer visit accepted';
  exception when sqlstate 'P1011' then null; end;
  perform public.review_invoice(bill,0,'verify',actor,a,visit,'Fixture');
  begin
    perform public.review_invoice(bill,0,'release',actor,null,null,null);
    raise exception 'Stale release accepted';
  exception when sqlstate 'P1011' then null; end;
  perform set_config('qa.bill',bill::text,true);
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub',current_setting('qa.a'),true);
do $$ begin
  if exists(select from public.customer_released_invoices()) then raise exception 'Private invoice visible'; end if;
end $$;
set local role service_role;
select public.review_invoice(current_setting('qa.bill')::uuid,1,'release',current_setting('qa.actor')::uuid,null,null,null);
set local role authenticated;
do $$ begin
  if (select count(*) from public.customer_released_invoices() where total_amount=80)<>1 then raise exception 'Missing release'; end if;
  perform set_config('request.jwt.claim.sub',current_setting('qa.b'),true);
  if exists(select from public.customer_released_invoices()) then raise exception 'Wrong account'; end if;
end $$;
reset role;
do $$
declare
  actor uuid := current_setting('qa.actor');
  bill uuid := current_setting('qa.bill');
  a uuid := current_setting('qa.a');
  s text;
begin
  perform set_config('request.jwt.claim.sub',a::text,true);
  update public.user_profiles set is_active=false where id=a;
  if exists(select from public.customer_released_invoices()) then raise exception 'Inactive access'; end if;
  update public.user_profiles set is_active=true where id=a;
  foreach s in array array['partially_paid','overdue','paid'] loop
    update public.invoices set status=s where id=bill;
    if not exists(select from public.customer_released_invoices() where status=s) then raise exception 'Missing %',s; end if;
  end loop;
  perform public.review_invoice(bill,2,'withdraw',actor,null,null,null);
  if exists(select from public.customer_released_invoices()) then raise exception 'Withdrawal failed'; end if;
  perform public.review_invoice(bill,3,'verify',actor,a,current_setting('qa.visit')::uuid,'Repeat');
  perform public.review_invoice(bill,4,'release',actor,null,null,null);
  update public.invoices set status='cancelled' where id=bill;
  update public.invoices set status='issued' where id=bill;
  if exists(select from public.customer_released_invoices()) then raise exception 'Cancellation did not revoke'; end if;
  perform public.review_invoice(bill,6,'verify',actor,a,current_setting('qa.visit')::uuid,'Recheck');
  update public.invoices set issue_date=issue_date+1 where id=bill;
  begin
    perform public.review_invoice(bill,7,'release',actor,null,null,null);
    raise exception 'Changed invoice accepted an old verification';
  exception when sqlstate 'P1011' then null; end;
  if exists(select from public.invoices where id=bill and verified_account is not null)
    then raise exception 'Changed invoice retained verification'; end if;
end $$;
rollback;
