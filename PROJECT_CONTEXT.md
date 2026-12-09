# Yamaha Dealer Management System — Master Project Context & Plan

**Purpose:** Canonical onboarding and continuity document for developers and AI agents. Read this before planning or changing project code.
**Last reviewed:** 2026-12-09 (Owner/customer relationship update; older sections retain their review dates)
**Repository:** https://github.com/08rushi/YAMAHA
**Product:** Yamaha Motorcycle Showroom & Service Dealer Management System
**Initial market:** India; initial showroom context is Pune, Maharashtra.

---

## 1. Executive Summary

We are building a web-based Yamaha motorcycle showroom website and dealer management platform for a local Yamaha showroom. It has two connected goals:

1. **Customer-facing digital showroom:** Help prospective and existing customers discover Yamaha motorcycles and scooters, understand vehicle specifications, compare models, explore services and accessories, and submit enquiries or service requests.
2. **Internal dealership operations:** Give authorized showroom owners/managers and staff role-appropriate workspaces to manage enquiries, customer information, service appointments/job cards, inventory and spare parts, content, and operational visibility.

This is intended to become more than a static marketing website. The public showroom experience is the customer acquisition and information layer; authenticated dashboards are the dealership operations layer. Both should ultimately use reliable persisted data and controlled access rather than hardcoded demo data.

Implementation is staged. Customer, staff and Owner workflows now have Supabase-backed code. The ChatGPT and Antigravity workspaces shared commit `e3863be` before the current uncommitted OWN-03 work; their working trees remain separate and must be checked independently. Some public preview controls and later operational modules are still incomplete.

## 2. Product Purpose & Business Outcomes

### Customer outcomes
- Find the right Yamaha motorcycle or scooter using clear categories, specifications, imagery and comparison.
- Understand indicative pricing, finance/EMI options, servicing and genuine accessories.
- Contact the showroom for test rides, finance consultation, product enquiries and service appointments.
- Track relevant service history and service requests after secure customer authentication is available.
- Receive clear, honest information about what is confirmed versus indicative or awaiting showroom verification.

### Showroom / business outcomes
- Centralize customer enquiries and service requests instead of relying only on phone calls, paper registers or disconnected messages.
- Give staff a consistent workflow for handling enquiries, appointments and service operations.
- Give owners/managers visibility into business activity, service operations, customer records and inventory.
- Maintain customer, appointment and service-history relationships with traceable records.
- Reduce duplicate data entry and inconsistent business rules across customer, staff and owner workflows.
- Establish a secure, maintainable foundation that can later support notifications, reporting and additional dealership workflows.

## 3. Users, Roles & Access Boundaries

| User type | Primary responsibilities |
|---|---|
| Public visitor / prospective customer | Browse vehicles, compare models, view services/accessories/articles, submit public enquiries or request a test ride/consultation. |
| Registered customer | Manage profile, submit service requests, view their own appointments and service-related history. |
| Staff / service advisor | Handle permitted operational work, appointments, job cards/service stages, customer enquiries and relevant records. |
| Owner / manager / administrator | Access dealership dashboards, manage staff-facing operations, review business metrics, inventory/content and authorized settings. |

Access must be role- and ownership-aware:
- Customers must only access their own profile, appointments and customer records.
- Staff and owner actions must be checked on the server, not protected only by hiding UI elements.
- Privileged Supabase service-role credentials must remain server-only.
- Public visitors must not receive private customer, staff, financial or operational data.
- A dashboard route or role-switching UI is not proof of authentication or authorization; secure server-side session and role checks are required.

## 4. Features & Product Scope

### 4.1 Public showroom website
- **Homepage:** Brand/showroom introduction, hero/featured vehicles, vehicle discovery, finance preview, FAQs and showroom contact/location information.
- **Motorcycle catalogue:** Browse motorcycle models with category/specification teasers and links to details.
- **Scooter catalogue:** Browse scooters and relevant hybrid models.
- **Vehicle detail:** Model overview, images, available colours, key specifications and test-ride enquiry entry point.
- **Vehicle comparison:** Compare multiple models in a structured specification matrix, including selection, swapping, empty and invalid states, with mobile-friendly horizontal scrolling.
- **Services:** Present workshop service packages, service information, a service-slot/demo checker and spare-parts reference information.
- **Accessories:** Browse illustrative riding gear and accessories with detail/preview interactions.
- **About/showroom information:** Explain the showroom and Yamaha brand context while clearly identifying contact/dealership details that still need verification.
- **Blogs / guides:** Informational articles and maintenance guides. Customer reviews or endorsements must not be fabricated or presented as verified testimonials.
- **Login entry:** Provide a clear entry point and honest status messaging for authentication capabilities.

### 4.2 Customer acquisition and enquiry workflows
Public enquiry categories include or are planned to include:
- Test-ride requests.
- Finance / EMI consultation requests.
- General vehicle or product enquiries.
- Service booking enquiries.
- Spare-parts enquiries.
- Accessories enquiries.

Important distinction: public demonstration forms and lead-capture forms are not automatically the same thing as authenticated service appointments. Their persistence, routing and staff follow-up behavior must be explicitly implemented and verified. Do not describe a form as sending a request to the showroom unless a real persistence/notification path exists.

### 4.3 Customer portal
Intended capabilities:
- Secure customer sign-up/sign-in and profile management.
- Submit service requests with model, phone, requested date, available time slot and optional notes.
- View the customer's own appointments and service-request history.
- View historical customer records associated with their account.
- Review appointment status and, in a later milestone, service progress/job-card information where a verified relationship exists.

The ChatGPT workspace includes a customer service-request action backed by an authenticated Supabase RPC and customer dashboard query hardening. Do not assume every future portal capability listed above is complete.

### 4.4 Staff / service-advisor workspace
Intended capabilities:
- View and manage permitted service appointments.
- Work with service/job-card stages and update operational progress.
- Access customer information required for assigned work.
- Handle enquiries and service workflows according to role permissions.
- Use consistent appointment slot validation.

The ChatGPT workspace contains staff actions and service-advisor UI work. Validate the exact current implementation before expanding or claiming a workflow is complete.

### 4.5 Owner / management workspace
Intended capabilities:
- Operational dashboard and business overview.
- Review enquiries and customer/service activity.
- Monitor service operations and job cards.
- Manage spare-parts/inventory information.
- Manage or publish showroom content such as blogs where authorized.
- Review customer and business metrics.
- Access owner-only settings and audit-sensitive actions through server-side authorization.

Some dashboard metrics and datasets in the Antigravity workspace are mock data. Treat any metric as illustrative until its source, calculation and persistence are verified.

### 4.6 Later-phase capabilities (not assumed complete)
Potential future capabilities, subject to business approval and design:
- Email/WhatsApp/SMS notifications and reminders.
- Customer appointment status notifications.
- Advanced reporting and exports.
- Inventory movement, reorder and stock reconciliation.
- Finance application/lead integrations.
- Document uploads and service attachments.
- Audit trails and operational analytics.
- Deployment monitoring, backups and recovery procedures.

Do not add integrations, paid services, business rules or production database changes without reviewing scope and obtaining approval where required.

## 5. Technology Stack

### Application
- **Framework:** Next.js 16, App Router.
- **UI:** React 19.
- **Language:** TypeScript (strict project configuration).
- **Styling:** CSS Modules and scoped/plain CSS; prefer existing conventions and avoid introducing Tailwind without a specific decision.
- **Motion / interaction:** Framer Motion, GSAP and @gsap/react, Lenis smooth scrolling, Swiper where appropriate.
- **Icons:** Lucide React and React Icons.
- **Utilities:** clsx.
- **Legacy frontend artifacts:** Vite / React Router prototype files remain in the repository; Next.js App Router is the active application entry point. Do not revive or modify legacy files unless a task explicitly requires it.

### Backend / data
- **Database:** Supabase PostgreSQL.
- **Authentication:** Supabase Auth with server-side session handling and @supabase/ssr.
- **Client libraries:** @supabase/supabase-js and @supabase/ssr.
- **Authorization:** PostgreSQL Row Level Security (RLS), least-privilege grants, server-side role checks and server-only privileged clients.
- **Server logic:** Next.js server actions / server-side modules for application operations; database RPCs for operations requiring atomic database behavior.
- **Secrets:** Environment variables; service-role keys must never enter browser bundles or NEXT_PUBLIC variables.

### Runtime / tooling observed in the ChatGPT workspace
- Node.js / npm are used for local development and verification. Versions observed previously: Node 25.8.1 and npm 11.11.0.
- TypeScript checks, Node native test runner and Next.js production build are part of verification.
- The package manifest defines dev, build and start scripts.
- Exact dependency versions are defined by the workspace package manifest and lockfile; inspect those files before changing dependencies.

### Deployment direction
- Vercel is the intended hosting direction for the Next.js application.
- The main Yamaha Supabase project is the sole hosted database. The former staging project is historical and unused. Follow the [environment guide](docs/ENVIRONMENT_CONFIGURATION.md) and [active execution queue](docs/reports/codex-audit/PROJECT_ROADMAP.md#execution-queue).
- Deployment, environment configuration, domain, production migrations, backups and monitoring require explicit release planning and verification.

## 6. Data Model & Core Domain Concepts

The current/target domain includes these principal entities. The exact live schema differs from the target model and must be checked before database work.

- **User profiles:** Identity, display name, phone, role and active status associated with authenticated users.
- **Roles:** Role definitions and role assignments/claims.
- **Customers:** Customer identity/contact details and dealership relationship.
- **Enquiries / sales leads:** Public interest in vehicles, finance, test rides, accessories or other showroom offerings.
- **Vehicles / inventory:** Vehicle catalogue and showroom stock information.
- **Service appointments:** Customer or walk-in service booking, requested service date/slot, model, status and notes.
- **Customer records:** Historical customer-facing records such as service requests and other permitted history.
- **Job cards / service work:** Workshop execution and progress stages.
- **Spare parts:** Parts catalogue and stock information.
- **Content articles / blogs:** Public information managed by authorized staff.
- **Showroom settings:** Verified showroom contact and configuration data.
- **Owner audit events:** Audit-sensitive administrative activity.

Do not mix this Yamaha schema with unrelated projects or schemas.

## 7. Current Progress — ChatGPT Workspace

**Local path:** C:\Core\YAMAHA(chatGpt)
**Branch observed:** feature/YAMAHA/chatGpt
**Role:** Primary architecture, backend/security integration, application implementation and verification workspace.

### Implemented / present in the reviewed working tree

1. **Next.js application foundation**
   - Next.js App Router and React 19 application.
   - Public showroom pages and dashboard-related routes/components.
   - TypeScript and production build passed in the last recorded review.

2. **Supabase integration**
   - Supabase client/server integration is present.
   - Connected live Supabase project reference: ckbqnhgvdbakwdpveepe.
   - Use read-only production inspection by default. The December 9 [metadata baseline](docs/reports/codex-audit/PROJECT_ROADMAP.md#production-database-baseline) records nine applied migrations, ten RLS-enabled public tables and the deployed customer links. Operational tables remain absent. Historical migration equivalence and live rate-limit object provenance remain open.

3. **Atomic customer service-request submission**
   - A deployed PostgreSQL RPC named public.submit_customer_service_request(...) exists.
   - It uses the authenticated user identity, validates the active customer profile and request fields, and writes the appointment and corresponding customer record atomically.
   - The RPC is SECURITY DEFINER with an empty search path and restricted execute permissions, as verified in a prior read-only audit.
   - Migration file 20261029110125_atomic_customer_service_request.sql exists locally and its version was previously confirmed in the remote migration list.
   - Do not edit or reapply the already-deployed migration.

4. **Appointment slot definitions**
   - utils/appointmentSlots.ts centralizes slot definitions and validation.
   - Customer portal supports six slots: 10:00-11:00, 11:00-12:00, 12:00-13:00, 14:00-15:00, 15:00-16:00, 16:00-17:00.
   - Staff/owner actions currently support eight slots, additionally 13:00-14:00 and 17:00-18:00.
   - The difference may be intentional; preserve it until the business rule is confirmed.
   - Public service-slot checker/demo bands are separate because they are lead/demo functionality, not the authenticated appointment flow.

5. **Customer dashboard hardening**
   - Appointment retrieval is scoped to the authenticated customer's profile ID as defense-in-depth, in addition to RLS.
   - Appointment query errors are distinguished from a genuine empty state.
   - Historical customer records remain available if appointment retrieval fails.
   - Customer-facing reads do not use a service-role client.

6. **Staff/owner server-side safeguards**
   - A staff workspace module imports server-only to prevent accidental client-side use of privileged code.
   - Staff/owner actions use server-side authorization patterns; inspect each action before extending access.
   - **Security review follow-up (2026-11-05):** reviewed staff/owner actions construct service-role clients, which bypass RLS. Authorization therefore depends on every action retaining correct server-side checks. The review also identified audit inserts whose returned Supabase errors are not checked, broad appointment status updates, and UTC-based staff/owner date validation. Track and resolve these through BE-04, BE-06 and the additional security tasks in `docs/PENDING_TASKS.md`; re-verify the current code before implementation.

7. **Customer relationship migration (2026-12-06 update)**
   - The former 20261029180500_service_appointment_relationships.sql is preserved under docs/drafts and was not applied.
   - A corrected forward migration, 20261206095114_customer_service_relationships.sql, was applied to the user-approved main Yamaha database. It adds nullable customer/appointment links, nullable source, matching-customer integrity, customer-owned appointment reads, and an updated atomic request RPC.
   - Remote migration 20261206095356 tightens appointment reads to active customer profiles. Its exact SQL is now preserved locally under the matching version.
   - Six pre-existing appointments retained null customer and source fields. Transaction-scoped checks confirmed linked requests, cross-customer denial, profile-delete behavior and a deliberate second-insert failure with all test writes rolled back. Browser session checks remain open.

8. **Owner customer activity (2026-12-07 update)**
   - The Owner-only customer search RPC and guarded server actions support six-field profile search/detail. The read-only Customers UI passed signed-in Owner browser checks on December 9; wrong-role acceptance remains open.
   - Remote migration 20261206100945 adds a bounded activity read over verified customer records and appointments, with service-role-only execution. Its local filename and SQL match the remote migration. The guarded Owner action returns up to 25 safe events with a keyset cursor.
   - A rollback-only main-database check passed pagination, linked-request deduplication and cross-customer isolation; the six existing appointments and zero records remained unchanged.
   - **December 9 lead-link update:** the user approved linking public enquiries only to the verified signed-in Customer submitter. Remote migration 20261209020727 adds nullable lead ownership/provenance and a bounded Owner lead activity event. Eight existing leads remain unlinked. A rollback-only 27-lead pagination and isolation check passed. The reviewed activity UI and backend files are integrated in both workspaces. Signed-in Owner browser search, profile and empty-activity checks passed; signed-in enquiry and wrong-role runtime checks remain open. See docs/OWNER_DEVELOPMENT_ROADMAP.md.

9. **Tests and documentation**
   - tests/appointment-slots.test.mjs and tests/customer-service-request.mjs exist.
   - A PostgreSQL rollback integration script exists under tests/integration/; a narrower rollback-only variant proved the deployed RPC's second-insert failure behavior on December 9, 2026.
   - docs/technical-debt-and-follow-ups.md tracks deferred work and evidence.
   - docs/antigravity-next-task.md contains a scoped review task for the other workspace.

### Recorded verification
- **December 7, 2026 Owner activity update:** focused Owner action tests 10/10, `npx.cmd tsc --noEmit --incremental false`, `npm.cmd run build` on retry, and `git diff --check` passed. The first build attempt hit a transient Windows `.next` directory `EPERM`. These checks do not replace authenticated browser/Data API acceptance.
- **Historical October 29 review:**
- npx tsc --noEmit --incremental false: passed.
- Appointment-slot and customer-request native tests: 11/11 passed.
- CRM workflow tests: 5/5 passed.
- git diff --check: passed.
- Next.js production build via direct Node invocation: passed; 13 static pages generated.
- Build emitted a non-blocking warning that C:\Core\package-lock.json is outside the repository and was ignored.
- These are historical results, not a guarantee that later unreviewed changes still pass. Re-run checks before release.

### Known open items / release blockers
- Complete the remaining authenticated browser checks for customer-owned reads and role isolation; the relationship RPC's second-insert rollback was proven on December 9, 2026.
- Verify the customer-owned appointment read path and role isolation with real authenticated sessions.
- Add tests that exercise production server actions/RPC behavior rather than only reimplementing validation logic.
- Reconcile six customer slots vs eight staff/owner slots with the showroom's actual operating policy.
- Align staff/owner service-date validation timezone handling with the customer/RPC Asia/Kolkata rule; avoid UTC/India-midnight inconsistencies.
- Review safe user-facing mapping for known RPC validation errors without exposing raw database messages.
- Confirm showroom contact details, dealership authorization, actual prices, inventory and all public business claims.
- Complete release review for authentication, RLS, environment secrets, deployment, backups and monitoring.
- Address the 2026-11-05 code-review findings: service-role use in staff/owner actions bypasses RLS and relies on per-action authorization; audit insert errors may be silently ignored; the public enquiry action needs abuse protection beyond a honeypot; appointment status transitions need an explicit state machine; and the automated test suite needs real action/RPC/database coverage. These are review findings to re-check against the current working tree before changing code.

## 8. Current Progress — Antigravity Workspace

**Local path:** C:\Core\YAMAHA(antigravity)
**Branch observed:** feature/YAMAHA/antigravity
**Role:** UI implementation/refinement prototype workspace.

### Verified state from the latest review
- **December 9 correction:** The historical prototype inventory below predates later work. The Antigravity branch has Supabase-backed Owner dashboard code and the read-only OWN-03 customer UI. Signed-in Owner browser checks passed in the ChatGPT workspace; inspect Antigravity's branch and runtime independently before relying on its state.
- Next.js 16.4.3 / React 19 application with public showroom pages and dashboard UI.
- TypeScript check passed.
- Next.js production build passed; 14 static pages were generated.
- context/AppContext.tsx initializes app state from mock datasets and switches hardcoded demo roles.
- utils/dataStore.ts contains mock users, enquiries, financial metrics, customer stats, job cards, spare parts, blogs, reviews and offers.
- Customer and owner dashboard interactions update in-memory React state; they are not persisted to Supabase.
- Login page explicitly communicates that secure staff authentication/session control is not implemented.
- No Supabase integration, server actions/API routes, database migrations or real authentication flow were found in that workspace during the review.
- Legacy Vite artifacts and dependencies coexist with the Next.js app and should be treated as cleanup/technical debt, not as the active app.

### Interpretation
Antigravity's workspace is a frontend prototype, not a production-ready dealer management system. Its UI work may be valuable, but its mock state and role switching must not be mistaken for real authentication, authorization or persistence.

## 9. Workspace Separation & Integration Rules

| Workspace | Local path | Branch | Intended ownership |
|---|---|---|---|
| ChatGPT | C:\Core\YAMAHA(chatGpt) | feature/YAMAHA/chatGpt | Architecture, backend, security, data workflows, integration and tests |
| Antigravity | C:\Core\YAMAHA(antigravity) | feature/YAMAHA/antigravity | UI prototype and visual refinement |
| Guest developer | Assigned workspace/path per task | Assigned branch only | Small, self-contained tasks with explicit file scope; no standing ownership |

Rules:
1. These branches have diverged. Do not assume one contains the other's changes.
2. Do not merge, cherry-pick, copy entire directories or overwrite one workspace with the other without a reviewed integration plan.
3. Preserve each workspace's existing uncommitted work.
4. Before integrating a UI component, map its data dependencies, props, state, actions, routes, styles and accessibility behavior to the backend architecture.
5. Replace mock data incrementally with typed server-side data/actions; do not expose privileged data or service-role credentials to the browser.
6. Keep UI-only changes scoped and avoid broad CSS or shared-component regressions.
7. Record deferred work in docs/technical-debt-and-follow-ups.md and update this context document when major architecture or milestone status changes.
8. A guest developer receives only narrowly scoped, self-contained tasks that do not require broad project knowledge. State the exact workspace, allowed files, acceptance criteria and prohibited actions; require a concise handover and stop-on-conflict behavior.

## 10. Git & Change Safety Rules

- Never run destructive commands such as git reset --hard, git clean -fd or force-push.
- Do not commit, push, create/delete branches, or switch branches unless the user explicitly requests that action.
- Never discard or overwrite uncommitted work, including work that appears unrelated to the current task.
- Inspect git status --short --branch and relevant diffs before editing.
- Keep changes narrowly scoped and explain which files were changed.
- Do not amend or rewrite shared history without explicit, informed approval.
- A successful local build does not authorize deployment.

## 11. Database & Security Safety Rules

- Treat the connected Supabase project as live/production unless explicitly confirmed otherwise.
- Default to read-only database inspection.
- Never apply migrations, run DDL/DML, alter RLS policies/grants, delete records or change auth settings without explicit approval for the exact operation and target environment.
- Rehearse migrations, rollback scripts and restore on an approved disposable local environment. Leave execution open if that environment is unavailable.
- Do not create Supabase branches or paid resources without discussing cost and receiving approval.
- Keep SUPABASE_SERVICE_ROLE_KEY server-only. Never put it in a client component or a NEXT_PUBLIC variable.
- Keep RLS enabled where intended and use least-privilege policies/grants.
- Enforce authorization on the server/database, not merely in the UI.
- Never expose raw SQL/PostgREST errors, tokens, secrets or private customer data to users or unprotected logs.

## 12. Engineering Standards & Definition of Done

For each implementation task:
1. Understand the relevant route, component, action, database object and existing behavior before editing.
2. Confirm scope and identify shared dependencies/regression risks.
3. Preserve existing business logic unless a change is explicitly requested and approved.
4. Use repository conventions and avoid unnecessary dependencies.
5. Add/update tests for changed behavior, including negative/authorization cases where relevant.
6. Run relevant tests, TypeScript check and production build where feasible.
7. Run git diff --check and inspect the final diff.
8. Report actual changes, tests executed, results, unresolved risks and actions not performed.
9. Do not claim production readiness based only on UI appearance or a successful build.

Typical verification commands (adapt to actual package scripts and environment):

~~~powershell
npx tsc --noEmit --incremental false
npm test # only if a test script is defined
npm run build
git diff --check
git status --short --branch
~~~

## 13. Immediate Project Priorities

Recommended order; confirm scope before implementation:

1. **Stabilize backend and service-request model:** Complete the applied relationship RPC's failure-path and authenticated-session verification; settle canonical slot policy and timezone handling.
2. **Complete security and workflow tests:** Exercise real server actions/RPC behavior, customer ownership checks, role authorization and failure paths.
3. **Define the UI/backend integration contract:** Map Antigravity UI screens to typed data contracts and server actions before moving UI code.
4. **Integrate incrementally:** Bring over reviewed UI components while preserving the working ChatGPT backend/security implementation and regression coverage.
5. **Verify business data:** Obtain owner-confirmed contact details, dealership status, price sheets, inventory and service operating hours.
6. **Release readiness:** Verify production environment variables, authentication/session behavior, RLS, migrations, backups, monitoring, deployment and rollback procedures.

## 14. Accuracy Notes

- "Implemented" means present in the identified workspace and supported by code or verification evidence; it does not automatically mean deployed or production-ready.
- "Deployed" is reserved for functionality verified in the connected live environment.
- "Draft" or "pending" means not applied or not fully validated.
- UI mock data, demo role switching and front-end confirmations are not real persisted business operations.
- Historical test/build results must be dated and re-run after material code changes.
- If a fact is uncertain, mark it as unknown or requiring confirmation rather than inventing a business rule.
