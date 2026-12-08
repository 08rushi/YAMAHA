-- Add verified customer request relationships without reclassifying existing appointments.
-- Existing rows retain NULL customer_id and source; only the authenticated RPC links new requests.

alter table public.service_appointments
  add column customer_id uuid references public.user_profiles(id) on delete set null,
  add column source text;

alter table public.service_appointments
  add constraint service_appointments_source_check
    check (source in ('customer_portal', 'walk_in', 'phone', 'website_lead')),
  add constraint service_appointments_service_slot_check
    check (service_slot in (
      '10:00-11:00', '11:00-12:00', '12:00-13:00', '13:00-14:00',
      '14:00-15:00', '15:00-16:00', '16:00-17:00', '17:00-18:00'
    ));

-- The redundant pair key lets the history FK enforce matching customer ownership.
alter table public.service_appointments
  add constraint service_appointments_id_customer_key unique (id, customer_id);

create index service_appointments_customer_date_idx
  on public.service_appointments(customer_id, service_date desc, id desc)
  where customer_id is not null;

alter table public.customer_records
  add column service_appointment_id uuid;

alter table public.customer_records
  add constraint customer_records_appointment_owner_fkey
    foreign key (service_appointment_id, customer_id)
    references public.service_appointments(id, customer_id)
    on delete set null (service_appointment_id)
    deferrable initially deferred;

create unique index customer_records_one_request_per_appointment_idx
  on public.customer_records(service_appointment_id)
  where record_type = 'service_request' and service_appointment_id is not null;

-- Keep appointment access read-only for customers and restrict rows to their auth identity.
-- Grant only the columns needed by the customer status panel. Internal notes remain private.
create policy "Customers read own appointments"
  on public.service_appointments
  for select
  to authenticated
  using ((select auth.uid()) = customer_id);

grant select (id, customer_id, model, service_date, service_slot, status, created_at)
  on table public.service_appointments to authenticated;

-- Preserve the deployed RPC's security posture while recording relational links.
create or replace function public.submit_customer_service_request(
  p_phone text,
  p_model text,
  p_service_date date,
  p_service_slot text,
  p_notes text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_customer_id uuid := auth.uid();
  v_customer_name text;
  v_customer_role text;
  v_customer_active boolean;
  v_clean_phone text := nullif(pg_catalog.btrim(p_phone), '');
  v_clean_model text := nullif(pg_catalog.btrim(p_model), '');
  v_clean_slot text := nullif(pg_catalog.btrim(p_service_slot), '');
  v_clean_notes text := nullif(pg_catalog.btrim(p_notes), '');
  v_appointment_id uuid;
  v_record_id uuid;
  v_summary text;
begin
  if v_customer_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select
    coalesce(nullif(pg_catalog.btrim(up.full_name), ''), nullif(pg_catalog.btrim(up.email), '')),
    up.role,
    up.is_active
  into v_customer_name, v_customer_role, v_customer_active
  from public.user_profiles as up
  where up.id = v_customer_id;

  if not found or v_customer_role is distinct from 'customer' or v_customer_active is distinct from true then
    raise exception 'Active customer account required' using errcode = '42501';
  end if;

  if v_customer_name is null or pg_catalog.char_length(v_customer_name) > 120
     or v_clean_model is null or pg_catalog.char_length(v_clean_model) > 100 then
    raise exception 'A valid customer name and model are required' using errcode = '22023';
  end if;

  if v_clean_phone is null or v_clean_phone !~ '^[6-9][0-9]{9}$' then
    raise exception 'Valid 10-digit Indian mobile number required' using errcode = '22023';
  end if;

  if p_service_date is null
     or p_service_date < (pg_catalog.now() at time zone 'Asia/Kolkata')::date then
    raise exception 'Valid current or future service date required' using errcode = '22023';
  end if;

  -- Customer tier remains six slots; internal staff/owner tiers retain all eight.
  if v_clean_slot is null or v_clean_slot not in (
    '10:00-11:00', '11:00-12:00', '12:00-13:00',
    '14:00-15:00', '15:00-16:00', '16:00-17:00'
  ) then
    raise exception 'Invalid service slot selected' using errcode = '22023';
  end if;

  if pg_catalog.char_length(coalesce(p_notes, '')) > 1000 then
    raise exception 'Notes must be 1000 characters or fewer' using errcode = '22023';
  end if;

  insert into public.service_appointments (
    customer_id, source, customer_name, phone, model, service_date, service_slot, status, notes
  ) values (
    v_customer_id, 'customer_portal', v_customer_name, v_clean_phone, v_clean_model,
    p_service_date, v_clean_slot, 'requested',
    case when v_clean_notes is not null
      then '[Customer Portal Request] ' || v_clean_notes
      else '[Customer Portal Request]'
    end
  ) returning id into v_appointment_id;

  v_summary := 'Requested for '
    || pg_catalog.to_char(p_service_date, 'YYYY-MM-DD')
    || ' (' || v_clean_slot || '). Notes: '
    || coalesce(v_clean_notes, 'Standard maintenance');

  insert into public.customer_records (
    customer_id, service_appointment_id, record_type, title, summary, occurred_at
  ) values (
    v_customer_id, v_appointment_id, 'service_request',
    'Service Request: ' || v_clean_model, v_summary, pg_catalog.now()
  ) returning id into v_record_id;

  return pg_catalog.jsonb_build_object(
    'success', true,
    'appointment_id', v_appointment_id,
    'record_id', v_record_id
  );
end;
$function$;

alter function public.submit_customer_service_request(text, text, date, text, text) owner to postgres;
revoke all on function public.submit_customer_service_request(text, text, date, text, text)
  from public, anon, authenticated, service_role;
grant execute on function public.submit_customer_service_request(text, text, date, text, text)
  to authenticated;
