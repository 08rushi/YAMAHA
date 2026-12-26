begin;
set local lock_timeout='5s';

-- A timestamp records the beginning of each uninterrupted consent period.
create table public.notice_options (
 customer_id uuid primary key references public.user_profiles on delete cascade,
 bookings timestamptz, reminders timestamptz, sales timestamptz
);
create table public.sales_followups (
 id uuid primary key default gen_random_uuid(),
 lead_id uuid not null references public.sales_leads(id) on delete cascade,
 customer_id uuid not null references public.user_profiles(id) on delete cascade,
 advisor uuid not null references public.user_profiles(id) on delete cascade,
 due_at timestamptz not null,
 topic text not null check(topic in ('enquiry','visit','ride')),
 cancelled boolean not null default false
);
create index followup_due on public.sales_followups(customer_id,due_at) where not cancelled;
create index followup_lead on public.sales_followups(lead_id) where not cancelled;

create table public.notice_mail (
 id uuid primary key default gen_random_uuid(),
 event_key text unique not null,
 customer_id uuid not null references public.user_profiles on delete cascade,
 category text not null,
 state text not null default 'pending' check(state in ('pending','sending','accepted','failed','suppressed')),
 attempts int not null default 0,
 available timestamptz not null default now(),
 lease uuid
);
create index notice_pending on public.notice_mail(available) where state in ('pending','sending');
alter table public.notice_options enable row level security;
alter table public.sales_followups enable row level security;
alter table public.notice_mail enable row level security;
revoke all on public.notice_options,public.sales_followups,public.notice_mail from public,anon,authenticated,service_role;

create function public.save_notice_options(p_bookings boolean,p_reminders boolean,p_sales boolean)
returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();
begin
 if not exists(select from public.user_profiles where id=me and role='customer' and is_active)
 then raise insufficient_privilege; end if;
 insert into public.notice_options as o values(me,case when p_bookings then now() end,
   case when p_reminders then now() end,case when p_sales then now() end)
 on conflict(customer_id) do update set
 bookings=case when p_bookings then coalesce(o.bookings,now()) end,
 reminders=case when p_reminders then coalesce(o.reminders,now()) end,
 sales=case when p_sales then coalesce(o.sales,now()) end;
end $$;

create view public.active_followups as
 select f.* from public.sales_followups f
 join public.sales_leads l on l.id=f.lead_id and l.customer_id=f.customer_id and l.assigned_to=f.advisor
 join public.user_profiles u on u.id=f.advisor and u.is_active and u.role='sales_consultant'
 where not f.cancelled and l.customer_link_provenance='authenticated_submission'
 and l.status in ('new','contacted','qualified');
revoke all on public.active_followups from public,anon,authenticated,service_role;

-- Permanently retire pending work if the assignment or link changes.
create function public.retire_followups() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if (old.assigned_to,old.customer_id) is distinct from (new.assigned_to,new.customer_id)
   or new.status not in ('new','contacted','qualified') then
  update public.sales_followups set cancelled=true where lead_id=new.id and due_at>now() and not cancelled;
 end if;
 return new;
end $$;
revoke all on function public.retire_followups() from public,anon,authenticated,service_role;
create trigger retire_followups after update of assigned_to,customer_id,status on public.sales_leads
 for each row execute function public.retire_followups();

create function public.advisor_followups(p_lead uuid,p_time timestamp default null,p_topic text default null,p_cancel uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); customer uuid; due timestamptz:=p_time at time zone 'Asia/Kolkata';
begin
 select l.customer_id into customer from public.sales_leads l
 join public.user_profiles u on u.id=l.customer_id and u.role='customer' and u.is_active
 join public.user_profiles a on a.id=l.assigned_to and a.role='sales_consultant' and a.is_active
 where l.id=p_lead and l.assigned_to=me and l.customer_link_provenance='authenticated_submission'
 and l.status in ('new','contacted','qualified') for update of l;
 if customer is null then raise insufficient_privilege; end if;
 if p_cancel is not null then
  update public.sales_followups set cancelled=true where id=p_cancel and lead_id=p_lead and advisor=me
    and not cancelled and due_at>clock_timestamp();
  if not found then raise invalid_parameter_value; end if;
 elsif p_time is not null or p_topic is not null then
  if due is null or due<=clock_timestamp() or due>now()+interval '365 days' or p_topic is null
    or exists(select from public.sales_followups where lead_id=p_lead and not cancelled and due_at>now())
    then raise invalid_parameter_value; end if;
  insert into public.sales_followups(lead_id,customer_id,advisor,due_at,topic) values(p_lead,customer,me,due,p_topic);
 end if;
 return coalesce((select jsonb_agg(jsonb_build_object('id',id,'due',due_at,'topic',topic,'pending',due_at>now()) order by due_at desc)
 from public.active_followups where lead_id=p_lead and due_at>now()-interval '90 days'),'[]');
end $$;

create function public.notice_inbox() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare me uuid:=auth.uid();
begin
 return public.customer_service_notices() || jsonb_build_object(
 'options', (select jsonb_build_object('bookings',bookings is not null,'reminders',reminders is not null,'sales',sales is not null)
 from public.notice_options where customer_id=me),
 'followups',coalesce((select jsonb_agg(jsonb_build_object('due',due_at,'topic',topic) order by due_at desc)
 from public.active_followups where customer_id=me and due_at between now()-interval '90 days' and now()),'[]'));
end $$;
revoke all on function public.notice_inbox(),public.save_notice_options(boolean,boolean,boolean),
 public.advisor_followups(uuid,timestamp,text,uuid) from public,anon,service_role;
grant execute on function public.notice_inbox(),public.save_notice_options(boolean,boolean,boolean),
 public.advisor_followups(uuid,timestamp,text,uuid) to authenticated;

-- Resolve eligibility at dispatch. No address, notes or message bodies stored in the queue.
create view public.eligible_notice_mail as
with visits as (
 select a.customer_id,e.id,e.event_kind,e.occurred_at,a.status,a.service_date,a.service_slot,o.bookings,o.reminders
 from public.service_appointments a join public.notice_options o on o.customer_id=a.customer_id
 join lateral (select * from public.service_notice_events n where n.appointment_id=a.id
   order by n.id desc limit 1) e on e.customer_id=a.customer_id
 where e.service_date=a.service_date and e.service_slot=a.service_slot
), candidates as (
 select 'booking:'||id as event_key,customer_id,'booking' as category,event_kind as topic,service_date,service_slot
 from visits where occurred_at>=bookings and occurred_at>now()-interval '24 hours'
 union all
 select 'reminder:'||coalesce(id::text,'legacy-'||appointment_id),customer_id,'reminder','confirmed',service_date,service_slot
 from (
   select a.id as appointment_id,a.customer_id,a.service_date,a.service_slot,
     (select max(n.id) from public.service_notice_events n where n.appointment_id=a.id) id
   from public.service_appointments a join public.notice_options o on o.customer_id=a.customer_id
   where o.reminders is not null and a.status='confirmed'
     and public.service_reminder_due(a.service_date,a.service_slot,now())
 ) due
 union all
 select 'sales:'||f.id,f.customer_id,'sales',f.topic,null,null from public.active_followups f
 join public.notice_options o on o.customer_id=f.customer_id
 where f.due_at>=o.sales and f.due_at between now()-interval '24 hours' and now()
)
select c.*,u.email from candidates c join public.user_profiles p on p.id=c.customer_id and p.is_active and p.role='customer'
 join auth.users u on u.id=p.id where u.email is not null and u.email_confirmed_at is not null;
revoke all on public.eligible_notice_mail from public,anon,authenticated,service_role;

create function public.claim_notice_mail() returns jsonb language plpgsql security definer set search_path='' as $$
declare job public.notice_mail; payload jsonb;
begin
 insert into public.notice_mail(event_key,customer_id,category)
 select event_key,customer_id,category from public.eligible_notice_mail order by event_key on conflict do nothing;
 loop
  select * into job from public.notice_mail where state in ('pending','sending') and available<=now()
   order by available,id limit 1 for update skip locked;
  if not found then return null; end if;
  select jsonb_build_object('email',email,'category',category,'topic',topic,'date',service_date,'slot',service_slot)
   into payload from public.eligible_notice_mail where event_key=job.event_key and customer_id=job.customer_id;
  if payload is null or job.attempts>=4 then
   update public.notice_mail set state=case when payload is null then 'suppressed' else 'failed' end,lease=null where id=job.id;
  else
   update public.notice_mail set state='sending',lease=gen_random_uuid(),attempts=attempts+1,
    available=now()+interval '5 minutes' where id=job.id returning * into job;
   return payload||jsonb_build_object('id',job.id,'lease',job.lease);
  end if;
 end loop;
end $$;

create function public.finish_notice_mail(p_id uuid,p_lease uuid,p_result text) returns void
 language plpgsql security definer set search_path='' as $$
begin
 if p_result is null or p_result not in ('accepted','retry','failed') then raise invalid_parameter_value; end if;
 update public.notice_mail set lease=null,
   state=case when p_result='accepted' then 'accepted' when attempts>=4 or p_result='failed' then 'failed' else 'pending' end,
   available=now()+interval '5 minutes'*attempts
 where id=p_id and lease=p_lease and state='sending' and available>now();
 if not found then raise invalid_parameter_value; end if;
end $$;
revoke all on function public.claim_notice_mail(),public.finish_notice_mail(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.claim_notice_mail(),public.finish_notice_mail(uuid,uuid,text) to service_role;

create function public.notice_delivery_summary() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not exists(select from public.user_profiles where id=auth.uid() and role='owner' and is_active)
 then raise insufficient_privilege; end if;
 return coalesce((select jsonb_agg(t) from (select category,state,count(*) as total from public.notice_mail
 group by category,state order by category,state) t),'[]');
end $$;
revoke all on function public.notice_delivery_summary() from public,anon,service_role;
grant execute on function public.notice_delivery_summary() to authenticated;
commit;
