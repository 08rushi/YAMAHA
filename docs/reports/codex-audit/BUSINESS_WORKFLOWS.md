# Business workflows and implementation status

Audit date: 2026-11-15. Implemented means a local executable source path exists; runtime/deployment remains NEEDS VERIFICATION. Partial means a material step is absent. Placeholder means display or preview only. Missing means no implementing path was found in the inventoried source/migrations.

## 1. Public showroom and contact

Purpose: discover vehicles/services and contact the dealership. Roles: public. Routes `/`, `/motorcycles`, `/scooters`, `/electric`, `/bike/[id]`, `/compare`, `/about`, `/services`, `/accessories`, `/blogs`. Public views use `utils/bikeData.ts`, showroomData, accessories/blog arrays, shared catalogue/cards, Navbar/Footer and preview components. No catalogue query reads vehicle_inventory; price and fitment claims remain static/indicative.

`utils/showroomData.ts:27` is the public contact source; its isVerified flag enables contact links, but its comment explicitly does not assert franchise authorization. Owner settings writes do not update this module. Public reviews are publishing notices, not database customer reviews (`sections/Testimonials.tsx:8`, `app/blogs/BlogsView.tsx`). Status: implemented presentation with demo controls; owner/OEM verification remains external evidence, not inferred from isVerified=true.

## 2. Registration, sign-in and recovery

Purpose: authenticated, role-specific access. Public customer signup -> LoginForm/useActionState -> `signUpCustomerAction` (`app/login/actions.ts:34`) -> Supabase Auth -> signup trigger creates active customer only (`20261016223741...sql:43`). Optional email confirmation returns through callback code exchange (`app/auth/callback/route.ts:5`); active valid profile redirects to role dashboard. Password login validates Auth user and current profile before redirect. Recovery sends a generic response and redirects only to exact `/login/reset`; reset page requires an active profile; logout clears Auth session.

Status: implemented source; email delivery, redirect allowlists, recovery behavior and session cookies unverified in staging. No application limiter on auth entry actions; provider protections are unknown. No fake role selection grants access. Callback and central profile resolver duplicate some role validation logic.

## 3. Customer contact profile

Customer dashboard -> CustomerActionForm -> `updateCustomerProfileAction` (`app/dashboard/user/actions.ts:21`) -> active customer guard -> validate contact -> cookie client UPDATE full_name/phone WHERE id=authenticated profile -> SELECT returned id -> revalidate user path -> safe success/error. DB column grants and own-row policies form a second boundary. Status: partially completed batch; code hardening exists as preserved uncommitted work, staging A/B ownership and protected-column tests remain pending. updated_at is intentionally absent and no local update trigger exists.

## 4. Sales leads and assignment

Public `/request` -> `createPublicRequestAction` (:38) -> honeypot/rate/field checks -> service-role sales_leads insert -> reference -> owner/staff revalidation. All five request categories enter the **sales** lead queue. Owner loads/changes status; sales sees own/unassigned leads (`staff/page.tsx:67`). Claim or update actions (`staff/actions.ts:103`, :25) condition mutation on own/null assignee, check returned row and record a best-effort audit event. Status: implemented source, staging unverified. No explicit owner reassignment UI/action, follow-up date field, structured contact-attempt table, booking conversion or customer-account link. Free-form notes can be overwritten concurrently.

## 5. Vehicle stock

Owner inventory tab or inventory-manager workspace -> create/update inventory action -> active fixed-role guard -> service client -> vehicle_inventory. Manager updates carry exact updated_at and classify conflict/not-found (`operational-actions.ts:259`, :280). Owner update (:13 in owner/actions.ts) lacks that version guard and returned-row check. Status: partial aggregate stock register. No VIN-level unit, purchase receipt, movement ledger, sales reservation transaction or delivery relationship. Public stock availability does not derive from this table.

## 6. Enquiries and test rides

Public Navbar/catalogue -> Modal -> local state confirmation only (`components/ui/Modal.tsx:36`, :138); finance/service/parts/accessory preview controls similarly disclose no real submission. Separately `/request` uses real lead persistence. Status: preview plus distinct persisted enquiry intake. No confirmed test-ride schedule, staff assignment, availability or notification. `/request` contradicts governing demo-only public-control rule, despite accurately describing its code path; resolve policy explicitly before enabling public intake.

## 7. Vehicle booking and sales

No dedicated booking/order/sale/delivery tables or transaction path were found. A converted sales lead and an inventory status are independent updates, not a sale. Invoice type vehicle exists but does not reserve/decrement stock or transfer a vehicle to a customer. Roles envisioned: sales, owner, accounting/customer. Status: missing end-to-end workflow. Requires business contract and transaction design before UI expansion.

## 8. Customer service appointment

UserDashboardView request form -> `submitServiceRequestCustomerAction` (:64) -> active customer, India-calendar date, phone, six-slot checks -> cookie client `submit_customer_service_request` -> auth.uid/active customer validated again -> two inserts in one PostgreSQL transaction -> request success -> revalidate customer page. Base RPC writes appointment+record without ownership link; draft replacement adds customer_id/source and service_appointment_id. Customer page filters customer_records by profile ID and appointments by customer_id (`user/page.tsx:23`). Failure of appointment retrieval preserves records.

Owner/advisor can create a walk-in appointment using eight staff slots (`owner/actions.ts:14`, `staff/actions.ts:201`); advisor creates confirmed, owner defaults requested. Status: partial scheduling. Six/eight slots remain intentional code distinction pending operating-policy approval. No capacity, holiday/bay/advisor allocation, idempotency or cancellation-request workflow. Public service lead is not this appointment flow.

## 9. Workshop job-card creation

Local operational migration AFTER INSERT appointment -> `create_workshop_job_card_for_appointment` -> one job per non-null appointment, copying contact/model/notes/date (`20261105082906...sql:330`). Existing appointments backfilled. Standalone `createWorkshopJobCardAction` (:25) permits active advisor and validates optional active mechanic, but no UI imports/calls it were found. Status: partial; trigger depends on unapplied/unverified migration. No advisor job dispatch board/reassignment workflow; profile actor may be null in service-token trigger context.

## 10. Mechanic assignment and work

Staff mechanic loader -> self/unassigned job list -> `claimWorkshopJobCardAction` (:242) conditional null assignee -> progress form -> `updateMechanicJobCardAction` (:51) conditional self/open update -> feedback. Roles: mechanic; advisor standalone creation may preassign. Status: partial. Status allowlist is not a graph: diagnosing can jump to completed; started_at can be overwritten, and no expected version checks prevent conflicting notes/progress edits. Job status changes do not update appointment status/customer history. No continuous live transport refreshes the customer tracker.

## 11. Spare parts and consumption

Inventory manager adds part/adjusts stock with validated values and version predicates (:92/:114). Mechanic selects active stocked part for own open job -> consume action (:73) -> service-only `consume_job_card_part` -> lock job and part -> verify actor/active role/stock -> decrement + usage price snapshot -> atomic commit -> feedback. Tables: spare_parts/job_card_parts/workshop_job_cards/user_profiles. Status: partial, useful transactional source; unverified in SQL concurrency tests. Manual adjustments lack reason/movement history; no purchasing, reservation, returns or reorder notification.

## 12. Finance applications

Finance dashboard -> create action (:144) -> validates positive requested amount, down payment/tenure/customer -> insert assigned to caller -> list. Update action (:172) accepts any application ID for that fixed role and any allowed status. Status: internal register only. No lender submission, uploads, eligibility decision service, owner approval, transition graph, assignee isolation or audit event. Finance Consultation public lead is not converted automatically.

## 13. Invoice and line creation

Accounting form -> `createInvoiceAction` (:189) -> active accounting-manager guard -> validate one line -> timestamp-derived invoice number -> service-only `create_invoice_with_item` -> rounded SQL line/tax/header insert atomically -> feedback. Tables: invoices + invoice_items. Status: partial; single-line workflow, null customer_id, no customer_records write, no workshop/stock link, no multi-line editing/download or verified tax business rules. Unique constraint rejects collisions; generator has no retry. UI money formatter displays whole rupees despite numeric cents in SQL.

## 14. Payments and reconciliation

Accounting payment form -> action (:220) -> amount/date/method validation -> `record_invoice_payment` -> invoice row lock -> sum recorded amounts -> reject overpayment -> insert payment + paid/partially_paid update -> feedback. Invoices display nested payments. Status: payment recording implemented locally; reconciliation missing. No bank statement matching, provider webhook, idempotent external reference, reversal action, receipt artifact or transactional financial audit.

## 15. Credit and accounting

No credit-note, journal, ledger, receivable allocation or closing/reconciliation module found. Accounting-manager name and invoice/payment tables do not establish full accounting. Status: missing beyond basic billing register. Requires approved financial requirements and validation by dealership accounting stakeholders.

## 16. Owner operations and analytics

Owner page -> active owner guard -> seven parallel service queries -> OwnerDashboardView tabs/filters/metrics (`owner/page.tsx:14`). Counts/metrics derive from at most 1000 rows per major dataset. Export action reads up to 5000 per table and returns CSV. Status: implemented operational snapshot, partial analytics. No server aggregates, paginated reporting, financial KPIs or complete cross-module oversight. CSV row separator is a literal escaped sequence, not real CRLF; bulk limits silently truncate summaries/exports.

## 17. Staff and custom roles

Owner invite -> `inviteStaffAction` (:98) -> owner validation -> catalogue lookup -> Auth invitation -> profile role upsert. Provisioning is non-atomic with email invitation; failure message acknowledges partial state, but no compensating workflow/audit. Owner staff access action disallows self/owner/customer changes. RoleManager -> owner role actions -> validated delegable IDs/sensitive confirmation -> versioned update or guarded custom-role deletion -> best-effort audit.

Status: role catalogue and fixed-role staff access implemented; custom operational permissions partial. Custom roles land on a permission display only. Removing a built-in granular permission does not revoke its fixed-role legacy actions. Profile role lacks catalogue FK, so role delete/assignment needs atomic integrity.

## 18. Notifications and audit

Owner/role/legacy sales/service mutations call audit helper -> sanitize keys recursively -> insert owner_audit_events -> log safe diagnostic on failure and return recorded:false. Callers ignore that result; mutations can succeed without an audit record. Operational actions, invitations and export lack event calls. No owner audit-query screen was found. Account notices are rows displayed from customer_records, not a delivery system. Status: partial audit, notifications missing. No email/SMS/WhatsApp/in-app queue, preferences, retry or delivery tracking implemented.

## 19. Customer portal / My Yamaha Garage

Own profile and history load on server, tabs render records filtered by type, and the appointment tracker displays appointment.status (`UserDashboardView.tsx:77`, :242, :511). It is a server snapshot with no polling/subscription; the first appointment is selected by service_date descending, not necessarily the next active appointment. Invoice/history/notice tabs are generic records, with no producer linked to accounting or completed job cards. Status: partial portal. Owned vehicle management, enquiry tracking, customer cancellation, verified service documents and notifications are missing. UI statements that invoices/completed jobs will appear should not be treated as working integration.

## Shared failure and release implications

Each service-role action needs independent auth/active/role and entity-scope tests. RPC transaction source is stronger than independent inserts but does not substitute for real database tests. Missing schema objects produce explicit unavailable/not-enabled handling; customer appointment schema absence can appear as an empty panel. No workflow was submitted against production or staging during this audit.
