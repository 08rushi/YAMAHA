# Database architecture

## EX-14 production workshop rollout

On 2026-12-16, the project owner authorized applying the workshop schema directly to Yamaha production. Supabase recorded the deployed migration as `20261216054221_staff_operational_workflows`. Its SQL uses local source `20261105082906_staff_operational_workflows.sql` with a deployment preflight and lock and statement timeouts. Record this version mapping before automated migration runs.

Post-deployment verification found seven operational tables with RLS enabled and no direct SELECT, INSERT, UPDATE or DELETE privilege for anonymous or authenticated clients. All six appointments received one job with the generic complaint and the expected status. There are four queued, one in-progress and one completed job. The trigger is enabled. A transaction-scoped insert created one queued job without copying the synthetic note, and both fixture rows rolled back. Appointment and job totals remained six each.

A production SQL smoke test under the authenticated role called the customer booking RPC with an active customer identity. It created a customer-owned appointment, its linked history record and one queued job with the generic complaint. The appointment retained the synthetic intake note. All three fixture rows rolled back. Final totals were six appointments, zero customer history records and six job cards. The mechanic dashboard job and parts projections also passed in a read-only production transaction under the service role. An active mechanic profile exists. Its query selected six job cards, including five open unassigned jobs, and found zero issuable parts. This verifies the database queries. A rollback-only service-role check also verified the mechanic claim and progress predicates on a synthetic job. The first claim, progress update and completion succeeded. A repeat claim, wrong-assignee update and edit after completion matched no rows. The fixture rolled back and six job cards remained. Signed-in browser acceptance remains open.

A rollback-only parts-issue check under the service role confirmed that issuing two of three units records the quantity and unit price and leaves one unit in stock. A second request for two units failed without changing the remaining stock or issue count. The synthetic job, part and issue rolled back. Production totals remained zero spare parts, zero part issues and six job cards. Concurrent issuance and signed-in browser acceptance remain open.

A rollback-only accounting check under the service role confirmed that the invoice RPC records the line item and calculates 200 subtotal, 36 tax and 236 total from synthetic inputs. A payment of 100 set partially paid, an attempted payment of 137 was rejected without adding a row, and a payment of 136 set paid. Rollback left zero invoices, invoice items and payments. This check covers the basic RPCs. Customer invoice visibility, retry deduplication, concurrent issuance and signed-in accounting acceptance remain open.

EX-20 production retry check reproduced duplicate recording. Two identical requests for 40 against a 200 synthetic invoice, each with the same reference, returned different payment IDs. Two rows totaling 80 left a balance of 120 instead of 160. All fixtures rolled back. The payment reference is optional, so the follow-up is to design a request idempotency key that distinguishes retries from separate legitimate payments.

## EX-20 payment retry contract

Production applied the forward migration on 2026-12-16 as `20261216065917_payment_request_idempotency`, using local source `20261216120000_payment_request_idempotency.sql`. A rollback-only check under the service role confirmed that an identical retry returned the original payment ID, changed details with the same key were rejected, and a new key recorded a distinct payment. Retrying the final payment after settlement returned its original ID. Anonymous and authenticated roles lack direct RPC execute access. Fixture rollback left zero invoices and payments. The [rollback-only SQL regression](../../../tests/integration/payment-request-idempotency.sql) passed against the production RPC, including grants and payment totals. App deployment, signed-in acceptance and simultaneous retries remain open.

- Give each payment submission a UUID request key. The form keeps its key while retrying an uncertain result and creates a fresh key after a confirmed save or when starting a different payment. The optional payment reference remains an accounting field.
- Use a new service-role-only RPC with a required request key. Under the existing invoice row lock, look up the invoice and request key before checking the remaining balance. Return the original payment ID for a matching retry, including when the first payment settled the invoice. Reject reuse with different normalized payment details. Compare the stored amount, date, method, reference, notes and recording actor.
- Enforce unique non-null request keys per invoice in PostgreSQL. Existing payment rows can retain null keys. Keep the earlier RPC available while deployed callers migrate, then review retiring it after checking usage. Switch the accounting form and server action together after the new RPC is available.
- Verify identical and concurrent retries, retry after full settlement, reuse with changed details, distinct keys with identical payment details, and insufficient balance. Check both the payment row count and the resulting invoice balance.

## EX-14 production migration version map

A read-only comparison on December 16 found 11 local files and 11 production migration records. Seven version numbers match. Four use different identifiers:

| Local version | Production version | Migration |
|---|---|---|
| `20261016225023` | `20261016224754` | Owner dashboard operations |
| `20261017120000` | `20261017033834` | Role catalog and permissions |
| `20261105082906` | `20261216054221` | Staff operational workflows |
| `20261216120000` | `20261216065917` | Payment request idempotency |

The production workshop SQL contains the full local statement body plus the rollout preflight and timeouts. The production payment SQL contains the full local statement body plus timeouts. The comparison ignored comment-only lines and surrounding whitespace. The migration `20261029110125` matches by version and remains stored with the historical name `20261029160000_atomic_customer_service_request`.

Use this mapping before running automated production migrations. The four local versions represent changes already applied under different identifiers. Migration history reconciliation remains open.

## EX-14 historical production migration comparison

On 2026-12-09, a read-only query retrieved the full recorded SQL body of each of these three applied production versions. Each history entry stored one statement-array element containing the migration body. Compared with the local files, all three pairs have identical SQL tokens after removing full-line comments, normalizing whitespace and accounting for the optional TABLE keyword in two app_roles privilege statements.

| Production version | Local version | Observed difference |
|---|---|---|
| `20261016224754` | `20261016225023` | Owner dashboard operations. Version metadata, formatting and one comment. |
| `20261017033834` | `20261017120000` | Role catalogue. Version metadata, comments, formatting and optional TABLE in the app_roles GRANT and REVOKE. PostgreSQL accepts both spellings. |
| `20261029110125` | `20261029110125` | Atomic request RPC. Matching version, different recorded name (`20261029160000_atomic_customer_service_request`), comments and formatting of the same SQL. The later relationship migration supersedes the original function body. |

The two mismatched version IDs still need an explicit migration-history mapping before automated rollout. Do not replay these already-applied scripts based on their local names. Replaying the role seed can overwrite catalogue permissions, and replaying the October RPC can replace the current linked-request implementation. This comparison covered stored SQL only. No migration was executed and no schema, migration history or business rows were changed. PostgreSQL 17 documents the optional keyword in [GRANT](https://www.postgresql.org/docs/17/sql-grant.html) and [REVOKE](https://www.postgresql.org/docs/17/sql-revoke.html).

The [operational migration](../../../supabase/migrations/20261105082906_staff_operational_workflows.sql) remains unapplied. Besides schema and grants, it creates an appointment trigger, backfills job cards from existing appointments and updates the Service Advisor role label. The original draft copied appointment notes into job-card complaints. The revised backfill and trigger use generic complaints. Review data handling and rehearse the upgrade and rollback before any approved rollout.

## EX-14 production workshop backfill preview

On 2026-12-10, read-only production aggregates found six candidate appointments. The job-card table and appointment insert trigger were absent at the check. The proposed migration would generate one job card per candidate at this snapshot.

| Existing appointment status | Projected job status | Job cards |
|---|---|---:|
| Requested | Queued | 2 |
| Confirmed | Queued | 2 |
| In progress | In progress | 1 |
| Completed | Completed | 1 |

All six appointments would copy nonempty notes into the job complaint. None had whitespace-only notes or null values for the required name, phone, model or date. Only aggregate counts were retrieved. The role-label update would match one Service Advisor row. Its label already matches, so the current SQL would still refresh its timestamp.

At the time of this preview, the original trigger preserved only cancelled status and queued all other new appointments. The approved rules below supersede that design. Later appointment status changes do not synchronize job cards. Rehearse the appointment trigger and backfill with the customer request RPC, including one job per appointment and rollback on failure. No job cards, roles or schema were changed by the preview.

## EX-14 workshop cutover decisions

On 2026-12-10, the project owner approved a generic complaint for the six existing appointments in the production preview. Keep the original notes on the appointments. The owner also approved one initial status mapping for both backfill and new appointment inserts.

| Appointment status | Initial job status |
|---|---|
| Requested or confirmed | Queued |
| In progress | In progress |
| Completed | Completed |
| Cancelled | Cancelled |

The project owner also approved generic complaints for future appointments. Both the backfill and insert trigger now leave appointment notes on their original records. Appointment notes can contain customer intake text or later advisor and Owner notes. The mechanics' dashboard displays complaints on open unassigned jobs before claim. The existing advisor job creation action creates a separate job and provides no complaint review flow for an existing linked job.

Both paths use the nonempty generic complaint `Service details pending advisor review`. The new-job trigger uses the approved initial status mapping. Enabling advisors to add a reviewed complaint to a linked job remains a separate decision. An initial status mapping does not define synchronization of later changes.

Rehearsal should verify generic complaints without changing source notes, both paths for each appointment status, and one job per appointment. The existing customer request must retain its rollback behavior when the trigger fails. The local migration source implements the approved complaint and status rules. Source checks passed and database rehearsal remains open. Production was not changed.

## EX-14 isolated rehearsal sequence

The rehearsal uses disposable PostgreSQL with Supabase Auth roles and synthetic appointments. The Windows workspace check on 2026-12-16 found no local PostgreSQL installation, Docker or Podman command, or installed WSL distribution. Execution is pending an isolated database.

1. For a fresh install, apply the local migration files once in filename order. Check the final workshop tables, appointment trigger, customer request RPC and role grants.
2. For the upgrade, build a separate pre-workshop baseline from the nine recorded production versions. Use the equivalent local SQL for the two historical aliases listed above. Apply each pair once and preserve the production version identity in the rehearsal record. Keep the October RPC before its December replacement. Seed synthetic appointments in all five supported statuses, including nonempty intake notes.
3. Apply only the pending workshop migration to the upgrade baseline. Confirm one linked job per appointment, the approved initial status in each case, the generic complaint and exact retention of the source notes. Repeat the status checks with newly inserted appointments after the trigger is installed. Verify that an existing linked job survives a repeated backfill.
4. Run the customer service-request RPC once with normal fixtures and once with a forced job-insert error. Confirm the successful request produces an appointment, customer history record and job. Confirm the failed request leaves none of those rows. Verify workshop tables remain inaccessible directly to anonymous and authenticated clients.
5. Restore the disposable baseline and compare the schema and fixture counts with the pre-upgrade snapshot. Record the result before considering a production rollout. The migration changes the existing Service Advisor row timestamp even when its label already matches, so include that row in the recovery comparison.

The [rollback-only workshop check](../../../tests/integration/workshop-job-card-rehearsal.sql) covers the upgrade backfill and new appointment inserts in steps 2 and 3. Run it with psql on the pre-workshop baseline. The customer RPC and access checks in step 4 remain separate.

The version mapping above is for rehearsal. Production migration history reconciliation remains a separately reviewed operation.

## EX-14 production prerequisite check

The project owner chose production as the only database target. Read-only catalog checks confirmed all five prerequisite tables and the customer request RPC are present. The seven operational tables, workshop insert trigger and operational migration history entry are absent. The Service Advisor label already matches.

A read-only query evaluated both status expressions from the reviewed SQL against all five allowed appointment statuses. Both matched the approved mapping in every case. The six existing appointments would produce four queued, one in-progress and one completed job. This check did not execute the trigger or migration. This prerequisite check preceded the authorized production rollout documented above.

## Historical local schema audit

Audit date: 2026-11-15. This describes the cumulative **local migration design**, not the current deployed schema. No database query, migration, seed or rollback script was executed. Historical observations of nine production tables/four policies/two definer functions must not be generalized to the seven additional operational tables.

## Migration ordering and deployment evidence

| Version | Purpose | Application evidence / concern |
|---|---|---|
| 20261016223741 | Profiles, customer records, own-row policies, signup trigger | Source present; production inspection is historical |
| 20261016225023 | Leads, vehicles, appointments, articles, settings, audit | Depends on profiles; service-role operational design |
| 20261017120000 | Role catalogue, removes profile role enum CHECK | Does not replace it with role FK; legacy permission IDs |
| 20261029110125 | Atomic customer appointment/request RPC | Previously reported deployed; not rechecked |
| 20261029180500 | Customer appointment ownership/source, record link, SELECT policy, replacement RPC | Explicit draft/review-only; not assumed applied |
| 20261105082906 | Jobs, parts, finance, invoices, payments, three RPCs and appointment trigger/backfill | Explicit local-only until approved; staging/production application unknown |

The filenames order dependencies sensibly. Deployment cannot blindly apply this directory: it contains a draft migration on the normal migration path. The relationship migration adds named constraints without IF NOT EXISTS and is not a repeatable SQL script. The operational migration backfills records, so it is a data-changing deployment even if described primarily as schema. `supabase/demo-seed.sql:1` is explicitly fictitious demo data and must not be applied automatically. No Supabase CLI config or migration runner is present in the file inventory.

## Entities, keys and relationships

There are 16 local public tables. UUID primary keys default to gen_random_uuid except user_profiles (Auth ID), app_roles (text key) and showroom_settings (integer singleton). Full column/constraint definitions are included in the extracted appendix below.

| Table | Purpose / key business constraints | Migration reference |
|---|---|---|
| user_profiles | Auth identity, email, contact, role, is_active, timestamps; Auth cascade deletion | auth_customer_access.sql:3 |
| customer_records | Owned summaries; type service_history/invoice/service_request/account_notice; profile cascade | auth_customer_access.sql:16 |
| app_roles | Role key format, label, text-array permissions, system flag, timestamps | role_catalog_permissions.sql:4 |
| sales_leads | Contact, interest/source/status, notes, nullable assignee; five statuses | owner_dashboard_operations.sql:1 |
| vehicle_inventory | Model/variant/color, unique stock_code, nonnegative aggregate quantity, optional indicative price, status | owner_dashboard_operations.sql:15 |
| service_appointments | Customer contact/model, requested date/slot/status/notes; draft adds nullable owner and source enum | owner_dashboard_operations.sql:30; relationships.sql:7 |
| content_articles | Unique slug, body/excerpt, author/category/status/published date/creator | owner_dashboard_operations.sql:43 |
| showroom_settings | Single id=1, name/contact/address/hours/updater | owner_dashboard_operations.sql:58 |
| owner_audit_events | Nullable actor, action/entity/id, JSON details and creation time | owner_dashboard_operations.sql:69 |
| workshop_job_cards | Appointment, complaint/diagnosis, mechanic, priority, lifecycle/costs/times/creator | staff_operational_workflows.sql:4 |
| spare_parts | Unique code, fitment array, price, nonnegative quantity/reorder, active/location | staff_operational_workflows.sql:33 |
| job_card_parts | Job cascade, part restrict, positive quantity, price snapshot and actor | staff_operational_workflows.sql:50 |
| finance_applications | Optional lead, contact, model/lender, amount/down payment/tenure, status/assignee | staff_operational_workflows.sql:61 |
| invoices | Unique number, nullable customer, amounts >=0, date ordering, type/status | staff_operational_workflows.sql:83 |
| invoice_items | Invoice cascade, description, positive quantity, price/tax bounds, line_total | staff_operational_workflows.sql:106 |
| payments | Invoice restrict, positive amount, method/status/reference/date/actor | staff_operational_workflows.sql:118 |

All filenames in this table refer to `supabase/migrations/<version>_<name>` from the version table. Nullable profile FKs generally use SET NULL to preserve operational history. Profile/customer_records cascade deletes remove account history; retention/anonymization policy needs a business decision before using real financial records.

```mermaid
erDiagram
  AUTH_USERS ||--o| USER_PROFILES : identity
  USER_PROFILES ||--o{ CUSTOMER_RECORDS : owns
  USER_PROFILES o|--o{ SERVICE_APPOINTMENTS : customer_draft
  SERVICE_APPOINTMENTS o|--o{ CUSTOMER_RECORDS : linked_draft
  USER_PROFILES o|--o{ SALES_LEADS : assigned
  USER_PROFILES o|--o{ VEHICLE_INVENTORY : updates
  USER_PROFILES o|--o{ CONTENT_ARTICLES : creates
  USER_PROFILES o|--o| SHOWROOM_SETTINGS : updates
  USER_PROFILES o|--o{ OWNER_AUDIT_EVENTS : actor
  SERVICE_APPOINTMENTS o|--o| WORKSHOP_JOB_CARDS : optional_unique
  USER_PROFILES o|--o{ WORKSHOP_JOB_CARDS : mechanic_or_creator
  USER_PROFILES o|--o{ SPARE_PARTS : creates
  WORKSHOP_JOB_CARDS ||--o{ JOB_CARD_PARTS : consumes
  SPARE_PARTS ||--o{ JOB_CARD_PARTS : usage
  USER_PROFILES o|--o{ JOB_CARD_PARTS : adds
  SALES_LEADS o|--o{ FINANCE_APPLICATIONS : optional_lead
  USER_PROFILES o|--o{ FINANCE_APPLICATIONS : assignee_or_creator
  USER_PROFILES o|--o{ INVOICES : customer_or_creator
  INVOICES ||--o{ INVOICE_ITEMS : contains
  INVOICES ||--o{ PAYMENTS : receives
  USER_PROFILES o|--o{ PAYMENTS : records
```

APP_ROLES is intentionally omitted from FK edges: user_profiles.role currently has **no FK** to role_key. Two customer/creator relationships collapsed into one diagram edge are distinct columns in the appendix. Appointment ownership/link edges exist only in the draft migration. Vehicle stock is not customer-owned VIN stock and has no sale/booking relation.

## RLS and grants

All 16 tables enable RLS locally. user_profiles grants authenticated SELECT and column UPDATE(full_name,phone), with own-id policies using auth.uid. customer_records grants own-customer SELECT. app_roles grants authenticated whole-catalogue SELECT. Base appointment access is service-only; the draft grants own-customer SELECT. Other owner tables revoke anon/authenticated privileges without public policies. Operational migration explicitly grants service_role ALL on its seven tables and revokes ordinary users.

The initial owner migration does not explicitly grant service_role privileges; actual access also depends on Supabase default privileges/ownership, which were not inspected. RLS enabled is not evidence of safe service-role operations: privileged clients bypass it. Own-row policies do not include active-account checks. No ordinary-user direct writes are defined for financial/stock tables. See [AUTHORIZATION_MATRIX.md](AUTHORIZATION_MATRIX.md).

## Functions, execute privileges and triggers

| Function | Identity/security | Transaction/business behavior |
|---|---|---|
| handle_new_auth_user | SECURITY DEFINER, empty search_path; PUBLIC/anon/authenticated execute revoked | Auth INSERT trigger creates fixed active customer; ignores metadata role, accepts display name; conflict updates email/time |
| submit_customer_service_request | Explicit postgres owner, SECURITY DEFINER, empty path; revoke all including service_role then grant authenticated execute | auth.uid, active customer, phone/model/name/India date/6 slots/notes validation; inserts appointment and record together; draft version writes ownership and FK links |
| consume_job_card_part | Invoker, empty path; service_role execute only | Locks open job, checks supplied actor matches assigned active mechanic, locks active part, checks stock, decrements and writes usage atomically |
| create_invoice_with_item | Invoker, empty path; service_role execute only | Computes rounded subtotal/tax/total; inserts issued invoice and one item together; actor parameter trusted from action |
| record_invoice_payment | Invoker, empty path; service_role execute only | Locks noncancelled invoice; sums recorded payments; rejects excess; inserts payment and updates status atomically |
| create_workshop_job_card_for_appointment | Invoker trigger, empty path; ordinary execute revoked | AFTER INSERT appointment creates one queued/cancelled job, uses auth.uid as created_by; partial unique index prevents duplicate appointment jobs |

Evidence: auth migration:43; atomic request migration:3/:110; relationships migration:37/:135; operational migration:150/:219/:272/:331. Only the signup and customer request functions declare SECURITY DEFINER. The three operational RPCs do not obtain their actor identity from auth.uid; the service-only execute ACL and caller action are their trust boundary. No automatic general updated_at trigger or append-only audit trigger exists in these files.

For service-role appointment insertion, auth.uid can be null because the client carries a service token rather than the owner/advisor user JWT. The trigger's actor can therefore be absent. Customer RPC insertion runs under a definer context retaining customer JWT claims, so the same trigger has different actor provenance. This requires staging verification, not an assumption of a non-null staff actor.

## Integrity and concurrency assessment

Positive controls: conditional lead/job claiming, appointment current-status predicates, versioned inventory/role updates, locked stock consumption, locked payment recording, uniqueness of stock codes/part codes/invoice number/appointment job. invoice_items and invoice creation are locally atomic; the earlier concern about two independent inserts is resolved in source.

Remaining gaps:

- No profile-role FK: orphan/custom-role deletion and concurrent assignment are possible; separate usage check is not atomic with role deletion.
- Missing FK-leading indexes include sales_leads.assigned_to; vehicle_inventory.updated_by; articles.created_by; settings.updated_by; audit.actor_id; draft appointments.customer_id and customer_records.service_appointment_id; job_cards.created_by; spare_parts.created_by; job_card_parts.spare_part_id/added_by; finance_applications.sales_lead_id/created_by; invoices.created_by; payments.recorded_by. Existing mechanic/customer/invoice indexes cover their respective leading keys. Evaluate query plans and workload before adding indexes to tiny/low-traffic tables.
- No appointment slot capacity/bay allocation or uniqueness rule. The customer RPC allows repeat submissions; requested-slot acceptance is not a reservation.
- No database transition graph for appointments/jobs/finance; enum checks only limit valid labels. Mechanic action allows skipping required stages and overwriting started_at when in_progress is resubmitted.
- Appointment INSERT trigger does not synchronize future cancellation/completion with the job, or job completion with the appointment/history.
- invoice number uniqueness prevents duplicate rows but action generation repeats suffixes every 1,000,000ms within the same year, with no retry. Concurrent same-millisecond creation also collides.
- No invoice total=sum(items), line-total formula, or total=subtotal+tax CHECK across direct service writes. RPC is safe calculation path, but ALL table privileges allow bypass. No payment idempotency key or unique external reference; repeated submissions may double-record within remaining balance. No reversal/reconciliation action.
- Monetary input uses JavaScript Number, numeric columns round to cents; quantity has two decimal places in invoice_items. Fractional input/rounding consistency requires database tests before financial use.
- No durable general stock movement table for manual adjustments; current quantity is overwritten. Usage ledger exists only for job_card_parts.
- customer invoice/history tabs read generic customer_records; invoice RPC and job completion do not populate them. Customer IDs are null in invoice action.
- Notes on appointments are shared between staff editing and customer display; no separation between public and internal notes.
- Existing rows/DDL may conflict with constraints or backfill assumptions. No data volume, query plans, migration history, applied grants, function owners or production drift was checked in this audit.

## Full local schema appendix

The following definitions are extracted verbatim from repository migrations for column completeness. They are not instructions to execute SQL. Later ALTERs and replacement RPCs described above affect the resulting schema; the original profile role CHECK is dropped by the role-catalogue migration.

### 20261016223741_auth_customer_access.sql

Source: `supabase/migrations/20261016223741_auth_customer_access.sql:3`.

```sql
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
```

Source: `supabase/migrations/20261016223741_auth_customer_access.sql:16`.

```sql
create table if not exists public.customer_records (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.user_profiles(id) on delete cascade,
  record_type text not null check (record_type in ('service_history', 'invoice', 'service_request', 'account_notice')),
  title text not null,
  summary text,
  occurred_at timestamptz,
  created_at timestamptz not null default now()
);
```


### 20261016225023_owner_dashboard_operations.sql

Source: `supabase/migrations/20261016225023_owner_dashboard_operations.sql:1`.

```sql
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
```

Source: `supabase/migrations/20261016225023_owner_dashboard_operations.sql:15`.

```sql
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
```

Source: `supabase/migrations/20261016225023_owner_dashboard_operations.sql:30`.

```sql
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
```

Source: `supabase/migrations/20261016225023_owner_dashboard_operations.sql:43`.

```sql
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
```

Source: `supabase/migrations/20261016225023_owner_dashboard_operations.sql:58`.

```sql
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
```

Source: `supabase/migrations/20261016225023_owner_dashboard_operations.sql:69`.

```sql
create table if not exists public.owner_audit_events (
 id uuid primary key default gen_random_uuid(),
 actor_id uuid references public.user_profiles(id) on delete set null,
 action text not null,
 entity_type text not null,
 entity_id text,
 details jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);
```


### 20261017120000_role_catalog_permissions.sql

Source: `supabase/migrations/20261017120000_role_catalog_permissions.sql:4`.

```sql
create table if not exists public.app_roles (
  role_key text primary key,
  label text not null,
  permissions text[] not null default '{}',
  is_system boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint app_roles_key_format check (role_key ~ '^[a-z][a-z0-9_]{1,63}$')
);
```


### 20261105082906_staff_operational_workflows.sql

Source: `supabase/migrations/20261105082906_staff_operational_workflows.sql:4`.

```sql
create table if not exists public.workshop_job_cards (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid references public.service_appointments(id) on delete set null,
  customer_name text not null,
  phone text not null,
  vehicle_model text not null,
  registration_number text,
  complaint text not null,
  diagnosis text,
  assigned_mechanic uuid references public.user_profiles(id) on delete set null,
  status text not null default 'queued'
    check (status in ('queued','diagnosing','waiting_for_parts','in_progress','quality_check','completed','cancelled')),
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  scheduled_for date,
  estimated_cost numeric(12,2) check (estimated_cost is null or estimated_cost >= 0),
  final_cost numeric(12,2) check (final_cost is null or final_cost >= 0),
  mechanic_notes text,
  started_at timestamptz,
  completed_at timestamptz,
  created_by uuid references public.user_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

Source: `supabase/migrations/20261105082906_staff_operational_workflows.sql:33`.

```sql
create table if not exists public.spare_parts (
  id uuid primary key default gen_random_uuid(),
  part_code text not null unique,
  name text not null,
  category text not null default 'General',
  compatible_models text[] not null default '{}',
  unit_price numeric(12,2) not null default 0 check (unit_price >= 0),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  reorder_level integer not null default 2 check (reorder_level >= 0),
  storage_location text,
  is_active boolean not null default true,
  created_by uuid references public.user_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

Source: `supabase/migrations/20261105082906_staff_operational_workflows.sql:50`.

```sql
create table if not exists public.job_card_parts (
  id uuid primary key default gen_random_uuid(),
  job_card_id uuid not null references public.workshop_job_cards(id) on delete cascade,
  spare_part_id uuid not null references public.spare_parts(id) on delete restrict,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  added_by uuid references public.user_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
```

Source: `supabase/migrations/20261105082906_staff_operational_workflows.sql:61`.

```sql
create table if not exists public.finance_applications (
  id uuid primary key default gen_random_uuid(),
  sales_lead_id uuid references public.sales_leads(id) on delete set null,
  customer_name text not null,
  phone text not null,
  email text,
  vehicle_model text not null,
  lender_name text,
  requested_amount numeric(12,2) not null check (requested_amount >= 0),
  down_payment numeric(12,2) not null default 0 check (down_payment >= 0 and down_payment <= requested_amount),
  tenure_months integer not null default 36 check (tenure_months between 1 and 120),
  status text not null default 'new'
    check (status in ('new','documents_pending','submitted','under_review','approved','rejected','disbursed','cancelled')),
  assigned_to uuid references public.user_profiles(id) on delete set null,
  notes text,
  created_by uuid references public.user_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

Source: `supabase/migrations/20261105082906_staff_operational_workflows.sql:83`.

```sql
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique,
  customer_id uuid references public.user_profiles(id) on delete set null,
  customer_name text not null,
  phone text,
  invoice_type text not null default 'service' check (invoice_type in ('vehicle','service','parts','other')),
  status text not null default 'draft'
    check (status in ('draft','issued','partially_paid','paid','overdue','cancelled')),
  issue_date date not null default current_date,
  due_date date,
  subtotal numeric(12,2) not null default 0 check (subtotal >= 0),
  tax_amount numeric(12,2) not null default 0 check (tax_amount >= 0),
  total_amount numeric(12,2) not null default 0 check (total_amount >= 0),
  notes text,
  created_by uuid references public.user_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (due_date is null or due_date >= issue_date)
);
```

Source: `supabase/migrations/20261105082906_staff_operational_workflows.sql:106`.

```sql
create table if not exists public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  description text not null,
  quantity numeric(12,2) not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  tax_rate numeric(5,2) not null default 0 check (tax_rate between 0 and 100),
  line_total numeric(12,2) not null check (line_total >= 0),
  created_at timestamptz not null default now()
);
```

Source: `supabase/migrations/20261105082906_staff_operational_workflows.sql:118`.

```sql
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete restrict,
  amount numeric(12,2) not null check (amount > 0),
  payment_date date not null default current_date,
  method text not null check (method in ('cash','upi','card','bank_transfer','cheque','other')),
  reference text,
  status text not null default 'recorded' check (status in ('recorded','reversed')),
  notes text,
  recorded_by uuid references public.user_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
```
