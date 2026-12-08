# Technical Debt & Deferred Follow-ups

Last updated: 2026-11-05

This file tracks intentionally deferred improvements and audit follow-ups so they are not lost between tasks. Update the status and add evidence when an item is completed. Do not treat an item as approved for production changes without reviewing its scope first.

## Customer service-request workflow

### 1. Add safe, user-friendly RPC error mapping
- **Status:** Deferred
- **Priority:** Low
- **Context:** `submitServiceRequestCustomerAction` currently throws the Supabase `PostgrestError` object. Since it is not necessarily an `Error` instance, the action returns a generic fallback message.
- **Decision:** Keep the generic fallback for now; this is not a release blocker and avoids exposing raw database details.
- **Follow-up:** If better UX is needed, map known SQLSTATE codes / approved database validation cases to safe user-facing messages. Do not display raw database error text.
- **Acceptance criteria:** Expected validation failures have clear messages; unexpected failures remain generic; logs retain enough diagnostic detail without exposing secrets to users.

### 2. Add service-request tests that exercise production code
- **Status:** Partially complete; integration coverage pending
- **Priority:** High
- **Current test artifacts:** `tests/customer-service-request.mjs` (native `node:test`, 4 passing tests) and `tests/integration/customer-service-request-rollback.sql` (PostgreSQL integration test script prepared; not yet executed).
- **Verified limitation:** The native suite passes, but it reimplements validation/transaction behavior and does not import `submitServiceRequestCustomerAction` or execute the deployed PostgreSQL function. Its rollback test is a simulation, not database rollback evidence. Antigravity's Vitest test and setup files were removed because Vitest is not a project dependency and the imports caused `tsc --noEmit` to fail.
- **Integration script details:** The SQL script injects a failure on the `customer_records` service-request insert and checks that the corresponding appointment insert is absent. It wraps its temporary trigger and test in a transaction and ends with `ROLLBACK`. Run only against a disposable local/test Supabase database with an active test customer; never run against production. The local Supabase/Docker environment was unavailable during this task, so the script has not been executed or validated against a live test database.
- **Next steps:** Run the SQL integration script against a disposable local/test Supabase instance and verify it passes. Add genuine action-level tests using an approved test runner or repository-supported conventions. Do not install dependencies without review.
- **Acceptance criteria:** Production action behavior is tested, deployed SQL rollback is proven by a real PostgreSQL transaction test, and `npx tsc --noEmit --incremental false` passes.

### 3. Review service-request schema constraints and relationships
- **Status:** Reviewed; design follow-up required
- **Priority:** Medium
- **Context:** The RPC atomically writes to `public.service_appointments` and `public.customer_records`.
- **Verified findings (2026-10-29):**
  - `service_appointments` has a primary key and status check, but no `customer_id` foreign key, service-date/slot check, or phone/model length constraint at database level.
  - `customer_records` has a primary key, allowed `record_type` check, and `customer_id` FK to `user_profiles` (`ON DELETE CASCADE`).
  - There is no database FK or explicit identifier linking a `customer_records` `service_request` row to its corresponding `service_appointments` row. The RPC returns both IDs, but the customer record itself cannot be joined back to the appointment using a relational key.
  - The portal RPC permits six slots: `10:00-11:00`, `11:00-12:00`, `12:00-13:00`, `14:00-15:00`, `15:00-16:00`, `16:00-17:00`. Staff and owner appointment actions permit eight slots, additionally `13:00-14:00` and `17:00-18:00`. This is an inconsistent rule across entry points unless intentional.
  - Existing indexes support appointment date/status and customer record customer/created-date lookups. No triggers were returned for these two tables.
- **Decision:** No production schema changes made. Preserve six customer slots and eight staff/owner slots; this policy is now centralized in `utils/appointmentSlots.ts`. Relationship changes are prepared as an unapplied migration draft.
- **Completed (2026-10-29):** Added shared slot constants and validators used by customer, staff, and owner UI/actions. Added `tests/appointment-slots.test.mjs` (7 passing tests). Public website demo session bands remain separate because they submit sales leads rather than appointments.
- **Follow-up (2026-12-06):** The former relationship draft is preserved at `docs/drafts/20261029180500_service_appointment_relationships.sql`. The corrected forward migration `supabase/migrations/20261206095114_customer_service_relationships.sql` is applied to the user-approved main Yamaha database. Six legacy appointments remain unlinked; transaction-scoped linked-request, ownership, cross-link and profile-delete checks passed with writes rolled back. The deliberate second-insert failure test and real browser sessions remain open. Do not add duplicate-booking uniqueness or capacity limits before business rules are confirmed.
- **Acceptance criteria:** Documented relationship model, one canonical slot policy, and verified constraints that preserve walk-in appointments.

## Supabase security follow-ups

### 4. Review RLS-enabled tables with no policies
- **Status:** Reviewed; server-only access is currently least-privilege
- **Priority:** High (reopen if client-side access is introduced)
- **Tables reviewed:** `content_articles`, `owner_audit_events`, `sales_leads`, `service_appointments`, `showroom_settings`, `vehicle_inventory`.
- **Verified findings (2026-10-29):**
  - All six tables have RLS enabled and zero policies.
  - Table-level grants shown in `information_schema.table_privileges` are limited to `postgres` and `service_role`; no table privileges were listed for `anon` or `authenticated`.
  - Current owner/staff page and action code accesses these tables through `lib/owner/admin.ts` / `lib/staff/admin.ts`, both marked `server-only`, which authenticate the profile and enforce role/active status before constructing a client with `SUPABASE_SERVICE_ROLE_KEY`.
  - `owner_audit_events` writes also occur through these server-side admin clients. Customer portal service-request creation uses the narrowly scoped authenticated RPC rather than direct table grants.
- **Decision:** No policies or grants changed. With no client-role table grants and all observed access routed through role-checked server-only helpers, no direct anon/authenticated table access was identified in this review. Zero policies are intentional for the current architecture; adding broad policies would increase exposure unnecessarily.
- **Guardrail:** Keep `SUPABASE_SERVICE_ROLE_KEY` server-only; never prefix it with `NEXT_PUBLIC_` or use it in client components. If any table is queried directly from a browser/authenticated client in future, add reviewed least-privilege RLS policies before enabling that path.
- **Acceptance criteria:** Current access model documented; revisit whenever new client-side queries or public article/inventory views are introduced.

### 5. Review Supabase leaked-password protection setting
- **Status:** Reviewed; blocked by Free plan
- **Priority:** Medium
- **Verified (2026-10-29):** The dashboard shows `Prevent use of leaked passwords` is disabled and explicitly says it is only available on Pro plan and above. User also adjusted minimum password length and password requirements in the dashboard; exact selected requirement option was not captured in this tracker.
- **Decision:** Do not upgrade the project solely for this control right now. Leaked-password protection remains unavailable on the current Free plan.
- **Follow-up:** Revisit if the project moves to Pro or above. Separately smoke-test signup and password-reset flows after the password policy change.
- **Static code review (2026-10-29):** Customer signup and password reset enforce a minimum of 10 characters in both server actions and form inputs, which is stricter than the dashboard minimum length of 8. Sign-in has no local password-length restriction, as expected for existing accounts. This verifies code-level length compatibility only; the exact selected Supabase password-requirement option and end-to-end signup/reset behavior were not verified.
- **Acceptance criteria:** The updated password policy is verified against signup/reset flows; leaked-password protection is enabled if/when the plan supports it.

## Completed verification notes

- **2026-10-29:** Verified migration version `20261029110125` is present in the remote Supabase migration list.
- **2026-10-29:** Verified the live RPC is owned by `postgres`, uses `SECURITY DEFINER` with an empty `search_path`, and has execute ACL for `authenticated` plus its owner.
- **2026-10-29:** Confirmed authenticated users have column-level UPDATE grants for `user_profiles.full_name` and `user_profiles.phone`, not `role` or `is_active`.
- **2026-10-29:** Added `import 'server-only'` to `app/dashboard/staff/RoleWorkspace.tsx` to guard its service-role client from accidental client-component imports; TypeScript, tests, and build passed.
- **2026-10-29:** Consolidated appointment slot constants and validation; `tests/appointment-slots.test.mjs` passed 7/7, `npx tsc --noEmit`, `git diff --check`, and `npm run build` passed.
- **2026-10-29:** Read-only audit of the connected Supabase project found zero rows in `service_appointments` and `customer_records`, zero malformed phone values, zero invalid slots, and zero duplicate active phone/slot groups. Draft migration `20261029180500_service_appointment_relationships.sql` created locally only; it was not applied. Customer appointment RLS is enabled and currently has no policies.
- **2026-10-29:** Re-read the deployed `submit_customer_service_request` definition and live table constraints read-only. The draft RPC preserves the existing auth/profile checks, six customer slots, Indian mobile/date/notes validation, notes prefix, summary text, return keys, and SECURITY DEFINER/empty search path while adding relational IDs. The draft migration remains untested against a disposable database: Docker and Supabase CLI are unavailable on the workstation, and the Supabase project has no existing development branches. No production DDL was executed.
- **2026-10-29:** Revalidated customer dashboard hardening: appointment query includes `customer_id = profile.id`, query errors are surfaced separately from a true empty state, and historical records remain available if appointments fail. `npx tsc --noEmit --incremental false` passed; slot + customer-request tests passed 11/11; CRM workflow tests passed 5/5; `git diff --check` passed. Production build passed using `node node_modules\\next\\dist\\bin\\next build` (exit code 0); the build emitted a non-blocking warning that `C:\\Core\\package-lock.json` is outside the repository and was ignored.

## Working rules

- Preserve unrelated/pre-existing changes.
- Do not edit or reapply an already-deployed migration; use a new migration for verified schema changes.
- Do not commit or push without explicit approval.
- Update this file when follow-ups are completed, rejected, or superseded.


## Additional findings from the 2026-11-05 code review

These are findings from a read-only review of the application code and should be re-checked against the current working tree before implementation. They do not authorize production database changes.

### 6. Staff/owner service-role access and authorization
- **Status:** Review finding; remediation pending
- **Priority:** Critical
- **Finding:** Staff and owner server actions obtain Supabase service-role clients. These clients bypass RLS, so the effective access boundary depends on every action performing correct server-side authentication, active-account and role/ownership checks. `server-only` protects privileged modules from accidental client imports, but it does not replace per-operation authorization or database least privilege.
- **Follow-up:** Review every staff/owner read and mutation action. Prefer authenticated user-scoped clients with narrow RLS policies where practical, or narrowly scoped database RPCs for privileged atomic operations. Do not broadly add RLS policies or alter production grants without an approved design and isolated testing.
- **Acceptance criteria:** Each operation has a documented authorization rule and negative test; service-role use is minimized and isolated to explicitly justified operations.

### 7. Audit-event write failures
- **Status:** Review finding; remediation pending
- **Priority:** High
- **Finding:** Reviewed audit helpers await Supabase inserts but do not inspect the returned `error`. Supabase may return an error result without throwing, so try/catch alone is insufficient and an audit write can fail silently.
- **Follow-up:** Inspect all audit helpers and callers. Define whether audit failure should block the business operation, trigger a retry, or raise an operational alert. Avoid exposing raw database details to users.
- **Acceptance criteria:** Audit write outcomes are explicitly checked and failures follow a documented policy with safe diagnostics.

### 8. Public enquiry abuse protection
- **Status:** Review finding; remediation pending
- **Priority:** High
- **Finding:** The reviewed public enquiry action writes using a service-role client and relies on a honeypot as its primary abuse control. A honeypot alone does not provide adequate request-rate protection.
- **Follow-up:** Evaluate server-side rate limiting or an approved equivalent compatible with the deployment runtime. Consider input-size limits and safe abuse telemetry. Do not introduce a paid provider without approval.
- **Acceptance criteria:** Automated abuse tests demonstrate that excessive submissions are rejected without exposing privileged credentials or blocking legitimate users unnecessarily.

### 9. Appointment status transitions
- **Status:** Review finding; remediation pending
- **Priority:** High
- **Finding:** Reviewed owner appointment status updates validate the requested status value but do not enforce a transition graph. The staff path also needs an action-by-action transition and ownership review.
- **Follow-up:** Agree the allowed status transitions and role permissions with the business, then enforce them server-side and test invalid transitions.
- **Acceptance criteria:** Invalid or unauthorized transitions are rejected; valid workflow transitions remain supported.

### 10. Test coverage and automation
- **Status:** Review finding; remediation pending
- **Priority:** High
- **Finding:** The existing native tests cover slot/request validation but do not sufficiently exercise the actual server actions, deployed RPC, RLS/role boundaries or real PostgreSQL rollback behavior. The standard `node --test tests/` invocation was observed failing; explicit `tests/*.mjs` passed 11/11 in the review session. The CRM workflow script passed 5/5. These results are historical and must be re-run.
- **Follow-up:** Establish a reliable documented test command, add tests against production code and safe test databases, then add CI for type checking, tests and build. Do not install a new test framework without review.
- **Acceptance criteria:** One documented command runs the supported suite; critical authorization and database paths have meaningful tests; CI reports failures accurately.

### 11. Public testimonials and content integrity
- **Status:** Review finding; remediation pending
- **Priority:** High
- **Finding:** The reviewed homepage renders a Testimonials section, while project rules prohibit synthetic or unverified customer endorsements. The section's current data source and public copy must be verified.
- **Follow-up:** Remove synthetic endorsements or replace them only with owner-approved, verifiable customer feedback and appropriate consent. Do not invent names, ratings or review text.
- **Acceptance criteria:** Every public endorsement is verifiable and authorized, or no testimonial is displayed.

### 12. Repository operations and configuration
- **Status:** Review finding; remediation pending
- **Priority:** Medium
- **Findings:** The review identified no established CI pipeline, error monitoring, verified backup/restore procedure, security-header/CSP review or login rate limiting. `next.config.mjs` also sets `images.unoptimized: true` and contains an unexplained `experimental.agentUpgrade` setting; evaluate these before changing configuration.
- **Follow-up:** Define release ownership and deployment constraints, then address these controls in separate reviewed tasks. Do not remove legacy Vite files or change config merely for tidiness; check dependencies and runtime behavior first.
- **Acceptance criteria:** Operational controls and configuration decisions are documented, tested and included in the release checklist.

---

## Documentation review note — 2026-11-05

- Corrected workspace/branch/path references are maintained in `PROJECT_CONTEXT.md` and `AGENTS.md`.
- `docs/PENDING_TASKS.md` is the actionable task index; this file retains the supporting investigation notes and acceptance criteria.
- Findings above came from a code review snapshot, not a new complete audit of the repository. Re-check current code before implementation and update statuses only with fresh evidence.
