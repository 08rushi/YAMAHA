# Yamaha DMS: project overview

Audit date: 2026-11-15 (Asia/Kolkata). Workspace: `C:\Core\YAMAHA_3rd_Agent`; branch `YAMAHA/Develop`; baseline `35a11c55520f15bffb7406f4f560a7079bcbd9ae`.

## Assessment and evidence boundary

This is a dealership application under development: a public digital showroom plus authenticated customer, staff and owner workspaces. It has real Supabase integration and server-side authorization, alongside explicitly disclosed public previews and legacy mock modules. It is not yet demonstrated to be a complete, production-ready dealer management system.

This audit verifies local source, six migration files, local Git history and database-free checks. It makes no new claim about deployed database objects, hosting configuration, current accounts or production behavior. Historical database observations supplied in the handover remain historical. No remote database, deployment or other working copy was accessed.

The existing customer-action modification was inspected and preserved. The only authored changes are this report set. Environment files, application code, dependencies, migrations and Git history were not changed.

## Technology and runtime

| Layer | Local evidence |
|---|---|
| Framework | Next.js 16.4.3, App Router and `proxy.ts`; `package-lock.json`, `app/layout.tsx:11` |
| UI | React 19.2.8; TypeScript 7.0.2, strict configuration; `package.json:1`, `tsconfig.json:1` |
| Authentication/data | `@supabase/ssr` 0.12.7, `@supabase/supabase-js` 2.118.0; cookie client, server actions and PostgreSQL RPCs |
| Styling | CSS Modules plus `app/globals.css:3` tokens; dashboard-specific styles |
| Animation | Framer Motion, GSAP, Lenis, Swiper; public client components |
| Toolchain observed | Node 25.8.1, npm 11.11.0; scripts only dev/build/start |
| Hosting direction | Vercel, described in `docs/DEPLOYMENT.md`; actual deployment state not verified |
| Legacy | Vite dependencies, `src/main.jsx`, `src/styles.css`, `index.html`, `dist/`; preserved |

Versions above are lockfile observations, not recommendations or claims about latest releases.

## Modules and actual capabilities

| Module | Verified local implementation | Status / practical limit |
|---|---|---|
| Public showroom | Catalogue, detail, compare, services, accessories, about, blogs | Implemented presentation; static model data and indicative prices are not live inventory |
| Public enquiry | `/request` calls service-role lead insert | Persistence path present, runtime unverified; conflicts with mandatory demo-only public-control rule |
| Other public forms | Test ride modal, finance preview, service-slot checker, parts/accessory previews | Demonstrations; no appointment, application or order persistence |
| Authentication | Sign-in, customer signup, recovery, callback, logout, owner invitation | Real Auth calls; email settings and staging behavior not verified |
| Customer | Own contact update, service-request RPC, records and appointment status | Partially complete; appointment visibility depends on draft relationship migration |
| Sales | Claim and update own/unassigned leads; view stock | Implemented source; no vehicle booking/order/delivery model |
| Service advisor | Create appointments, update lifecycle/notes | Implemented source; no capacity reservation or complete advisor job-card UI |
| Inventory | Vehicle/parts creation and stock updates | Source present; parts need operational schema; no general movement ledger |
| Mechanic | Claim jobs, update progress, issue parts through locked RPC | Partial lifecycle, no appointment synchronization |
| Finance | Create/update finance applications | Partial internal register; no lender integration/document lifecycle |
| Accounting | Single-line invoice RPC, payment RPC, invoice/payment display | Partial; numbering collisions, no reconciliation or credit workflow |
| Owner | Leads, vehicle stock, appointments, content, staff, roles, settings, export | Bounded bulk queries and client metrics; not full dealership BI |
| Custom roles | Editable catalogue and permission resolution | Permissions displayed; operational screens/actions remain fixed-role based |
| Notifications/audit | Best-effort audit helper; account-notice display | No notification delivery system or complete transactional audit trail |

See [BUSINESS_WORKFLOWS.md](BUSINESS_WORKFLOWS.md) for operation-by-operation traces and [AUTHORIZATION_MATRIX.md](AUTHORIZATION_MATRIX.md) for all action gates.

## Development history and discrepancies

Local history shows operational work (`589b4c3`), authorization/action contracts (`4861297`, `4e5954f`, `f625cf6`), UI safeguard work (`4f11e59`), public article integration (`facfc89`), environment/deployment preparation (`b989a2f`), customer tracker (`cf1c3a4`), India-date validation (`d426a2f`), appointment transitions (`64d5516`), centralized audit diagnostics (`0699b90`) and public limiting (`35a11c5`). Commit subjects establish provenance; they do not establish successful deployments. `88851b5` describes a deployment trigger, not an independently verified deployment result.

`PROJECT_CONTEXT.md` and `AGENTS.md` identify an older ChatGPT working copy/branch. The active prompt and verified Git root govern this audit. Existing deployment docs say public limiting is absent, but the current source has an in-memory limiter. The staging plan still predicts a custom-role redirect loop, while current routing accepts custom roles and renders a permission-only workspace. Historical milestones 0/1 are reported complete in the handover; this audit does not infer that all their production checks were executed.

## Verification and readiness

Executed: 126/126 Node tests passed, TypeScript passed, and baseline whitespace check passed. `npm.cmd run build` failed at the environment guard because a Supabase URL is configured without `NEXT_PUBLIC_APP_ENV`. Local environment target was classified as production without printing values. The guard was not bypassed. Browser, live RLS, SQL rollback, concurrency and deployment checks were not executed.

Recommended next milestone: Phase 2 staging authorization verification and audit-reliability design, after approved staging configuration. See [PROJECT_ROADMAP.md](PROJECT_ROADMAP.md). Stop here for implementation approval.
