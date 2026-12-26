begin;
do $$
declare
 c uuid:=gen_random_uuid(); staff uuid:=gen_random_uuid(); other_id uuid:=gen_random_uuid();
 l uuid:=gen_random_uuid(); v uuid:=gen_random_uuid(); schedule jsonb; job jsonb;
 next_time timestamp:=(now() at time zone 'Asia/Kolkata')+interval '1 hour';
 today date:=(now() at time zone 'Asia/Kolkata')::date;
begin
 if inet_server_addr() is distinct from inet '127.0.0.1' or exists(select from auth.users) then raise exception 'Isolated fixture required'; end if;
 if has_function_privilege('authenticated','public.claim_notice_mail()','execute') or
 has_function_privilege('anon','public.notice_inbox()','execute') or has_table_privilege('authenticated','public.notice_mail','select')
 then raise exception 'Unexpected privileges'; end if;
 insert into auth.users(id,email) select id,id::text||'@example.invalid' from unnest(array[c,staff,other_id]) ids(id);
 update public.user_profiles set role='sales_consultant' where id in(staff,other_id);
 insert into public.sales_leads(id,customer_name,phone,interest,assigned_to,customer_id,customer_link_provenance)
 values(l,'Test','9000000001','Fixture',staff,c,'authenticated_submission');
 perform set_config('request.jwt.claim.sub',other_id::text,true);
 begin
  perform public.advisor_followups(l,next_time,'ride');
  raise exception 'wrong advisor';
 exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claim.sub',staff::text,true);
 schedule:=public.advisor_followups(l,next_time,'visit');
 perform public.advisor_followups(l,null,null,(schedule#>>'{0,id}')::uuid);
 perform public.advisor_followups(l,next_time,'ride');
 update public.sales_leads set assigned_to=other_id where id=l;
 if exists(select from public.sales_followups where not cancelled) then raise exception 'reassignment'; end if;
 perform set_config('request.jwt.claim.sub',other_id::text,true);
 perform public.advisor_followups(l,next_time,'ride');
 perform set_config('request.jwt.claim.sub',c::text,true);
 if public.notice_inbox()->'followups'<>'[]'::jsonb then raise exception 'early visibility'; end if;
 update public.sales_followups set due_at=now() where not cancelled;
 if public.notice_inbox()#>>'{followups,0,topic}' is distinct from 'ride' then raise exception 'missing followup'; end if;
 if public.claim_notice_mail() is not null then raise exception 'no consent'; end if;
 perform public.save_notice_options(true,true,true);
 if public.claim_notice_mail() is not null then raise exception 'unverified email'; end if;
 update auth.users set email_confirmed_at=now() where id=c;
 job:=public.claim_notice_mail();
 if job->>'category' is distinct from 'sales' or public.claim_notice_mail() is not null then raise exception 'lease'; end if;
 begin
  perform public.finish_notice_mail((job->>'id')::uuid,gen_random_uuid(),'accepted');
  raise exception 'bad lease';
 exception when invalid_parameter_value then null; end;
 perform public.finish_notice_mail((job->>'id')::uuid,(job->>'lease')::uuid,'retry');
 update public.notice_mail set available=now();
 perform public.save_notice_options(true,true,false);
 job:=public.claim_notice_mail();
 if job is not null then raise exception 'revoked job claimed'; end if;
 if not exists(select from public.notice_mail where state='suppressed') then raise exception 'missing suppression'; end if;
 insert into public.service_appointments(id,customer_id,customer_name,phone,model,service_date,service_slot,status)
 values(v,c,'Test','9000000001','Fixture',today+case when next_time-interval '1 hour'>=today+time '09:00' then 1 else 0 end,
 '10:00-11:00','confirmed');
 if (select count(*) from public.eligible_notice_mail)<>2 then raise exception 'booking and reminder expected'; end if;
 update public.service_appointments set status='cancelled' where id=v;
 job:=public.claim_notice_mail();
 if job->>'topic' is distinct from 'cancelled' then raise exception 'stale notice'; end if;
 perform public.finish_notice_mail((job->>'id')::uuid,(job->>'lease')::uuid,'accepted');
 if public.claim_notice_mail() is not null then raise exception 'duplicate send'; end if;
 update public.service_appointments set status='requested' where id=v;
 for i in 1..4 loop
  job:=public.claim_notice_mail();
  if job is null then raise exception 'missing retry'; end if;
  perform public.finish_notice_mail((job->>'id')::uuid,(job->>'lease')::uuid,'retry');
  if public.claim_notice_mail() is not null then raise exception 'backoff'; end if;
  update public.notice_mail set available=now() where state='pending';
 end loop;
 if not exists(select from public.notice_mail where state='failed' and attempts=4) then raise exception 'retry limit'; end if;
end $$;
rollback;
