# Privileged Server-Action Security Review (service-role client)

**Reviewer:** Guest (independent cross-review, RV-01) **Date:** 2026-11-06
**Workspace / branch:** `C:\Core\YAMAHA(chatGpt)` / `feature/YAMAHA/Guest` at `589b4c3` plus uncommitted Guest UI changes (not security-relevant)
**Method:** read every file below in full; searched the code for client-side imports, `NEXT_PUBLIC_*` secrets and filter-string interpolation. Static review only. **No runtime test was possible** (no staging keys or accounts), so nothing here was reproduced against a running app. No code was changed.

**Files reviewed:** `lib/owner/admin.ts`, `lib/staff/admin.ts`, `lib/auth/authorization.ts`, `app/dashboard/owner/actions.ts`, `owner/role-actions.ts`, `staff/actions.ts`, `staff/operational-actions.ts`, `user/actions.ts`, `app/login/actions.ts` (`inviteStaffAction`), `app/request/actions.ts`, `app/dashboard/staff/RoleWorkspace.tsx`, `lib/content/articles.ts`, `app/auth/callback/route.ts`, `proxy.ts`.

## 1. Verified controls (what is correct)

| Requirement | Evidence | Verdict |
|---|---|---|
| Authentication checked server-side | Every privileged path goes through `getAuthenticatedProfile()` in `lib/auth/authorization.ts`. | Pass |
| Identity from a trusted session | It calls `supabase.auth.getUser()` (verified by the Auth server, not a decoded cookie), then loads the profile with RLS ("Users read own profile"). | Pass |
| Role enforced server-side, per action | Owner actions: 10 exports and 10 `requireOwnerAdminClient()` calls. Role actions: 3 and 3. Staff actions: 4 and 4. Operational actions: 12 and 12. Each action calls its guard before any database access. | Pass |
| Owner-only actions not callable by staff | `requireOwnerAdminClient` requires `role === 'owner'` and `is_active`. `inviteStaffAction` repeats that check inline. | Pass |
| Staff actions limited to their role | Each action passes an explicit role list, for example inventory actions use `['store_inventory_manager']`. The owner is not in any staff list. | Pass |
| Inactive users blocked | `is_active` is checked on every request. | Pass |
| Record ownership where ownership exists | Mechanic job updates, part issue and claim require `assigned_mechanic = caller` and an open job. Sales lead update and claim use conditional updates (`assigned_to is null or = caller`) so concurrent claims cannot both win. | Pass |
| User-supplied ids cannot reach other filters | The only interpolated filters are `.or(\`assigned_to.is.null,assigned_to.eq.${profile.id}\`)` and the mechanic equivalent. `profile.id` comes from the verified session, never from form input. Form ids go through `.eq('id', id)`, which is parameterized. | Pass |
| Service-role client not in browser code | Server-only modules (`lib/owner/admin.ts`, `lib/staff/admin.ts`, `RoleWorkspace.tsx`, `lib/content/articles.ts`) import `server-only`. The other service-role users are `'use server'` files. The one client component that mentions the key (`OwnerDashboardView.tsx`) only prints its **name** in help text and has no `process.env` use and no admin import. Client components import only server-action references. No `NEXT_PUBLIC_` variable holds a service key. | Pass |
| Privileged RPCs | On staging: `consume_job_card_part`, `create_invoice_with_item` and `record_invoice_payment` execute for `service_role` only. `submit_customer_service_request` is `authenticated` only and uses `auth.uid()`. | Pass |
| Customer isolation | Verified on staging with a rolled-back test (see the staging audit): customer B sees none of customer A's appointments, customers cannot read `sales_leads` or `spare_parts`, and self-promotion to owner is blocked. | Pass |
| Role assignment guardrails | `updateStaffAccessAction` blocks self-change, blocks targeting owners and customers, and validates the role against `app_roles`. | Pass |

## 2. Findings

Severity is my judgment. "Needs migration" items need a database change and your approval, so none was attempted.

| # | Sev | Finding | Evidence | Proposed fix |
|---|---|---|---|---|
| S-1 | **High** (functional) | **Custom-role users are redirected in a loop, and role permissions are never enforced.** `dashboardPathForRole` sends every non-owner, non-customer role to `/dashboard/staff`. That page begins with `requireRole([...six built-in roles])`, which for a custom role redirects to `dashboardPathForRole(role)`, which is `/dashboard/staff` again. `RoleWorkspace` is therefore unreachable. Separately, `app_roles.permissions` is read only for display. No action checks it. | `lib/auth/authorization.ts` (`requireRole`, `dashboardPathForRole`); `app/dashboard/staff/page.tsx:17-20, 88`. **By code reading; not reproduced.** | Let `page.tsx` use `getAuthenticatedProfile()` and fall through to `RoleWorkspace` for non-built-in roles. Add a permission-based guard (`requirePermission('inventory')`) before building features that depend on grantable permissions (for example, owner-granted dealer management). Files are ChatGPT-owned. |
| S-2 | Medium | **Audit trail can be silently lost, and most operational changes have none.** Both audit helpers `await db.from('owner_audit_events').insert(...)` inside try/catch, but supabase-js returns `{ error }` instead of throwing, so failures are never noticed. Also none of the 12 operational actions (inventory, parts, finance, invoices, payments, job cards) writes an audit event. `spare_parts` has no `updated_by` column, so stock edits cannot be attributed. | `owner/actions.ts` `audit`, `staff/actions.ts` `audit`, `owner/role-actions.ts` `writeAudit`; `operational-actions.ts` (no audit calls); staging column list for `spare_parts`. | Check the returned `error`. Decide policy (fail the action, or log and flag). Add audit calls to financial and stock actions. `updated_by` on `spare_parts` needs a migration. |
| S-3 | Medium | **Raw error text is returned to the browser.** `err(e)` in `owner/actions.ts` and `staff/actions.ts`, the `catch` blocks in `user/actions.ts`, and `exportOwnerReportAction` return `e.message`. Examples: Postgres constraint names, or `invalid input syntax for type uuid: "<input>"`. | Those files. | Map known failures to fixed messages and log details server-side only. Operational actions already do this correctly. |
| S-4 | Medium (integrity) | **Invoice numbers can collide.** `UYA-<year>-<last 6 digits of Date.now()>` repeats every 1,000 seconds. `invoice_number` is `unique`, so a collision makes the create fail. By a birthday estimate (assuming uniform timing) the chance of at least one collision is about 12% at 500 invoices a year and about 39% at 1,000. The year uses the server's timezone. | `operational-actions.ts` `createInvoiceAction`; migration `invoice_number text not null unique`. | Generate the number inside `create_invoice_with_item` from a database sequence. Needs a migration. |
| S-5 | Low–Med | **Lost updates on stock.** `updateSparePartStockAction` and `updateVehicleStockAction` write absolute quantities. A parts issue that happens between the manager viewing and saving is overwritten, and there is no movement ledger. | `operational-actions.ts`. | Adjust by a signed delta through an RPC with a reason, and record each movement. Needs a migration. |
| S-6 | Low | **Customer profile update uses the service role unnecessarily.** When the key is present, `updateCustomerProfileAction` updates `user_profiles` with the admin client, bypassing RLS, although the "Users update own contact fields" policy already covers it. It is scoped by `.eq('id', profile.id)` from the session, so it is safe today, but it removes a defense layer. | `user/actions.ts`. | Always use the cookie-authenticated client. |
| S-7 | Low | **`inviteStaffAction` is thinner than its sibling.** No audit event, no email or name validation, and the final `upsert` overwrites the role of whatever profile id Auth returns. Auth normally rejects an already-registered email, but I did not verify that. `updateStaffAccessAction` has the guards this one lacks. | `app/login/actions.ts`. | Validate input, refuse if a profile for that email exists, and write an audit event. |
| S-8 | Low | **Updates report success even if nothing changed.** Appointment, lead, inventory and article updates, in owner and staff actions, do not check that a row matched. A blank notes field also overwrites existing notes with null. No status transition rules. | `owner/actions.ts`, `staff/actions.ts` `updateServiceAppointmentStatusAction`. | Use `.select().maybeSingle()` and report "not found". Preserve notes when blank. Transitions are CG-02. |
| S-9 | Low | **UTC date checks.** Staff and owner `isValidServiceDate` compare to the UTC date. The customer RPC uses IST. | `staff/actions.ts:20-26`, `owner/actions.ts`. | Use the IST date, as in the customer path. Already known. |
| S-10 | Info | **Single-tenant design.** No organization column exists. Finance, inventory and accounting records are shared by everyone holding the role, which is by design for one showroom. The BI spec mentions organization filters, which would need a design first. | Staging schema. | Decide before building multi-showroom features. |
| S-11 | Info | **Dead but reachable action.** `createWorkshopJobCardAction` has no caller. It is guarded (`service_advisor`), but is still an endpoint. | grep: 0 callers. | Remove it or wire it deliberately. |
| S-12 | Info | **Public request action.** It uses the service role to insert leads with fixed columns and validation plus a honeypot. It has no rate limit (CG-03) and revalidates three paths per submission. | `app/request/actions.ts`. | See CG-03. |

## 3. Inventory-manager permission check
All four inventory-manager actions (`createSparePartAction`, `updateSparePartStockAction`, `createVehicleStockAction`, `updateVehicleStockAction`) are restricted to `store_inventory_manager`, as is the inventory dashboard's data load in `staff/page.tsx`. The owner has separate inventory actions. This is role-based only. The planned "owner grants dealer-management permission independently" cannot be enforced until a permission-based guard exists (S-1).

## 4. What I did not verify
Runtime behavior of any action; sign-in and session cookies against staging; whether Supabase Auth refuses `inviteUserByEmail` for an existing email; the bodies of the three operational RPCs beyond their signatures and grants; `OwnerDashboardView`'s minified source beyond its imports and `process.env` use.

## 5. Recommended order
1. S-1 (redirect loop and the permission model), since new features depend on it.
2. S-4 and S-2, which affect financial integrity and auditability.
3. S-3 and S-6, which are small and low risk.
4. The rest alongside the lifecycle work.

No broad authorization refactor was made. Code changes from this review wait for your approval.
