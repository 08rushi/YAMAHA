# Yamaha Dealer Management System — Pending Tasks

**Last reviewed:** 2026-12-09 (BE-02 rollback proof; other entries retain earlier review dates)
**Workspace reference:** C:\Core\YAMAHA(chatGpt)
**Branch observed:** feature/YAMAHA/chatGpt
**Purpose:** Central execution-oriented list of unfinished work, decisions and release-readiness activities.

> Status is based on the latest reviewed project context and technical-debt notes. Re-check the code, database and both workspaces before starting a task. A task marked pending is not authorization to make production changes.

## Status legend

- **Pending:** Not completed or not verified.
- **In progress:** Work has started but acceptance criteria are not yet met.
- **Blocked:** Cannot safely proceed until a dependency, environment or business decision is resolved.
- **Needs decision:** Requires confirmation from the showroom owner/product owner.
- **Ready for review:** Draft or implementation exists but requires validation.
- **Completed:** Acceptance check passed and evidence recorded.

## 1. Immediate priorities — backend correctness and security

| ID | Priority | Task | Status | Dependency |
|---|---|---|---|---|
| BE-01 | Critical | Validate the draft service-appointment relationship migration against a disposable local/test Supabase database. | Ready for review | Disposable database/environment |
| BE-02 | Critical | Prove a failed customer-record insert leaves no appointment in the deployed customer request RPC. | Completed | December 9 rollback-only main-DB test; see Owner roadmap OWN-02. |
| BE-03 | High | Add tests that exercise the actual production customer service-request server action and/or deployed RPC, rather than only reimplementing validation behavior in tests. | Pending | Test strategy and safe test environment |
| BE-04 | High | Review and verify authorization boundaries for customer, staff and owner server actions, including negative tests for unauthorized access. | Pending | Current action-by-action code review |
| BE-05 | High | Review customer-owned appointment and customer-record access after the relational migration is validated; ensure RLS and grants remain least-privilege. | Blocked | BE-01 |
| BE-06 | High | Align staff/owner appointment date validation with the customer/RPC Asia/Kolkata date rule and test behavior around India midnight. | Pending | Code review; confirm expected timezone policy |
| BE-07 | Medium | Add safe user-facing mapping for known RPC validation errors while keeping unexpected database errors generic and never exposing raw PostgREST/SQL messages. | Deferred | Confirm approved user-facing messages |
| BE-08 | Medium | Review the draft migration source default/backfill semantics so historical appointments are not inaccurately classified. | Ready for review | Inspect actual live data and owner decision |
| BE-09 | Critical | Review and reduce staff/owner dependence on service-role database access; prefer user-scoped clients with least-privilege RLS or narrowly scoped RPCs where practical. | Pending | Action-by-action authorization review; no production policy changes without approval |
| BE-10 | High | Fix audit-event handling so Supabase insert errors are detected and handled without leaking sensitive details. | Pending | Inspect staff and owner audit helpers; define failure policy |
| BE-11 | High | Define and enforce an appointment status-transition state machine for staff and owner actions. | Pending | Confirm permitted transitions and role permissions first |
| BE-12 | High | Add server-side rate limiting or an approved equivalent abuse-control strategy to public enquiry submission. | Pending | Review deployment/runtime constraints; honeypot alone is insufficient |
| BE-13 | High | Add meaningful tests for actual server actions, role authorization, audit failure handling and public enquiry abuse controls. | Pending | Must exercise production code in a safe test environment |

## 2. Business-rule decisions

| ID | Priority | Decision required | Status | Notes |
|---|---|---|---|---|
| BR-01 | High | Confirm whether customer appointments should offer six slots while staff/owner appointments offer eight, or whether all entry points should share one schedule. | Needs decision | Existing extra staff/owner slots are 13:00-14:00 and 17:00-18:00. Do not silently remove or add slots. |
| BR-02 | High | Confirm showroom service operating hours, appointment capacity and whether overlapping bookings are allowed. | Needs decision | Do not introduce uniqueness/capacity constraints until the real booking policy is known. |
| BR-03 | High | Confirm official showroom identity, address, phone, WhatsApp and Yamaha dealership/franchise authorization details. | Needs decision | Public claims must be owner-verified. |
| BR-04 | Medium | Obtain approved vehicle price sheets and decide how indicative ex-showroom prices and on-road estimates should be displayed. | Needs decision | Include RTO, insurance and other applicable components only from verified data. |
| BR-05 | Medium | Confirm local showroom inventory and which vehicle variants/colours are actually available. | Needs decision | Catalogue availability must not imply live stock without inventory integration. |
| BR-06 | Medium | Confirm who can create, assign and update service appointments, job cards, enquiries, inventory and content. | Needs decision | Use the approved role/permission matrix in server-side authorization. |

## 3. Customer and dealership workflow completion

| ID | Priority | Task | Status | Notes |
|---|---|---|---|---|
| WF-01 | High | Validate the complete customer service-request lifecycle from authenticated submission through staff visibility and customer history. | In progress | Atomic request RPC exists; verify end-to-end behavior and relational links. |
| WF-02 | High | Confirm how a customer service appointment maps to its customer record and, where applicable, a workshop job card. | Ready for review | Draft migration proposes relational links; job-card relationship requires verification/design. |
| WF-03 | High | Review staff/service-advisor appointment and job-card workflows against the intended operating process. | Pending | Verify permitted status transitions and server-side checks. |
| WF-04 | High | Review owner workflows for enquiry/customer/service visibility and ensure displayed metrics are based on real persisted data. | Pending | Separate mock/placeholder figures from verified database values. |
| WF-05 | Medium | Define and implement enquiry persistence/routing for public test-ride, finance, vehicle, service, spare-parts and accessories forms where not already connected. | Pending | Audit each form individually; do not assume demo confirmation means a lead was saved or sent. |
| WF-06 | Medium | Define how customers will see appointment status and service progress, including the source of truth for each status. | Pending | Depends on confirmed appointment/job-card model. |
| WF-07 | Medium | Decide whether and how notifications (email, WhatsApp or SMS) should be sent for new requests, confirmations and status changes. | Needs decision | No notification integration should be added without provider, consent, cost and failure-handling decisions. |

## 4. Antigravity UI and backend integration

| ID | Priority | Task | Status | Notes |
|---|---|---|---|---|
| INT-01 | High | Produce a component-level integration map between Antigravity UI and the ChatGPT workspace backend. | Pending | Map routes, components, props, state, mock datasets, actions, styles and data contracts. |
| INT-02 | High | Identify Antigravity screens that depend on mock data and define typed server-side data contracts for each. | Pending | context/AppContext.tsx and utils/dataStore.ts currently provide in-memory/mock data. |
| INT-03 | High | Replace mock login/role switching with verified Supabase Auth sessions and server-side role checks when the integration milestone is approved. | Pending | Current Antigravity login explicitly says secure authentication is not implemented. |
| INT-04 | High | Integrate reviewed UI components incrementally without overwriting the ChatGPT workspace backend/security implementation. | Blocked | Requires INT-01 and INT-02; branches have diverged. |
| INT-05 | Medium | Audit and decide how to retire or isolate legacy Vite/React Router artifacts in the Antigravity workspace. | Pending | Next.js App Router is the active application. Do not delete legacy assets until dependencies are checked. |
| INT-06 | Medium | Verify responsive behavior, accessibility, loading/empty/error states and form validation during UI integration. | Pending | Include regression checks for shared styles and routes. |

## 5. Public website accuracy and content

| ID | Priority | Task | Status | Notes |
|---|---|---|---|---|
| PUB-01 | High | Verify all showroom contact and dealership claims before publishing them as factual. | Blocked | Depends on BR-03. |
| PUB-02 | High | Verify vehicle pricing, inventory and model/variant details against approved Yamaha/dealer sources. | Blocked | Depends on BR-04 and BR-05. |
| PUB-03 | Medium | Review top-speed figures and ensure estimates/third-party claims are clearly qualified. | Pending | Existing context notes these are not Yamaha-published petrol-model figures. |
| PUB-04 | Medium | Audit footer/navigation links and remove or correctly wire dead destinations. | Pending | Avoid links that appear functional but lead nowhere. |
| PUB-05 | Medium | Review blogs, customer reviews and testimonials to ensure no synthetic or unverified endorsements are presented as real. | Pending | Keep informational content distinct from verified customer feedback. |
| PUB-06 | Medium | Review all public forms and confirmation messages so demo-only flows are clearly labelled and real submission flows accurately describe what happens. | Pending | No false claim of email, WhatsApp or staff notification. |
| PUB-07 | High | Remove or clearly relabel synthetic testimonials/reviews before public release. | Pending | The reviewed homepage renders a Testimonials section; verify its current data source and public presentation.

## 6. Security, operations and release readiness

| ID | Priority | Task | Status | Notes |
|---|---|---|---|---|
| OPS-01 | High | Complete an end-to-end authentication/session review for customer, staff and owner roles. | Pending | Include session expiry, inactive users and role changes. |
| OPS-02 | High | Re-audit RLS policies, table grants and service-role usage after every schema or data-access change. | Pending | Keep privileged credentials server-only. |
| OPS-03 | High | Verify production environment variables and deployment configuration without exposing secrets. | Pending | Vercel is intended hosting; verify actual deployment setup before release. |
| OPS-04 | High | Define database backup, restore and recovery procedures. | Pending | Establish owner, frequency, retention and restore-test expectations. |
| OPS-05 | High | Define application monitoring, error reporting, audit logging and operational alerting. | Pending | Avoid logging secrets or unnecessary personal data. |
| OPS-06 | Medium | Revisit Supabase leaked-password protection if/when the project plan supports it. | Blocked | Previously unavailable on the connected Free plan; signup/reset code policy was reviewed but end-to-end behavior still needs smoke testing. |
| OPS-07 | Medium | Run a full regression pass after backend/UI integration: TypeScript, relevant tests, production build and manual role-based workflow checks. | Pending | Historical build/test results do not replace a fresh release run. |
| OPS-08 | Medium | Prepare a release checklist covering migrations, rollback, environment configuration, access control, backups and deployment validation. | Pending | No production release until all release-critical items are signed off. |
| OPS-09 | High | Add CI checks for TypeScript, supported automated tests and production build on pull requests. | Pending | First establish a reliable repository test command; do not add dependencies without review |
| OPS-10 | Medium | Review and implement production security/operations controls: login rate limiting, security headers/CSP, error monitoring and verified backups. | Pending | Define hosting/provider constraints and operational ownership before implementation |

## 7. Testing and engineering quality

- [ ] Run the full TypeScript check after material code changes.
- [ ] Run all repository-supported automated tests; add a documented test script only after reviewing project conventions.
- [ ] Add integration coverage for database transaction rollback and customer ownership.
- [ ] Add authorization-negative tests for customer/staff/owner boundaries.
- [ ] Test appointment validation for invalid dates, invalid slots, timezone boundaries and malformed input.
- [ ] Test loading, empty, success and error states for dashboard queries.
- [ ] Run the production build.
- [ ] Run git diff --check.
- [ ] Review the complete diff and confirm unrelated user changes remain untouched.

## 8. Recommended execution order

1. Resolve access to a disposable database; validate the draft migration and real rollback test (BE-01, BE-02).
2. Finalize slot/timezone policy and review schema/backfill semantics (BR-01, BR-02, BE-06, BE-08).
3. Complete production-action/RPC and authorization tests (BE-03, BE-04, BE-05).
4. Validate customer, staff and owner service workflows end-to-end (WF-01 to WF-04).
5. Resolve the highest-risk action/security findings: service-role/RLS boundaries, audit error handling, appointment status transitions and public enquiry abuse controls (BE-09 to BE-12).
6. Create the Antigravity-to-backend integration map and data contracts (INT-01, INT-02).
7. Integrate UI incrementally and replace mock auth/data safely (INT-03, INT-04, INT-06).
8. Verify public business data and form behavior (BR-03 to BR-06, PUB-01 to PUB-07).
9. Complete operational/release readiness (OPS-01 to OPS-10).

## 9. Working rules for this task list

- Update status and add evidence when a task is completed, blocked or superseded.
- Keep this list aligned with PROJECT_CONTEXT.md and docs/technical-debt-and-follow-ups.md; the technical-debt document remains the detailed record of investigation evidence.
- Do not mark a task complete based only on a plan, code draft or successful build.
- Do not treat this list as authorization to apply production migrations, change access policies, create paid resources, commit or push.
- Preserve unrelated/pre-existing changes in both workspaces.
