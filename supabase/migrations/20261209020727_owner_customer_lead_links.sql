-- Link only enquiries submitted by a verified, active customer session.
-- Existing and anonymous leads remain unlinked; contact fields are not identity proof.
alter table public.sales_leads
  add column customer_id uuid references public.user_profiles(id) on delete set null,
  add column customer_link_provenance text,
  add constraint sales_leads_customer_link_provenance_check
    check (customer_link_provenance is null or customer_link_provenance = 'authenticated_submission'),
  add constraint sales_leads_customer_link_requires_provenance_check
    check (customer_id is null or customer_link_provenance is not distinct from 'authenticated_submission');

create index sales_leads_verified_customer_created_idx
  on public.sales_leads(customer_id, created_at desc, id desc)
  where customer_id is not null and customer_link_provenance = 'authenticated_submission';

-- Preserve the existing 12-field, 26-row read contract and add verified leads.
create or replace function public.owner_customer_activity(
  p_customer_id uuid,
  p_before_at timestamptz default null,
  p_before_kind text default null,
  p_before_id uuid default null
)
returns table (
  event_id uuid,
  event_kind text,
  event_at timestamptz,
  provenance text,
  record_type text,
  title text,
  appointment_id uuid,
  model text,
  service_date date,
  service_slot text,
  status text,
  source text
)
language sql stable security invoker set search_path = ''
as $function$
  with events as (
    select r.id as event_id, 'record'::text as event_kind,
      coalesce(r.occurred_at, r.created_at) as event_at,
      case when a.id is null then 'unlinked_record'
           when r.record_type = 'service_request' then 'linked_request'
           else 'linked_record' end::text as provenance,
      r.record_type, r.title, a.id as appointment_id,
      a.model, a.service_date, a.service_slot, a.status, a.source
    from public.customer_records r
    left join public.service_appointments a
      on a.id = r.service_appointment_id and a.customer_id = r.customer_id
    where r.customer_id = p_customer_id

    union all

    select a.id, 'appointment'::text, a.created_at, 'linked_appointment'::text,
      null::text, null::text, a.id, a.model, a.service_date,
      a.service_slot, a.status, a.source
    from public.service_appointments a
    where a.customer_id = p_customer_id
      and not exists (
        select 1 from public.customer_records r
        where r.customer_id = a.customer_id
          and r.service_appointment_id = a.id
          and r.record_type = 'service_request'
      )

    union all

    select l.id, 'lead'::text, l.created_at, l.customer_link_provenance,
      null::text, l.interest, null::uuid, null::text, null::date, null::text,
      l.status,
      case when l.source = 'website_request_form' then l.source else null::text end
    from public.sales_leads l
    where l.customer_id = p_customer_id
      and l.customer_link_provenance = 'authenticated_submission'
  )
  select e.event_id, e.event_kind, e.event_at, e.provenance, e.record_type, e.title,
    e.appointment_id, e.model, e.service_date, e.service_slot, e.status, e.source
  from events e
  where p_before_at is null
    or (e.event_at, e.event_kind, e.event_id) < (p_before_at, p_before_kind, p_before_id)
  order by e.event_at desc, e.event_kind desc, e.event_id desc
  limit 26;
$function$;

revoke execute on function public.owner_customer_activity(uuid, timestamptz, text, uuid)
  from public, anon, authenticated;
grant execute on function public.owner_customer_activity(uuid, timestamptz, text, uuid)
  to service_role;
