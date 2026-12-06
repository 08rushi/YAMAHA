# Authorization matrix and review

Audit date: 2026-11-15. Verified source only; no live policy or action replay. All guards load current profile state from the database rather than trusting portal selection or user-editable metadata.

## Roles, sessions and routes

| Principal | Route behavior | Data scope |
|---|---|---|
| Anonymous / missing profile / inactive | Dashboard pages redirect to login; staff/owner mutations return forbidden | Public site, published articles, public lead submission only |
| Owner | `/dashboard/owner`; staff/customer roots redirect to owner | Management tables via service-role after owner+active checks |
| Sales consultant | `/dashboard/staff` sales view | Assigned-to-self or unassigned leads, vehicle stock |
| Service advisor | staff service view | All service appointments; role-scoped, no per-advisor partition |
| Store/inventory manager | staff inventory view | All vehicle stock and active parts |
| Mechanic | staff mechanic view | Self-assigned and unassigned jobs; stocked active parts; updates self-assigned open jobs |
| Finance manager | staff finance view | All finance applications; assigned_to does not partition updates |
| Accounting manager | staff accounting view | All invoices and nested payments |
| Customer | `/dashboard/user`; other roots redirect to customer | Own profile, customer_records and linked appointments through authenticated client |
| Custom role | staff permission-only RoleWorkspace | Resolved catalogue permissions; no enabled operational screens/actions |

Evidence: `lib/auth/authorization.ts:26`, :63, :70; `lib/auth/routing.ts:3`; `app/dashboard/staff/page.tsx:18`; owner page:9; customer page:19. A fixed-role owner is not automatically allowed by staff action helpers. Owner has separate actions but cannot invoke accounting/finance/mechanic staff actions merely by being owner.

## Every Server Action

Action references below are line numbers in their named file. Unlisted principals are denied by the indicated mutation guard. Auth/public actions intentionally have separate entry conditions.

| File / action | Gate before sensitive operation | Target, ownership and audit |
|---|---|---|
| `app/login/actions.ts:18` signInAction | Email/password Auth; then active profile validation | Generic rejection, signout if profile invalid, role redirect; no audit |
| :34 signUpCustomerAction | Public signup validation | Auth trigger assigns customer; metadata only full_name; no audit |
| :61 requestPasswordResetAction | Public email, configured Auth | Generic anti-enumeration response; no local limiter/audit |
| :74 updatePasswordAction | Auth getUser before password change | Active profile checked after change; no proof of recovery-only session; staging test pending |
| :90 signOutAction | Current cookie context | Auth signout; no audit |
| :98 inviteStaffAction | Current active owner | Existing non-owner/non-customer role; Auth invite then profile upsert, two separate operations; no audit |
| `app/request/actions.ts:38` createPublicRequestAction | Public honeypot, IP/phone limiter, field allowlists | Service-role INSERT sales_leads, no caller/customer relation; no audit |
| `app/dashboard/user/actions.ts:21` updateCustomerProfileAction | requireRole(customer), active profile | Authenticated UPDATE own ID; only name/phone; returned-row check; no audit |
| :64 submitServiceRequestCustomerAction | requireRole(customer), validation | Cookie RPC derives auth.uid and validates active customer again; appointment + record atomic; no central audit |
| `app/dashboard/staff/actions.ts:25` updateSalesLeadAction | requireStaffAdminClient(sales_consultant) | Read/check assignee then conditional update own/unassigned; audit call |
| :103 claimSalesLeadAction | sales_consultant | Conditional own/unassigned claim with returned-row check; audit call |
| :154 updateServiceAppointmentStatusAction | service_advisor | Any appointment; transition graph + compare status; audit call |
| :201 createServiceAppointmentStaffAction | service_advisor | Walk-in details, India date and staff slots; no capacity constraint; audit call |
| `app/dashboard/staff/operational-actions.ts:25` createWorkshopJobCardAction | service_advisor | Active mechanic validation if assigned; created_by from profile; no UI caller found; no audit |
| :51 updateMechanicJobCardAction | mechanic | Own assigned open job in UPDATE predicate; status allowlist, no transition graph; no audit |
| :73 consumeJobCardPartAction | mechanic | Own open job precheck; RPC locks job/stock and rechecks supplied actor; no audit event |
| :92 createSparePartAction | store_inventory_manager | Nonnegative stock/price/reorder and actor from profile; no audit |
| :114 updateSparePartStockAction | store_inventory_manager | Any part, exact updated_at concurrency predicate and conflict classification; no audit |
| :144 createFinanceApplicationAction | finance_manager | Validation, assigned_to/created_by from profile; no audit |
| :172 updateFinanceApplicationAction | finance_manager | Any application ID; no assignee predicate, transition graph or version; no audit |
| :189 createInvoiceAction | accounting_manager | Validated line, customer_id=null, service RPC supplied actor; no audit |
| :220 recordInvoicePaymentAction | accounting_manager | Any invoice ID; RPC locks invoice and checks outstanding balance; no audit |
| :242 claimWorkshopJobCardAction | mechanic | Atomic null-assignee/open-status predicate; no audit |
| :259 createVehicleStockAction | store_inventory_manager | Validated model/stock/price, actor supplied by server; no audit |
| :280 updateVehicleStockAction | store_inventory_manager | Any stock ID; exact version predicate; no audit |
| `app/dashboard/owner/actions.ts:11` updateLeadStatusAction | requireOwnerAdminClient | Any lead; status allowlist; no returned-row check; audit call |
| :12 createInventoryAction | owner | Model/code/quantity/optional price; audit call |
| :13 updateInventoryAction | owner | Any stock; no version/returned-row check; audit call |
| :14 createAppointmentAction | owner | Date/slot validation; no capacity reservation; audit call |
| :15 updateAppointmentAction | owner | Transition graph + conditional current status; audit call |
| :34 createArticleAction | owner | Category/status/slug allowlists, duplicate-slug mapping; audit call |
| :35 updateArticleStatusAction | owner | Any article; allowlist, no returned-row/version check; audit call |
| :36 saveShowroomSettingsAction | owner | Singleton upsert; text length limits, no strong email/phone validation; audit call |
| :37 updateStaffAccessAction | owner | Cannot change self/owner/customer; validates target/catalogue role; no version; audit call |
| :38 exportOwnerReportAction | owner | Five table queries capped at 5000 each; sensitive export, no audit |
| `app/dashboard/owner/role-actions.ts:40` createRoleAction | owner before insert | Reserved role keys blocked, recognized delegable IDs, sensitive confirmation; audit call |
| :65 updateRolePermissionsAction | owner before database read/write | Protected roles excluded; version+system predicates; audit call |
| :119 deleteRoleAction | owner before database read/delete | Only custom roles, separate usage count, no FK/version guarding assignment race; audit call |

All audit-call entries above mean best effort: wrappers ignore `recorded:false`. They do not mean durable audit coverage. All staff/owner service clients bypass RLS. Validations before authorization in role actions return only input-validation outcomes, not privileged database access.

## Permission model

`lib/auth/permissions.ts:9` defines 16 granular permission IDs. `approve_purchases`, `manage_roles`, `manage_settings` are owner-only. Unknown stored strings authorize nothing. Owner resolves to all recognized permissions; customer resolves to none; delegated roles filter owner-only IDs (:52, :65, :71).

`requirePermission` (:83 in authorization.ts) and `requireStaffPermissionAdminClient` (:36 in staff/admin.ts) support permission-based extensions, but current operational actions all use fixed role checks. `requirePagePermission` has no page callers. Legacy migration defaults are navigation IDs such as sales/inventory/finance; these resolve to no granular grants. Editing built-in role permissions does not remove its legacy action access. This is a verified mismatch, not evidence that custom roles can bypass fixed-role guards.

## Database boundary

| Object | Local grants/policy intent |
|---|---|
| user_profiles | Authenticated SELECT own id; UPDATE only full_name, phone with own-id USING/WITH CHECK |
| customer_records | Authenticated SELECT own customer_id |
| app_roles | Authenticated SELECT entire role catalogue, no ordinary writes |
| service_appointments | Base migration revokes ordinary access; draft adds own-customer SELECT and column |
| Other owner tables | RLS enabled; anon/authenticated table privileges revoked; server service access |
| Seven operational tables | RLS enabled; anon/authenticated revoked, service_role explicitly granted all |
| Customer request RPC | postgres-owned SECURITY DEFINER, empty search_path; authenticated EXECUTE only; auth.uid + active customer |
| Three operational RPCs | SECURITY INVOKER (no definer clause), empty search_path; only service_role EXECUTE; actor parameters derive from trusted actions |

Inactive restriction is enforced in application guards and customer request RPC. Own-row SELECT/contact UPDATE policies do not test is_active, so a still-valid token may retain direct Data API privileges after deactivation. Actual token and deployed-policy behavior requires staging negative tests. SQL role membership/default privileges and migration application were not queried.

## Required negative verification

Pending staging cases: anonymous/each other role invoking every mutation; inactive session action replay; two customers reading/updating each other; protected-column updates; missing/custom/system-role catalogue definitions; removed permission versus legacy action; two consultants claiming one lead; two mechanics claiming one job; actor forgery against operational RPC execute ACLs; stale stock/role versions; audit insert failure; invite/provisioning partial failure. Helper tests passed but do not execute these live boundaries.
