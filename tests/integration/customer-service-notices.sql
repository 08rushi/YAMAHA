-- Disposable local PostgreSQL, synthetic identities only.
begin;
set local statement_timeout='30s';
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  visit uuid := gen_random_uuid();
  local_now timestamp := statement_timestamp() at time zone 'Asia/Kolkata';
  d date := local_now::date + case when local_now::time >= time '09:00' then 1 else 0 end;
begin
  if inet_server_addr() is not null and not (inet_server_addr() <<= inet '127.0.0.0/8' or inet_server_addr()=inet '::1')
  then raise exception 'Loopback required'; end if;
  if has_function_privilege('anon','public.customer_service_notices()','execute')
    or has_function_privilege('anon','public.set_service_reminders(boolean)','execute')
    or has_table_privilege('authenticated','public.service_notice_events','select')
    or has_table_privilege('authenticated','public.service_reminder_preferences','update')
  then raise exception 'Unexpected access'; end if;
  if public.service_reminder_due('2027-01-01','10:00-11:00','2026-12-31 03:29:59Z')
    or not public.service_reminder_due('2027-01-01','10:00-11:00','2026-12-31 03:30:00Z')
    or not public.service_reminder_due('2027-01-01','10:00-11:00','2027-01-01 04:29:59Z')
    or public.service_reminder_due('2027-01-01','10:00-11:00','2027-01-01 04:30:00Z')
  then raise exception 'IST boundary mismatch'; end if;
  insert into auth.users(id,email) select id,id::text||'@example.invalid' from unnest(array[a,b]) ids(id);
  perform set_config('qa.a',a::text,true),set_config('qa.b',b::text,true),set_config('qa.visit',visit::text,true);
  insert into public.service_appointments(id,customer_id,customer_name,phone,model,service_date,service_slot,status)
    values(visit,a,'Private','9000000000','Fixture',d,'10:00-11:00','requested'),
          (gen_random_uuid(),null,'Private','9000000000','Fixture',d,'11:00-12:00','requested');
  begin
    update public.service_appointments set status='cancelled' where id=visit;
    raise exception 'rollback' using errcode='P1111';
  exception when sqlstate 'P1111' then null; end;
  update public.service_appointments set status='confirmed' where id=visit;
  update public.service_appointments set status='confirmed',notes='Private staff notes' where id=visit;
  if (select count(*) from public.service_notice_events)<>2 then raise exception 'Unexpected event count'; end if;
end $$;
set local role authenticated;
do $$
declare feed jsonb;
begin
  perform set_config('request.jwt.claim.sub',current_setting('qa.a'),true);
  feed := public.customer_service_notices();
  if feed->>'enabled'<>'false' or feed->'reminders'<>'[]'::jsonb
    or feed#>>'{events,0,kind}'<>'confirmed' or feed#>>'{events,1,kind}'<>'requested'
    or feed::text like '%Private%' then raise exception 'Bad defaults or unsafe response'; end if;
  perform public.set_service_reminders(true);
  perform public.set_service_reminders(true);
  if jsonb_array_length(public.customer_service_notices()->'reminders')<>1 then raise exception 'Reminder missing'; end if;
  perform set_config('request.jwt.claim.sub',current_setting('qa.b'),true);
  if public.customer_service_notices()<>'{"enabled":false,"events":[],"reminders":[]}'::jsonb
    then raise exception 'Wrong customer'; end if;
  perform set_config('request.jwt.claim.sub',current_setting('qa.a'),true);
end $$;
reset role;
do $$
declare
  visit uuid := current_setting('qa.visit');
  feed jsonb;
begin
  update public.service_appointments set service_date=service_date+5 where id=visit;
  if public.customer_service_notices()->'reminders'<>'[]'::jsonb then raise exception 'Stale reminder'; end if;
  update public.service_appointments set service_date=service_date-5 where id=visit;
  feed := public.customer_service_notices();
  if jsonb_array_length(feed->'events')<>4 or feed#>>'{events,0,kind}'<>'rescheduled'
    or jsonb_array_length(feed->'reminders')<>1 then raise exception 'Reschedule lost'; end if;
  perform public.set_service_reminders(false);
  if public.customer_service_notices()->'reminders'<>'[]'::jsonb then raise exception 'Opt-out failed'; end if;
  perform public.set_service_reminders(true);
  update public.service_appointments set status='cancelled' where id=visit;
  feed := public.customer_service_notices();
  if feed->'reminders'<>'[]'::jsonb or feed#>>'{events,0,kind}'<>'cancelled' then raise exception 'Cancellation failed'; end if;
  update public.service_notice_events set occurred_at=statement_timestamp()-interval '90 days' where event_kind='requested';
  if jsonb_array_length(public.customer_service_notices()->'events')<>5 then raise exception 'Cutoff excluded'; end if;
  update public.service_notice_events set occurred_at=statement_timestamp()-interval '90 days 1 second' where event_kind='requested';
  if jsonb_array_length(public.customer_service_notices()->'events')<>4 then raise exception 'Old notice visible'; end if;
  update public.user_profiles set is_active=false where id=current_setting('qa.a')::uuid;
  begin
    perform public.customer_service_notices();
    raise exception 'Inactive read allowed';
  exception when insufficient_privilege then null; end;
  begin
    perform public.set_service_reminders(true);
    raise exception 'Inactive update allowed';
  exception when insufficient_privilege then null; end;
end $$;
rollback;
