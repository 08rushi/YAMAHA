# Architecture: verified local system

Audit date: 2026-11-15. Baseline `35a11c5` plus the preserved customer-action diff. Source findings describe implementation, not verified production behavior.

## Execution boundaries

```mermaid
flowchart TD
  Browser[Browser: public views and forms] --> Pages[Next App Router pages]
  Browser --> Actions[Server Actions]
  Pages --> Guard[Verified Auth user + active profile + role]
  Actions --> Guard
  Guard --> Customer[Cookie authenticated Supabase client]
  Guard --> Staff[Fixed-role staff or owner service client]
  Customer --> RLS[Own-row RLS and column grants]
  Customer --> CustomerRPC[Customer SECURITY DEFINER request RPC]
  Staff --> Operational[Operational tables: service-role bypasses RLS]
  Staff --> RPC[Stock / invoice / payment invoker RPCs]
  Operational --> Audit[Separate best-effort audit insert]
  RPC --> DB[PostgreSQL transaction and locks]
  Actions --> Refresh[revalidatePath + form feedback]
  PublicRequest[Public request action: no user gate] --> StaffKey[Server service-role insert into sales_leads]
  Blogs[Server published-only article reader] --> StaffKey2[Service-role content query]
```

Public lead ingestion and article publication are deliberate exceptions to the authenticated action path. They need their own input/output and abuse controls (`app/request/actions.ts:38`, `lib/content/articles.ts:31`).

## Complete route map

Only one root layout exists. No dashboard layout provides a shared authorization boundary; pages and actions perform their own checks. One route handler exists, `/auth/callback`; no `app/api` tree was found.

| Route | Entry and composition | Data / behavior |
|---|---|---|
| `/` | `app/page.tsx` -> `HomeView` -> Navbar, HomeHero, HomeDiscovery, FlagshipShowcase, CompareBikes, FinanceCalculator, HomeHighlights, AccessoriesCarousel, Testimonials, DealerLocator, FAQ, Footer, Modal | Static catalogue/showroom data; modal preview |
| `/motorcycles` | page -> MotorcyclesView -> MotorcycleCatalog -> MotorcycleCard | Search, series filter, sorting, preview modal |
| `/scooters`, `/electric` | page -> respective view -> BikeCatalogView -> BikeCard | Shared catalogue based on category |
| `/bike/[id]` | page -> BikeDetailView | Promise params via React `use`, local BIKES lookup, notFound, colour state, finance/test-ride preview |
| `/compare` | CompareView -> Suspense -> BikeCompareMatrix | Query parameters, local selection/spec rows, empty/invalid choices and preview modal |
| `/services` | ServicesView -> ServiceSlotChecker + SparePartsCatalog | Preview scheduling and illustrative parts; not staff inventory |
| `/accessories` | AccessoriesView | Static catalogue and enquiry preview |
| `/about` | AboutView | Showroom details and disclosure |
| `/blogs` | server page -> getPublishedArticles -> BlogsView -> BlogCard/Swiper | `revalidate = 60`; 24 published rows plus static guides; likes local only |
| `/request` | client page -> createPublicRequestAction | Real lead persistence path; no confirmed service slot |
| `/login` | server page -> LoginForm | Existing-session redirect; signin/signup/reset via useActionState |
| `/login/reset` | server page -> PasswordResetForm | Requires active authenticated profile; Auth password update |
| `/auth/callback` | GET route | PKCE code exchange, exact recovery-next allowlist, profile validation and dashboard redirect |
| `/dashboard/owner` | requireRole(owner), privileged loader -> OwnerDashboardView | Tabs, role manager, invite and owner forms; 7 parallel datasets |
| `/dashboard/staff` | requireStaffDashboardProfile -> role-specific loader/view | Sales/service client dashboards; operational server views for inventory/mechanic/finance/accounting; custom RoleWorkspace |
| `/dashboard/user` | requireRole(customer), cookie loader -> UserDashboardView | Own records, own appointments, profile/request forms, progress presentation |
| unmatched | `app/not-found.tsx` | Shared missing-page response |

`app/layout.tsx:17` supplies HTML/body, global CSS and WhatsAppSticky. Public pages compose Navbar/Footer individually. No route `loading.tsx`, `error.tsx`, or `global-error.tsx` was found; compare has a local Suspense fallback, dashboards use explicit load-error/empty states.

## Frontend patterns and state

Dashboard pages are forced dynamic with zero revalidation (`app/dashboard/owner/page.tsx:6`, staff page:15, user page:6). They fetch selectively named columns on the server and pass serializable rows into views. Owner, sales, advisor and customer screens use local tabs/search/forms; operational screens are server-rendered compositions with client form islands. Dashboard data is bounded, but not paginated.

`StaffActionForm.tsx:24`, `OwnerActionForm.tsx`, `CustomerActionForm.tsx` wrap useActionState with manual FormData dispatch; validation errors retain uncontrolled field values and success resets the form. `ActionFeedback.tsx:18` maps safe results, offers conflict reload and refreshes on forbidden results. Inventory forms key by exact row version (`versionKey.ts`; `StaffOperationalViews.tsx:73`); timestamps retain PostgreSQL microseconds.

No active root AppProvider was found. `context/AppContext.tsx:57` is a legacy mock state provider with null current user, not the authentication source. Only legacy AuthModal/FestivalBanner reference useApp in the scanned application/component trees. Do not reattach this context as a production data layer. `utils/dataStore.ts` is legacy/demo data; actual dashboards receive server queries.

Public view roots are mostly client components, importing catalogue arrays and animation libraries. A client boundary does not by itself mean no server HTML, but it broadens shipped JavaScript and hydration work. `hooks/useLenis.ts:7` owns a continuous animation frame loop with cleanup; it has no JavaScript reduced-motion branch. `useScrollPosition.ts:10` updates scroll position on every scroll event. These are optimization candidates, not measured bottlenecks.

## Styling and accessibility

`app/globals.css:3` defines colors, typography, radii, shadows and transitions, with global focus styling at :141 and reduced-motion CSS at :165. Public components use CSS Modules; dashboards have separate palettes/helper styles, repeated Field/Select/Panel/Metric implementations and several inline styles. Inventory/operational styles contain responsive breakpoints at 1000/700px; customer at 768/480/640px; owner at 1200/900/480px. Tables use scrolling wrappers and several screens include skip links and captions. Presence of CSS/ARIA is not visual or accessibility certification.

The test-ride Modal has Escape handling, focus trapping/restoration and dialog semantics (`components/ui/Modal.tsx:48`), but its labels lack input associations (:145, :160, :172). Other bespoke enquiry dialogs do not share that behavior. Browser keyboard, contrast, zoom and mobile verification remain pending.

## Backend and error contracts

`lib/auth/authorization.ts:26` calls `auth.getUser`, loads the caller's own active profile and validates staff role definitions. Fixed-role helpers construct service clients only after authorization. The permission helper is present but no operational action calls it. RLS therefore does not independently protect service-role actions.

`lib/actions/action-result.ts:70` produces safe generic errors with crypto-generated reference IDs, restricted diagnostic action/code/class fields, and explicit forbidden outcomes. Some public/auth actions use separate error paths and raw exception messages in server logs. Customer actions catch redirect exceptions as generic errors because requireRole redirects by throwing; denial still prevents mutation, but the response contract differs from staff actions.

Mutations call `revalidatePath` for their own workspace; most staff mutations do not invalidate owner/customer paths. No Realtime subscription or polling was found in customer progress. Public article writes invalidate owner only, leaving the public blog to its revalidation interval. Data freshness across roles is therefore refresh/revalidation dependent.

## Infrastructure and dependency boundaries

`proxy.ts:4` refreshes cookie sessions on dashboard/login/auth routes and sets private/no-store only when configured; it is not an authorization guard. Supabase server client catches cookie writes prohibited in Server Components (`lib/supabase/server.ts:17`). Service clients disable automatic refresh and persistence; service secrets appear only in server actions/server-only modules in the inspected source.

`next.config.mjs:28` invokes a pure environment guard. Development accepts staging/local, rejects production; production build/start require a matching environment marker when configured. URL validation does not prove key/project correspondence or Auth redirect configuration. `images.unoptimized = true` disables framework image optimization. Remote image hosts and a Google-font CSS import introduce external resource dependencies.

No repository CI workflow, Vercel configuration file, Supabase CLI config, executable migration deployment pipeline or automated backup job was found in the inventory. Existing deployment/recovery documents are plans and historical observations, not live evidence. No dependency installation or vulnerability scan was run.

## Cross-module dependencies and gaps

1. Customer appointment display requires the relationship migration, not just the base customer RPC.
2. Appointment inserts create job cards only if the operational migration trigger exists. No update trigger or action synchronizes later appointment/job-card statuses.
3. Mechanic part use updates spare stock atomically; manual stock editing is versioned but lacks a general movement ledger.
4. Invoice creation writes one item atomically; no path links these invoices to customer_records or workshop completion.
5. Owner settings persist to SQL, while public contact components import `utils/showroomData.ts`; saving settings does not publish them.
6. Public service/finance requests are sales leads and are not automatically appointments/applications. Customer sign-in does not attach a public lead to the account.
7. Granular permission IDs and fixed-role legacy workflows are separate authorization models. Role-editor changes do not revoke legacy role-based operations.

The appendix below inventories repository-owned files and local import edges; generated caches, dependencies, environment contents and public binary assets are excluded.

## Repository file map (tracked baseline)

Complete tracked path inventory. Dependencies, generated `.next`, ignored environment files and this new untracked report set are outside this baseline list. `dev-server.log` is listed but its contents were not read to avoid incidental secret/PII exposure. Binary assets were inventoried, not visually validated.

```text
.env.example
.gitignore
AGENTS.md
PROJECT_CONTEXT.md
app/HomeView.module.css
app/HomeView.tsx
app/about/AboutView.tsx
app/about/page.module.css
app/about/page.tsx
app/accessories/AccessoriesView.tsx
app/accessories/page.module.css
app/accessories/page.tsx
app/auth/callback/route.ts
app/bike/[id]/BikeDetailView.tsx
app/bike/[id]/page.module.css
app/bike/[id]/page.tsx
app/blogs/BlogsPage.module.css
app/blogs/BlogsView.tsx
app/blogs/page.tsx
app/compare/CompareView.tsx
app/compare/page.module.css
app/compare/page.tsx
app/dashboard/ActionFeedback.module.css
app/dashboard/ActionFeedback.tsx
app/dashboard/actionResult.ts
app/dashboard/featureAvailability.ts
app/dashboard/istDate.ts
app/dashboard/owner/InviteStaffForm.tsx
app/dashboard/owner/OwnerActionForm.tsx
app/dashboard/owner/OwnerDashboard.module.css
app/dashboard/owner/OwnerDashboardView.tsx
app/dashboard/owner/RoleManager.tsx
app/dashboard/owner/actions.ts
app/dashboard/owner/page.tsx
app/dashboard/owner/role-actions.ts
app/dashboard/permissionsUi.ts
app/dashboard/staff/RoleWorkspace.tsx
app/dashboard/staff/SalesConsultantView.tsx
app/dashboard/staff/ServiceAdvisorView.tsx
app/dashboard/staff/StaffActionForm.tsx
app/dashboard/staff/StaffDashboard.module.css
app/dashboard/staff/StaffOperationalViews.module.css
app/dashboard/staff/StaffOperationalViews.tsx
app/dashboard/staff/actions.ts
app/dashboard/staff/operational-actions.ts
app/dashboard/staff/page.tsx
app/dashboard/statusLabels.ts
app/dashboard/user/CustomerActionForm.tsx
app/dashboard/user/UserDashboard.module.css
app/dashboard/user/UserDashboardView.tsx
app/dashboard/user/actions.ts
app/dashboard/user/page.tsx
app/dashboard/versionKey.ts
app/electric/ElectricView.tsx
app/electric/page.tsx
app/globals.css
app/layout.tsx
app/login/LoginForm.tsx
app/login/actions.ts
app/login/page.module.css
app/login/page.tsx
app/login/reset/PasswordResetForm.tsx
app/login/reset/page.tsx
app/motorcycles/MotorcyclesView.tsx
app/motorcycles/page.tsx
app/not-found.module.css
app/not-found.tsx
app/page.tsx
app/request/actions.ts
app/request/page.module.css
app/request/page.tsx
app/scooters/ScootersView.tsx
app/scooters/page.tsx
app/services/ServicesView.tsx
app/services/page.module.css
app/services/page.tsx
components/blogs/BlogCard.tsx
components/catalog/BikeCard.module.css
components/catalog/BikeCard.tsx
components/catalog/BikeCatalogView.module.css
components/catalog/BikeCatalogView.tsx
components/compare/BikeCompareMatrix.module.css
components/compare/BikeCompareMatrix.tsx
components/home/HomeDiscovery.module.css
components/home/HomeDiscovery.tsx
components/home/HomeHero.module.css
components/home/HomeHero.tsx
components/home/HomeHighlights.module.css
components/home/HomeHighlights.tsx
components/mega-menu/MegaMenu.module.css
components/mega-menu/MegaMenu.tsx
components/motorcycles/MotorcycleCard.module.css
components/motorcycles/MotorcycleCard.tsx
components/motorcycles/MotorcycleCatalog.module.css
components/motorcycles/MotorcycleCatalog.tsx
components/reviews/ReviewCard.tsx
components/services/ServiceSlotChecker.module.css
components/services/ServiceSlotChecker.tsx
components/services/SparePartsCatalog.module.css
components/services/SparePartsCatalog.tsx
components/ui/AuthModal.module.css
components/ui/AuthModal.tsx
components/ui/Button.module.css
components/ui/Button.tsx
components/ui/CustomCursor.module.css
components/ui/CustomCursor.tsx
components/ui/FestivalBanner.module.css
components/ui/FestivalBanner.tsx
components/ui/Modal.module.css
components/ui/Modal.tsx
components/ui/PageHeroHeader.module.css
components/ui/PageHeroHeader.tsx
components/ui/SectionHeading.module.css
components/ui/SectionHeading.tsx
components/ui/WhatsAppSticky.module.css
components/ui/WhatsAppSticky.tsx
components/ui/YamahaLogo.module.css
components/ui/YamahaLogo.tsx
context/AppContext.tsx
dev-server.log
dist/assets/index-CmRiosJB.css
dist/assets/index-Cv-nF74L.js
dist/index.html
docs/BACKEND_ARCHITECTURE_AUDIT_2026-11-05.md
docs/DEPLOYMENT.md
docs/ENVIRONMENT_CONFIGURATION.md
docs/PENDING_TASKS.md
docs/STAGING_RUNTIME_TEST_PLAN.md
docs/TEAM_TASK_REGISTER.md
docs/TEAM_WORKING_RULEBOOK.md
docs/antigravity-next-task.md
docs/architecture/02-auth-and-rls-security-spec.md
docs/architecture/OWNER_BUSINESS_INTELLIGENCE_SPEC.md
docs/architecture/ROLE_PERMISSION_ENFORCEMENT.md
docs/architecture/backend-requirements.md
docs/architecture/backup-and-disaster-recovery.md
docs/architecture/data-model-and-permissions.md
docs/architecture/showroom-owner-decisions.md
docs/reports/CHANGE_REPORT_GUEST_2026-11-05.md
docs/reports/FRONTEND_CONTRACT_PROPOSAL_GUEST_2026-11-06.md
docs/reports/REMEDIATION_ANALYSIS_S1_S9_GUEST_2026-11-06.md
docs/reports/SECURITY_REVIEW_SERVICE_ROLE_ACTIONS_GUEST_2026-11-06.md
docs/reviews/authentication-foundation-2026-10-17.md
docs/reviews/backend-integration-contract-2026-10-17.md
docs/reviews/forge-crm-role-workflows-report.md
docs/reviews/forge-public-fixes-review-2026-10-17.md
docs/reviews/forge-public-readiness-report.md
docs/reviews/forge-public-work-review-2026-10-17.md
docs/reviews/owner-dashboard-implementation-2026-10-17.md
docs/reviews/supabase-auth-implementation-2026-10-17.md
docs/technical-debt-and-follow-ups.md
hooks/useLenis.ts
hooks/useScrollPosition.ts
index.html
layouts/Footer.module.css
layouts/Footer.tsx
layouts/Navbar.module.css
layouts/Navbar.tsx
lib/actions/action-result.ts
lib/actions/optimistic-update.ts
lib/audit/auditLogger.ts
lib/auth/authorization.ts
lib/auth/permissions.ts
lib/auth/routing.ts
lib/config/supabase-environment.mjs
lib/content/articles.ts
lib/owner/admin.ts
lib/security/rateLimiter.ts
lib/staff/admin.ts
lib/supabase/browser.ts
lib/supabase/server.ts
next-env.d.ts
next.config.mjs
package-lock.json
package.json
proxy.ts
scratch/RZ-Street-Rally.webp
scratch/aerox155.webp
scratch/aerox155versions.webp
scratch/rayZR.webp
scratch/test-crm-workflows.mjs
sections/AccessoriesCarousel.module.css
sections/AccessoriesCarousel.tsx
sections/BikeCategories.module.css
sections/BikeCategories.tsx
sections/BikeChooser.module.css
sections/BikeChooser.tsx
sections/BikeDetailPreview.module.css
sections/BikeDetailPreview.tsx
sections/BuyersGuideSection.module.css
sections/BuyersGuideSection.tsx
sections/CompareBikes.module.css
sections/CompareBikes.tsx
sections/DealerLocator.module.css
sections/DealerLocator.tsx
sections/EngineeringSection.module.css
sections/EngineeringSection.tsx
sections/FAQSection.module.css
sections/FAQSection.tsx
sections/FeaturedBikes.module.css
sections/FeaturedBikes.tsx
sections/FinanceCalculator.module.css
sections/FinanceCalculator.tsx
sections/FlagshipShowcase.module.css
sections/FlagshipShowcase.tsx
sections/GallerySection.module.css
sections/GallerySection.tsx
sections/HeroSection.module.css
sections/HeroSection.tsx
sections/ServicesSection.module.css
sections/ServicesSection.tsx
sections/Testimonials.module.css
sections/Testimonials.tsx
src/main.jsx
src/styles.css
supabase/.temp/cli-latest
supabase/demo-seed.sql
supabase/migrations/20261016223741_auth_customer_access.sql
supabase/migrations/20261016225023_owner_dashboard_operations.sql
supabase/migrations/20261017120000_role_catalog_permissions.sql
supabase/migrations/20261029110125_atomic_customer_service_request.sql
supabase/migrations/20261029180500_service_appointment_relationships.sql
supabase/migrations/20261105082906_staff_operational_workflows.sql
tests/action-result.test.mjs
tests/appointment-slots.test.mjs
tests/audit-logger.test.mjs
tests/customer-service-request.mjs
tests/dashboard-contract-ui.test.mjs
tests/dashboard-presentation.test.mjs
tests/feature-availability.test.mjs
tests/integration/customer-service-request-rollback.sql
tests/optimistic-update.test.mjs
tests/permissions.test.mjs
tests/rate-limiter.test.mjs
tests/review-followups.test.mjs
tests/role-authorization.test.mjs
tests/stock-form-version-key.test.mjs
tests/supabase-environment.test.mjs
tsconfig.json
utils/accessoriesData.ts
utils/appointmentSlots.ts
utils/bikeData.ts
utils/blogsData.ts
utils/dataStore.ts
utils/dealersData.ts
utils/emiCalculator.ts
utils/showroomData.ts
```

## Local module import map

Source line and local dependency edges extracted statically from all application/component/section/layout/hook/library/utility/context modules. CSS/third-party imports omitted here; file map above contains stylesheets. This is an inventory, not proof every branch was runtime-executed.

| Source | Local imports |
|---|---|
| `app/HomeView.tsx` | `@/layouts/Navbar (line 4)`, `@/components/home/HomeHero (line 5)`, `@/components/home/HomeDiscovery (line 6)`, `@/components/home/HomeHighlights (line 7)`, `@/sections/FlagshipShowcase (line 9)`, `@/sections/FinanceCalculator (line 10)`, `@/sections/AccessoriesCarousel (line 11)`, `@/sections/CompareBikes (line 12)`, `@/sections/Testimonials (line 13)`, `@/sections/DealerLocator (line 14)`, `@/sections/FAQSection (line 15)`, `@/layouts/Footer (line 16)`, `@/components/ui/CustomCursor (line 17)`, `@/components/ui/Modal (line 18)`, `@/hooks/useLenis (line 19)`, `@/utils/bikeData (line 20)` |
| `app/about/AboutView.tsx` | `@/layouts/Navbar (line 4)`, `@/layouts/Footer (line 5)`, `@/components/ui/CustomCursor (line 6)`, `@/components/ui/PageHeroHeader (line 7)`, `@/utils/showroomData (line 8)`, `@/components/ui/Modal (line 9)`, `@/hooks/useLenis (line 10)` |
| `app/about/page.tsx` | `./AboutView (line 1)` |
| `app/accessories/AccessoriesView.tsx` | `@/layouts/Navbar (line 4)`, `@/layouts/Footer (line 5)`, `@/components/ui/CustomCursor (line 6)`, `@/components/ui/PageHeroHeader (line 7)`, `@/sections/AccessoriesCarousel (line 8)`, `@/utils/accessoriesData (line 9)`, `@/components/ui/Modal (line 10)`, `@/hooks/useLenis (line 11)` |
| `app/accessories/page.tsx` | `./AccessoriesView (line 1)` |
| `app/auth/callback/route.ts` | `@/lib/supabase/server (line 2)`, `@/lib/auth/authorization (line 3)` |
| `app/bike/[id]/BikeDetailView.tsx` | `@/layouts/Navbar (line 7)`, `@/layouts/Footer (line 8)`, `@/components/ui/CustomCursor (line 9)`, `@/components/ui/SectionHeading (line 10)`, `@/utils/bikeData (line 11)`, `@/components/ui/Button (line 12)`, `@/components/ui/Modal (line 13)`, `@/sections/FinanceCalculator (line 14)`, `@/hooks/useLenis (line 15)` |
| `app/bike/[id]/page.tsx` | `./BikeDetailView (line 1)` |
| `app/blogs/BlogsView.tsx` | `@/utils/blogsData (line 5)`, `@/layouts/Navbar (line 6)`, `@/layouts/Footer (line 7)`, `@/components/blogs/BlogCard (line 8)` |
| `app/blogs/page.tsx` | `./BlogsView (line 1)`, `@/lib/content/articles (line 2)` |
| `app/compare/CompareView.tsx` | `@/layouts/Navbar (line 5)`, `@/layouts/Footer (line 6)`, `@/components/ui/CustomCursor (line 7)`, `@/components/ui/PageHeroHeader (line 8)`, `@/components/compare/BikeCompareMatrix (line 9)`, `@/components/ui/Modal (line 10)`, `@/hooks/useLenis (line 11)` |
| `app/compare/page.tsx` | `./CompareView (line 1)` |
| `app/dashboard/ActionFeedback.tsx` | `./actionResult (line 6)` |
| `app/dashboard/actionResult.ts` | No local imports |
| `app/dashboard/featureAvailability.ts` | No local imports |
| `app/dashboard/istDate.ts` | No local imports |
| `app/dashboard/owner/InviteStaffForm.tsx` | `@/app/login/actions (line 3)`, `./RoleManager (line 5)` |
| `app/dashboard/owner/OwnerActionForm.tsx` | `./actions (line 4)` |
| `app/dashboard/owner/OwnerDashboardView.tsx` | `@/app/login/actions (line 3)`, `./InviteStaffForm (line 4)`, `./RoleManager (line 5)`, `./OwnerActionForm (line 6)`, `./actions (line 7)`, `@/utils/appointmentSlots (line 9)`, `@/lib/auth/permissions (line 10)` |
| `app/dashboard/owner/RoleManager.tsx` | `./role-actions (line 5)`, `@/lib/auth/permissions (line 6)` |
| `app/dashboard/owner/actions.ts` | `@/lib/owner/admin (line 3)`, `@/lib/audit/auditLogger (line 4)`, `@/utils/appointmentSlots (line 5)`, `@/lib/actions/action-result (line 6)` |
| `app/dashboard/owner/page.tsx` | `@/lib/auth/authorization (line 1)`, `@/lib/owner/admin (line 2)`, `./OwnerDashboardView (line 3)`, `./RoleManager (line 4)`, `@/lib/auth/permissions (line 5)` |
| `app/dashboard/owner/role-actions.ts` | `@/lib/owner/admin (line 4)`, `@/lib/audit/auditLogger (line 5)`, `@/lib/auth/permissions (line 6)`, `@/lib/actions/optimistic-update (line 7)`, `@/lib/auth/authorization (line 8)`, `@/lib/actions/action-result (line 9)` |
| `app/dashboard/permissionsUi.ts` | No local imports |
| `app/dashboard/staff/RoleWorkspace.tsx` | `@/app/login/actions (line 3)`, `@/lib/auth/permissions (line 4)` |
| `app/dashboard/staff/SalesConsultantView.tsx` | `@/app/login/actions (line 4)`, `./StaffActionForm (line 5)`, `./actions (line 6)`, `../statusLabels (line 8)` |
| `app/dashboard/staff/ServiceAdvisorView.tsx` | `@/app/login/actions (line 4)`, `./StaffActionForm (line 5)`, `./actions (line 9)`, `../istDate (line 11)`, `../statusLabels (line 12)`, `@/utils/appointmentSlots (line 13)` |
| `app/dashboard/staff/StaffActionForm.tsx` | `../ActionFeedback (line 4)`, `../actionResult (line 5)` |
| `app/dashboard/staff/StaffOperationalViews.tsx` | `./StaffActionForm (line 3)`, `@/app/login/actions (line 4)`, `../istDate (line 6)`, `../statusLabels (line 7)`, `../versionKey (line 8)`, `./operational-actions (line 21)` |
| `app/dashboard/staff/actions.ts` | `@/lib/staff/admin (line 4)`, `@/lib/audit/auditLogger (line 5)`, `@/utils/appointmentSlots (line 6)`, `@/lib/actions/action-result (line 7)` |
| `app/dashboard/staff/operational-actions.ts` | `@/lib/staff/admin (line 4)`, `@/lib/actions/action-result (line 5)`, `@/lib/actions/optimistic-update (line 6)` |
| `app/dashboard/staff/page.tsx` | `@/lib/auth/authorization (line 1)`, `@/lib/staff/admin (line 2)`, `./SalesConsultantView (line 3)`, `./ServiceAdvisorView (line 4)`, `./StaffOperationalViews (line 10)`, `./RoleWorkspace (line 11)`, `../featureAvailability (line 12)`, `@/lib/auth/permissions (line 13)` |
| `app/dashboard/statusLabels.ts` | No local imports |
| `app/dashboard/user/CustomerActionForm.tsx` | `../ActionFeedback (line 4)`, `../actionResult (line 5)` |
| `app/dashboard/user/UserDashboardView.tsx` | `@/app/login/actions (line 5)`, `./CustomerActionForm (line 6)`, `./actions (line 10)`, `@/utils/appointmentSlots (line 12)`, `../istDate (line 14)`, `../statusLabels (line 15)` |
| `app/dashboard/user/actions.ts` | `@/lib/auth/authorization (line 4)`, `@/lib/supabase/server (line 5)`, `@/utils/appointmentSlots (line 6)` |
| `app/dashboard/user/page.tsx` | `@/lib/auth/authorization (line 1)`, `@/lib/supabase/server (line 2)`, `./UserDashboardView (line 3)`, `../featureAvailability (line 4)` |
| `app/dashboard/versionKey.ts` | No local imports |
| `app/electric/ElectricView.tsx` | `@/components/catalog/BikeCatalogView (line 4)` |
| `app/electric/page.tsx` | `./ElectricView (line 1)` |
| `app/layout.tsx` | `@/components/ui/WhatsAppSticky (line 3)` |
| `app/login/LoginForm.tsx` | `./actions (line 5)` |
| `app/login/actions.ts` | `@supabase/supabase-js (line 3)`, `@/lib/supabase/server (line 5)`, `@/lib/auth/authorization (line 6)` |
| `app/login/page.tsx` | `./LoginForm (line 4)`, `@/lib/auth/authorization (line 5)`, `@/lib/supabase/server (line 6)` |
| `app/login/reset/PasswordResetForm.tsx` | `../actions (line 4)` |
| `app/login/reset/page.tsx` | `./PasswordResetForm (line 3)`, `@/lib/auth/authorization (line 4)`, `@/lib/supabase/server (line 5)` |
| `app/motorcycles/MotorcyclesView.tsx` | `@/components/motorcycles/MotorcycleCatalog (line 4)` |
| `app/motorcycles/page.tsx` | `./MotorcyclesView (line 2)` |
| `app/not-found.tsx` | `@/layouts/Navbar (line 3)`, `@/layouts/Footer (line 4)`, `@/components/ui/Button (line 5)` |
| `app/page.tsx` | `./HomeView (line 2)` |
| `app/request/actions.ts` | `@supabase/supabase-js (line 3)`, `@/lib/security/rateLimiter (line 6)`, `@/utils/appointmentSlots (line 7)` |
| `app/request/page.tsx` | `./actions (line 5)` |
| `app/scooters/ScootersView.tsx` | `@/components/catalog/BikeCatalogView (line 4)` |
| `app/scooters/page.tsx` | `./ScootersView (line 1)` |
| `app/services/ServicesView.tsx` | `@/layouts/Navbar (line 5)`, `@/layouts/Footer (line 6)`, `@/components/ui/CustomCursor (line 7)`, `@/components/ui/PageHeroHeader (line 8)`, `@/sections/ServicesSection (line 9)`, `@/components/services/ServiceSlotChecker (line 10)`, `@/components/services/SparePartsCatalog (line 11)`, `@/sections/FAQSection (line 12)`, `@/components/ui/Modal (line 13)`, `@/hooks/useLenis (line 14)` |
| `app/services/page.tsx` | `./ServicesView (line 1)` |
| `components/blogs/BlogCard.tsx` | `@/utils/blogsData (line 5)` |
| `components/catalog/BikeCard.tsx` | `@/utils/bikeData (line 5)`, `@/components/ui/Button (line 6)` |
| `components/catalog/BikeCatalogView.tsx` | `@/layouts/Navbar (line 5)`, `@/layouts/Footer (line 6)`, `@/components/ui/CustomCursor (line 7)`, `@/components/ui/PageHeroHeader (line 8)`, `@/components/catalog/BikeCard (line 9)`, `@/utils/bikeData (line 10)`, `@/components/ui/Modal (line 11)`, `@/hooks/useLenis (line 12)` |
| `components/compare/BikeCompareMatrix.tsx` | `@/utils/bikeData (line 7)`, `@/components/ui/Modal (line 8)` |
| `components/home/HomeDiscovery.tsx` | `@/utils/bikeData (line 4)` |
| `components/home/HomeHero.tsx` | `@/utils/bikeData (line 4)`, `@/utils/showroomData (line 5)` |
| `components/home/HomeHighlights.tsx` | No local imports |
| `components/mega-menu/MegaMenu.tsx` | `@/utils/showroomData (line 9)` |
| `components/motorcycles/MotorcycleCard.tsx` | `@/utils/bikeData (line 6)` |
| `components/motorcycles/MotorcycleCatalog.tsx` | `@/layouts/Navbar (line 6)`, `@/layouts/Footer (line 7)`, `@/components/ui/CustomCursor (line 8)`, `@/components/ui/Modal (line 9)`, `@/hooks/useLenis (line 10)`, `@/utils/bikeData (line 11)`, `./MotorcycleCard (line 12)` |
| `components/reviews/ReviewCard.tsx` | `@/utils/dataStore (line 5)` |
| `components/services/ServiceSlotChecker.tsx` | `@/utils/bikeData (line 5)`, `@/utils/showroomData (line 6)` |
| `components/services/SparePartsCatalog.tsx` | No local imports |
| `components/ui/AuthModal.tsx` | `@/context/AppContext (line 6)` |
| `components/ui/Button.tsx` | No local imports |
| `components/ui/CustomCursor.tsx` | No local imports |
| `components/ui/FestivalBanner.tsx` | `@/context/AppContext (line 5)` |
| `components/ui/Modal.tsx` | `./Button (line 6)`, `@/utils/bikeData (line 7)`, `@/utils/showroomData (line 8)` |
| `components/ui/PageHeroHeader.tsx` | No local imports |
| `components/ui/SectionHeading.tsx` | No local imports |
| `components/ui/WhatsAppSticky.tsx` | `@/utils/showroomData (line 8)` |
| `components/ui/YamahaLogo.tsx` | No local imports |
| `context/AppContext.tsx` | `@/utils/dataStore (line 22)` |
| `hooks/useLenis.ts` | No local imports |
| `hooks/useScrollPosition.ts` | No local imports |
| `layouts/Footer.tsx` | `@/components/ui/Button (line 6)`, `@/utils/showroomData (line 7)` |
| `layouts/Navbar.tsx` | `@/hooks/useScrollPosition (line 7)`, `@/components/ui/Button (line 8)`, `@/components/mega-menu/MegaMenu (line 9)`, `@/components/ui/YamahaLogo (line 10)` |
| `lib/actions/action-result.ts` | No local imports |
| `lib/actions/optimistic-update.ts` | No local imports |
| `lib/audit/auditLogger.ts` | `@supabase/supabase-js (line 1)` |
| `lib/auth/authorization.ts` | `@/lib/supabase/server (line 2)`, `@/lib/auth/permissions (line 5)`, `@/lib/auth/routing (line 6)`, `@/lib/actions/action-result (line 7)`, `@/lib/auth/routing (line 8)`, `@/lib/auth/permissions (line 9)` |
| `lib/auth/permissions.ts` | No local imports |
| `lib/auth/routing.ts` | No local imports |
| `lib/config/supabase-environment.mjs` | No local imports |
| `lib/content/articles.ts` | `@supabase/supabase-js (line 2)`, `@/utils/blogsData (line 3)` |
| `lib/owner/admin.ts` | `@supabase/supabase-js (line 2)`, `@/lib/auth/authorization (line 3)`, `@/lib/actions/action-result (line 4)` |
| `lib/security/rateLimiter.ts` | No local imports |
| `lib/staff/admin.ts` | `@supabase/supabase-js (line 2)`, `@/lib/auth/authorization (line 3)`, `@/lib/actions/action-result (line 4)` |
| `lib/supabase/browser.ts` | `@supabase/ssr (line 3)` |
| `lib/supabase/server.ts` | `@supabase/ssr (line 1)` |
| `sections/AccessoriesCarousel.tsx` | `@/components/ui/SectionHeading (line 6)`, `@/utils/accessoriesData (line 7)`, `@/components/ui/Button (line 8)` |
| `sections/BikeCategories.tsx` | `@/components/ui/SectionHeading (line 6)`, `@/utils/bikeData (line 7)`, `@/components/ui/Button (line 9)` |
| `sections/BikeChooser.tsx` | `@/components/ui/SectionHeading (line 6)`, `@/utils/bikeData (line 7)`, `@/components/ui/Button (line 9)` |
| `sections/BikeDetailPreview.tsx` | `@/components/ui/SectionHeading (line 5)`, `@/utils/bikeData (line 6)`, `@/components/ui/Button (line 7)` |
| `sections/BuyersGuideSection.tsx` | `@/components/ui/SectionHeading (line 6)` |
| `sections/CompareBikes.tsx` | `@/components/ui/SectionHeading (line 6)`, `@/utils/bikeData (line 7)`, `@/components/ui/Button (line 8)` |
| `sections/DealerLocator.tsx` | `@/components/ui/SectionHeading (line 5)`, `@/utils/showroomData (line 6)` |
| `sections/EngineeringSection.tsx` | `@/components/ui/SectionHeading (line 5)` |
| `sections/FAQSection.tsx` | `@/components/ui/SectionHeading (line 5)` |
| `sections/FeaturedBikes.tsx` | `@/components/ui/SectionHeading (line 6)`, `@/utils/bikeData (line 7)`, `@/components/ui/Button (line 8)` |
| `sections/FinanceCalculator.tsx` | `@/components/ui/SectionHeading (line 5)`, `@/components/ui/Button (line 6)`, `@/utils/bikeData (line 7)` |
| `sections/FlagshipShowcase.tsx` | `@/components/ui/SectionHeading (line 6)`, `@/utils/bikeData (line 7)`, `@/components/ui/Button (line 8)` |
| `sections/GallerySection.tsx` | `@/components/ui/SectionHeading (line 5)` |
| `sections/HeroSection.tsx` | `@/components/ui/Button (line 6)`, `@/utils/bikeData (line 10)` |
| `sections/ServicesSection.tsx` | `@/components/ui/SectionHeading (line 6)` |
| `sections/Testimonials.tsx` | `@/components/ui/SectionHeading (line 5)` |
| `utils/accessoriesData.ts` | No local imports |
| `utils/appointmentSlots.ts` | No local imports |
| `utils/bikeData.ts` | No local imports |
| `utils/blogsData.ts` | No local imports |
| `utils/dataStore.ts` | No local imports |
| `utils/dealersData.ts` | No local imports |
| `utils/emiCalculator.ts` | No local imports |
| `utils/showroomData.ts` | No local imports |
