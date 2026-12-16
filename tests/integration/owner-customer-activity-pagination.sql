-- Run with psql -f on the approved Yamaha database with both tagged QA Customers present.
-- All synthetic history and enquiries roll back.
\set ON_ERROR_STOP on

begin;
set local lock_timeout = '5s';
set local statement_timeout = '20s';

do $verify$
declare
  customer_a uuid;
  customer_b uuid;
  event_at timestamptz := transaction_timestamp();
  expected_records uuid[];
  expected_events uuid[];
  linked_lead uuid;
  first_page uuid[];
  second_page uuid[];
begin
  select id into strict customer_a from public.user_profiles
  where email = 'qa-20261216-7e91-a@example.invalid' and role = 'customer' and is_active;
  select id into strict customer_b from public.user_profiles
  where email = 'qa-20261216-7e91-b@example.invalid' and role = 'customer' and is_active;

  with inserted as (
    insert into public.customer_records (customer_id, record_type, title, occurred_at)
    select customer_a, 'account_notice', 'Synthetic pagination record ' || n, event_at
    from generate_series(1, 29) as series(n)
    returning id
  )
  select array_agg(id order by id desc) into expected_records from inserted;

  insert into public.sales_leads
    (customer_name, email, phone, interest, source, customer_id, customer_link_provenance, created_at)
  values ('QA-20261216-7E91 Pagination', 'qa-20261216-7e91-a@example.invalid', '0000000000',
    'Synthetic linked enquiry', 'website_request_form', customer_a, 'authenticated_submission', event_at)
  returning id into linked_lead;

  insert into public.sales_leads (customer_name, email, phone, interest, source, created_at)
  values ('QA-20261216-7E91 Pagination', 'qa-20261216-7e91-a@example.invalid', '0000000000',
    'Synthetic anonymous enquiry', 'website_request_form', event_at);

  insert into public.customer_records (customer_id, record_type, title, occurred_at)
  values (customer_b, 'account_notice', 'Synthetic other Customer record', event_at);

  expected_events := expected_records || linked_lead;
  set local role service_role;

  select array_agg(e.event_id order by e.event_at desc, e.event_kind desc, e.event_id desc)
  into first_page from public.owner_customer_activity(customer_a) e;
  if first_page is distinct from expected_events[1:26] then
    raise exception 'The first page did not return the expected 25 records and lookahead';
  end if;

  select array_agg(e.event_id order by e.event_at desc, e.event_kind desc, e.event_id desc)
  into second_page from public.owner_customer_activity(customer_a, event_at, 'record', first_page[25]) e;
  if second_page is distinct from expected_events[26:30] then
    raise exception 'The second page skipped, repeated or included unrelated activity';
  end if;

  if exists(select 1 from public.owner_customer_activity(customer_b) where event_id = linked_lead) then
    raise exception 'A linked enquiry appeared for another Customer';
  end if;
end;
$verify$;

rollback;
select true as pagination_verified, true as enquiry_isolation_verified;
