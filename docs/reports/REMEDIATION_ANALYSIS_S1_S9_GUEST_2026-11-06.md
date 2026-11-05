# Remediation Analysis: S-1 to S-9 (Guest)

**Date:** 2026-11-06 **Workspace / branch:** `C:\Core\YAMAHA(chatGpt)` / `feature/YAMAHA/Guest`
**Nature:** investigation and proposals only. **No ChatGPT-owned file, shared authorization file, migration or database object was changed.**
**Evidence:** full reads of the source files cited; read-only catalog queries on staging (`yfojteobttzdctkcetow`); a simulation for S-4. **Nothing here was reproduced in a running app** (no staging keys or accounts). Items marked *by code reading* are deterministic from the code but unobserved.

## 0. Decisions recorded (implementation baseline)

Confirmed on 2026-11-06. They supersede the open questions at the end of this document. **No migration, commit or push is authorized by them.**

| # | Decision | Consequence |
|---|---|---|
| 1 | **Permission grants per role**, with distinct granular identifiers (`manage_dealers`, `view_dealers`, `manage_inventory`, `approve_purchases`, `manage_expenses`, `view_financial_reports`). Existing broad permissions such as `inventory` must not authorize unrelated functionality. Owner authorization stays separate and cannot be changed through ordinary role-permission editing. Per-user overrides later, only if needed. | Every relevant **server action must enforce its permission itself**; hiding a control in the UI is not enforcement. |
| 2 | **Transactional audit is the target.** Interim, application-only: if the operation committed, report success, log the audit failure loudly with a correlation id, and make it visible for investigation. Target: business change and audit row in one database transaction, rolling back if the audit insert fails. | Two separate service-role requests are never described as transactional. The database part needs a separately approved migration. |
| 3 | **Invoice numbering: sequential per financial year**, database-allocated, atomic, unique, with idempotency, no reuse, defined handling of cancelled invoices, subject to **accountant validation**. `Date.now()` and random suffixes are not the final strategy; a random id is fine as an internal reference only. Distinguish tax invoices from other documents if their series differ. | Needs a migration (counter and idempotency key). Separately approved. |
| 4 | **ChatGPT owns Group A** (routing, permission resolution and enforcement, safe errors, audit handling, inventory concurrency, invoice-numbering preparation, regression tests). **Guest does not edit those files.** | Guest continues isolated frontend and documentation only. |

Migrations, staging migration-history reconciliation, audit-table and database-function changes, the invoice counter and idempotency schema, and the stock ledger are **infrastructure items needing separate approval**.

### Delivery phases approved (small and reviewable; not combined)
1. Custom-role routing and permission architecture
2. Centralized server-side authorization
3. Safe error handling
4. Audit handling
5. Inventory concurrency protection
6. Invoice-numbering implementation preparation
7. Regression and security tests

### Points raised by Guest against the baseline (for ChatGPT and the owner to resolve)
1. **My interim invoice-number proposal conflicts with decision 3.** Section 3.3 suggested a random suffix plus retry as an interim. Under decision 3 that would issue numbers that sit outside the final sequential series, and an issued number can never be reused. **Recommendation: do not issue real tax invoices from the current generator or from any interim scheme. Use the current generator on demo and staging data only, until the sequential allocator exists.** The "interim" in 3.3 should be read as demo-only hardening, if used at all.
2. **Vocabulary overlap.** Decision 1 introduces `manage_inventory` and `view_financial_reports`, while the seeded roles use `inventory`, `finance`, `accounting` and `reports`. The mapping between old and new identifiers must be written down before any guard uses either, so a role holding the old `inventory` does not gain `manage_inventory` by accident (the privilege-escalation risk in section 1.3).
3. **The owner's role editor cannot show the new identifiers yet.** `RoleManager.tsx` renders checkboxes for the fixed nine permissions, and `readPermissions` in `role-actions.ts` rejects anything outside that allow-list. "Owner grants `manage_dealers` to the inventory-manager role" therefore needs both files updated. They sit in the owner dashboard, which is ChatGPT-owned.
4. **"Immutable owner authorization" is only half in place.** `PROTECTED_ROLES` stops editing the `owner` and `customer` roles, but the owner's permission array is also seeded by a migration, and there is no database rule preventing a service-role write. Treat that as part of the infrastructure approval.
5. **Interim audit wording.** Under decision 2 a user is never told an operation failed when it succeeded. The "saved, audit pending" notice I suggested in section 2.4 should therefore be shown to administrators (for example in the owner dashboard or logs) and not as an error to the acting user.

### Frontend contract requests for ChatGPT (Guest-side work waits on these)
Guest will build against these only after ChatGPT confirms them in writing. None has been implemented.

| Phase | What the UI needs | Proposed shape |
|---|---|---|
| 1–2 | Server-computed permission set for navigation and controls | A `permissions: string[]` prop passed from `page.tsx`. The UI only reads it. |
| 3 | Error reference id shown to users | Action result stays `{ message?: string; error?: string }`. The reference id is part of the `error` text. |
| 5 | Concurrency token on stock edits | A hidden field (proposed name `expected_updated_at`) carrying the exact server-supplied string, and one form per record. |
| 6 | Invoice number and idempotency | A client-generated `request_id` hidden field per form render, and whether the UI should display the allocated number after creation. |

---

Priority order, following your instruction to put financial and inventory correctness first:
**S-4 invoices, S-5 stock, S-2 audit of money and stock, S-8 false success, S-9 dates, S-3 errors, S-6 and S-7, then S-1** (S-1 is a functional bug and a prerequisite for the planned permission features, so it is sequenced by dependency, not by money risk).

---

## 1. S-1: custom-role redirect loop and unenforced permissions

### 1.1 Root cause (by code reading)
Every entry point sends a custom-role user to `/dashboard/staff`, and that page then redirects them to `/dashboard/staff`.

| Step | File / function | What happens |
|---|---|---|
| 1. Sign in | `app/login/actions.ts` `signInAction`, last line | `redirect(dashboardPathForRole(profile.role))` |
| 1b. Already signed in | `app/login/page.tsx` lines 15–16 | same call |
| 1c. Email links | `app/auth/callback/route.ts` | same call |
| 2. Route choice | `lib/auth/authorization.ts` `dashboardPathForRole` | `owner` → `/dashboard/owner`, `customer` → `/dashboard/user`, **everything else → `/dashboard/staff`** |
| 3. Profile load | `getAuthenticatedProfile` | A role not in the 8 built-ins is accepted if a row exists in `app_roles` (user-session query, RLS allows authenticated reads). The user is authenticated and active, so this succeeds. |
| 4. Page guard | `app/dashboard/staff/page.tsx` lines 17–20 | `requireRole([...six built-in staff roles])` |
| 5. Failure | `authorization.ts` `requireRole` | Role not in the list, so `redirect(dashboardPathForRole(profile.role))`, which is `/dashboard/staff` **again** |

The browser follows the 307 redirect to the same URL until it gives up (expected: "too many redirects"; inferred, not observed).

**Why `RoleWorkspace` never renders:** `page.tsx:88` returns it only after `requireRole` has passed, which only the six built-in roles do, and each of those returns earlier. It is unreachable code.

**How such users exist:**
- The owner UI offers custom roles in both the invite form (`InviteStaffForm.tsx`) and the staff-access form (`OwnerDashboardView.tsx`), filtered only to exclude `owner` and `customer`.
- `inviteStaffAction` and `updateStaffAccessAction` accept any role present in `app_roles`.
- The role-catalog migration **dropped** `user_profiles_role_check`, and staging confirms `user_profiles` has no check or unique constraint on `role` (or `email`), so the database accepts any text.

**Why it was missed:** no test account has a custom role, and `RoleWorkspace` was written but never reachable.

### 1.2 Permission arrays (how they are stored and validated)

| Aspect | Finding |
|---|---|
| Storage | `app_roles.permissions text[] not null default '{}'`. Staging has 8 rows (the built-ins). |
| Vocabulary | **Code only**: `ALLOWED_PERMISSIONS` in `app/dashboard/owner/role-actions.ts` (`overview, sales, inventory, service, finance, accounting, staff, reports, settings`). The seed also uses `customer_portal`. |
| Database validation | **None.** No `CHECK` on the elements. The service role can store anything. |
| Write-time validation | `readPermissions()` allow-lists values in `createRoleAction` and `updateRolePermissionsAction`. `owner` and `customer` roles are protected. |
| Read / enforcement | Read only for display (`RoleManager.tsx`, `RoleWorkspace.tsx`, `owner/page.tsx`). **No guard, page or policy consults them.** |
| Granularity | Per **role**, not per user. Granting a permission affects everyone with that role. |
| Divergence | The seeded arrays do not match what each role can actually do (for example `sales_consultant` and `mechanic` hold `inventory` but have no inventory actions). |
| `manage_dealers` | Not in the vocabulary, so `readPermissions` would reject it today. Adding it needs only a code change (the database has no vocabulary check), not a migration. |

### 1.3 Important constraint on the design
**Do not map the existing coarse permissions onto the existing actions.** `sales_consultant` and `mechanic` already hold `inventory`; a guard that accepted "permission `inventory`" for the inventory-manager actions would **grant them privileges they do not have today**. Existing actions must keep their explicit role lists. Only **new** actions use the permission check, and permissions for them must be defined at action level (for example `manage_dealers`).

### 1.4 Proposed centralized approach
New module `lib/auth/permissions.ts` (server-only), deny by default:

```ts
getPermissions(profile): Promise<ReadonlySet<string>>   // owner: implicit full set; others: app_roles.permissions
                                                        // read per request via the user session; wrapped in React cache()
hasPermission(profile, permission): Promise<boolean>
requirePermission(permission): Promise<AuthenticatedProfile>   // server-side; redirects/throws when absent
requireStaffAdminClient({ roles?: StaffRole[], permissions?: Permission[] })  // extends lib/staff/admin.ts:
                                                        // allowed if role is listed OR permission is held
```
Principles:
- **The server is the boundary.** Every new privileged action calls the guard first. UI visibility comes from a permission set the **server** computes and passes down. The UI never decides.
- **Fresh per request, never cached in the JWT**, so a revocation takes effect on the next request.
- **Built-in behavior unchanged:** existing actions keep their role lists. Owner keeps implicit full access.
- **Database enforcement for new tables (needs a migration, later):** a `public.has_permission(text)` function plus RLS policies on the new dealer and purchase-order tables, accessed through the **user-session client**, not the service role. That way the database refuses the request even if an application check were missed. This is how the new BI tables should be built.
- **Per-role versus per-user grants** is a decision for you. Per-role needs no schema change. Per-user (for example "this one inventory manager may manage dealers") needs a `user_permissions` table.

### 1.5 Proposed fix for the loop (small, code only)
1. `app/dashboard/staff/page.tsx`: replace the `requireRole([...])` call with `getAuthenticatedProfile()`; redirect unauthenticated users to login, owners and customers to their own dashboards, keep every existing built-in branch unchanged, and render `RoleWorkspace` for any other valid role. This also makes `RoleWorkspace` reachable.
2. `RoleWorkspace.tsx`: read `app_roles` through the user-session client (RLS already allows it) instead of the service role.
3. Add tests for the routing decision as a pure function (for example `resolveLanding(role, builtIn)`), covering all 8 built-ins plus a custom role.

**Exact files (all ChatGPT-owned or shared):** `app/dashboard/staff/page.tsx`, `lib/auth/authorization.ts` (permission helpers only), `lib/staff/admin.ts`, `app/dashboard/staff/RoleWorkspace.tsx`, `app/dashboard/owner/role-actions.ts` (add `manage_dealers` to the vocabulary; audit permission changes), new `lib/auth/permissions.ts`, new tests.

---

## 2. S-2 and S-3: audit and error handling (no schema changes proposed)

### 2.1 Which operations produce audit records today

| Area | Actions | Audited | Notes |
|---|---|---|---|
| Owner | 10 | **9** | `exportOwnerReportAction` is **not** audited, although it exports leads with emails and phones |
| Roles | 3 | 3 | create, permissions updated, delete |
| Staff (sales, advisor) | 4 | 4 | lead update, claim, appointment update, walk-in create |
| **Operational** (job cards, parts, stock, finance, invoices, payments) | **12** | **0** | |
| Staff invitation (`inviteStaffAction`) | 1 | **0** | grants a role |
| Customer profile and service request | 2 | 0 | service request writes a `customer_records` row through the RPC |
| Public request | 1 | 0 | the lead row itself is the record |

Naming is inconsistent: owner actions use `lead.status_updated`, `inventory.created`; staff actions use `sales.lead_updated`, `service.appointment_updated`.

### 2.2 Where missing audit creates real risk
- **Highest:** payments, invoice creation, stock adjustments, finance approvals, and **staff invitation and role changes** (privilege grants). The table-level actor columns are partial:

| Table | Actor columns | Traceability |
|---|---|---|
| `invoices` | `created_by` | creator only; later status changes untraced |
| `payments` | `recorded_by` | good for who recorded it |
| `job_card_parts` | `added_by` | good |
| `spare_parts` | `created_by` only | **stock edits cannot be attributed** |
| `vehicle_inventory` | `updated_by` | last editor only, no history |
| `finance_applications` | `created_by`, `assigned_to` | **status changes cannot be attributed** |
| `workshop_job_cards` | `created_by` | updates untraced |
| `service_appointments`, `sales_leads` | none | rely on audit events |

- **No tamper resistance:** staging has no trigger on `owner_audit_events`, `invoices` or `payments`. The service role can edit or delete audit rows and financial rows. That matters for any later accounting or tax review.

### 2.3 Proposed consistent audit event (fits the existing `owner_audit_events` columns, no migration)
Fixed columns: `actor_id`, `action` (`domain.verb`, one naming convention), `entity_type`, `entity_id`. Put a versioned envelope in `details`:
```json
{ "schema": 1, "outcome": "success",
  "actor": { "id": "<uuid>", "role": "<role>" },
  "changes": { "status": { "from": "issued", "to": "paid" } },
  "context": { "action": "recordInvoicePaymentAction", "requestId": "<id>" } }
```
Never put secrets or full PII in it. Record changed fields and ids.

### 2.4 Should audit writes be transactional with the operation?
Today they cannot be: each Supabase call is a separate HTTP request and transaction, and both helpers ignore the returned `{ error }`.

| Option | Atomic | Needs migration | Verdict |
|---|---|---|---|
| A. Current (insert, ignore result) | No | No | Silent loss. Not acceptable for money or stock. |
| B. Check `{ error }`, log a structured server error, and report "saved, audit pending" | No | No | **Interim.** Detectable, but the operation is already committed. |
| C. Write the audit row **inside the same database function** | **Yes** | Yes | **Target for payments, invoices, parts issue and stock changes.** Three RPCs already exist as the natural place. |
| D. Database triggers | Yes | Yes | Actor is lost under the service role unless passed explicitly, so C is simpler. |

Recommendation: B now for everything, C for financial and stock operations once migrations are approved, plus append-only protection on the audit table.

### 2.5 Where raw database errors reach the browser

| Location | Mechanism | Example exposure |
|---|---|---|
| `owner/actions.ts` line 7 `err()` | returns `e.message`, used by all 9 catch blocks and the export action | `duplicate key value violates unique constraint "vehicle_inventory_stock_code_key"` when the owner re-uses a stock code |
| `staff/actions.ts` line 17 `err()` | same, 4 actions | `invalid input syntax for type uuid: "<text>"` |
| `user/actions.ts` lines 77, 137 | `e.message` in the catch | raw database or RPC text to a **customer** |
| `lib/owner/admin.ts`, `lib/staff/admin.ts` | thrown messages returned through the above | "Add SUPABASE_SERVICE_ROLE_KEY to the server environment" reveals configuration |

Already correct: `operational-actions.ts`, `role-actions.ts`, `inviteStaffAction` and `request/actions.ts` return fixed messages (the invite and request actions log details server-side, a good model).

### 2.6 Proposed safe response
A single helper (for example `lib/actions/safe-error.ts`):
- Map **known** cases to fixed, specific messages: Postgres `23505` → "That value already exists", `23503` → "A related record is missing", `22P02`/`22007`/`22003` → "One of the values is not valid", `42501` → "You do not have permission", authorization failures → "You are not authorized for this action".
- Everything else returns a generic message plus a short **reference id**.
- Server side, log `{ referenceId, action, actorId, role, code, constraint, hint }`. Do **not** log Postgres `details` (it can contain row values), the full message, secrets or the request body.
- The action result keeps its contract `{ message?, error? }`; the reference id is part of the `error` text.

---

## 3. S-4: invoice number generation

### 3.1 What the code does
`createInvoiceAction` in `app/dashboard/staff/operational-actions.ts`:
```ts
const invoiceNumber = `UYA-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;
```
Then it calls the RPC `create_invoice_with_item`.

| Question | Answer (evidence) |
|---|---|
| Method | Calendar year of the **server's** timezone, plus the last 6 digits of the millisecond clock. Those digits equal `ms mod 1,000,000`, so the suffix **repeats every 1,000 seconds** (about 16.7 minutes). |
| Uniqueness enforced by the database? | **Yes.** `invoice_number text not null unique`, constraint `invoices_invoice_number_key` (migration line 85; confirmed on staging). |
| Concurrency | Two creations in the same millisecond produce the same number; the database lets one succeed and rejects the other with `23505`. Rows never duplicate silently. |
| Collision or retry handling | **None.** The RPC error becomes the generic "Invoice could not be created. Verify the invoice migration is applied…". That message is misleading. The user must resubmit; the new millisecond almost always succeeds. |
| Can the same invoice be created twice? | **Yes, as a business duplicate.** There is no idempotency key. The form disables its button while pending, which prevents most double-clicks, but a second tab, a retry after a timeout, or back and re-submit would create a second invoice with a different number. |
| Sequential and gap-free? | **No.** Numbers are time-derived. For Indian GST, invoice serial numbers must generally be consecutive and unique within a financial year (April to March); this one uses the calendar year. **I am not giving tax advice. Confirm the requirement with your accountant.** |

### 3.2 Are my earlier probability estimates justified?
Yes. Assumption: invoices fall at effectively random points within the 1,000-second cycle, and a collision means any two invoices in the same calendar year share the suffix (`N = 1,000,000`). I checked three ways:

| Invoices per year | Birthday formula `1−exp(−n(n−1)/2N)` | Exact product | Simulation, uniform | Simulation, business hours only |
|---|---|---|---|---|
| 50 | 0.12% | 0.12% | 0.13% | 0.13% |
| 100 | 0.49% | 0.49% | 0.45% | 0.63% |
| 250 | 3.07% | 3.07% | 2.95% | 3.43% |
| **500** | **11.7%** | 11.7% | 11.4% | 11.9% |
| **1,000** | **39.3%** | 39.3% | 39.0% | 40.1% |
| 2,000 | 86.5% | 86.5% | 86.7% | 86.5% |

(Simulation: 4,000 trials per row; business-hours case uses 300 working days, 10:00 to 19:00.) **Caveat:** a collision is a failed create that succeeds on retry, **not** data corruption. For a single showroom the realistic volume may be well below 500 a year, so the practical effect is occasional, confusing failures.

### 3.3 Recommended solution
- **Target (needs a migration, later):** generate the number **inside** `create_invoice_with_item` from a per-financial-year counter (row-locked `update … returning`, or a sequence), and add an idempotency key parameter with a unique constraint so a retry returns the original invoice. Agree the numbering format and gap policy with the accountant first.
- **Interim without a schema change:** (1) draw the suffix from `crypto.randomUUID()` or similar (for example 8 base-32 characters) instead of the clock; (2) retry up to 3 times on `23505`; (3) replace the misleading error text; (4) derive the year (or financial year) in IST, not server-local. This removes collisions and the false error, but it does **not** make numbers sequential and does **not** stop business duplicates.

---

## 4. S-5 to S-9: operational correctness

### 4.1 S-5: lost stock updates (priority: inventory correctness)
- **Safe path:** `consume_job_card_part` locks the part row (`for update`) and decrements atomically, with a price snapshot. Correct.
- **Unsafe path:** `updateSparePartStockAction` and `updateVehicleStockAction` (and the owner's `updateInventoryAction`) write an **absolute** quantity from a stale view. Timeline: stock 10 → manager loads page (10) → mechanic issues 3 (7) → manager saves "10" → stock is 10 but `job_card_parts` records 3 issued, so stock is overstated by 3 and nothing records the change.
- **No movement ledger** and no actor on `spare_parts` edits (see 2.2).
- **Fix without a schema change:** optimistic concurrency. Send the `updated_at` the user saw (as the exact string from the server) and update with `.eq('updated_at', expected)`; if no row matches, return "This record changed since you loaded it. Refresh and try again." The stock forms then need to be per-row (my UI work, after approval).
- **Fix with a migration (target):** adjust by a signed **delta** through an RPC with a reason, locking the row and writing a stock-movement row and an audit row in one transaction.

### 4.2 S-6: unnecessary service-role use

| Use | File | Needed now? | Change |
|---|---|---|---|
| Customer updates own profile | `user/actions.ts` lines 41–56 | **No.** RLS policy "Users update own contact fields" exists, and the staging test showed self-promotion to owner is blocked (42501). The service-role path is chosen whenever the key is present. | Always use the session client. The fallback code is already there. |
| `RoleWorkspace` reads `app_roles` | `RoleWorkspace.tsx` | **No.** RLS allows authenticated reads. | Use the session client. |
| Public blog reads published articles | `lib/content/articles.ts` | Not strictly; needs an RLS policy for published rows. | Migration, optional. |
| Public request inserts a lead | `request/actions.ts` | Narrow and validated; could become a restricted RPC. | Migration, optional; add rate limiting (CG-03). |
| Owner and staff dashboards and actions | many | By design: those tables have **no** staff RLS policies at all, so the app code is the only authorization layer. | Long-term: per-role RLS plus the session client. Large design, not now. |

### 4.3 S-7: staff invitation validation (`inviteStaffAction`, `app/login/actions.ts`)
Gaps:
- No email format check and no length limit on `full_name`.
- No check whether a profile for that email already exists. The final `upsert` is keyed on whatever user id Auth returns and overwrites the role. **Whether Supabase refuses to invite an already-registered email is Not verified:** the Supabase documentation search returned nothing on it.
- No audit event.
- `siteUrl()` is called with no try/catch. In production with `NEXT_PUBLIC_SITE_URL` unset, it throws an unhandled error and the owner sees a generic failure page.
- No rate limit on invitations (owner-only, so low risk).

Notes in its favor: owner and active checks, role validated against `app_roles`, `owner` and `customer` blocked. If the final profile upsert fails, the new user keeps the default `customer` profile created by the `on_auth_user_created_profile` trigger, so it **fails safe**, with no privilege escalation.
Proposed: validate email and name length, refuse when a profile for the email exists, add an audit event, catch the `siteUrl()` error.

### 4.4 S-8: updates that report success when nothing changed

| Action | Row check | Result |
|---|---|---|
| `updateLeadStatusAction`, `updateInventoryAction`, `updateAppointmentAction`, `updateArticleStatusAction` (owner) | **No** | Success message for a non-existent id |
| `updateServiceAppointmentStatusAction` (staff) | **No** | Same; **also a blank notes field overwrites existing notes with null** |
| `updateStaffAccessAction` (owner) | Pre-lookup, update unchecked | Low risk |
| `updateSalesLeadAction`, `claimSalesLeadAction`; all update actions in `operational-actions.ts` | **Yes** (`.select('id').maybeSingle()`) | Correct |

Fix: add `.select('id').maybeSingle()` and report "not found"; keep existing notes when the field is blank, unless an explicit "clear" is chosen.

### 4.5 S-9: UTC versus India date handling

| Place | Behavior | Problem |
|---|---|---|
| `staff/actions.ts` `isValidServiceDate` | UTC today | Rejects or accepts the wrong day for 5.5 h each night |
| `owner/actions.ts` `isValidServiceDate` | UTC today | Same, and a duplicate implementation |
| `user/actions.ts`, `request/actions.ts` | IST | Correct, but two more copies |
| RPC `submit_customer_service_request` | IST in the database | Correct |
| `createInvoiceAction` | date regex only; year from server-local clock | Invoice number year may differ from India's; any date such as year 1900 or 9999 is accepted |
| `invoices.issue_date`, `payments.payment_date` defaults | `current_date` | Database timezone (UTC by default), not IST |

Fix: one shared helper (`todayInIST`, `isValidDateOnly`, `isTodayOrFutureIST`), replacing the five copies; apply a sensible window to financial dates. My UI helper `app/dashboard/istDate.ts` could be promoted to that shared module.

---

## 5. Proposed change set (requires your approval; nothing below has been done)

**A. Code only, no migration (ChatGPT-owned files; recommend ChatGPT implements, or hand them to Guest explicitly):**

| # | Change | Exact files |
|---|---|---|
| A1 | Fix redirect loop; make `RoleWorkspace` reachable and use the session client | `app/dashboard/staff/page.tsx`, `app/dashboard/staff/RoleWorkspace.tsx` |
| A2 | Permission module; extend the staff guard; add `manage_dealers` | new `lib/auth/permissions.ts`; `lib/auth/authorization.ts`, `lib/staff/admin.ts`, `app/dashboard/owner/role-actions.ts` |
| A3 | Invoice numbering interim fix and retry | `app/dashboard/staff/operational-actions.ts` |
| A4 | Optimistic concurrency for stock and vehicle updates | `operational-actions.ts`, `owner/actions.ts` (+ Guest UI change in `StaffOperationalViews.tsx`) |
| A5 | Audit helper that checks errors; add audit to operational actions, invitation and export | new `lib/audit/log-audit.ts`; `operational-actions.ts`, `owner/actions.ts`, `staff/actions.ts`, `app/login/actions.ts` |
| A6 | Safe error helper; replace raw messages | new `lib/actions/safe-error.ts`; `owner/actions.ts`, `staff/actions.ts`, `user/actions.ts`, `lib/owner/admin.ts`, `lib/staff/admin.ts` |
| A7 | Row-count checks; preserve notes | `owner/actions.ts`, `staff/actions.ts` |
| A8 | Customer profile update uses the session client | `user/actions.ts` |
| A9 | Invite validation | `app/login/actions.ts` |
| A10 | Shared IST date helper replacing five copies | new `lib/dates/ist.ts`; `staff/actions.ts`, `owner/actions.ts`, `user/actions.ts`, `request/actions.ts` |
| A11 | Tests for each | new files under `tests/` |

**B. Needs migrations (not requested now; listed so the dependencies are visible):** invoice counter plus idempotency key; stock delta RPC and movement ledger; audit writes inside the three RPCs and append-only audit table; `updated_by` columns; `has_permission()` with RLS for the new BI tables; optional per-user permissions table.

**C. Guest UI follow-ups after A is approved:** per-row stock forms carrying the concurrency token, showing the error reference id, and server-computed permission-driven navigation.

### Decisions (all four now resolved, see section 0)
1. Permission grants: **per role**, granular identifiers.
2. Audit: **transactional is the target**; interim is complete, log loudly, never report a false failure.
3. Invoice numbering: **sequential per financial year**, accountant to validate.
4. Group A: **ChatGPT implements.** Guest does not edit those files.

### Not verified
Runtime behavior of any item; whether Supabase refuses inviting an already-registered email; production database state; the legal requirements for invoice numbering.
