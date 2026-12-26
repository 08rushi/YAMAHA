begin;
do $$
declare owner_id uuid:=gen_random_uuid(); other_id uuid:=gen_random_uuid(); r jsonb;
begin
  if inet_server_addr() is distinct from inet '127.0.0.1' or exists(select from auth.users) then raise exception 'Isolated fixture required'; end if;
  insert into auth.users(id,email) values(owner_id,'owner@example.invalid'),(other_id,'other@example.invalid');
  update public.user_profiles set role='owner' where id=owner_id;
  perform set_config('request.jwt.claim.sub',other_id::text,true);
  begin
    perform public.owner_operating_report(current_date,current_date);
    raise exception 'customer opened owner analytics';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub',owner_id::text,true);
  begin
    perform public.owner_operating_report('2026-01-01','2027-01-02');
    raise exception 'unbounded report';
  exception when invalid_parameter_value then null; end;
  insert into sales_leads(customer_name,phone,interest,status,assigned_to,created_at)
    select 'Private fixture','9000000001','Workshop',case when n=1 then 'converted' else 'new' end,owner_id,
      timestamptz '2026-12-01 00:00:00+05:30' from generate_series(1,1003) n;
  insert into sales_leads(customer_name,phone,interest,created_at) values
    ('Before','9000000001','Bike','2026-11-30 23:59:59+05:30'),('After','9000000001','Bike','2026-12-02 00:00:00+05:30');
  insert into spare_parts(part_code,name,stock_quantity,reorder_level) values('TEST','Filter',2,2);
  r:=public.owner_operating_report('2026-12-01','2026-12-01');
  if r#>>'{current,leads}' is distinct from '1003' or r#>>'{current,converted}' is distinct from '1'
    or r#>>'{prior,leads}' is distinct from '1' or r#>>'{team,0,amounts,leads}' is distinct from '1003'
    or r#>>'{inventory,low}' is distinct from '1' or jsonb_array_length(r->'days')<>1
    or r::text like '%Private fixture%' or r::text like '%9000000001%' then raise exception 'Report mismatch %',r; end if;
  if has_function_privilege('anon','public.owner_operating_report(date,date,integer)','execute') then raise exception 'Anonymous access'; end if;
  update public.user_profiles set is_active=false where id=owner_id;
  begin
    perform public.owner_operating_report(current_date,current_date);
    raise exception 'inactive owner opened report';
  exception when insufficient_privilege then null; end;
end $$;
rollback;
