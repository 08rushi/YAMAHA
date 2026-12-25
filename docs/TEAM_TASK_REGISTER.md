# YAMAHA Team Task Register

## Guest delivery plan

**24 December 2026 · `feature/YAMAHA/Guest`**. This queue supersedes the historical Guest assignments below. The [November handoff](reports/CHANGE_REPORT_GUEST_2026-11-05.md) records the GT-01 audit and GT-02 corrections. GT-03 is in progress. The [master roadmap](reports/codex-audit/PROJECT_ROADMAP.md#december-24-integration-review) tracks separate release dependencies.

| Order | Owner and scope | Acceptance check |
|---|---|---|
| Done in source | Guest · GT-03 form results, `e577c2d` | Five [render checks](../tests/dashboard-form-feedback.test.mjs) cover idle, saving, conflict, denial and success. Confirm announcements in a browser during the final pass. |
| 1 · Done in source | Guest · [Service Advisor appointments](../app/dashboard/staff/ServiceAdvisorView.tsx) | [Seven render tests](../tests/service-advisor-states.test.mjs) cover failure, read-only retry, missing configuration, empty schedules, search and Garage independence. Verify focus, refresh and mobile layout in an authorized browser session. |
| 2 · Done in source | Guest · [Sales leads and inventory](../app/dashboard/staff/SalesConsultantView.tsx), `43d0e6a` | [Seven render tests](../tests/sales-consultant-states.test.mjs) cover partial reads, failure, retry and search. The ChatGPT follow-up separates lead and inventory failures. Verify the surviving tab, counts and empty states with a signed-in consultant. |
| 3 · Done in source | Guest · [Customer enquiries](../app/dashboard/user/UserDashboardView.tsx), `d5e12db` | [Six tests](../tests/customer-enquiry-states.test.mjs) cover loading, duplicate activation, retry, stale responses and empty results. Verify focus after a real refresh. |
| 4 · Local pass | Guest and QA · [keyboard and responsive checks](reports/GT-03-guest-dashboard-qa.md), `953bdfe` | Static fixtures passed at 320, 390, 768 and 1280 px. Repeat with authenticated sessions and a screen reader. |
| 5 · Partial | Guest preview review | The [Vercel build](https://vercel.com/08rushis-projects/yamaha/FGX467ruX1udanuZDdcJpbt5VEJX) succeeded for [953bdfe](https://github.com/08rushi/YAMAHA/commit/953bdfe604f63ea54f511f13613c339113fdc06f). See the local review below. |
| 6 · CI passed | QA and team lead · integration checks | The [Guest workflow](https://github.com/08rushi/YAMAHA/actions/runs/51583056913) verified 230 tests, TypeScript, build, disposable PostgreSQL and six Firefox/Orca retry outcomes at `082d834`. Hosted account checks remain open. |

### ChatGPT handoff · 26 December 2026

ChatGPT fast-forwarded to Guest at `082d834`. The Guest preview redirected signed-out visitors to the appropriate portal, but lacked Supabase authentication configuration. The browser checks used synthetic records. Confirm the customer and staff flows in authorized sessions before closing GT-03.

**EX-04, EX-05 and EX-09** now have a [disposable booking check](../tests/integration/customer-booking-checks.sql). The runner creates a separate loopback database from the migrated template. Two synthetic customers exercise signup role assignment, contact edits, inactive history denial, linked request ownership and the failure of the second insert. The final check looks for remaining appointments, job cards, notifications and test objects. Do not run the fixture scripts against a hosted database.

### EX-15 appointment concurrency · 26 December 2026

The [disposable PostgreSQL run](https://github.com/08rushi/YAMAHA/actions/runs/51862568563) reproduced duplicate intake before the separate edit test failed its timestamp comparison. In both manual and saved-vehicle booking, two overlapping submissions by the same customer produced two requested appointments. A third identical submission produced a third appointment. Each had a separate history record, workshop job and requested notice. The Garage row lock serialized the writes without deduplicating them. Two different customers submitting for the same slot received separate records.

The [concurrency check](../tests/integration/appointment-concurrency.mjs) reports duplicate intake as a warning. Passing the integrity checks does not establish retry protection or available capacity. The edit race uses the database predicates from the staff action, with the version bound as text to preserve microseconds.

**Next backend decision.** Review a per-customer request key for both booking paths. Identical retries should return the original receipt. Reject changed details for a reused key, and verify one history entry, workshop job and notice under concurrency. Keep distinct intentional requests separate. Slot limits and which statuses consume capacity still require DEC-01. No production rules changed.

### GT-03 integration review · 24 December 2026

The [Guest changes since ChatGPT](https://github.com/08rushi/YAMAHA/compare/69afc00...953bdfe) affect dashboard presentation, tests and documentation. The server actions, authorization and migrations are unchanged. This review does not approve a production release.

**Local evidence.** All 63 targeted checks passed, comprising 57 dashboard checks, two invoice amount tests and four billing retry tests. Run from the repository root with Node 24.

```sh
node --test tests/dashboard-*.test.mjs tests/sales-consultant-states.test.mjs tests/service-advisor-states.test.mjs tests/customer-enquiry-states.test.mjs tests/invoice-amounts.test.mjs tests/payment-form-retry.test.mjs
```

The [billing tests](../tests/payment-form-retry.test.mjs) exercise the mounted staff form and [accounting actions](../app/dashboard/staff/operational-actions.ts) with simulated React hooks, authorization and database responses. Missing keys stop before the database call. Unconfirmed saves and changed-detail conflicts keep the key. Only a confirmed save resets the form and permits a new key. Reloading or remounting the form loses the key. Check the invoice register or recorded payments before resubmitting after a reload.

**Historical local limitations.** This sparse checkout used the TypeScript fallback. Next.js, React declarations and some application imports were missing, so a local locked build and type check could not be completed. PostgreSQL was unavailable. In a disposable database with synthetic accounts, run the [payment replay](../tests/integration/payment-request-idempotency.sql), [invoice issuance and visibility](../tests/integration/customer-invoices.sql) and [concurrency](../tests/integration/accounting-concurrency.mjs) checks. Confirm identical retries return the same record, changed details are rejected and concurrent payments cannot exceed the balance. Keep these checks away from production.

Keep each Guest change within five files or 400 changed lines. Preserve server actions, permission checks and database contracts. Hosted acceptance requires authorized sessions. Preview success alone does not close GT-03.

## Current branch assignments

**Workspace** `D:/Project/YAMAHA` / **Branch** `feature/YAMAHA/chatGpt` / **Coordinator and publisher** Team Lead

| Roadmap ID | Owner | Scoped work | State and next dependency |
|---|---|---|---|
| EX-01 | Testing | Check production project pairing and Auth callback origins without configuration changes. | Milestone 1E records the hosted origin and allowlist. Verify callback exchange and session continuity. |
| EX-02 | Backend | Record production migration and schema metadata. | Milestone 1B maps 16 versions. Rehearse historical alias handling in isolation. |
| EX-11 | Frontend | Trace public enquiry entry points, disclosures and persistence paths. | Source review and UI fixes complete. Use existing evidence for routing where possible. New lead submissions require separate approval. |
| EX-06 | Testing | Run read-only Owner/wrong-role checks with existing authorized sessions. | Owner session pending. Verify data boundaries as well as redirects. See Milestone 1F. |
| EX-03 to EX-05 and EX-07 to EX-09 | Testing | Verify customer permissions, activity and appointment workflows. | Existing sessions/read paths first. Fixture accounts and production writes require separate approval. |
| EX-10 and EX-12 | Team Lead | Record showroom booking decisions and verified public claims. | Requires owner decisions or evidence. |
| EX-13 | Backend | Review privileged action guards and audit failure behavior. | Source review, staff-access safeguards and returned-row checks are complete. Broader audit policy still needs a decision. |
| EX-14 to EX-17 and EX-19 to EX-20 | Backend | Verify booking, workshop and financial integrity. | Queued behind schema and business prerequisites. |
| EX-18 and EX-21 to EX-23 | Testing | Verify abuse controls, recovery, monitoring and release acceptance. | Queued behind environment and release prerequisites. |

### Review decisions and scoped follow-ups

- **EX-01 and EX-02** Production is the sole hosted database. The [production inventory](reports/codex-audit/PROJECT_ROADMAP.md#production-database-baseline) is complete. Auth readiness and disposable rehearsal remain open. The [historical SQL comparison](reports/codex-audit/DATABASE_ARCHITECTURE.md#ex-14-historical-production-migration-comparison) matched all three bodies after accounting for formatting, comments and optional TABLE syntax.
- **EX-01** A local presence-only check found the main project URL and a configured site-origin value. Browser key pairing, hosted settings and existing-session checks remain unverified. The local service-role key and environment marker were absent at that check.
- **EX-11** Source evidence accepted. The desktop Request link opens the persisted lead form. Catalogue, finance, workshop, parts and accessories previews use local UI state. No customer request was submitted during review.
- **EX-11a / Frontend** Published in `0493e20`. Touch and keyboard reached the request form and closed the drawer at 390 px.
- **EX-11b / Frontend** Published in `fd9638f`. Pointer and keyboard opened and closed the existing test-ride preview on Blogs and 404. The homepage callback also passed.
- **EX-11c1 / Frontend** Published in `9cc59a6`. Mocked initial, failed and saved states confirmed the enquiry copy and reference without submitting a live lead.
- **EX-11c1 follow-up / Frontend** Published in `f0f9e54`. The saved confirmation requires a valid persisted reference. Eight focused tests, separate component response checks, TypeScript, build and diff verification passed. The server honeypot keeps its generic acknowledgement.
- **EX-11c2 / Frontend** Published in `e93e095`. Fixture checks covered the three fallback destinations, popover closure and the verified chat handler. No live message was sent.
- **EX-11d / Backend** Published in `0c25951`. Twelve appointment tests and a component check covered the date picker at India midnight.
- **EX-11 / Production queue** A read-only check on December 16 found two active Sales Consultants and zero leads with source `website_request_form`. The [request action](../app/request/actions.ts) saves that source. The [staff queue](../app/dashboard/staff/page.tsx) loads the newest 500 leads assigned to the signed-in consultant or unassigned. Verifying a website lead in the queue requires an approved synthetic submission and an authorized consultant session.

### EX-01 Auth readiness checkpoint

On December 16, the locally configured publishable key received HTTP 200 from the production Supabase Auth settings endpoint. Email Auth was enabled. The local callback is `http://localhost:3000/auth/callback`, and the local environment has no service-role key. The hosted Site URL and redirect allowlist still need verification. Staff dashboard acceptance also needs an authorized session and an app environment with the server-side service-role key.

On December 17, Vercel production served `YAMAHA/PreDevelop` at `88851b5`. The production `NEXT_PUBLIC_SITE_URL` matched the verified domain [yamaha-seven.vercel.app](https://yamaha-seven.vercel.app). Workspace commit `6c1d9e6` was a separate preview. Signed-out production GET checks returned HTTP 200 for `/login`, HTTP 307 to `/login?error=callback` for `/auth/callback` without a code, and HTTP 307 to `/login?reason=sign-in` for `/dashboard/user`.

EX-01 remains open. Verify the Supabase Auth Site URL and allowed redirects for the production callback and recovery flow, then verify a valid signed-in Customer reaches their dashboard. The anonymous checks did not exercise a code exchange.

After production moved to `Production` at `6c1d9e6` on December 17, a clean Edge session opened Customer sign-in and registration. The signup form required a name, email and password (minimum 10 characters) and rejected a malformed email. Staff sign-in offered no registration. Signed-out requests to `/login/reset` returned to Customer sign-in. Both `/dashboard/user` and a callback without a code returned to login, but selected Owner & Staff by default. Track that tab selection as a usability issue. No account was created or email sent. Confirmation, signed-in landing, logout and post-logout access remain unverified.

### EX-05 Customer access checkpoint

On December 16, read-only production checks confirmed that the appointment read policy checks ownership and active Customer status. Authenticated users have no appointment-notes read grant, and anonymous users have no customer-history read grant. The history policy checks ownership only. It lacks the active Customer check required by EX-05. Align the history policy with the appointment policy after approval, then verify active, inactive, other-customer and anonymous cases. Production had no appointments or history linked to active Customers and no inactive Customer profiles at the time of the check, so positive and inactive cases need synthetic fixtures.

The batch now includes two active Customer Auth accounts, `qa-20261216-7e91-a@example.invalid` and `qa-20261216-7e91-b@example.invalid`. They were provisioned through SQL with generated passwords that were not retained. No confirmation email was sent. The [rollback-only check](../tests/integration/customer-owned-records.sql) used transaction-local claims to verify the booking and history were visible to their owner, hidden from the second Customer, and protected by the expected anonymous grants. It also verified that a confirmed appointment status was visible to its owner. This covers database behavior. Browser sign-in and the staff action still need separate verification.

Production applied `20261216165727_customer_history_active_read_policy` on December 16. The [rollback regression](../tests/integration/customer-history-active-policy.sql) confirmed that active Customers can read their own history, cannot read each other's history, and lose history access when inactive. Anonymous users lack a read grant. The test's temporary deactivation rolled back and both QA profiles remain active. Signed-in browser checks remain open.

### EX-06 Owner authorization checkpoint

On December 16, a read-only production check confirmed that anonymous and authenticated database roles lack execute privileges on both Owner directory functions. The service role received a search result array and an empty activity result for an unmatched customer ID. All 11 local Owner action tests passed, including rejection of missing, wrong-role and inactive profiles before privileged reads. Browser route and storage checks still require authorized sessions.

### EX-08 Owner activity pagination checkpoint

On December 16, the [rollback regression](../tests/integration/owner-customer-activity-pagination.sql) verified 30 activity events sharing one timestamp. The first RPC response included 25 events and a lookahead. The next page returned the remaining five without gaps or duplicates. A linked enquiry appeared only for its Customer, while an anonymous enquiry with the same email did not appear in Customer activity. Signed-in Owner pagination and application-level enquiry submission remain pending.

### EX-16 Workshop completion checkpoint

On December 16, a rollback-only production check completed one synthetic job card linked to a Customer appointment. The appointment stayed `in_progress` and no customer history event appeared. Authenticated users had no direct workshop-card read grant. The fixture rolled back.

**December 17 decision and local implementation.** When the assigned Mechanic completes a job, automatically close its eligible appointment and create one history entry for the linked Customer. No separate Service Advisor closure is needed. The [migration](../supabase/migrations/20261217120557_workshop_completion_history.sql) is local and unapplied to production.

1. Follow the [appointment transitions](../utils/appointmentSlots.ts). Only an `in_progress` appointment can advance to `completed`. Recheck the linked appointment under lock. Never skip stages, reopen cancelled work or infer ownership from contact details.
2. Commit eligible job completion, appointment closure and the linked Customer's `service_history` entry together. A failed history insert must roll back all three changes. Preserve the original `service_request`. The existing unique index covers requests only. Enforce one history entry per linked appointment separately.
3. Verify concurrent retries, competing cancellation, failed history insertion and cross-customer denial. Unlinked jobs and appointments without a Customer must never generate account history. Keep diagnosis and mechanic notes private.

The [offline workshop tests](../tests/helpers/workshop-flow.mjs) begin with a simulated job card after appointment insertion. They cover claim conflicts, progress, completion and closed-card protection. They do not execute the database trigger or verify history creation.

The [rollback rehearsal](../tests/integration/workshop-completion.sql) passed on disposable PostgreSQL 17 with the repository migrations, local Auth fixtures and simulated Supabase roles. It exercised the actual booking RPC and triggers, forced history failure, repeat saves, cancellation, walk-ins and account isolation. A separate local multi-session run verified two competing completions produced one history row. Cancellation winning the appointment lock left the job at quality check with no history. Completion winning the lock prevented a subsequent conditional cancellation.

Only a new transition to completed triggers this workflow. Existing closed jobs are not backfilled. Linked jobs require an in-progress appointment. An already closed appointment needs review before its job can be completed. Unlinked jobs retain their existing behavior. Production deployment and signed-in acceptance are outstanding.

### EX-17 Parts consumption checkpoint

On December 17, the [expanded rollback regression](../tests/integration/workshop-parts-consumption.sql) passed on disposable PostgreSQL 17. It checked the issue quantity, mechanic identity, price snapshot after repricing, insufficient stock, inactive parts, a different caller and a cancelled job. The [offline staff action tests](../tests/helpers/workshop-flow.mjs) checked the signed-in mechanic identity, quantity limits, job ownership, closed jobs and safe error messages.

Separate local connections issued two units each from the same part on two different jobs. The second transaction waited on a database lock before the first committed.

| Local scenario | Stock remaining | Usage rows | Units issued |
|---|---:|---:|---:|
| Three units available, second issue rejected | 1 | 1 | 2 |
| Four units available, both issues accepted | 0 | 2 | 4 |
| Two units available, forced usage insert failure | 2 | 0 | 0 |

The RPC has no request identifier. A retry after a lost response can consume more stock if enough remains. Verify the recorded usage before retrying. Signed-in production acceptance and production concurrency checks remain open.

### EX-19 and EX-20 accounting checkpoint

On December 17 the [rollback regression](../tests/integration/payment-request-idempotency.sql) verified line totals, tax, rejected duplicate numbers, failed line insertion, partial payment, overpayment rejection and settlement on disposable PostgreSQL 17. The [concurrency test](../tests/integration/accounting-concurrency.mjs) used separate connections and observed a blocked writer before committing each winning transaction. It passed database results through the dashboard balance calculation.

| Competing operations on one synthetic invoice | Recorded payments | Outstanding |
|---|---:|---:|
| Same invoice number, one issue rejected | 0 | ₹80 |
| Two identical ₹20 submissions using one key | 1 | ₹60 |
| ₹20 followed by ₹21 using the same new key, changed amount rejected | 2 | ₹40 |
| Two ₹25 payments with distinct keys, second exceeds balance | 3 | ₹15 |
| Two identical final ₹15 submissions using one key | 4 | ₹0 |

To repeat, invoke `verifyAccountingConcurrency(sql)` with a Postgres.js pool of at least three connections to an isolated loopback database with the migrations applied. This test commits synthetic rows. Discard the test database afterward. Production concurrency and signed-in accounting acceptance remain open. A fresh payment key denotes a separate payment even with the same reference. Invoice numbering and Customer linkage still need approval.

### Production QA fixtures

On December 16, production QA batch `QA-20261216-7E91` added five unassigned website enquiries, a historical appointment and its linked workshop card, a spare part and usage records, an inactive vehicle inventory record, a finance application, an invoice with one line and two payment rows, and an unpublished article draft. The enquiries use an `example.invalid` address and a non-dialable placeholder number. The records remain available for dashboard testing.

- EX-11: Five tagged rows have the expected source and assignment state. A signed-in dashboard check is still needed to verify rendering and application-level intake.
- EX-17: The rollback-only regression passed. The retained part ended with 1 in stock and 4 issued. An attempt to issue 2 more was rejected.
- EX-19 and EX-20: A duplicate invoice number was rejected, a failed item insert left no invoice, and a repeated payment key returned the same payment ID. The invoice balance was 50.00. The database connector serialized the submitted calls, so database concurrency remains unverified.
- Fixture extension: Added three completed appointments with matching workshop cards and linked history, two for Customer A and one for Customer B. The existing synthetic service job issued two units of `QA-20261216-XB01` at 19.75 each, leaving two units in stock. Read-only production checks confirmed the accounts see only their own history and the Owner activity function returns the same linked records for each account.
- Cleanup: The [read-only fixture inventory](../tests/integration/production-qa-fixture-inventory.sql) found 32 rows, including one intentional cross-batch issue and zero unexpected parts issues. Before approved removal, recheck the counts and foreign-key dependencies. Remove the cross-batch issue before removing its referenced part. Re-run the inventory after cleanup.

- **EX-13 / Backend** [Current source checkpoint](reports/codex-audit/AUTHORIZATION_MATRIX.md#ex-13-current-source-checkpoint) records Owner and staff authorization, audit gaps and pending policy decisions. The 78 focused unit and mocked-action tests passed. Staff-access safeguards shipped in `0a14b57`. Lead, inventory and article updates now also confirm a returned row before audit and success. Owner inventory edits now require the loaded stock version and distinguish conflicts from missing rows.

See the [execution queue](reports/codex-audit/PROJECT_ROADMAP.md#execution-queue) for exit checks and the [current-branch workflow](TEAM_WORKING_RULEBOOK.md#current-branch-delivery-workflow) for review and publication.

## Historical cross-workspace assignments

**Created:** 2026-11-05  
**Coordinator:** ChatGPT  
**Integration target:** `YAMAHA/PreDevelop` (PR only; no direct pushes)  
**Rulebook:** [TEAM_WORKING_RULEBOOK.md](./TEAM_WORKING_RULEBOOK.md)  
**Current ChatGPT workspace:** `C:\Core\YAMAHA_3rd_Agent`  
**Current ChatGPT branch:** `feature/YAMAHA/chatGpt`  
**Antigravity status:** Compatibility audit in progress; do not merge or sync its branch until its audit report and an agreed plan are available.  
**Guest status:** Workspace path and branch not yet registered. Assignments below are reserved, but Guest must confirm its workspace/branch before touching code.

> This register assigns one implementation owner per task. Other agents act as reviewers/advisors only. It is a planning record, not authorization for production database changes.

## 1. Current assignments

| ID | Priority | Owner | Task | Status | Target batch |
|---|---|---|---|---|---|
| CG-01 | Critical | ChatGPT | Backend authorization and data-access audit for customer, staff and owner actions; produce findings with severity, affected action, proof and remediation recommendation. Read-only first. | Audit complete — review findings | `docs/BACKEND_ARCHITECTURE_AUDIT_2026-11-05.md`; fixes require prioritization and approval |
| CG-02 | High | ChatGPT | Review appointment/job-card lifecycle and status transitions, including appointment insert trigger, later status changes, cancellation behavior and role permissions. Produce a transition proposal; no migration/live DB change yet. | Audit + business rules complete; technical schema gap identified; implementation plan pending | `docs/BACKEND_ARCHITECTURE_AUDIT_2026-11-05.md`; no migration/live DB change made |
| CG-03 | High | ChatGPT | Review audit-event helpers and public enquiry abuse controls; identify error-handling gaps, rate-limiting options and safe test strategy. | Focused source audit + design complete; implementation approval pending | `docs/BACKEND_ARCHITECTURE_AUDIT_2026-11-05.md`; atomic audit/rate-limit design documented; no code or DB changes |
| GT-01 | High | Guest | Frontend quality audit of customer and staff operational screens: labels instead of raw UUIDs, IST date defaults/minimums, empty-select/no-stock handling, null-price messaging, mechanic job counts, status labels, accessibility and responsive behavior. | Assigned — workspace confirmation required | Audit report first |
| GT-02 | High | Guest | Implement approved frontend-only fixes from GT-01 in Guest's own workspace/branch. Preserve backend action contracts and role/security logic. | Blocked — GT-01 + workspace registration | Max 5 files or 400 changed lines; split into PRs |
| GT-03 | Medium | Guest | Add/verify frontend loading, empty, error and success states plus keyboard/accessibility behavior for customer/staff workflows. | Queued — workspace registration required | Separate PR-sized task |
| RV-01 | High | ChatGPT + Guest | Independently review each other's PRs and verify cross-layer contract compatibility. | Ongoing | Two non-author approvals required |

## 2. ChatGPT task details

### CG-01 — Backend authorization and data-access audit
**Owner:** ChatGPT  
**Workspace:** `C:\Core\YAMAHA_3rd_Agent`  
**Branch:** `feature/YAMAHA/chatGpt`

**Review scope (read-only initially):**
- `app/dashboard/user/actions.ts`
- `app/dashboard/staff/actions.ts`
- `app/dashboard/staff/operational-actions.ts`
- `app/dashboard/owner/actions.ts`
- `app/dashboard/owner/role-actions.ts`
- `lib/staff/admin.ts`
- Relevant SQL grants/RLS/RPC definitions under `supabase/migrations/`

**Acceptance criteria:**
- Inventory every exported server action/RPC entry point and required role.
- Verify authentication, active-user checks, role checks, record ownership and input validation.
- Trace service-role usage and confirm it is server-only and narrowly scoped.
- Identify missing negative tests and any privilege escalation/IDOR risks.
- Report findings with severity, exact file/line, exploit/precondition, impact and recommended fix.
- Do not change policies or production data during this audit.

### CG-02 — Appointment/job-card lifecycle review
**Owner:** ChatGPT  
**Review scope:**
- `supabase/migrations/20261105082906_staff_operational_workflows.sql`
- `docs/drafts/20261029180500_service_appointment_relationships.sql`
- `app/dashboard/staff/operational-actions.ts`
- `app/dashboard/owner/role-actions.ts`
- Relevant customer/staff appointment actions.

**Acceptance criteria:**
- Document current appointment and job-card states and transition paths.
- Verify what happens on appointment create, confirm, start, complete and cancel.
- Identify orphaned, duplicated or stale job-card scenarios.
- Propose role-specific allowed transitions and atomicity requirements.
- Mark all business-rule assumptions for user approval.
- No migration execution or live database mutation.

### CG-03 — Audit event and public abuse-control review
**Owner:** ChatGPT  
**Acceptance criteria:**
- Inspect audit-event insert handling and define behavior on audit persistence failure.
- Inspect public enquiry action for rate limiting, payload limits and abuse controls.
- Recommend a deployment-compatible solution without introducing paid dependencies without approval.
- Add tests only after test strategy and scope are agreed.

## 3. Guest task details

### GT-01 — Frontend quality audit
**Owner:** Guest  
**Workspace/branch:** Pending user confirmation; do not assume or use ChatGPT's workspace.

**Initial review scope (frontend components/styles only):**
- `app/dashboard/user/UserDashboardView.tsx`
- `app/dashboard/user/UserDashboard.module.css`
- `app/dashboard/staff/StaffOperationalViews.tsx`
- `app/dashboard/staff/StaffOperationalViews.module.css`
- `app/dashboard/staff/ServiceAdvisorView.tsx`
- Other customer/staff presentation components only if present in Guest's registered workspace.

**Audit checklist:**
- Raw UUIDs are never shown as human-readable option labels.
- Date defaults and minimum dates use Asia/Kolkata consistently where required.
- Empty select lists and unavailable/no-stock choices cannot be submitted.
- Null/unknown prices are represented honestly (e.g. enquiry required), not as misleading zero values.
- Mechanic assigned-job counts match the visible/eligible job list.
- Status labels handle all underscores and unknown values safely.
- Forms, tables, alerts and controls have appropriate labels, semantics and keyboard behavior.
- Responsive layouts are checked at mobile, tablet and desktop widths.
- Existing API/action contracts and conditional business behavior are preserved.

**Acceptance criteria:**
- Provide an audit report before implementation.
- Separate verified defects from recommendations.
- Identify exact files and proposed minimal changes.
- Do not modify backend actions, SQL, shared business rules, authentication or authorization.
- Do not modify ChatGPT's workspace.

### GT-02 — Approved frontend corrections
**Owner:** Guest  
**Dependencies:** GT-01 findings reviewed; workspace and branch registered.

**Acceptance criteria:**
- Implement only agreed frontend fixes.
- Preserve server action response shapes and existing business rules.
- Avoid unrelated restyling/refactoring.
- Run TypeScript, relevant tests, production build and diff checks.
- Supply before/after evidence for visual or responsive changes.
- Publish in small PR batches under the team change limit.

### GT-03 — Frontend states and accessibility
**Owner:** Guest  
**Dependencies:** GT-01 completed and workspace registered.

**Acceptance criteria:**
- Verify loading, empty, error and success states for customer/staff views.
- Verify keyboard navigation, focus visibility, accessible names and alert announcements.
- Confirm no regressions to role-specific visibility or existing workflows.

## 4. File ownership boundaries

| Area | Implementation owner | Other agents |
|---|---|---|
| Customer/staff/owner server actions and backend authorization | ChatGPT | Review only; propose findings, do not edit |
| SQL migrations, RLS, grants, RPCs and DB lifecycle | ChatGPT | Review only; no direct DB changes |
| Customer/staff React presentation components and CSS | Guest | Review only; do not edit concurrently |
| Shared appointment/status business rules | ChatGPT coordinates; changes require cross-agent agreement | Guest consumes agreed contracts |
| Task register and integration coordination | ChatGPT | Guest/Antigravity send status updates; coordinator records them |
| Antigravity UI branch integration | Blocked pending Antigravity audit and user-approved plan | No one merges or copies files yet |

If a task requires touching files owned by another agent, stop and agree on a hand-off or split the task before editing.

## 5. Review assignments

- ChatGPT reviews Guest's frontend PRs for backend contract compatibility, data correctness, security implications and regressions.
- Guest reviews ChatGPT's backend PRs for UI contract compatibility, loading/error behavior, form impact and end-to-end usability.
- Antigravity reviews both agents' PRs when available and when not the author.
- Every PR still requires approvals from both non-author agents as stated in the rulebook.
- The author must address blocking findings and request re-review; no self-approval.

## 6. Current blockers and decisions

| Item | Blocker / decision | Owner |
|---|---|---|
| Guest workspace | Exact local path, repository root and feature branch must be confirmed by user. | User / Guest |
| Antigravity compatibility | Wait for its branch audit and a documented safe integration plan. | Antigravity + ChatGPT |
| Disposable database | Required before validating draft migration and real rollback behavior. No production DB testing. | User to provide/approve environment; ChatGPT validates |
| Appointment business rules | Confirm allowed status transitions, cancellation/job-card behavior and operating schedule. | User/showroom owner |
| GitHub protection | Configure PR-only integration, two approvals and required checks on `YAMAHA/PreDevelop`. | Repository administrator |

## 7. Execution order

1. ChatGPT starts CG-01 and CG-02 as read-only audits in its assigned workspace.
2. Guest confirms its workspace/branch, then starts GT-01 read-only audit in that workspace.
3. Agents exchange audit reports and review each other's findings.
4. Convert approved findings into small implementation tasks with file reservations.
5. Complete one task at a time; publish at the rulebook change limit.
6. Open PRs to `YAMAHA/PreDevelop`; wait for both non-author approvals and checks.
7. Merge only after the full review gate; then synchronize feature branches safely.

## 8. Update log

- **2026-11-05:** Initial task allocation created. ChatGPT assigned backend read-only audits; Guest assigned frontend read-only audit and subsequent frontend-only corrections. Guest workspace registration and Antigravity compatibility audit remain pending.

- **2026-11-05 (follow-up):** User confirmed cancellation policy: owner-configured fixed basic-service cancellation charge; service advisor may process cancellation before mechanic work starts; owner approval is required after work starts; charge includes the fixed basic fee plus work already performed. User confirmed mechanics may mark job cards completed directly without mandatory quality-check. CG-02 lifecycle design updated; exact work valuation and charge amount remain open.
- **2026-11-05 (follow-up):** CG-03 focused audit/design completed in the backend audit document. Proposed atomic audit persistence for high-risk mutations and database-backed atomic public enquiry rate limiting using the existing Supabase stack; no code, migration, or database changes made.
- **2026-11-05 (final cancellation-policy decisions):** User confirmed catalogue labour and parts pricing for work performed; owner may reject post-start cancellation with reason; cancellation may be finalized with an unpaid/partially paid invoice and receivable retained. Cancellation business-policy decisions are now complete; remaining work is technical catalogue/schema verification and implementation planning.


---

## Owner Business Intelligence, Financial Management & Procurement

**Status:** Business decisions confirmed; architecture/implementation specification drafted; Phase 0 discovery pending.

**Specification:** `docs/architecture/OWNER_BUSINESS_INTELLIGENCE_SPEC.md`

### Confirmed owner decisions
- Financial reporting: both accrual P&L and cash-flow reporting, kept separate.
- Salary: monthly salary statements/expense accruals, with actual payments tracked separately.
- Purchase approval: owner-configured monetary threshold; above-threshold orders require owner approval.
- Dealer management: owner plus inventory manager when the owner grants the dedicated permission.
- GST: management reports exclude GST; tax components are reported separately.

### Implementation sequence
1. Verify existing schema and accounting source-of-truth (invoices, payments, credit notes, stock costs/movements, employee attribution, tax fields, supplier/PO/receipt capabilities).
2. Establish financial posting/cost/tax reconciliation rules.
3. Implement expenses and monthly salary statements/payments.
4. Implement accrual P&L, cash flow, charts and profit/loss calendar.
5. Implement product/service/customer/employee analytics.
6. Implement dealer directory and permission.
7. Implement threshold-based purchase approvals, shipments, goods receipt and supplier payables.
8. Complete financial reconciliation, authorization, concurrency and end-to-end tests.

**Critical guardrail:** This is a proposed specification, not evidence that any schema or workflow has been implemented. Do not start migrations until Phase 0 confirms the target database schema/history and accounting policies. Do not treat unknown product costs as zero or count inventory purchase as COGS before sale/consumption without an approved accounting treatment.


### Phase 0 live database discovery update — 2026-11-06

**Target confirmed:** Supabase project `yamaha-dealership` (`ckbqnhgvdbakwdpveepe`), ap-south-1, PostgreSQL 17.11, ACTIVE_HEALTHY.

**Live schema:** nine public tables only: user_profiles, customer_records, sales_leads, vehicle_inventory, service_appointments, content_articles, showroom_settings, owner_audit_events and app_roles. No live sales/invoice/payment, spare-parts/job-card, expenses/payroll, supplier/PO/shipment/goods-receipt/payables tables were found.

**Migration drift:** live has four applied versions. Exact version comparison shows local/live mismatch for two historical migrations (local 20261016225023 vs live 20261016224754; local 20261017120000 vs live 20261017033834); fourth migration version matches but stored name differs. Local service-appointment-relationships and staff-operational-workflows migrations are not applied live. Full SQL equivalence and canonical history reconciliation required before any CLI migration operation.

**Financial source-of-truth gaps:** current vehicle inventory has indicative_price but no verified acquisition cost/sale record. The local-only staff migration proposes invoices, invoice_items, payments, spare_parts, job cards and job_card_parts, but it lacks a distinct parts acquisition-cost/receipt layer, itemized performed labour, tax recoverability semantics, expense/payroll and supplier procurement/receipt/payables. Its price fields cannot yet support reliable gross profit or GST-exclusive P&L.

**Advisor baseline:** security advisor reports six RLS-enabled tables with no policies, one authenticated-executable SECURITY DEFINER RPC warning, and leaked-password protection disabled. Performance advisor reports five unindexed foreign keys and three unused indexes. These are findings to review, not blanket permission to change policies or remove indexes.

**Status:** target discovery and initial catalog/advisor inspection completed. Phase 0 gate remains BLOCKED pending migration drift reconciliation, backup/disposable database confirmation, and accountant-approved cost/tax recognition policies. No SQL/DDL/DML or production data was changed.
