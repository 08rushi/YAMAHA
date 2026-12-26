-- Apply with the keyed clients. Only the two new signatures are callable by customers.
begin;
create table public.booking_receipts (
  customer_id uuid not null references public.user_profiles(id) on delete cascade,
  request_key uuid not null,
  payload_hash bytea not null,
  receipt jsonb,
  primary key (customer_id, request_key)
);
alter table public.booking_receipts enable row level security;
revoke all on public.booking_receipts from public, anon, authenticated, service_role;

-- The existing functions still own validation, vehicle locking and paired inserts.
revoke execute on function public.submit_customer_service_request(text,text,date,text,text),
  public.submit_garage_service_request(uuid,integer,text,date,text,text)
  from public, anon, authenticated, service_role;

create function public.book_service_once(
  request_id uuid, phone text, model text, visit date, slot text, notes text,
  vehicle uuid, revision integer, garage boolean
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  fingerprint bytea;
  prior public.booking_receipts%rowtype;
  result jsonb;
begin
  perform 1 from public.user_profiles p
    where p.id=actor and p.role='customer' and p.is_active for share;
  if not found then raise exception 'Active customer required' using errcode='42501'; end if;
  if request_id is null then raise exception 'Request key required' using errcode='22023'; end if;

  fingerprint := sha256(convert_to(jsonb_build_array(garage,vehicle,revision,phone,model,visit,slot,notes)::text,'UTF8'));
  -- ON CONFLICT waits for a competing submission. A failed transaction leaves no claim.
  insert into public.booking_receipts(customer_id,request_key,payload_hash)
    values(actor,request_id,fingerprint) on conflict do nothing;
  if not found then
    select * into strict prior from public.booking_receipts
      where customer_id=actor and request_key=request_id;
    if prior.payload_hash <> fingerprint then
      raise exception 'Request details changed' using errcode='P0811';
    end if;
    return prior.receipt;
  end if;

  if garage then
    result := public.submit_garage_service_request(vehicle,revision,phone,visit,slot,notes);
  else
    result := public.submit_customer_service_request(phone,model,visit,slot,notes);
  end if;
  if result->>'success' is distinct from 'true' or result->>'appointment_id' is null
      or result->>'record_id' is null then raise exception 'Incomplete booking receipt'; end if;
  update public.booking_receipts set receipt=result where customer_id=actor and request_key=request_id;
  return result;
end $$;
revoke all on function public.book_service_once(uuid,text,text,date,text,text,uuid,integer,boolean)
  from public, anon, authenticated, service_role;

create function public.submit_customer_service_request(
  p_phone text,p_model text,p_service_date date,p_service_slot text,p_notes text,p_request_key uuid
) returns jsonb language sql security definer set search_path = '' as $$
  select public.book_service_once(p_request_key,p_phone,p_model,p_service_date,p_service_slot,p_notes,null,null,false)
$$;
create function public.submit_garage_service_request(
  p_vehicle_id uuid,p_revision integer,p_phone text,p_service_date date,p_service_slot text,p_notes text,p_request_key uuid
) returns jsonb language sql security definer set search_path = '' as $$
  select public.book_service_once(p_request_key,p_phone,null,p_service_date,p_service_slot,p_notes,p_vehicle_id,p_revision,true)
$$;
revoke all on function public.submit_customer_service_request(text,text,date,text,text,uuid),
  public.submit_garage_service_request(uuid,integer,text,date,text,text,uuid)
  from public,anon,authenticated,service_role;
grant execute on function public.submit_customer_service_request(text,text,date,text,text,uuid),
  public.submit_garage_service_request(uuid,integer,text,date,text,text,uuid) to authenticated;
commit;
