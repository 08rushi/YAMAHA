# Backend & Architecture Audit — CG-01 / CG-02

**Date:** 2026-11-05  
**Auditor:** ChatGPT  
**Workspace:** `C:\Core\YAMAHA_3rd_Agent`  
**Branch / HEAD:** `feature/YAMAHA/chatGpt` / `589b4c3`  
**Audit mode:** Read-only source review; no application code, SQL or database changed.  
**Scope:** Customer/staff/owner server actions, auth helpers, role catalogue, core RLS/grants, customer service-request RPC, staff operational migration and appointment/job-card lifecycle.

> This is a source-code audit, not a live penetration test or database verification. Supabase migrations and actual runtime/RLS behavior have not been executed against a disposable database as part of this audit.

---

## Executive summary

The application has a useful server-side authorization foundation: authenticated profile lookup is tied to `auth.getUser()`, inactive profiles are rejected, role-specific helpers enforce built-in role membership, service-role clients are created in server-only modules, and the customer service-request RPC derives customer identity from `auth.uid()`.

However, several important controls are incomplete or inconsistent:

1. Appointment status updates accept any valid enum value without enforcing a transition graph.
2. Workshop job cards are created on appointment insert, but later appointment status changes do not synchronize the related job card.
3. The appointment trigger initializes newly created cards as `queued` for every non-cancelled appointment, even when the appointment was inserted as `in_progress` or `completed`; the backfill uses different mapping rules.
4. Audit helper calls ignore Supabase's returned `error` field, so audit writes can fail silently while the action reports success.
5. Several update actions do not verify that a row was actually updated and may report success for a nonexistent/stale ID.
6. Staff/owner actions rely broadly on the service-role key; this makes application-level role checks the main authorization barrier for operational tables.
7. Custom-role permissions are stored and displayed as catalogue data, but the reviewed server authorization helper does not enforce those permission arrays.
8. Public enquiry protection relies on a honeypot and input validation; no server-side rate limit is present in the reviewed action.

No critical direct unauthenticated privilege-escalation path was confirmed from the reviewed code. The findings below require remediation/design decisions before production hardening.

---

## CG-01 — Authorization and data-access findings

### AUTH-01 — Service-role access is the default for staff and owner mutations
**Severity:** High — architectural risk  
**Evidence:**
- `lib/staff/admin.ts:13-26` checks active profile and allowed role, then creates a Supabase service-role client.
- `lib/owner/admin.ts:6-14` checks owner role and active profile, then creates a service-role client.
- Most staff/owner actions use these helpers.

**Impact:** RLS and table grants are bypassed for these operations. Every action must correctly implement role, record ownership, input validation and row scoping. A future action that forgets a check can access any row available to service_role.

**Recommendation:** Prioritize replacing service-role CRUD with the authenticated user-scoped client plus least-privilege RLS policies where practical. For operations requiring elevated privileges, use narrowly scoped RPCs with explicit actor/role checks and fixed search_path. This is a staged architecture change, not a blanket rewrite.

**Current protection:** The helpers verify a signed-in user profile, active status and exact built-in role before returning the admin client. Owner actions similarly require `owner`. This is a positive control, but it does not eliminate the blast-radius risk.

### AUTH-02 — Custom-role permission arrays are not enforced by the reviewed server authorization helper
**Severity:** High — authorization model gap  
**Evidence:**
- `lib/auth/authorization.ts:21-24` checks that a non-built-in role exists in `app_roles`, but does not load or evaluate its `permissions`.
- `requireRole()` checks only exact role names.
- `requireStaffAdminClient()` accepts only the six built-in staff role strings.
- `app_roles.permissions` is populated in `20261017120000_role_catalog_permissions.sql`.

**Impact:** A custom role may be recognized for routing/workspace display, but its permission list is not an authorization grant enforced by these helpers. Conversely, custom-role users cannot use actions guarded by the built-in StaffRole list. The permission catalogue can be mistaken for effective authorization.

**Recommendation:** Decide whether custom roles are display-only or truly permission-driven. If permission-driven, introduce a server-side permission guard that loads the role permissions from trusted DB state on each request/action and apply it consistently to data queries and mutations. Do not rely on UI hiding.

### AUTH-03 — Customer profile mutation unnecessarily prefers service-role access
**Severity:** Medium — least-privilege concern  
**Evidence:** `app/dashboard/user/actions.ts:19-24, 42-70` creates a service-role client when configured, then updates the authenticated user's own profile row. The fallback uses the authenticated client and own-row RLS.

**Impact:** The current row filter uses `profile.id` obtained from `requireRole(['customer'])`, so no direct cross-user update was identified. However, the elevated client is unnecessary because the migration grants authenticated users update rights only to `full_name, phone` and an own-row policy exists.

**Recommendation:** Use the authenticated Supabase client consistently for this self-service update. Retain the own-row filter and verify affected-row behavior.

### AUTH-04 — Error messages may expose raw backend details
**Severity:** Medium — information disclosure / UX hardening  
**Evidence:**
- `app/dashboard/user/actions.ts:75-77, 132-134` returns `e.message`.
- `app/dashboard/staff/actions.ts:16-18` returns `e.message`.
- `app/dashboard/owner/actions.ts:7` returns `e.message`.

**Impact:** Supabase/PostgREST/SQL errors may reveal schema, constraint or implementation details to users.

**Recommendation:** Return stable, safe user-facing messages; log diagnostic details server-side with correlation IDs and without secrets/PII. Preserve known validation messages deliberately rather than returning arbitrary database text.

### AUTH-05 — Custom role permission updates do not protect system staff roles
**Severity:** Medium — role administration integrity  
**Evidence:** `app/dashboard/owner/role-actions.ts:98-125` blocks only `owner` and `customer` in `updateRolePermissionsAction`. `deleteRoleAction` separately checks `is_system=false` at lines 129-165.

**Impact:** An owner can update permission arrays for system roles such as `sales_consultant` or `mechanic`, even though the UI/task intent appears to distinguish custom roles. These arrays are not currently enforced by `requireStaffAdminClient`, so this may create misleading configuration rather than immediate privilege escalation.

**Recommendation:** If system role permissions are intended immutable, fetch `is_system` and reject updates to system roles. If editable by design, document that explicitly and wire permission enforcement consistently.

### AUTH-06 — Audit writes can fail silently
**Severity:** High — auditability / operational integrity  
**Evidence:**
- `app/dashboard/staff/actions.ts:28-47` awaits `db.from(...).insert(...)` inside try/catch but never inspects the returned `error`.
- `app/dashboard/owner/role-actions.ts:28-45` has the same pattern.
- `app/dashboard/owner/actions.ts:9` awaits the insert without checking the returned result; Supabase client normally returns `{ error }` rather than throwing for DB errors.

**Impact:** The business mutation can succeed while its audit event is not persisted, with no signal to the operator. Catch blocks do not handle ordinary Supabase returned errors.

**Recommendation:** Define audit failure policy by action criticality. At minimum inspect and log the returned error safely. For high-risk operations (staff access/role changes, financial payments, inventory adjustments), consider an atomic database function that writes both mutation and audit event in one transaction. Do not falsely report an audited operation if the audit record failed.

### AUTH-07 — Public request action has no server-side rate limiting
**Severity:** High — abuse/spam control gap  
**Evidence:** `app/request/actions.ts:28-81` validates form data and checks a honeypot, then inserts through service_role. No IP/account/token bucket, request throttling or provider rate limit is present in the action.

**Impact:** An attacker can automate valid-looking requests and create lead spam/storage abuse. Honeypot fields are useful but can be bypassed.

**Recommendation:** Add a deployment-compatible server-side rate limit (for example, a database-backed or approved edge/runtime limiter), plus payload limits and abuse telemetry. Do not add paid dependencies without user approval. Test legitimate bursts and repeated abuse.

### AUTH-08 — Public action assumes input is a non-null object
**Severity:** Low — robustness  
**Evidence:** `app/request/actions.ts:28-33` accesses `input.website` before validating the runtime shape. TypeScript types do not validate an untrusted server-action payload.

**Impact:** A malformed direct invocation can throw before the action returns its controlled error result.

**Recommendation:** Validate that the argument is a non-null object and validate individual fields before property access. Treat server-action input as untrusted.

### AUTH-09 — Several mutation actions do not confirm an affected row
**Severity:** Medium — correctness / false success  
**Evidence:**
- `app/dashboard/staff/actions.ts:182-212` updates an appointment by ID but does not select/verify an affected row.
- `app/dashboard/owner/actions.ts:10-18` includes lead, inventory, appointment and article updates that check `error` but generally do not confirm a row was matched.
- Some other actions do use `.select(...).maybeSingle()`, demonstrating a safer pattern.

**Impact:** A stale, malformed or nonexistent ID can yield no database error while the action reports success and may write an audit event for a record that was not changed.

**Recommendation:** For mutations expected to target one row, append `.select('id').maybeSingle()` and require a returned row. Return a safe not-found/stale-record message. Use compare-and-set conditions for state transitions.

### AUTH-10 — Lead assignment update is better protected against concurrent claims
**Severity:** Positive control  
**Evidence:** `app/dashboard/staff/actions.ts:102-113, 152-166` applies an assignment predicate in the UPDATE itself and checks the returned row.

**Assessment:** This reduces the race where two sales consultants claim or update the same unassigned lead. Preserve this conditional-update pattern.

---

## CG-02 — Appointment and workshop lifecycle findings

### LIFE-01 — Appointment status updates accept arbitrary valid enum transitions
**Severity:** High — business workflow integrity  
**Evidence:**
- `app/dashboard/staff/actions.ts:182-203` accepts any of `requested, confirmed, in_progress, completed, cancelled`.
- `app/dashboard/owner/actions.ts:14` accepts the same values.
- The database status check validates the enum but not the transition from the previous state.

**Impact:** A completed/cancelled appointment can be moved back to requested/confirmed, or an appointment can jump directly from requested to completed. This can invalidate reporting and job-card state.

**Recommendation:** Define an approved transition graph and role-specific permissions, then enforce transitions server-side atomically (prefer an RPC or conditional update that checks the current state). Obtain business approval before finalizing the graph.

### LIFE-02 — Appointment updates do not synchronize the linked workshop job card
**Severity:** High — cross-workflow consistency  
**Evidence:** `20261105082906_staff_operational_workflows.sql:344-359` creates a job card only with an AFTER INSERT trigger. No AFTER UPDATE trigger or shared status RPC synchronizes later appointment changes.

**Impact:** Cancelling an appointment can leave its linked job card `queued` or `in_progress`; completing an appointment does not automatically complete/close its job card. Mechanics may continue work on a cancelled booking or dashboards can disagree.

**Recommendation:** Define an explicit appointment-to-job-card lifecycle mapping. Prefer a transactional RPC or carefully designed trigger that handles status updates and records exceptions. Decide what happens if a job card has already progressed when the appointment is cancelled; do not blindly overwrite mechanic progress.

### LIFE-03 — Insert trigger and historical backfill use inconsistent status mapping
**Severity:** Medium — data consistency  
**Evidence:**
- Trigger lines 344-352 sets `cancelled` only when appointment is cancelled; every other status maps to `queued`.
- Backfill lines 365-374 maps `completed` to `completed`, `in_progress` to `in_progress`, `cancelled` to `cancelled`, and remaining states to `queued`.

**Impact:** A newly inserted appointment already in `in_progress` or `completed` receives a `queued` job card, while an equivalent historical row backfilled by the migration gets a different job-card status.

**Recommendation:** Extract one canonical mapping and use it consistently in trigger and backfill. Test all appointment states.

### LIFE-04 — Job-card status transitions are also not constrained
**Severity:** High — workshop process integrity  
**Evidence:** `app/dashboard/staff/operational-actions.ts:49-68` restricts mechanics to assigned, nonterminal job cards and valid status values, but does not validate the previous status against an allowed transition graph.

**Impact:** A mechanic can move a card from `diagnosing` directly to `completed`, bypassing `quality_check`, or move between states in an unintended order. The database check only validates the status vocabulary.

**Recommendation:** Approve a job-card state machine with service-advisor/mechanic responsibilities, then enforce it in a database transaction/RPC or conditional update. Define reopen/cancel behavior explicitly.

### LIFE-05 — Manual job-card creation is not linked to an appointment
**Severity:** Medium — relationship/traceability  
**Evidence:** `createWorkshopJobCardAction` in `app/dashboard/staff/operational-actions.ts:23-47` inserts a job card without `appointment_id`.

**Impact:** This is valid for walk-ins, but if the action is used for an existing appointment it can create a second, unlinked workshop record. No duplicate detection or explicit source distinction exists in this action.

**Recommendation:** Confirm whether this action is strictly for walk-ins. If so, record source/creation reason and make the UI explicit. If it can convert an appointment, require and persist `appointment_id` with uniqueness/atomic checks.

### LIFE-06 — Trigger loses staff actor provenance for service-role-created appointments
**Severity:** Medium — auditability  
**Evidence:** Trigger inserts `created_by = auth.uid()` at migration line 351. Staff/owner appointment actions use service-role clients returned by admin helpers; these requests generally do not carry the staff user's Supabase JWT into the service-role client. Those appointments also do not set `created_by` themselves.

**Impact:** The automatically created job card can have a null `created_by`, even though a staff/owner initiated the appointment. Customer RPC calls run as a SECURITY DEFINER function and can retain the authenticated JWT subject, but service-role calls differ.

**Recommendation:** Pass the authenticated actor explicitly into a trusted appointment-creation RPC or persist actor on the appointment before the trigger fires. Do not infer the actor from service-role `auth.uid()`.

### LIFE-07 — Mechanic start timestamp can be reset by subsequent edits
**Severity:** Low/Medium — operational metrics  
**Evidence:** `app/dashboard/staff/operational-actions.ts:59-63` sets `started_at = now()` whenever the submitted status is `in_progress`.

**Impact:** Updating diagnosis/notes while keeping status `in_progress` resets the start time, corrupting duration metrics.

**Recommendation:** Set `started_at` only on a transition into `in_progress` and preserve the original value on subsequent edits. Use a DB-side transition function to avoid race conditions.

### LIFE-08 — Appointment create paths have different provenance and status behavior
**Severity:** Medium — consistency  
**Evidence:**
- Customer RPC creates `requested` appointment and stores `customer_id/source` only in the draft relationship migration.
- Staff advisor action creates `confirmed` appointment without setting `source`, `customer_id` or `created_by`.
- Owner action creates appointment with default status and no explicit actor/source.
- Draft migration supplies `source='walk_in'` default, which can misclassify staff-created appointments unless the source is explicitly set.

**Impact:** Downstream reporting and customer linkage may not distinguish customer portal, walk-in, phone and website-originated appointments consistently.

**Recommendation:** Define a canonical appointment creation contract with explicit source, customer linkage (when known), creator identity and initial status for every channel. Validate all creation paths against it.

---

## Additional observations / positive controls

- `getAuthenticatedProfile()` uses `supabase.auth.getUser()` rather than trusting a client-supplied user ID, then loads the profile by that authenticated ID.
- Inactive profiles are rejected before role actions.
- Customer RPC checks `auth.uid()`, customer role, active status, phone, date, slot and notes length; it does not trust caller-supplied customer identity.
- The customer RPC uses SECURITY DEFINER with empty search_path, explicit function ownership, and execute grants restricted to authenticated.
- New operational tables have RLS enabled, anon/authenticated privileges revoked, and service_role privileges granted.
- `consume_job_card_part` checks active mechanic identity and assignment in SQL, locks the job card and stock row, and updates stock plus usage record atomically.
- `record_invoice_payment` locks the invoice and calculates recorded payments before inserting, protecting against concurrent overpayment.
- Lead claim/update uses conditional UPDATE filters to handle concurrent claims.

## Recommended remediation order

1. **P0 / before operational production use:** LIFE-01, LIFE-02, LIFE-04 — state transitions and appointment/job-card consistency.
2. **P1 / security and auditability:** AUTH-01 staged least-privilege plan, AUTH-02 custom-role decision, AUTH-06 audit error detection, AUTH-07 rate limiting.
3. **P1 / correctness:** AUTH-09 affected-row checks, LIFE-03 consistent status mapping, LIFE-06 actor provenance.
4. **P2 / hardening:** AUTH-03 remove unnecessary service-role profile update, AUTH-04 safe error mapping, AUTH-05 system-role protection, AUTH-08 runtime input guard, LIFE-05 walk-in/appointment distinction, LIFE-07 timestamp preservation, LIFE-08 canonical appointment source contract.

## Business decisions required before implementation

1. Which appointment transitions are permitted? Is `requested -> completed` ever allowed?
2. Can appointments be cancelled after a job card is assigned or work has started? If yes, should the card become `cancelled`, remain active with a warning, or require service-advisor resolution?
3. Must every appointment have exactly one job card, including customer requests? Current trigger says yes.
4. Is manual job-card creation strictly for walk-ins, or can it represent an existing appointment?
5. Who may transition a job card to `quality_check` and `completed`? Should mechanic be allowed to mark completed directly?
6. Are system-role permissions intended to be immutable?
7. Should audit persistence failure block high-risk mutations, or should the system queue/retry audit events?

## Verification limitations

- No live Supabase database was queried or changed during this audit.
- No migration was applied.
- No RLS negative test, real PostgreSQL rollback test, or concurrency test was executed.
- Findings are based on the source snapshot at commit `589b4c3` plus the current local task documentation.
- The public request action was reviewed as a public-facing service-role write path; a full deployment-runtime rate-limit design remains a separate CG-03 task.

## Files reviewed

- `lib/auth/authorization.ts`
- `lib/staff/admin.ts`
- `lib/owner/admin.ts`
- `app/dashboard/user/actions.ts`
- `app/dashboard/staff/actions.ts`
- `app/dashboard/staff/operational-actions.ts`
- `app/dashboard/owner/actions.ts`
- `app/dashboard/owner/role-actions.ts`
- `app/request/actions.ts`
- `supabase/migrations/20261016223741_auth_customer_access.sql`
- `supabase/migrations/20261016225023_owner_dashboard_operations.sql`
- `supabase/migrations/20261017120000_role_catalog_permissions.sql`
- `supabase/migrations/20261029110125_atomic_customer_service_request.sql`
- `supabase/migrations/20261029180500_service_appointment_relationships.sql`
- `supabase/migrations/20261105082906_staff_operational_workflows.sql`


---

# Follow-up — Approved business rules and implementation design (2026-11-05)

**Status:** Design update only. The user has confirmed the cancellation pricing and approval policy and direct mechanic completion. No application code, SQL migration, or database has been changed.

## A. Business decisions confirmed by the showroom owner

1. The owner configures a fixed basic-service cancellation charge.
2. An appointment may be cancelled after a workshop job card is assigned or work has started.
3. Before a mechanic starts work, the service advisor may process cancellation. The configured basic-service cancellation charge remains payable.
4. Once mechanic work has started, owner approval is mandatory before cancellation can be finalized.
5. If work has already been performed, the customer owes the configured basic-service charge plus the value of work already performed.
6. A mechanic may mark an assigned job card directly as completed. A mandatory quality-check state is not required.

The exact amount/valuation method for work already performed, the cancellation payment timing, and whether a cancellation request may be rejected remain to be confirmed before implementation.

## B. Revised cancellation design

### B1. Do not treat cancellation as a simple status overwrite

The existing appointment enum does not contain cancellation-request or approval states. Do not overload `cancelled` to represent a request awaiting owner approval.

Recommended logical flow:

- Before work starts: service advisor requests/processes cancellation; server confirms no work-start evidence exists; server snapshots the current owner-configured fixed charge; cancellation is finalized and the receivable is recorded.
- After work starts: service advisor submits a cancellation request with a reason; appointment/job card remain operational while approval is pending; owner approves or rejects; approval finalizes cancellation and snapshots the fixed charge plus recorded work performed.
- Once finalized: preserve the appointment, job card, mechanic notes, parts usage, labour/work records, cancellation decision and outstanding amount. Do not delete records or reverse genuine stock consumption merely because the appointment is cancelled.
- Payment settlement must be tracked separately from cancellation status. A customer owing a cancellation balance must not cause the financial record to disappear.

### B2. Charge calculation

At the point cancellation is approved/finalized, snapshot:

`cancellation_total = configured_basic_service_charge + approved_work_performed_amount`

- The basic charge must be read from trusted owner-managed configuration, never supplied by the browser.
- Store the applied amount as a snapshot so a later owner price change cannot rewrite historical cancellation charges.
- Work-performed amount must come from recorded labour/services and consumed/used parts, with a defined pricing source. Do not estimate it from appointment status or elapsed time alone.
- Store component amounts, currency, calculation timestamp, actor and reason for auditability.
- Avoid double-charging parts already included in a labour/service package.
- Use integer minor currency units (e.g. paise) or an established decimal-money convention; never use floating-point arithmetic for money.
- Payment status and outstanding balance should be derived/updated transactionally with the cancellation charge record.

**Open business rule:** The owner must decide whether work-performed value is based on standard labour/parts catalogue prices, mechanic-entered actual work subject to owner approval, or another pricing rule. The fixed basic cancellation charge amount and currency also need to be configured.

### B3. Authorization and concurrency

- Service advisor can initiate cancellation before work starts.
- After work has started, only an owner-authorized server action/RPC can approve final cancellation.
- Mechanic cannot approve cancellation or edit the owner-configured fixed fee.
- Server must re-read appointment and job-card state inside the transaction. Never trust a client-supplied `hasStarted` flag.
- The cancellation approval operation must use row locking or a compare-and-set predicate to prevent a race with mechanic completion, parts consumption, or a second cancellation request.
- If a mechanic completes the job while cancellation approval is pending, owner approval must re-evaluate the latest state and actual work record before deciding.
- Record requester, approver, timestamps, reason, charge breakdown, and payment references.
- A finalized cancelled job card is terminal for ordinary mechanic updates. Corrections/reopening, if needed, should be a separate owner-controlled audited operation.

## C. Revised lifecycle proposal

This is a proposed state/permission model, not a claim that all these states already exist in the database.

### Appointment

- `requested -> confirmed`
- `confirmed -> in_progress` only when workshop work actually starts (or an explicitly approved operational equivalent).
- `in_progress -> completed` when the service workflow is complete.
- `requested|confirmed -> cancelled` via pre-work cancellation flow.
- `in_progress -> cancelled` only after owner approval and charge snapshot.
- `completed` and `cancelled` are terminal for ordinary status actions.

A cancellation request awaiting owner decision should be represented separately (request/approval record or explicit cancellation metadata), not by prematurely changing the appointment status to `cancelled`.

### Workshop job card

- `queued -> assigned`
- `assigned -> diagnosing|in_progress` according to the existing operational vocabulary and actual workflow.
- `diagnosing -> in_progress` where that step is used.
- `assigned|queued -> cancelled` for an eligible pre-work cancellation.
- `in_progress|diagnosing -> cancelled` only after owner approval and financial/work snapshot.
- `in_progress|diagnosing -> completed` may be performed directly by the assigned mechanic; no mandatory `quality_check` gate.
- `completed` and `cancelled` are terminal for ordinary mechanic updates.

Implementation must reconcile the exact existing database enum/check constraints before adopting this proposal. The status transition must be checked against the persisted previous status, actor role, assignment and work evidence in the same transaction.

## D. CG-03 — Audit-event reliability and public enquiry abuse controls

### D1. Audit event persistence

Verified issue remains AUTH-06: Supabase insert calls return an object containing `error`; the current helper patterns await the call but do not inspect that returned field.

Recommended policy:
- For staff access changes, role/permission changes, payment/refund operations, inventory consumption/adjustment, cancellation approval and other high-impact financial/authorization actions: mutation and audit event should be committed atomically in one database transaction/RPC. If the audit insert cannot be persisted, the business mutation must fail/roll back.
- For lower-risk operational updates: inspect returned audit errors, emit structured server-side diagnostics with a correlation ID, and alert/monitor. Do not silently swallow errors.
- Never log secrets, full payment details, authentication tokens, or unnecessary customer PII.
- Audit records should capture actor ID/role, action, entity type/ID, timestamp, outcome, and a minimal before/after delta where justified.
- Do not rely on a client-provided actor ID. Derive it from the authenticated server context or pass it through a trusted, role-checked RPC.

**Decision still required:** Should audit persistence failure block every audited mutation, or only the high-risk classes above? Recommendation is atomic/blocking for high-risk actions and explicit error telemetry for lower-risk actions.

### D2. Public enquiry rate limiting

Verified issue remains AUTH-07: the public enquiry action has validation and a honeypot but no server-side rate limiter.

Recommended initial implementation for the current Next.js/Vercel + Supabase stack, without introducing a new paid service:
- Add a small dedicated rate-limit table and a narrowly scoped atomic database function/RPC. Keep the table inaccessible to anon/authenticated clients; invoke the function only from the server using the existing service-role boundary.
- Derive a normalized client network key only from deployment-trusted proxy headers. Validate header format; do not trust arbitrary client-supplied form fields as an IP address. HMAC/hash the key with a server-only secret before persistence; do not store raw IP addresses unless there is a documented need and retention policy.
- Use an atomic upsert/window or token-bucket algorithm so concurrent requests cannot bypass the limit. A read-then-write counter in application code is not sufficient.
- Add secondary controls using normalized phone/email hashes where appropriate, payload length limits, field allowlists, honeypot, and duplicate-submission protection.
- Return a generic success response where appropriate to avoid exposing whether a particular contact already exists; provide a safe throttled response without leaking internal keys.
- Define retention/cleanup for limiter rows and monitor rejected request counts.
- Configure thresholds only after observing legitimate showroom traffic; avoid blocking customers behind shared mobile/carrier NATs.
- Test concurrency, boundary windows, missing/untrusted proxy headers, spoofed headers, malformed payloads, repeated submissions and legitimate bursts.

A managed edge rate limiter is an alternative if the deployment platform already provides one, but do not add a paid vendor or dependency without approval.

### D3. Runtime input and response hardening

- Validate the server-action argument is a non-null plain object before reading `input.website` or any other property.
- Enforce field allowlists, maximum string lengths and normalized phone/email formats on the server.
- Treat honeypot as one signal, not the primary abuse control.
- Map internal database/provider errors to stable user-facing messages; retain safe structured diagnostics server-side.
- Verify affected rows on updates; zero rows must return a not-found/stale-state outcome rather than success.

## E. Implementation sequence (after user approval)

1. **Contract and schema discovery:** reconcile exact existing appointment/job-card enum values, columns, triggers, indexes, current cancellation-related data, and owner configuration model. Do not assume the draft migration has been applied.
2. **Lifecycle transaction design:** define one authoritative transition function/RPC for appointment + job-card changes, cancellation request/approval, charge snapshot and audit event.
3. **Owner configuration:** add/confirm a validated fixed cancellation-charge setting, with currency and effective-date/history semantics.
4. **Work valuation:** agree how completed labour and consumed parts are priced; implement a deterministic, explainable breakdown.
5. **Authorization:** encode advisor/owner/mechanic permissions inside server-side actions and database functions; do not rely on UI visibility.
6. **Audit reliability:** implement atomic audit writes for high-risk actions and explicit error handling for other audit calls.
7. **Public abuse control:** implement and test atomic rate limiting and runtime input validation.
8. **Tests:** cover allowed/denied transitions, role matrix, cancellation before/after work, approval rejection, concurrent cancellation versus mechanic updates, duplicate requests, charge snapshots, partial/full payment, audit failure rollback, rate-limit races, malformed input and spoofed headers.
9. **Disposable database validation:** apply migrations only to an approved disposable Supabase/Postgres environment; test rollback, constraints, RLS/grants and concurrency before any production rollout.

## F. Remaining business questions / explicit assumptions

1. What exact fixed basic-service cancellation amount should the owner configure, and in which currency? (The design supports a configurable amount; no value has been assumed.)
2. How should work already performed be valued: catalogue labour + parts prices, mechanic-entered actual work with owner approval, or another agreed method?
3. Can an owner reject a post-start cancellation request? Recommendation: yes, with a mandatory reason and an explicit resolution path.
4. Does cancellation require payment before it is finalized, or can it be finalized with an outstanding receivable? Recommendation: record the liability/receivable at finalization and track settlement separately, rather than losing the cancellation record if payment is delayed.
5. Should audit persistence failure block all audited operations or only high-risk operations? Recommendation: block/rollback high-risk operations; surface and monitor lower-risk audit failures.

## G. Verification boundary

This follow-up is a source-based design. It has not been tested against a live or disposable database. No production schema, code, or data has been modified. The design must be reconciled against the exact migration state and existing UI/action contracts before implementation.


## H. Follow-up schema and action-contract discovery

A second read-only pass inspected the full base appointment/settings/audit schema and the operational migration/actions to replace earlier generic recommendations with repository-specific constraints.

### H1. Confirmed current schema facts

- `service_appointments` currently has: `id`, customer name/phone/model, service date/slot, status, notes, created/updated timestamps. It has no cancellation-request, approval, cancellation-charge, payment-status, or creator/actor columns in the base migration.
- The relationship migration adds `customer_id` and `source`, but is explicitly marked draft/review-only and must not be assumed applied to a target database.
- `workshop_job_cards` has `appointment_id`, customer/vehicle/complaint data, assigned mechanic, status, estimated/final cost, mechanic notes, started/completed timestamps and created_by. It has no structured labour/work-entry table or cancellation approval metadata.
- `job_card_parts` snapshots `quantity` and `unit_price` at issue time. This can support a parts-cost breakdown, but does not by itself represent labour or non-part work.
- `invoices`, `invoice_items` and `payments` already support itemized billing and recorded payments. Invoice type currently allows `vehicle`, `service`, `parts`, `other`; invoice status includes draft/issued/partially_paid/paid/overdue/cancelled.
- `showroom_settings` is a singleton row (`id=1`) with showroom contact/display fields only. It does not yet contain a cancellation fee.
- `owner_audit_events` exists as a general owner audit table; staff audit helper writes to the staff audit table used by its action layer. These writes must be checked for returned Supabase errors.

### H2. Exact implications for cancellation implementation

1. **A cancellation-fee setting does not currently exist.** A migration must add a non-negative fixed amount and currency to a trusted owner-managed settings/configuration record, or introduce a dedicated singleton service-pricing settings table. Do not store the value in browser state as the authority.
2. **No structured labour valuation exists.** Current `final_cost` is one aggregate number and `mechanic_notes` is free text. Those fields are insufficient to reliably prove the amount of work performed. Introduce itemized job-card work/labour entries (description/code, quantity or duration, unit price, line amount, actor, timestamp, approval/void metadata) or an equivalent approved source.
3. **Parts are already price-snapshotted.** Cancellation charge calculation can use job-card part usage rows, but must decide whether only actually fitted/consumed parts are chargeable and how unused/returned parts are handled. The current consume RPC decrements stock and records usage atomically; there is no corresponding return/void workflow in the reviewed migration.
4. **Existing invoice/payment tables can represent the resulting receivable.** Prefer generating an itemized invoice (fixed cancellation fee + approved labour + chargeable parts) and use the existing payment recording path, rather than inventing a parallel payment ledger. The invoice creation RPC currently creates one line item, so multi-line cancellation invoices need a dedicated atomic function or a safe generalized invoice RPC.
5. **Do not set `appointment_id` to null on cancellation.** Current FK uses `ON DELETE SET NULL`; cancellation must preserve the appointment row and relationship. Never delete the appointment/job card as a cancellation mechanism.
6. **The current appointment insert trigger creates a job card for every appointment.** The unique partial index enforces at most one linked job card, not a universal exactly-one invariant if a trigger is disabled or an insert fails. The trigger maps every non-cancelled appointment to queued; backfill maps completed/in-progress differently. Replace both with one canonical mapping when implementing lifecycle synchronization.
7. **Service advisor action currently allows direct status assignment to all five appointment states.** Owner action does the same. The mechanic action currently accepts a set of job-card statuses but has no transition graph. These direct update paths must be replaced or routed through the authoritative lifecycle RPC; otherwise a secure new cancellation workflow can be bypassed by the existing status actions.
8. **Staff and owner appointment creation omit creator/source values.** The owner action inserts an appointment without explicit status/source/created_by; advisor action sets confirmed but also omits source/created_by. The draft relationship migration's default `walk_in` may therefore misclassify phone/other channel records. Actor/source provenance needs a single trusted contract.

### H3. Recommended data model (proposal, not yet a migration)

- Add a cancellation charge setting to the owner-controlled configuration model, including currency and effective/update metadata. Snapshot the setting amount/currency into each finalized cancellation.
- Add a `service_cancellation_requests` record (or equivalent normalized record) containing appointment_id, job_card_id, requested_by, requested_at, reason, work_started_at snapshot/evidence, approval_status, decided_by, decided_at, decision_reason, finalized_at, cancellation_fee_amount, work_amount, total_amount, currency, invoice_id and timestamps.
- Add itemized job-card labour/work entries so performed work can be valued transparently. Each line should retain a price snapshot and who recorded/approved it.
- Use the existing invoice and payment tables for receivable and settlement, with a dedicated transactional function to create multiple invoice lines and the cancellation record atomically.
- Keep cancellation request/approval state separate from appointment and job-card terminal status. Finalization updates appointment and job card to cancelled only after the owner decision where required and after the amount snapshot/invoice creation succeeds.
- Keep payment settlement separate: the invoice may remain issued/partially_paid/overdue while the appointment/job card are cancelled. This preserves the debt record and cancellation history.
- Add idempotency protection for cancellation submission/finalization to prevent duplicate invoices or duplicate cancellation charges.

### H4. Implementation blockers narrowed

Before coding, the remaining decisions are:
1. Exact fixed cancellation fee and currency (owner-configurable does not establish the initial amount).
2. Work valuation rule: catalogue labour + used parts, mechanic-entered actual work with owner approval, or another explicit policy.
3. Whether the owner can reject a post-start cancellation request and what operational resolution follows. Recommendation: allow rejection with mandatory reason; appointment/job card remain active.
4. Whether cancellation can be finalized with an unpaid invoice. Recommendation: yes; record receivable and track payment independently.
5. Audit failure policy scope. Recommendation remains atomic/blocking for high-risk financial/authorization changes, observable failure for lower-risk actions.

The above model should be implemented only after checking the target branch's migration state and running migrations/tests against an approved disposable database. The draft relationship migration must be explicitly included or superseded in the migration plan rather than silently assumed deployed.


## I. Final business decisions confirmed (2026-11-05)

The user has now confirmed the remaining cancellation-policy decisions:

1. **Work valuation:** Charges for work already performed use catalogue labour and parts prices.
2. **Cancellation rejection:** The owner may reject a cancellation request after work has started.
3. **Unpaid cancellation invoice:** Cancellation may be finalized even if the customer has not paid. The unpaid amount remains an outstanding receivable.

### I1. Final cancellation policy

- The owner maintains the fixed basic-service cancellation charge.
- Before work starts, the service advisor can process cancellation and the customer is charged the fixed basic-service cancellation amount.
- After work starts, the service advisor submits a cancellation request. The owner may approve or reject it.
- On approval, the amount is calculated from the fixed basic-service cancellation charge plus catalogue-priced labour actually performed and catalogue-priced parts actually consumed/used.
- On rejection, the appointment and job card remain active and continue through the normal workshop workflow. The owner must provide a rejection reason; the request and decision remain in the audit history.
- On approval/finalization, an itemized cancellation invoice/receivable is created. The appointment and job card may be marked cancelled even when that invoice is unpaid or partially paid. The outstanding amount remains visible and collectible through the existing invoice/payment workflow.
- Historical charge amounts and catalogue price snapshots must not change when the owner later updates catalogue prices or the fixed cancellation fee.

### I2. Pricing and evidence rules

- Labour charges must be based on catalogue labour/service items and their price snapshots, multiplied by the actual completed quantity/time unit defined by the catalogue item.
- Parts charges must be based on catalogue part prices and actual consumed/used quantities. The current `job_card_parts.unit_price` is a useful price snapshot; confirm it represents the actual customer charge price, not merely internal cost.
- Do not charge for work that is only planned, quoted, or not performed.
- Do not charge for parts that were not consumed/used; define a return/reversal path for parts issued but not fitted.
- The system must retain catalogue item identity, description snapshot, unit, quantity, unit-price snapshot, line total, recorded-by and performed/consumed timestamp.
- The fixed basic-service fee is a separate invoice line; avoid including the same labour/parts again in that fee.
- Use exact decimal/numeric or integer minor-unit arithmetic and calculate totals transactionally. Never use JavaScript floating-point arithmetic as the financial source of truth.

### I3. Owner rejection behavior

- Only an active owner may approve or reject a post-start cancellation request.
- A rejection requires a non-empty reason and records owner identity and decision timestamp.
- Rejection does not change appointment/job-card statuses or create the cancellation invoice.
- The pending cancellation request is resolved as rejected; a later cancellation attempt must be a new request with its own reason and audit history.
- The mechanic and service advisor cannot override the owner decision by directly updating statuses. All existing direct appointment/job-card status actions must route through the authoritative server-side lifecycle operations.

### I4. Final implementation model

The cancellation request/decision record should preserve:
- appointment and job-card IDs;
- requester ID/time/reason;
- decision status (pending, approved, rejected);
- owner decision ID/time/reason;
- evidence of work-start state at request and decision time;
- fixed fee snapshot and currency;
- catalogue labour and parts line snapshots;
- subtotal/total, invoice ID and finalization timestamp;
- idempotency key or equivalent uniqueness guard to prevent duplicate invoices.

The invoice/payment lifecycle remains independent of appointment/job-card lifecycle. A cancelled appointment with an unpaid cancellation invoice is valid and must remain visible in receivables reporting.

### I5. Remaining technical verification (not business-rule blockers)

- Confirm the canonical catalogue tables and pricing columns for labour/service items and spare parts; do not invent a new catalogue if one already exists.
- Confirm whether existing `job_card_parts.unit_price` is the customer-facing catalogue selling price.
- Define the exact unit of labour catalogue entries (flat job, hour, operation, etc.) and how actual performed quantity is recorded.
- Define the part return/unused-issued-parts workflow so stock and customer charges reconcile.
- Verify invoice reporting includes cancellation invoices in outstanding receivables.
- Validate all of the above against the actual target migration state on a disposable database.

No business-policy question about cancellation valuation, rejection, or unpaid settlement remains open. These are implementation verification items, not requests for further user decisions.


## J. Catalogue verification against repository (read-only, 2026-11-05)

A repository-wide search and inspection of the architecture specifications, current migrations, staff actions and demo seed data was completed.

### J1. What exists in the current implementation

- The applied/local migration set contains six SQL files. In the reviewed set, the implemented inventory table is `public.spare_parts`, created by `20261105082906_staff_operational_workflows.sql`.
- `spare_parts` contains `part_code`, `name`, `category`, `compatible_models`, `unit_price`, stock quantity and related inventory metadata. The mechanic part-consumption RPC copies `spare_parts.unit_price` into `job_card_parts.unit_price` at issue time.
- `job_card_parts` records quantity, unit-price snapshot, added_by and timestamp. The demo seed populates illustrative spare-part prices.
- The current code does not contain a dedicated implemented labour/service catalogue table, nor a job-card labour/work-entry table.
- `workshop_job_cards.final_cost` is a single aggregate field; it is not an auditable itemized labour record.
- The staff UI/action supports adding spare parts to the inventory catalogue and consuming a part against an assigned job card. The current part consumption path is mechanic-only and decrements stock.
- No reviewed migration or action provides a part-return/unused-issued-part reconciliation workflow.

### J2. Architecture documents are not proof of deployed schema

The conceptual `docs/architecture/data-model-and-permissions.md` references `public.spare_parts_catalog` and a different proposed canonical data model. Its own header describes it as an architecture proposal/specification. The current implementation migration instead creates `public.spare_parts`. Do not create or query `spare_parts_catalog` merely because it appears in that conceptual document; first reconcile the proposal against actual target DB schema and migration history.

### J3. Pricing risk requiring resolution in technical design

The user has chosen catalogue prices. However, current `spare_parts.unit_price` is used both as inventory price and as the value copied into job-card consumption. The repository does not establish whether this is the customer-facing retail/selling price or internal acquisition/cost price. This is a critical accounting distinction. The cancellation invoice must use the showroom's customer-facing catalogue selling price, not silently assume the current column has that meaning.

### J4. Required minimal catalogue/work-record extension

Before implementing cancellation billing:
1. Confirm or explicitly define a customer-facing price field for spare parts. If `unit_price` is the retail price, document and test that invariant; otherwise introduce a distinct selling-price column and snapshot it to job-card part usage.
2. Add a canonical labour/service catalogue (unless a verified existing target DB table exists outside the current migration set), with stable item code, display name, applicable model/service category, unit of measure, customer-facing unit price, active flag and timestamps.
3. Add job-card labour/work entries referencing the catalogue item while snapshotting item code/name/unit/price, actual performed quantity, line amount, performed_by, performed_at and void/reversal metadata. Only completed/performed entries may be billed.
4. Add explicit part return/unused-issued-part reconciliation, including stock restoration and corresponding customer-charge reversal in one transaction. Never infer that an issued part was fitted.
5. Build cancellation invoice lines from: (a) fixed cancellation fee snapshot, (b) performed catalogue labour entries, and (c) net consumed parts after returns. Persist line snapshots and create invoice/lines/cancellation decision atomically.
6. Keep all money arithmetic in PostgreSQL `numeric` or integer minor units, and add idempotency constraints to prevent duplicate invoices.

### J5. Result

Catalogue labour pricing and cancellation charge rules are now understood at the business level, but the current repository does not yet contain the labour catalogue or itemized labour records required to implement them correctly. This is an identified schema gap, not a reason to invent prices or bill from free-text mechanic notes. The target DB schema must be checked before writing the migration.


## K. Implementation backlog — ordered, reviewable batches

This is the proposed implementation plan after the completed audits and business decisions. It is not authorization to modify production or to apply migrations.

### Batch 0 — Target schema and environment baseline
- Confirm target branch and exact migration history.
- Obtain an approved disposable Supabase/Postgres database; do not use production for schema experiments.
- Introspect actual tables, columns, constraints, triggers, functions, grants, RLS and indexes.
- Reconcile the conceptual architecture documents with the actual target schema.
- Record baseline tests and current UI/server-action contracts.

**Gate:** no implementation until the target schema and disposable DB are confirmed.

### Batch 1 — Catalogue price foundation
- Confirm whether `spare_parts.unit_price` is customer-facing retail price. If not, introduce a distinct retail price without reinterpreting historic rows.
- Add a labour/service catalogue with stable codes, display names, applicable model/service type, unit of measure, customer-facing price, active flag and timestamps.
- Add itemized job-card labour entries with catalogue reference and immutable snapshots (code, description, unit, unit price), performed quantity, total, actor and timestamp.
- Add part-return workflow that restores stock and reverses chargeable quantity atomically.
- Add tests for price snapshot stability, performed-only billing and part issue/return reconciliation.

**Gate:** accounting confirms the meaning of every price field and the part-return behavior.

### Batch 2 — Owner cancellation configuration
- Add owner-managed fixed basic-service cancellation fee and currency, with validation and updated_by/updated_at.
- Restrict changes to active owner role on the server and in the database write boundary.
- Snapshot the fee and currency into every finalized cancellation.
- Test that later configuration changes do not rewrite historical cancellation records.

### Batch 3 — Cancellation request and decision workflow
- Add a cancellation request/decision record linked to appointment and job card.
- Pre-work cancellation: service advisor may finalize with fixed basic fee.
- Post-start cancellation: service advisor can request; owner can approve or reject with reason.
- Rejection leaves appointment and job card active and creates no cancellation invoice.
- Approval snapshots fixed fee + performed catalogue labour + net consumed parts.
- Add transaction-level locking, state rechecks and idempotency protection.

### Batch 4 — Invoice and receivable integration
- Create itemized cancellation invoice atomically with approved cancellation finalization.
- Support multiple invoice lines: fixed cancellation fee, labour entries, net parts.
- Keep invoice outstanding/partially paid/paid state independent from appointment/job-card cancellation.
- Include cancellation invoices in existing receivables/aging reports.
- Ensure payment recording cannot overpay and cannot double-count returned parts or reversed payments.

### Batch 5 — Lifecycle and authorization hardening
- Replace direct arbitrary appointment status updates with authoritative transition RPC/action.
- Replace direct job-card status updates with authoritative transition RPC/action.
- Enforce advisor/mechanic/owner permissions server-side and in narrowly scoped database functions.
- Mechanic can complete directly; quality_check is not mandatory.
- Prevent ordinary mechanic updates after completed/cancelled.
- Synchronize appointment/job-card terminal state and preserve history.
- Preserve creator/requester/approver actor provenance.

### Batch 6 — Audit and public abuse controls
- Atomic mutation + audit event for high-risk authorization/financial/inventory/cancellation operations.
- Explicit audit error handling for lower-risk actions.
- Add atomic server-side rate limiting to public enquiry action, runtime payload validation, safe error mapping and monitoring.

### Batch 7 — Verification and release
- Unit tests for calculations and transition rules.
- Database integration tests for constraints, grants, RLS, atomic rollback, concurrency, idempotency and invoice/payment behavior.
- Negative role tests for every privileged action.
- End-to-end customer/advisor/mechanic/owner workflows.
- TypeScript, lint, test suite and production build.
- PR review and approval gate per team rulebook; no direct integration push.

### Critical acceptance scenarios
1. Advisor cancels a confirmed appointment before work starts: fixed fee invoice created, job card/appointment cancelled.
2. Advisor tries pre-work cancellation after a mechanic has started: rejected by server; owner approval flow required.
3. Owner approves post-start cancellation: fixed fee + performed labour + net consumed parts itemized; appointment/job card cancelled.
4. Owner rejects post-start cancellation: reason required; no invoice; appointment/job card remain active.
5. Cancellation approved with no payment: invoice remains issued with full receivable; appointment/job card remain cancelled.
6. Partial payment: receivable balance remains accurate; payment can be completed later.
7. Catalogue price changes after work was performed: existing job-card line and cancellation invoice retain original snapshots.
8. Parts issued but returned unused: stock restored and customer charge reduced exactly once.
9. Duplicate approval/retry: one cancellation invoice only.
10. Concurrent mechanic completion/part consumption and owner cancellation approval: transaction serializes or rejects stale operation; no double billing or lost work.
11. Mechanic direct completion: allowed for assigned active job card without quality_check.
12. Owner rejection after work started: only owner can decide; rejection reason and actor are audited.

**Release gate:** no production migration until the disposable database suite passes and the target migration history is reconciled.
