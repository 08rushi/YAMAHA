# Technical debt and incomplete architecture

Audit date: 2026-11-15. Priorities: P0 blocks safe runtime verification; P1 correctness/security milestone; P2 maintainability/performance; P3 future capability. Recommendations are not implementation authorization.

| ID | Priority | Verified evidence / consequence | Recommended completion condition |
|---|---|---|---|
| TD-01 | P0 | Production-target local env without marker; actual build blocked | Approved staging target/keys/origin verified; normal build and runtime tests pass without guard bypass |
| TD-02 | P1 | Two draft/local migrations in normal migration directory; code requires additional schema | Record per-environment migration/grant/function diff; disposable rehearsal and reviewed rollout/rollback plan |
| TD-03 | P1 | Fixed-role actions coexist with editable granular roles; `lib/staff/admin.ts:14/:36` | Approved capability matrix, tested revocation and custom-role behavior |
| TD-04 | P1 | Audit nontransactional/ignored; operational actions lack calls | Event catalogue and durable actor-linked audit behavior for every sensitive mutation/export |
| TD-05 | P1 | Mechanic graph absent; appointment and job lifecycle diverge | Enforced graph + synchronization/history rules + rejection/concurrency tests |
| TD-06 | P1 | Six-digit timestamp invoice number; single-line workflow; null customer ID | Collision-safe approved numbering, line/rounding tests and customer/workshop links |
| TD-07 | P1 | Payment recording lacks idempotency/reconciliation/reversal | Replay-safe recording and business-approved reversal/reconciliation lifecycle |
| TD-08 | P1 | Map limiter local-only; raw invalid phone keys allocated first | Shared atomic limits, bounded inputs/storage, trusted edge header tests |
| TD-09 | P1 | `/request` persistence conflicts with demo-only public rule | Explicit approved release behavior and consistent all-control disclosure |
| TD-10 | P1 | Own-row RLS lacks inactive checks; role has no catalogue FK | Approved deactivation semantics and transactional role integrity, staging negative tests |
| TD-11 | P2 | Owner page loads up to 1000 rows from 5 major sets plus settings/roles (`owner/page.tsx:14`), including article bodies even on overview | Server-side filtered pagination and aggregate KPI queries; metrics and exports disclose completeness |
| TD-12 | P2 | Staff queries cap 200/300/500 records; customer 100 records/20 appointments; no cursor controls | Deterministic indexed pagination with next-page state, bounded queries and no silent truncation |
| TD-13 | P2 | Client search/metrics on partial datasets; owner appointments sorted earliest first | Relevant date windows, full-data server aggregates and tests with datasets above caps |
| TD-14 | P2 | Owner stock updates lack manager's version/returned-row checks; several owner updates can falsely succeed | Consistent affected-row semantics and conflict handling across owner/staff paths |
| TD-15 | P2 | `OwnerDashboardView.tsx` densely compressed; `UserDashboardView.tsx` 725 lines; several repeated Field/Select/Metric/Table/Empty helpers | Split by approved workflow boundaries after correctness fixes, retaining present behavior; no cosmetic rewrite during audit |
| TD-16 | P2 | `OwnerActionForm`, `StaffActionForm`, `CustomerActionForm` share near-identical action dispatch/error/reset behavior | Review a typed shared form shell while retaining host styles and version remount semantics |
| TD-17 | P2 | Two catalogue/card families: components/motorcycles and components/catalog | Document actual variant requirements; share data/filter/card primitives only where behavior truly matches |
| TD-18 | P2 | Public client roots import static arrays/animations; images.unoptimized=true; external fonts/images | Measure production bundle/LCP/CLS first; constrain client boundaries, images and animation payloads as evidence warrants |
| TD-19 | P2 | Lenis RAF always runs (`hooks/useLenis.ts:7`); scroll hook updates full position for Navbar threshold use | Honor reduced motion in JS and avoid unused scroll state churn; profile before/after |
| TD-20 | P2 | Global tokens exist but dashboard styles/helper components repeat palettes/spacing; plain/inline/module CSS mixed | Incremental tokens and accessible primitives without broad style replacement |
| TD-21 | P2 | Modal labels not associated; multiple bespoke dialogs; no route error/loading boundaries | Shared proven keyboard/focus model and accessible field IDs; browser checks and failure-boundary design |
| TD-22 | P2 | Customer tracker is appointment snapshot, latest by date; no realtime/polling | Accurate update/refresh copy and active-appointment selection; business-approved freshness strategy |
| TD-23 | P2 | Appointment notes are public and staff-editable; generic customer history has no workflow producers | Separate note audiences; create service/invoice records through actual completion/issue transactions |
| TD-24 | P2 | Owner settings saved in SQL while public contacts are source constants | Define verified-public settings publication source and moderation/validation contract |
| TD-25 | P2 | owner/actions.ts:38 CSV uses literal escaped row separator, partial limits and limited formula-prefix handling | Real newline output, export unit cases, safe cells and explicit pagination/truncation policy |
| TD-26 | P2 | India date helper adopted in actions, but owner view uses UTC today (`OwnerDashboardView.tsx:33`) and public request date min uses UTC (:20) | Consistent India calendar semantics for display/filter/form minima, boundary tests |
| TD-27 | P2 | Finance status unrestricted among allowed enums; all finance managers can update all applications | Approved assignee/global scope policy and lifecycle graph, not guessed isolation rules |
| TD-28 | P2 | No general stock movements, manual adjustment reason, invoice/line cross-total constraints; incomplete FK indexes | Approved transactional/constraint design with query plans and rollback/concurrency evidence |
| TD-29 | P2 | Some errors bypass safe diagnostic mapper; invite role provisioning non-atomic | Correlated safe logging and recoverable invite states; fault injection tests |
| TD-30 | P2 | Docs reference old working copy/branch, no-limit claim, obsolete custom-loop expectation, unverified production/demo accounts | Maintain evidence dates and environment attribution; current audit overrides no existing document |
| TD-31 | P2 | No npm test script/CI workflow/E2E setup; customer-request test reproduces logic in JS | Reliable runner/CI under approved dependency scope; real action/RPC/role/browser tests |
| TD-32 | P3 | Legacy Vite files/dependencies, mock AppContext/dataStore, unused section families remain | Mark import reachability; retain protected legacy assets until separately authorized cleanup |

## Missing capability dependencies

Full sales/vehicle booking requires customer-owned vehicle/unit identity, stock reservation, order/payment/delivery business rules and a transaction boundary. Workshop dispatch requires advisor job management, capacity and lifecycle/history design. Inventory purchasing requires supplier/order/receipt/movement models. Full accounting needs tax/business confirmation, multi-line invoices, credit notes and reconciliation before financial reports can be trustworthy. Notifications need event contracts, preferences and delivery/retry storage before channels. AI is appropriately last: no implemented controlled AI data access or feature exists in the inventory.

No performance measurements, bundle analysis, database query plans, mobile screenshots or accessibility scores were produced. Above performance concerns are inferred from code/query shape, not claimed benchmark regressions. Existing business data was not externally reverified; static isVerified does not verify OEM affiliation, current prices or availability.
