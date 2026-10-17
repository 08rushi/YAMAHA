create table if not exists public.sales_leads (
 id uuid primary key default gen_random_uuid(),
 customer_name text not null,
 email text,
 phone text not null,
 interest text not null,
 source text not null default 'website',
 status text not null default 'new' check (status in ('new','contacted','qualified','converted','closed')),
 notes text,
 assigned_to uuid references public.user_profiles(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists sales_leads_status_created_idx on public.sales_leads(status,created_at desc);
create table if not exists public.vehicle_inventory (
 id uuid primary key default gen_random_uuid(),
 model text not null,
 variant text not null default '',
 color text not null default '',
 stock_code text not null unique,
 quantity integer not null default 0 check (quantity >= 0),
 indicative_price numeric(12,2),
 status text not null default 'available' check (status in ('available','reserved','sold','inactive')),
 notes text,
 updated_by uuid references public.user_profiles(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists vehicle_inventory_model_status_idx on public.vehicle_inventory(model,status);
create table if not exists public.service_appointments (
 id uuid primary key default gen_random_uuid(),
 customer_name text not null,
 phone text not null,
 model text not null,
 service_date date not null,
 service_slot text not null,
 status text not null default 'requested' check (status in ('requested','confirmed','in_progress','completed','cancelled')),
 notes text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists service_appointments_date_status_idx on public.service_appointments(service_date,status);
create table if not exists public.content_articles (
 id uuid primary key default gen_random_uuid(),
 title text not null,
 slug text not null unique,
 excerpt text,
 content text not null,
 category text not null default 'Showroom News' check (category in ('Showroom News','Maintenance Guide','Official Release')),
 author_name text not null,
 status text not null default 'draft' check (status in ('draft','published','archived')),
 published_at timestamptz,
 created_by uuid references public.user_profiles(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists content_articles_status_created_idx on public.content_articles(status,created_at desc);
create table if not exists public.showroom_settings (
 id integer primary key default 1 check (id = 1),
 display_name text not null default 'Yamaha Showroom',
 contact_email text,
 contact_phone text,
 address text,
 opening_hours text,
 updated_by uuid references public.user_profiles(id) on delete set null,
 updated_at timestamptz not null default now()
);
insert into public.showroom_settings (id) values (1) on conflict (id) do nothing;
create table if not exists public.owner_audit_events (
 id uuid primary key default gen_random_uuid(),
 actor_id uuid references public.user_profiles(id) on delete set null,
 action text not null,
 entity_type text not null,
 entity_id text,
 details jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);
create index if not exists owner_audit_events_created_idx on public.owner_audit_events(created_at desc);
alter table public.sales_leads enable row level security;
alter table public.vehicle_inventory enable row level security;
alter table public.service_appointments enable row level security;
alter table public.content_articles enable row level security;
alter table public.showroom_settings enable row level security;
alter table public.owner_audit_events enable row level security;
revoke all on table public.sales_leads, public.vehicle_inventory, public.service_appointments, public.content_articles, public.showroom_settings, public.owner_audit_events from anon, authenticated;
