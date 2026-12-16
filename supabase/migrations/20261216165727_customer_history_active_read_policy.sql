set local lock_timeout = '5s';
set local statement_timeout = '30s';

alter policy "Customers read own records"
on public.customer_records
using (
  (select auth.uid()) = customer_id
  and exists (
    select 1
    from public.user_profiles up
    where up.id = (select auth.uid())
      and up.role = 'customer'
      and up.is_active = true
  )
);
