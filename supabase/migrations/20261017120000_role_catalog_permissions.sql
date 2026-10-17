-- Role catalog and permission foundation for Yamaha DMS.
-- Apply this migration before enabling the new roles in production.
alter table public.user_profiles drop constraint if exists user_profiles_role_check;
create table if not exists public.app_roles (
  role_key text primary key,
  label text not null,
  permissions text[] not null default '{}',
  is_system boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint app_roles_key_format check (role_key ~ '^[a-z][a-z0-9_]{1,63}$')
);
insert into public.app_roles (role_key,label,permissions,is_system) values
 ('owner','Owner',array['overview','sales','inventory','service','finance','accounting','staff','reports','settings'],true),
 ('sales_consultant','Sales Consultant',array['overview','sales','inventory'],true),
 ('service_advisor','Sales Advisor',array['overview','service'],true),
 ('store_inventory_manager','Store/Inventory Manager',array['overview','inventory','reports'],true),
 ('mechanic','Mechanic',array['overview','service','inventory'],true),
 ('finance_manager','Finance Manager',array['overview','finance','reports'],true),
 ('accounting_manager','Accounting Manager',array['overview','accounting','finance','reports'],true),
 ('customer','Customer',array['customer_portal'],true)
on conflict (role_key) do update set label=excluded.label, permissions=excluded.permissions, is_system=true, updated_at=now();
alter table public.app_roles enable row level security;
revoke all on public.app_roles from anon, authenticated;
grant select on public.app_roles to authenticated;
drop policy if exists "Authenticated users can read role catalog" on public.app_roles;
create policy "Authenticated users can read role catalog" on public.app_roles for select to authenticated using (true);
