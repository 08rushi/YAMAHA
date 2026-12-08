alter policy "Customers read own appointments"
on public.service_appointments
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