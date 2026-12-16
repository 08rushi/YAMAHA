-- Run with psql -f on the approved Yamaha database with both tagged QA Customers present.
-- Simulates the authenticated database role. All contact edits roll back.
\set ON_ERROR_STOP on

begin;
set local lock_timeout = '5s';
set local statement_timeout = '20s';

do $setup$
declare
  customer_a uuid;
  customer_b uuid;
begin
  select id into strict customer_a from public.user_profiles
  where email = 'qa-20261216-7e91-a@example.invalid' and role = 'customer' and is_active;
  select id into strict customer_b from public.user_profiles
  where email = 'qa-20261216-7e91-b@example.invalid' and role = 'customer' and is_active;
  perform set_config('qa.customer_a', customer_a::text, true);
  perform set_config('qa.customer_b', customer_b::text, true);
  perform set_config('request.jwt.claim.sub', customer_a::text, true);
end;
$setup$;

set local role authenticated;
do $verify$
declare
  customer_a uuid := current_setting('qa.customer_a')::uuid;
  customer_b uuid := current_setting('qa.customer_b')::uuid;
  affected_rows integer;
begin
  update public.user_profiles
    set full_name = 'QA-20261216-7E91 Contact edit', phone = '0000000000'
    where id = customer_a;
  get diagnostics affected_rows = row_count;
  if affected_rows <> 1 or not exists (
    select 1 from public.user_profiles where id = customer_a
      and full_name = 'QA-20261216-7E91 Contact edit' and phone = '0000000000'
  ) then
    raise exception 'The Customer could not edit and read back their own contact fields';
  end if;

  update public.user_profiles set full_name = 'QA-20261216-7E91 Unauthorized edit' where id = customer_b;
  get diagnostics affected_rows = row_count;
  if affected_rows <> 0 then
    raise exception 'An edit affected another Customer profile';
  end if;

  if exists (
    select 1 from unnest(array['id', 'email', 'role', 'is_active', 'created_at', 'updated_at']) as columns(name)
    where has_column_privilege(current_user, 'public.user_profiles', columns.name, 'UPDATE')
  ) then
    raise exception 'Authenticated users have UPDATE on a protected profile column';
  end if;

  if has_any_column_privilege('anon', 'public.user_profiles', 'UPDATE') then
    raise exception 'Anonymous users have a profile update grant';
  end if;
end;
$verify$;

rollback;
select true as own_contact_edit_verified, true as other_customer_edit_denied,
  true as protected_and_anonymous_grants_denied,
  not exists (
    select 1 from public.user_profiles
    where email in ('qa-20261216-7e91-a@example.invalid', 'qa-20261216-7e91-b@example.invalid')
      and full_name in ('QA-20261216-7E91 Contact edit', 'QA-20261216-7E91 Unauthorized edit')
  ) as contact_edits_rolled_back;
