# Security audit

Date: 2026-11-15. Scope: local source/migrations at `35a11c5` plus preserved customer-action modification. No penetration test, live database inspection, production access or dependency advisory scan was performed. Severity reflects impact and local evidence; no CRITICAL exploitable vulnerability was established by this review. HIGH findings are release priorities, not claims that a production exploit was reproduced.

## Findings

| ID | Severity / evidence status | Evidence, impact and recommended remediation |
|---|---|---|
| SEC-01 | HIGH: verified environment blocker | Local `.env.local` target classified as production, marker absent. `npm.cmd run build` stopped at `lib/config/supabase-environment.mjs:183`. Production-connected runtime testing would breach task safety. Obtain approved staging configuration and validate project/key/origin correspondence before any live test. Do not bypass guard. No secret values were emitted. |
| SEC-02 | HIGH: verified authorization-model inconsistency | `lib/staff/admin.ts:14`, `app/dashboard/staff/operational-actions.ts:96`, `lib/auth/permissions.ts:65`, `RoleWorkspace.tsx:51`. Fixed-role workflows ignore editable granular permissions; removing a permission from a built-in role does not revoke those actions. Custom roles get no operational access. Define the policy, map every sensitive action to approved capability IDs, then test revocation and direct invocation. There is no proven arbitrary-role bypass in current guards. |
| SEC-03 | HIGH: verified missing financial/operational audit coverage | Entire `app/dashboard/staff/operational-actions.ts` has no audit call, including invoice/payment/stock/parts operations. `app/login/actions.ts:98` invitation and `owner/actions.ts:38` export also lack events. Sensitive changes/exports are not durably attributable. Define events and record mutation+audit atomically where required, with recovery semantics and negative tests. |
| SEC-04 | HIGH: verified nontransactional audit handling | `lib/audit/auditLogger.ts:52` detects failures and returns recorded:false, but owner/actions.ts:10, staff/actions.ts:19 and owner/role-actions.ts:38 discard results. Existing mutation can commit while audit fails and UI reports success. Central diagnostics are an improvement, not guaranteed audit durability. Define fail/partial-success behavior or transactional database event recording; avoid blindly retrying a committed mutation. |
| SEC-05 | HIGH: verified limiter weakness; deployment amplification inferred | `lib/security/rateLimiter.ts:27` stores limits in a process-local Map. Cold starts/multiple instances do not share quotas. :54 only removes expired entries after 10k buckets, not a strict cap; public action creates buckets from raw phone values before validating them (`app/request/actions.ts:57`). High-cardinality input can grow memory and cause repeated O(n) cleanup. Use validated bounded identifiers, a trusted host IP contract and an approved shared atomic limiter. Spoofability of forwarded headers must be tested at the actual edge, not assumed. |
| SEC-06 | MEDIUM: local policy gap, live behavior unverified | Own-row policies in `20261016223741...sql:33/:35/:40` and draft appointments policy :28 do not test active status. App guards/RPC reject inactive profiles, but a still-valid user token can potentially read own data/update allowed contact fields directly. Decide deactivation semantics and test Data API access after disable; use appropriate database/session controls if deactivation must revoke direct access immediately. |
| SEC-07 | MEDIUM: verified shared-audience notes | Advisor edits appointment notes (`staff/actions.ts:173`) and customer loader selects the same notes (`user/page.tsx:32`); tracker displays them (`UserDashboardView.tsx:222`). Internal workshop remarks may be disclosed to that customer. Define separate customer-visible/internal note fields and minimize customer projection; review existing data before any migration. |
| SEC-08 | MEDIUM: verified diagnostics inconsistency | `app/request/actions.ts:129` logs raw database message; `app/login/actions.ts:118` logs invitation exception message. These can include internal/identifying data in logs. Central action-result helper avoids raw messages elsewhere. Apply consistent safe code/reference diagnostics and appropriate log retention/access; no user-facing raw database leak was demonstrated in the inspected paths. |
| SEC-09 | MEDIUM: verified role integrity race | Role migration removes enum CHECK without FK (`20261017120000...sql:3`); custom deletion checks users then deletes (`role-actions.ts:130`); staff assignment is separate. Concurrent assignment/deletion can orphan profile roles and lock accounts out. Use transactional/FK integrity and exact tests; migration application and current orphan data unknown. |
| SEC-10 | MEDIUM: verified public governance conflict | `/request` advertises persistence (`app/request/page.tsx:13`) and inserts sales_leads, while governing AGENTS public-enquiry rule mandates demonstration mode/no transmission. Most other public controls comply. Resolve intended release behavior and disclosure with owner before enabling it. This audit did not change or submit the form. |
| SEC-11 | MEDIUM: verified non-atomic invite provisioning | `app/login/actions.ts:114/:130`: email invitation and role upsert are separate. Signup trigger initially creates customer, so failed provisioning is not a staff escalation, but an invitation can already be sent and account access differs from intended role. Add reconciliation/compensation, durable event, and test this failure path. |
| SEC-12 | MEDIUM: trust-boundary design, not proven bypass | Service-only operational RPCs trust p_created_by/p_recorded_by or p_added_by; `20261105082906...sql:170/:250/:312`. Actions derive these from verified profile, and consume RPC additionally validates assigned active mechanic. Anyone with service credentials can bypass caller identity by design. Preserve server-only usage, restrict execute/table grants as designed, and verify ACLs/actors in staging. Appointment trigger uses auth.uid (:345), which may be null for service-role insertions. |
| SEC-13 | LOW: verified defense/UX inconsistency | `requireRole` redirects by throwing (`authorization.ts:70`), caught by customer actions' catch-all (:55/:102). Unauthorized mutation remains blocked, but expected redirects become generic errors and lose consistent forbidden semantics. Review with auth failure-path tests before changing. |

## Reliability findings with security/financial implications

REL-01 (HIGH): `operational-actions.ts:208` numbers invoices with the last six Date.now digits. The same-year suffix repeats every 1,000,000ms (16m40s) and collides in the same millisecond. Pure local calculation confirmed repetition. SQL UNIQUE prevents duplication but turns a valid operation into failure. Use a database-backed allocation design with business-approved formatting and rollback/concurrency tests.

REL-02 (HIGH): `operational-actions.ts:60` validates mechanic target statuses only. It permits arbitrary stage jumps from any nonterminal job and repeated in_progress resets started_at. No synchronization writes appointment/customer history. Define/enforce job transition graph and appointment/history contract transactionally. Appointment state-machine protection already exists and should be retained.

REL-03 (MEDIUM): owner updates of lead/inventory/article/staff can report success for zero matched rows; owner stock path lacks the version predicate used by inventory staff (`owner/actions.ts:11/:13/:35/:37`). Concurrent owner edits can overwrite manager changes. Reuse approved concurrency contracts without broad refactoring.

REL-04 (MEDIUM): invoice/payment RPCs are atomic locally, but lack idempotent client-operation IDs. Retrying an ambiguous request may repeat a payment within outstanding balance or create another invoice. Financial reconciliation/reversal is absent. Validate timeout/replay behavior before operational use.

REL-05 (MEDIUM): owner CSV join contains escaped backslash sequences (`owner/actions.ts:38`) rather than newline characters. Formula-prefix filtering also needs edge-case testing for leading whitespace/control characters; quoting cells alone is not formula neutralization. No public exploit or spreadsheet import was executed. Fix/export-test in a separately approved batch.

## Previous security leads revalidated

| Earlier lead | Current result |
|---|---|
| Service-role operations | All mutation guards inventoried; fixed-role active checks present; live negative tests still absent |
| Ignored audit failures | Confirmed; diagnostic logger improved but callers ignore result |
| Audit coverage | Confirmed incomplete, especially operational/financial/invite/export |
| Custom permission mismatch | Confirmed; safe permission-only custom workspace exists, legacy actions still fixed-role |
| Mechanic transitions | Confirmed incomplete; terminal job guard exists, full graph absent |
| In-memory limiting | Confirmed; public action now has limiter, contrary to older deployment doc |
| Timestamp invoice numbers | Confirmed repeatable collision risk |
| Owner excessive loading | Bounded at 1000 rows per dataset; still bulk payloads/client metrics, no pagination |
| Public/customer persistence | Mixed: preview components, persisted public leads, customer transactional RPC; do not generalize |
| Deployed schema drift | Unknown; two local migrations explicitly draft/local-only and current code depends on them |
| Raw errors | Customer errors generic; shared staff/owner mapper safe; public/invite logs retain raw messages |
| Invoice/item atomicity | Improved in local RPC; not proven deployed or SQL-tested here |
| Job actor identity | Assigned mechanic checked inside part RPC; appointment trigger staff identity can be null |
| Definer configuration | Two local definer function names, empty search_path, explicit execute restrictions; no remote ACL recheck |

## Positive controls and release gate

Verified local defenses include fixed customer signup role; getUser-based profile resolution; active checks before service client construction; server-only privileged helper imports; cookie/RLS customer profile update with returned-row check; own-customer read filters; SQL RPC identity checks; restrictive ordinary-user grants; service-only operational execute ACLs; locked part/payment RPCs; conditional claims; optimistic stock/role edits; safe reference error contract; and environment guard that actually blocked the build.

Release remains NEEDS VERIFICATION: reconcile deployed schema/grants/function ownership; execute the action-by-action negative matrix on staging, including direct Data API tests; resolve high-priority audit, authorization and financial lifecycle risks; verify email redirects and secret scopes; run browser flows/accessibility checks; and obtain explicit deployment approval. No production configuration change is asserted or recommended as an automatic next action.
