-- Run with psql -f after the history policy migration on the approved Yamaha database.
-- Requires the retained QA Customer fixtures. The temporary deactivation is rolled back.
\set ON_ERROR_STOP on

begin;
set local lock_timeout = '5s';
set local statement_timeout = '20s';

do $verify$
declare
  customer_a uuid;
  customer_b uuid;
begin
  select id into strict customer_a from public.user_profiles
  where email = 'qa-20261216-7e91-a@example.invalid' and role = 'customer' and is_active;
  select id into strict customer_b from public.user_profiles
  where email = 'qa-20261216-7e91-b@example.invalid' and role = 'customer' and is_active;
  if not exists (select 1 from public.customer_records where customer_id = customer_a)
     or not exists (select 1 from public.customer_records where customer_id = customer_b) then
    raise exception 'Both QA profiles must have history before verifying policy';
  end if;

  set local role authenticated;
  perform set_config('request.jwt.claim.sub', customer_a::text, true);
  if not exists (select 1 from public.customer_records where customer_id = customer_a)
     or exists (select 1 from public.customer_records where customer_id = customer_b) then
    raise exception 'Active Customer history visibility is incorrect';
  end if;

  perform set_config('request.jwt.claim.sub', customer_b::text, true);
  if not exists (select 1 from public.customer_records where customer_id = customer_b)
     or exists (select 1 from public.customer_records where customer_id = customer_a) then
    raise exception 'Second Customer history visibility is incorrect';
  end if;

  reset role;
  update public.user_profiles set is_active = false
  where id = customer_a and email = 'qa-20261216-7e91-a@example.invalid';

  set local role authenticated;
  perform set_config('request.jwt.claim.sub', customer_a::text, true);
  if exists (select 1 from public.customer_records where customer_id = customer_a) then
    raise exception 'Inactive Customer can read their history';
  end if;
  if has_any_column_privilege('anon', 'public.customer_records', 'SELECT') then
    raise exception 'Anonymous role has a history read grant';
  end if;
end;
$verify$;

rollback;

select count(*) = 2 as qa_profiles_remain_active
from public.user_profiles
where email in ('qa-20261216-7e91-a@example.invalid', 'qa-20261216-7e91-b@example.invalid')
  and role = 'customer' and is_active;
