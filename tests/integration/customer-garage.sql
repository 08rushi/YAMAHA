-- CUST-08 and CUST-11. Disposable PostgreSQL with completion, Garage and notices applied.
begin;
set local lock_timeout='5s';
set local statement_timeout='30s';
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  advisor uuid := gen_random_uuid();
  mechanic uuid := gen_random_uuid();
begin
  if inet_server_addr() is not null and not
    (inet_server_addr() <<= inet '127.0.0.0/8' or inet_server_addr() = inet '::1') then
    raise exception 'Use disposable local PostgreSQL';
  end if;
  insert into auth.users(id,email) select id,id::text||'@example.invalid'
    from unnest(array[a,b,advisor,mechanic]) as ids(id);
  update public.user_profiles set role='service_advisor' where id=advisor;
  update public.user_profiles set role='mechanic' where id=mechanic;
  perform set_config('qa.a',a::text,true);
  perform set_config('qa.b',b::text,true);
  perform set_config('qa.advisor',advisor::text,true);
  perform set_config('qa.mechanic',mechanic::text,true);
  if has_table_privilege('authenticated','public.customer_vehicles','update')
    or has_function_privilege('anon','public.garage_review_queue()','execute')
  then raise exception 'Unexpected Garage grants'; end if;
end $$;

set local role authenticated;
do $$
declare
  a text := current_setting('qa.a');
  b text := current_setting('qa.b');
  advisor text := current_setting('qa.advisor');
  first_id uuid;
  second_id uuid;
  target uuid;
  booking jsonb;
  d date := current_date+2;
begin
  perform set_config('request.jwt.claim.sub',a,true);
  first_id := public.save_garage_vehicle('add',null,null,'MT-15','Blue');
  second_id := public.save_garage_vehicle('add',null,null,'MT-15','Black');
  perform set_config('qa.first_id',first_id::text,true);
  perform set_config('qa.second_id',second_id::text,true);
  begin
    perform public.review_garage_vehicle('approve',first_id,1,true,null,null);
    raise exception 'Customer approved a vehicle';
  exception when insufficient_privilege then null; end;
  begin
    perform public.submit_garage_service_request(first_id,1,'9000000000',d,'10:00-11:00',null,gen_random_uuid());
    raise exception 'Pending vehicle booked';
  exception when sqlstate 'P0810' then null; end;
  perform set_config('request.jwt.claim.sub',advisor,true);
  if (select count(*) from public.garage_review_queue() where customer_id=a::uuid and duplicate)<>2
  then raise exception 'Duplicate warning missing'; end if;
  begin
    perform public.review_garage_vehicle('approve',first_id,1,false,null,null);
    raise exception 'Duplicate not reviewed';
  exception when sqlstate 'P0811' then null; end;
  perform public.review_garage_vehicle('approve',first_id,1,true,null,null);
  perform public.review_garage_vehicle('approve',second_id,1,true,null,null);

  perform set_config('request.jwt.claim.sub',b,true);
  if exists(select id from public.customer_vehicles where id=first_id) then
    raise exception 'Garage leaked across accounts'; end if;
  begin
    perform public.save_garage_vehicle('archive',first_id,2,null,null);
    raise exception 'Cross-account archive succeeded';
  exception when sqlstate 'P0810' then null; end;
  begin
    perform public.submit_garage_service_request(first_id,2,'9000000000',d,'10:00-11:00',null,gen_random_uuid());
    raise exception 'Cross-account booking succeeded';
  exception when sqlstate 'P0810' then null; end;
  target := public.save_garage_vehicle('add',null,null,'MT-15','Commuter');
  perform set_config('qa.target',target::text,true);

  perform set_config('request.jwt.claim.sub',a,true);
  booking := public.submit_garage_service_request(first_id,2,'9000000000',d,'10:00-11:00',null,gen_random_uuid());
  perform set_config('qa.visit',(booking->>'appointment_id'),true);
  perform public.submit_garage_service_request(second_id,2,'9000000000',d,'11:00-12:00',null,gen_random_uuid());
  perform public.submit_customer_service_request('9000000000','MT-15',d,'12:00-13:00',null,gen_random_uuid());
  perform public.save_garage_vehicle('edit',first_id,2,'MT-15','Renamed');
  begin
    perform public.submit_garage_service_request(first_id,2,'9000000000',d,'10:00-11:00',null,gen_random_uuid());
    raise exception 'Stale booking succeeded';
  exception when sqlstate 'P0810' then null; end;
  perform public.save_garage_vehicle('edit',second_id,2,'R15','Black');
  if not exists(select id from public.customer_vehicles where id=second_id and status='pending')
  then raise exception 'Model change retained approval'; end if;
  perform public.save_garage_vehicle('archive',second_id,3,null,null);
  begin
    perform public.submit_garage_service_request(second_id,4,'9000000000',d,'11:00-12:00',null,gen_random_uuid());
    raise exception 'Archived booking succeeded';
  exception when sqlstate 'P0810' then null; end;
  if (select count(id) from public.service_appointments)<>3
    or (select count(id) from public.customer_records where record_type='service_request')<>3
    or not exists(select id from public.service_appointments where vehicle_id=second_id and model='MT-15')
  then raise exception 'Booking count or snapshot mismatch'; end if;
  if jsonb_array_length(public.customer_service_notices()->'events')<>3
  then raise exception 'Expected one service notice per booking'; end if;
end $$;

set local role service_role;
update public.service_appointments set status='confirmed' where customer_id=current_setting('qa.a')::uuid;
update public.service_appointments set status='in_progress' where customer_id=current_setting('qa.a')::uuid;
update public.workshop_job_cards set assigned_mechanic=current_setting('qa.mechanic')::uuid
 where appointment_id in (select id from public.service_appointments where customer_id=current_setting('qa.a')::uuid);
update public.workshop_job_cards set status='completed', completed_at=clock_timestamp()
 where assigned_mechanic=current_setting('qa.mechanic')::uuid;
set constraints all immediate;

set local role authenticated;
do $$
declare
  source_vehicle uuid := current_setting('qa.first_id')::uuid;
  target uuid := current_setting('qa.target')::uuid;
  visit uuid := current_setting('qa.visit')::uuid;
begin
  perform set_config('request.jwt.claim.sub',current_setting('qa.advisor'),true);
  begin
    perform public.review_garage_vehicle('transfer',target,1,false,source_vehicle,2);
    raise exception 'Stale source accepted';
  exception when sqlstate 'P0810' then null; end;
  perform public.review_garage_vehicle('transfer',target,1,false,source_vehicle,3);
  perform set_config('request.jwt.claim.sub',current_setting('qa.b'),true);
  if public.customer_service_notices()->'events'<>'[]'::jsonb then raise exception 'Transfer exposed prior service notices'; end if;
  if exists(select id from public.service_appointments where id=visit)
    or exists(select id from public.customer_records where service_appointment_id=visit)
  then raise exception 'Transfer exposed prior customer history'; end if;
  perform public.submit_garage_service_request(target,2,'9000000000',current_date+3,'10:00-11:00',null,gen_random_uuid());
  perform set_config('request.jwt.claim.sub',current_setting('qa.a'),true);
  if (select count(*) from jsonb_array_elements(public.customer_service_notices()->'events') e where e->>'kind'='completed')<>3
    or (select count(*) from jsonb_array_elements(public.customer_service_notices()->'events') e where e->>'kind'='in_progress')<>3
  then raise exception 'Missing or duplicate workshop notices'; end if;
  if not exists(select id from public.customer_vehicles where id=source_vehicle and status='archived')
    or exists(select id from public.service_appointments where vehicle_id=target)
    or (select count(*) from public.customer_records where record_type='service_history')<>3
    or (select count(*) from public.customer_records r join public.service_appointments s
          on s.id=r.service_appointment_id where record_type='service_history' and s.vehicle_id=source_vehicle and s.id=visit)<>1
    or (select count(id) from public.service_appointments where vehicle_id is null)<>1
  then raise exception 'Vehicle-specific or manual history changed'; end if;
end $$;
reset role;
update public.user_profiles set is_active=false where id=current_setting('qa.a')::uuid;
set local role authenticated;
do $$
begin
  if exists(select id from public.customer_vehicles) then raise exception 'Inactive read allowed'; end if;
  begin
    perform public.save_garage_vehicle('add',null,null,'MT-15','Inactive');
    raise exception 'Inactive save allowed';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;
