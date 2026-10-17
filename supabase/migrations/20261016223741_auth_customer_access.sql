-- Yamaha DMS identity foundation.
-- Role assignment is server-controlled; all self-registered accounts are customers.
create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  phone text,
  role text not null default 'customer'
    check (role in ('owner', 'sales_consultant', 'service_advisor', 'customer')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists user_profiles_role_active_idx on public.user_profiles(role, is_active);

create table if not exists public.customer_records (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.user_profiles(id) on delete cascade,
  record_type text not null check (record_type in ('service_history', 'invoice', 'service_request', 'account_notice')),
  title text not null,
  summary text,
  occurred_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists customer_records_customer_created_idx on public.customer_records(customer_id, created_at desc);

alter table public.user_profiles enable row level security;
alter table public.customer_records enable row level security;
revoke all on table public.user_profiles from anon, authenticated;
grant select on table public.user_profiles to authenticated;
grant update (full_name, phone) on table public.user_profiles to authenticated;
drop policy if exists "Users read own profile" on public.user_profiles;
create policy "Users read own profile" on public.user_profiles for select to authenticated using ((select auth.uid()) = id);
drop policy if exists "Users update own contact fields" on public.user_profiles;
create policy "Users update own contact fields" on public.user_profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

revoke all on table public.customer_records from anon, authenticated;
grant select on table public.customer_records to authenticated;
drop policy if exists "Customers read own records" on public.customer_records;
create policy "Customers read own records" on public.customer_records for select to authenticated using ((select auth.uid()) = customer_id);

-- Ignore all client-supplied role metadata. New Auth users are customers by default.
create or replace function public.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.user_profiles (id, email, full_name, role, is_active)
  values (new.id, coalesce(new.email, ''), nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ''), 'customer', true)
  on conflict (id) do update set email = excluded.email, updated_at = now();
  return new;
end;
$$;
revoke all on function public.handle_new_auth_user() from public, anon, authenticated;
drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile after insert on auth.users for each row execute function public.handle_new_auth_user();

-- Bootstrap the first owner explicitly after inviting/creating that identity in Supabase Auth.
-- No public sign-up or client request can create an owner or staff role.
