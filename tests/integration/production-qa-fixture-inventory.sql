-- Run with psql -f on Yamaha production to inventory QA batch QA-20261216-7E91.
-- Outputs aggregate counts only. Review any count changes before preparing cleanup.
\set ON_ERROR_STOP on

begin read only;

with
  fixture_users as (
    select id from auth.users
    where email in ('qa-20261216-7e91-a@example.invalid', 'qa-20261216-7e91-b@example.invalid')
  ),
  fixture_profiles as (
    select id from public.user_profiles where id in (select id from fixture_users)
  ),
  fixture_leads as (
    select id from public.sales_leads
    where email = 'qa-20261216-7e91@example.invalid'
      and source = 'website_request_form'
      and customer_name in (
        'QA-20261216-7E91 Test Ride', 'QA-20261216-7E91 Service Booking',
        'QA-20261216-7E91 Finance Consultation', 'QA-20261216-7E91 Spare Parts',
        'QA-20261216-7E91 Accessories'
      )
  ),
  fixture_appointments as (
    select id from public.service_appointments where customer_name in (
      'QA-20261216-7E91 Service', 'QA-20261216-7E91 History A1',
      'QA-20261216-7E91 History A2', 'QA-20261216-7E91 History B1'
    )
  ),
  fixture_jobs as (
    select j.id from public.workshop_job_cards j
    join public.service_appointments a on a.id = j.appointment_id and a.customer_name = j.customer_name
    where a.id in (select id from fixture_appointments)
  ),
  fixture_parts as (
    select id from public.spare_parts where part_code = 'QA-20261216-7E91'
  ),
  cross_batch_parts as (
    select id from public.spare_parts where part_code = 'QA-20261216-XB01'
  ),
  fixture_invoices as (
    select id from public.invoices where invoice_number = 'QA-20261216-7E91'
  )
select
  (select count(*) from fixture_users) as auth_accounts,
  (select count(*) from fixture_profiles) as customer_profiles,
  (select count(*) from fixture_leads) as enquiries,
  (select count(*) from fixture_appointments) as appointments,
  (select count(*) from fixture_jobs) as job_cards,
  (select count(*) from fixture_parts) as spare_parts,
  (select count(*) from cross_batch_parts) as cross_batch_spare_parts,
  (select count(*) from public.job_card_parts
    where job_card_id in (select id from fixture_jobs)
      and spare_part_id in (select id from fixture_parts)) as part_issues,
  (select count(*) from public.vehicle_inventory where stock_code = 'QA-20261216-7E91') as vehicle_stock_rows,
  (select count(*) from public.finance_applications
    where customer_name = 'QA-20261216-7E91 Finance'
      and sales_lead_id in (select id from fixture_leads)) as finance_applications,
  (select count(*) from fixture_invoices) as invoices,
  (select count(*) from public.invoice_items where invoice_id in (select id from fixture_invoices)) as invoice_items,
  (select count(*) from public.payments where invoice_id in (select id from fixture_invoices)) as payments,
  (select count(*) from public.content_articles where slug = 'qa-20261216-7e91' and status = 'draft') as article_drafts,
  (select count(*) from public.customer_records
    where customer_id in (select id from fixture_profiles)
      and service_appointment_id in (select id from fixture_appointments)) as linked_customer_history,
  (select count(*) from public.customer_records
    where customer_id in (select id from fixture_profiles)
      and (service_appointment_id is null or service_appointment_id not in (select id from fixture_appointments)))
    as other_customer_history,
  (select count(*) from public.job_card_parts p
    where p.job_card_id in (select id from fixture_jobs)
      and p.spare_part_id in (select id from cross_batch_parts)) as cross_batch_part_issues,
  (select count(*) from public.job_card_parts p
    where (p.job_card_id in (select id from fixture_jobs)) <>
          (p.spare_part_id in (select id from fixture_parts union all select id from cross_batch_parts)))
    as unexpected_part_issues;

rollback;
