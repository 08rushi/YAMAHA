# Owner Business Intelligence, Financial Management & Procurement Specification

**Status:** Architecture and implementation specification — pending technical validation  
**Project:** Yamaha Dealer Management System  
**Date:** 2026-11-06

> This document defines proposed behavior and architecture. It does not assert that proposed tables or workflows already exist. Inspect the current schema and migration history before implementation. Do not apply migrations to production directly from this specification.

## 1. Confirmed business decisions

| Decision | Confirmed choice | Architectural consequence |
|---|---|---|
| Profit basis | Both accrual and cash | Separate accrual P&L and cash-flow reporting; never mix them into one ambiguous metric. |
| Salary recording | Monthly | Generate monthly salary expense/payable statements; record actual disbursements separately. |
| Purchase approval | Threshold | Owner configures a monetary threshold; above-threshold orders require owner approval. |
| Dealer management | Owner and inventory manager | Inventory manager can manage dealer profiles only when owner grants the dedicated permission. |
| GST reporting | Exclusive | Management revenue, cost and expense reports exclude GST; show tax separately. |

### Accounting interpretation

- Accrual P&L recognizes revenue and expenses when earned/incurred under the showroom's approved accounting policy, regardless of cash collection/payment.
- Cash-flow reporting recognizes actual receipts and payments on their payment dates.
- Receivables, payables and unpaid salary remain visible independently of cash movement.
- A completed sale with an unpaid balance can contribute to accrual revenue/profit while remaining uncollected in cash-flow reporting.
- An unpaid supplier bill or salary can be an accrual expense/liability without being a cash outflow yet.
- Do not label cash received less cash paid as profit; label it net cash flow.
- Preserve transaction date, posting date, actor, reason and adjustment history for late/backdated entries.

### GST-exclusive reporting

- Exclude GST collected on behalf of tax authorities from revenue.
- Exclude recoverable input GST from management P&L expense/cost; track it separately as applicable.
- Include non-recoverable GST in the relevant cost or expense where applicable.
- Preserve taxable value, tax rate, tax amount, tax type and inclusive/exclusive flag on source transaction lines.
- Provide separate output GST, input GST and net tax-position summaries.
- Have the accountant validate tax treatment and eligibility under applicable Indian rules before release. This specification is not tax advice.

## 2. Product goals and navigation

Add an Owner-only Business Intelligence area:

1. Overview
2. Profit & Loss
3. Cash Flow
4. Expenses
5. Sales & Service Analytics
6. Products & Margins
7. Customers
8. Employee Performance
9. Receivables & Payables
10. Vehicle Shipments
11. Dealers & Suppliers
12. Purchase Orders
13. Reports & Exports
14. Financial Settings and Approval Policies

Support date range, comparison period, product category, employee, transaction status and organization filters where relevant. Every card/chart should drill down to source records and show last-updated time. Never display placeholder amounts as real financial figures.

## 3. Financial data model and calculations

### Core principles

- Source transactions remain the system of record; dashboard totals are read models.
- Keep immutable snapshots of sale price, discount, cost basis, tax and quantity at transaction time.
- Store money using PostgreSQL numeric or integer minor units with an explicit currency convention. Never use JavaScript floating-point arithmetic for financial totals.
- Use transactions and idempotency for posting, stock movements, invoice/payment allocation and reversals.
- Never delete finalized financial transactions; correct them through reversal, credit note, return or adjustment records with actor, timestamp and reason.
- Enforce organization scope server-side and through RLS.
- Store event timestamps consistently; render financial day boundaries in the showroom timezone, Asia/Kolkata.
- Keep transaction/effective date, posting date, payment date and due date distinct.

### Accrual Profit & Loss

Required measures:
- Gross sales excluding GST.
- Discounts, returns and credit notes.
- Net revenue excluding GST.
- COGS for motorcycles, scooters and spare parts.
- Direct service costs, including consumed parts and recorded labour cost.
- Gross profit and gross margin.
- Operating expenses by category.
- Net operating profit/loss.
- Other income/expenses and separate tax summaries where supported.

Definitions:
- Net revenue = gross sale value excluding GST minus discounts and returns/credit notes, using transaction-specific tax treatment.
- Product gross profit = net revenue minus snapshotted COGS and directly attributable costs.
- Service gross profit = service labour revenue plus parts revenue minus actual consumed part cost and recorded direct labour/other direct service cost.
- Net operating result = gross profit plus other recognized income minus operating expenses.
- Inventory purchases are not automatically immediate P&L expenses when inventory is capitalized; recognize COGS when inventory is sold/consumed. Post verified inventory write-offs separately.

Final account mapping requires accountant approval before reports are represented as statutory or accounting-grade.

### Cash-flow report

Show customer collections, supplier payments and advances, salary payments, rent/utilities/travel/marketing payments, taxes, refunds and other cash movements. Show opening/closing cash and bank balances only when opening balances and all relevant movements are complete. Unmatched/unallocated payments belong in an exception queue.

### Expense management

Suggested categories:

| Category | Examples |
|---|---|
| Property | Showroom/office/warehouse rent, maintenance, repairs, security |
| Payroll | Salaries, incentives, bonuses, benefits, reimbursements |
| Utilities | Electricity, water, internet, telephone |
| Operations | Cleaning, stationery, printing, refreshments |
| Travel & logistics | Fuel, local travel, pickup/drop, courier, loading/unloading |
| Marketing | Advertising, campaigns, banners, events |
| Workshop | Tools, equipment maintenance, consumables |
| Inventory loss | Damaged, missing, obsolete, unmatched or written-off stock |
| Vehicle operations | Transport, storage, loading/unloading |
| Professional & compliance | Accounting, legal, licenses, bank charges, insurance |
| Finance | Interest and borrowing charges; principal repayment is not P&L expense |
| Taxes | Non-recoverable tax and applicable fees; recoverable GST tracked separately |
| Miscellaneous | Owner-configured category with mandatory description |

Each expense supports category/subcategory, amount before GST, tax details, recoverability, total payable, vendor/payee, employee/department, expense date, due date, payment date(s), payment method/reference, recurring schedule, bill attachment, notes, creator, approver and audit history. Suggested states: draft, submitted, approved, partially_paid, paid, rejected, voided/reversed.

Support partial payments and unpaid liabilities. Recording a payment against an expense must not create a second expense.

### Inventory losses and faulty/unmatched parts

Record reason, SKU, quantity, inventory value/cost basis, date, evidence and responsible actor where known. Distinguish damage, shortage, theft, mismatch, obsolescence and stock-count correction. Configure owner approval for high-value write-offs. Stock adjustment and accounting impact must be atomic and auditable. A stock-count correction is not automatically an operating expense; treatment depends on verified valuation and accounting policy.

## 4. Monthly salary processing

Monthly salary is the selected approach.

1. Maintain employee compensation configuration with effective dates, base salary, allowances and recurring components.
2. Generate one monthly salary statement/expense per employee and pay period.
3. Prevent duplicate generation using a unique employee + pay-period key.
4. Allow owner/authorized payroll role to review, adjust with reason, approve and finalize.
5. Record deductions, reimbursements, incentives and bonuses as separate components.
6. Track salary payable separately from actual disbursements.
7. Support partial salary payments and payment references.
8. Salary changes must not rewrite finalized historical statements.
9. Joining/exit mid-month requires an explicit proration policy.
10. Restrict salary visibility to owner and explicitly authorized roles.

Open payroll policies: proration method, cut-off/pay date, deductions, overtime, incentives and statutory payroll scope. Do not infer these from monthly recording alone.

## 5. Analytics and visualizations

### Period controls
- Day, week, month, quarter, year and custom range.
- Compare with previous equivalent period and optionally same period last year.
- Use Asia/Kolkata boundaries.
- Clearly label report basis: accrual P&L, cash flow, gross profit or net operating result.

### Views
- Line/area: revenue, expenses, gross profit and net result over time.
- Bar: category, product, employee and service comparisons.
- Donut/pie: expense mix and revenue/profit contribution.
- Tables: transaction drilldown, sorting, filtering and export.
- Calendar: profitable, loss-making, break-even, no activity and incomplete/unclosed days.

### Profit/loss calendar
- Green: positive finalized accrual net operating result.
- Red: negative finalized accrual net operating result.
- Neutral: break-even.
- Grey: no posted activity.
- Pending indicator: day is not finalized or has unresolved posting exceptions.

Hover and click/tap show revenue, COGS, gross profit, expense categories, net result and comparison. Hover must not be the only interaction. A day with no receipts is not automatically a loss day. Provide a separate cash-flow view/toggle. Late/backdated entries must mark the day adjusted and retain prior close snapshot and adjustment trail.

### Product and service profitability
Rank motorcycles/models/variants/stock units, scooters, spare-part SKUs and service types by actual gross profit and margin. Separately show best sellers by quantity. Include units, net revenue excluding GST, discount, cost, gross profit, margin, returns and write-offs. Flag negative margins and missing costs; never silently treat unknown cost as zero.

### Customer analytics
Show completed visits, service history, purchases, lifetime net spend where cost data exists, last visit, next due service and retention cohort. Define “regular customer” using configurable rolling period and threshold. Exclude cancelled/no-show appointments from completed visits. Respect privacy and role permissions.

### Employee performance
Show leads assigned/contacted/qualified, test rides, quotations, bookings, completed sales, service bookings/jobs, net revenue, gross profit, conversion, cancellations/returns and discount rates. Attribute using explicit lead owner/salesperson/service-advisor records and immutable transaction attribution snapshots. Never infer contribution from the last editor.

## 6. Receivables, payables and shipment tracking

### Customer receivables
Show invoice, customer, category, total, tax, amount paid, outstanding, due date, days overdue and payment history. Support partial payments, credit notes and refunds. Appointment/job-card completion or cancellation does not itself settle an invoice.

### Supplier payables
Show PO, supplier invoice, received quantity, accepted amount, paid amount, advance, balance, due date and payment history. A PO alone is not a payable unless the configured accounting recognition event occurs.

### Vehicle shipments
Track model, variant, colour, quantity, VIN/chassis when available, dealer, PO, order/dispatch/expected/actual arrival dates, carrier/reference, status, delay reason and receiving inspection. Increase vehicle stock only after configured receipt/PDI verification.

### Spare-parts shipment countdown
Track ordered, dispatched, received, accepted, rejected/damaged and outstanding quantities per PO line. Derive countdown and overdue status from ETA in Asia/Kolkata. Retain ETA change history and supplier reason. Countdown is an estimate, not a delivery guarantee.

## 7. Dealer and supplier directory

Dealer profile fields:
- Business name, contact person, phone, email, address and notes.
- GSTIN and business documents where applicable.
- Supplier type and supported products/categories.
- Multiple tags: affordable, fast delivery, OEM/genuine, hard-to-find, bulk, emergency, reliable, flexible terms.
- Payment terms, shipping method, service area and active/inactive/under-review status.
- Performance history: quoted prices, order volume, on-time rate, defect/return rate and quality notes.

A supplier may have multiple tags and supply many products. Dealer rankings must be explainable and based on recorded history.

### Permissions
- Owner: full create/view/edit/deactivate and permission-management access.
- Inventory manager: create/edit dealer profiles only when owner grants dedicated manage_dealers permission.
- Inventory manager can view/compare suppliers under normal inventory permissions.
- Prefer deactivation over deletion when historical orders exist.
- Enforce permission in server actions/RPC and database policies, not only UI.

### Supplier price history
Store dealer + SKU + effective date + currency + tax basis + MOQ + lead time. Historical PO lines retain price/tax snapshots. New quotes must not alter old orders or received stock valuation.

## 8. Purchase orders and threshold approval

### Owner settings
Owner configures threshold amount, currency (INR if showroom configuration confirms), threshold basis and emergency override policy. Recommended threshold basis: PO grand total including freight and taxes, so approval reflects total commitment. Confirm this with owner before implementation.

### Workflow
1. Identify shortage/reorder need.
2. Compare dealers by availability, price, lead time, quality and history.
3. Create draft PO with itemized quantities, price/tax snapshots, shipping and ETA.
4. Submit for approval.
5. At/below threshold: follow configured auto-approval policy. Above threshold: pending owner approval.
6. Owner approves/rejects with reason; material edits after approval invalidate approval and require resubmission.
7. Place approved order and store supplier confirmation.
8. Track dispatch, shipment events and ETA changes.
9. Receive goods; record accepted/rejected/damaged quantities and evidence.
10. Increase inventory only for accepted quantities in the same transaction as receipt posting.
11. Match supplier invoice and record payable.
12. Record advance/partial/final payments and reconcile.

Controls:
- PO creation/dispatch does not increase stock.
- Duplicate receipt cannot post twice.
- Support partial delivery and backorder.
- Changes to quantity, supplier, price or tax after approval require reapproval.
- Preserve approval/rejection history.
- Inventory manager cannot approve own above-threshold PO.
- Owner can approve/reject any PO.
- Enforce organization scope and audit all actions.

## 9. Proposed database domains

Names below are conceptual, not final migration contracts. Reconcile with existing schema first.

**Expenses/payroll:** expense_categories, expenses, expense_payments, recurring_expense_rules, employee_salary_profiles, salary_statements, salary_statement_items, salary_payments, inventory_write_offs, financial_period_closes.

**Financial projection:** consider a normalized immutable financial_postings/ledger projection with source type/id, account mapping, effective/posting dates, currency, tax components and reversal link. Do not create a competing ledger without defining reconciliation to existing invoices, payments, credit notes and stock movements. Add exceptions for missing cost, unallocated payments, duplicate postings and unmatched receipts.

**Suppliers/procurement:** dealers, dealer_tags, dealer_tag_assignments, dealer_product_quotes/price_history, purchase_orders, purchase_order_items, purchase_order_approvals, shipments, shipment_events, goods_receipts, goods_receipt_items, supplier_invoices, supplier_payments.

**Analytics:** prefer database views/materialized views or server-side aggregates over duplicated dashboard totals. Define freshness/refresh behavior. Scope every query by organization and authorization.

## 10. Server actions and authorization

Illustrative operations:
- create/submit/approve/record payment/reverse expense
- generate/finalize monthly salary statements and record salary payment
- get accrual P&L, cash flow, expense breakdown and profit calendar
- get product/service profitability, customer analytics and employee performance
- create/update/deactivate dealer and grant dealer-management permission
- create/submit/approve/reject PO
- record shipment event, receive PO items, match supplier invoice and record supplier payment

Requirements:
- Authenticate verified user and active profile.
- Enforce owner/role/permission and organization membership server-side.
- Prefer least-privilege authenticated client/RLS; service-role paths require explicit authorization and narrow operations.
- Validate input at runtime; allowlist status transitions.
- Use atomic DB transactions for approvals, receiving, stock mutations, posting, payment allocation and reversals.
- Return safe user-facing errors; log diagnostics with correlation IDs.
- Audit high-risk financial, inventory, supplier and permission changes.
- Never trust client-supplied employee ID, organization ID, cost, price, tax or approval state.

## 11. UI/UX requirements

- Desktop-first owner dashboard, responsive for tablet/mobile.
- Global date filter and visible report basis.
- Cards/charts drill into filtered source records.
- Accessible labels, legends, units, table alternatives and empty states.
- Calendar supports hover and click/tap; green/red are not the only status indicators.
- Tables support pagination, sorting, filtering and export.
- Financial exports show generated timestamp, period, timezone, basis, currency and GST treatment.
- Salary and supplier financial information are permission-gated.
- Do not show real amounts without verified source records.

## 12. Testing and acceptance criteria

### Financial
1. Accrual sale recognized on configured event even when unpaid.
2. Cash flow changes only when payment is recorded.
3. Partial payment reduces receivable and changes cash flow without duplicating revenue.
4. Recoverable GST excluded from P&L and shown separately.
5. Non-recoverable GST follows configured treatment.
6. Discounts, returns and credit notes adjust net revenue exactly once.
7. Inventory purchase is not COGS until sold/consumed, unless verified write-off.
8. Missing cost is flagged, never assumed zero.
9. Unpaid monthly salary creates accrual expense/payable but no cash outflow until paid.
10. Salary generation is idempotent per employee/pay period.
11. Partial expense payment does not duplicate expense.
12. Inventory loss updates stock and financial reporting atomically.

### Analytics
13. Asia/Kolkata day/month/year boundaries are correct.
14. Calendar classification uses finalized accrual result; cash view is separate.
15. Late/backdated adjustment preserves prior close and audit trail.
16. Product/service rankings use actual costs; missing cost is flagged.
17. Employee attribution uses explicit ownership snapshots.
18. Cancelled/no-show appointments are excluded from completed visits.

### Procurement
19. PO at/below threshold follows configured policy.
20. Above-threshold PO cannot be placed without owner approval.
21. Inventory manager cannot approve own above-threshold PO.
22. Material post-approval edit requires reapproval.
23. Partial receipt increases stock only for accepted quantities.
24. Duplicate receipt cannot increase stock twice.
25. Countdown/overdue derives from ETA and retains ETA history.
26. Dealer-management permission is denied server-side if not granted.
27. Deactivated dealers remain visible on historical orders.

### Security/release
28. Cross-organization access is denied.
29. Unauthorized staff cannot access owner reports or salary data.
30. Approvals, rejections, price changes, receipts, write-offs and reversals are audited.
31. Concurrent payment/receipt/approval requests cannot double-post.
32. Unit, integration, RLS/negative-role, concurrency and end-to-end tests pass.
33. Type-check, lint and production build pass.
34. Target migration history reconciled; migrations tested on disposable DB before production.

## 13. Implementation phases and gates

| Phase | Deliverable | Gate |
|---|---|---|
| 0. Discovery | Inspect schema, invoices, payments, inventory costs, staff attribution, auth/RLS and migration history | No implementation until source of truth and gaps are known |
| 1. Accounting foundation | Transaction mapping, tax handling, cost snapshots, accrual/cash reconciliation | Accountant validates policy |
| 2. Expenses and payroll | Categories, receipts, recurring expenses, monthly salary statements/payments | Owner confirms payroll policies |
| 3. Financial reports | Accrual P&L, cash flow, charts, calendar and exports | Reconciliation tests pass |
| 4. Performance analytics | Product/service/customer/employee analytics | Cost and attribution completeness verified |
| 5. Dealer directory | Profiles, tags, pricing history and granular permission | Owner confirms fields/access |
| 6. Procurement | Threshold approval, PO, shipment, receipt and supplier payable | Stock/financial atomicity tests pass |
| 7. Release | Regression, security, performance and migration review | PR approvals and release checklist satisfied |

### Phase 0 discovery checklist
- Inspect actual target Supabase schema and applied migration history.
- Identify canonical vehicle stock, purchase cost, sales and stock movement records.
- Confirm whether spare-parts unit_price is retail selling price or acquisition cost.
- Identify invoice/payment/credit-note tax fields and return behavior.
- Verify service labour catalogue and performed-work records; prior repository audit did not find an implemented canonical labour catalogue or structured job-card labour entries.
- Verify customer, lead, employee and salesperson attribution.
- Verify existing supplier PO, receipt and payable structures.
- Inspect RLS, custom-role permissions and audit behavior.
- Confirm organization currency/timezone.
- Identify backfill needs and historical cost gaps.

## 14. Open decisions before implementation

1. Confirm PO threshold basis. Recommended: grand total including freight and tax, in INR, against owner-configured threshold.
2. Confirm whether POs at/below threshold auto-approve or need inventory-manager confirmation.
3. Confirm payroll proration, pay date, incentives, deductions and statutory scope.
4. Confirm expense approval roles and thresholds.
5. Confirm inventory valuation method for vehicles and spare parts.
6. Confirm accrual recognition event for vehicle sales.
7. Confirm service labour cost source.
8. Confirm GST registration/configuration and recoverability with accountant.
9. Confirm financial period close permissions and adjustment process.
10. Confirm retention/access policy for receipts, salary and supplier documents.

## 15. Non-goals for initial release

- AI profit forecasts or automatic supplier recommendations.
- Automated bank-feed reconciliation unless separately approved.
- Statutory accounting/tax filing replacement.
- Automatic purchase placement with suppliers.
- Profit estimates based on selling price alone.
- Opaque employee performance scoring.

**Architecture recommendation:** establish a reconciled financial source of truth first, build reporting as read-only projections, then connect procurement and supplier workflows to inventory with atomic receiving and approval controls. Keep accrual profit, cash flow, revenue and GST visibly distinct throughout the product.


---

## 16. Phase 0 — Live target database discovery (2026-11-06)

**Target project:** `yamaha-dealership`  
**Project ref:** `ckbqnhgvdbakwdpveepe`  
**Region:** `ap-south-1`  
**Database:** PostgreSQL 17.11  
**Project status at inspection:** ACTIVE_HEALTHY  
**Inspection method:** Supabase project metadata, read-only table/migration introspection, read-only catalog SQL, and Supabase security/performance advisors. No DDL/DML was executed.

### 16.1 Actual public schema

The live project currently exposes these nine public tables:

| Table | Observed rows | Relevant finding |
|---|---:|---|
| `user_profiles` | 14 | Roles and active status stored here |
| `customer_records` | 0 | Customer history/record table exists but currently empty |
| `sales_leads` | 8 | Has status and assigned_to; no verified sale/transaction attribution |
| `vehicle_inventory` | 8 | Has `indicative_price`; no purchase/acquisition cost field observed |
| `service_appointments` | 6 | Base appointment fields only; no customer_id/source columns observed |
| `content_articles` | 2 | Content only; not relevant to financial ledger |
| `showroom_settings` | 1 | Display/contact settings only; no financial/approval settings |
| `owner_audit_events` | 5 | Audit table exists |
| `app_roles` | 8 | Role catalog with text[] permissions |

The live public schema does **not** currently contain tables for finalized vehicle sales, invoices, invoice items, customer payments, spare-parts inventory, workshop job cards, job-card part usage, expense records, salary statements, dealer/supplier records, purchase orders, shipments, goods receipts or supplier payables.

This means the live database cannot currently produce reliable historical product gross profit, accrual P&L, cash flow, parts profitability, employee profit attribution or supplier payable reporting from structured source records. Existing row counts are metadata counts only and do not validate financial completeness.

### 16.2 Applied migration history versus local repository

The live project reports four applied migrations:

- `20261016223741` — `auth_customer_access`
- `20261016224754` — `owner_dashboard_operations`
- `20261017033834` — `role_catalog_permissions`
- `20261029110125` — `20261029160000_atomic_customer_service_request`

The local repository contains six migration files:

- `20261016223741_auth_customer_access.sql`
- `20261016225023_owner_dashboard_operations.sql`
- `20261017120000_role_catalog_permissions.sql`
- `20261029110125_atomic_customer_service_request.sql`
- `20261029180500_service_appointment_relationships.sql`
- `20261105082906_staff_operational_workflows.sql`

The live migration history and local filenames/names are not fully aligned (notably the second and fourth migration labels). Two local migrations are not recorded as applied in the live project:
- `20261029180500_service_appointment_relationships.sql`
- `20261105082906_staff_operational_workflows.sql`

Consistent with the observed schema, `service_appointments` currently has no `customer_id` or `source` columns. The staff operational tables described by the later migration are not present in the live public schema.

**Do not apply these migrations as part of the BI work without a separate migration-drift review.** First compare exact SQL contents, applied migration metadata and current schema; determine why migration versions/labels differ; verify backups and test on a disposable database.

### 16.3 Live functions, triggers, policies and grants

Catalog inspection found:
- Public functions: `handle_new_auth_user` and `submit_customer_service_request(p_phone, p_model, p_service_date, p_service_slot, p_notes)`.
- Both functions are SECURITY DEFINER.
- No public triggers were returned by the catalog query.
- Four public RLS policies were returned: customer own records SELECT, user own profile SELECT, user own contact-field UPDATE, and authenticated role-catalog SELECT.
- Six tables have RLS enabled but no policies: `content_articles`, `owner_audit_events`, `sales_leads`, `service_appointments`, `showroom_settings`, `vehicle_inventory`.
- The inspected table grants show authenticated SELECT on `app_roles`, `customer_records`, and `user_profiles`; service_role has broad table privileges. No anon table grants appeared in the returned grant rows.
- The `submit_customer_service_request` SECURITY DEFINER RPC is executable by authenticated users; validate its intended public/authenticated exposure and internal checks before adding more SECURITY DEFINER functions.

RLS-enabled tables with no policies may intentionally be service-role-only, but that must be verified against application access paths and Data API exposure. Do not blindly add permissive policies to clear an advisor warning.

### 16.4 Supabase advisor baseline

Security advisor findings at inspection:
- INFO: six RLS-enabled tables have no policies (listed above).
- WARN: authenticated users can execute the SECURITY DEFINER customer service request RPC.
- WARN: leaked-password protection is disabled.

Performance advisor findings:
- INFO: five foreign keys lack covering indexes (content_articles.created_by, owner_audit_events.actor_id, sales_leads.assigned_to, showroom_settings.updated_by, vehicle_inventory.updated_by).
- INFO: three indexes were reported unused at inspection (sales_leads_status_created_idx, customer_records_customer_created_idx, owner_audit_events_created_idx). Do not remove these based only on a short observation window.

These are baseline observations, not automatically approved changes. Review access intent, workload and operational requirements before remediation.

### 16.5 Local project configuration observation

No `supabase/config.toml` was found at the repository's `supabase/config.toml` path during inspection. Environment-variable names were not reliably enumerated due to a shell command parsing issue; no secret values were read or exposed. Determine the intended Supabase CLI linking/configuration workflow before any local migration operation.

### 16.6 BI architecture consequences

**Critical gap:** there is no live financial transaction source of truth yet. The BI implementation must not start with charts or computed profit widgets.

Required foundational work, after migration drift is resolved:
1. Establish vehicle sales and vehicle acquisition-cost snapshots; `vehicle_inventory.indicative_price` is not a verified acquisition cost or necessarily a finalized selling price.
2. Establish spare-parts inventory, purchase receipt cost basis, stock movements, sales/consumption and return/write-off records.
3. Establish invoice, invoice-line, payment allocation, refund/credit-note and GST tax components.
4. Establish service job cards, performed labour entries and consumed-part cost snapshots.
5. Establish supplier, PO, shipment, goods-receipt, supplier-invoice and supplier-payment records.
6. Establish expense, recurring expense, monthly salary accrual and salary payment records.
7. Establish explicit employee attribution for leads, completed sales and services.
8. Define accounting posting events, chart/account mapping and reconciliation against source records before producing P&L/cash-flow aggregates.

Do not create a parallel ledger until the source-of-truth and reconciliation contract is designed. Preserve existing operational migrations as a separate prerequisite, not as an assumed live state.

### 16.7 Phase 0 status

| Check | Result |
|---|---|
| Identify target Supabase project | Complete |
| Confirm project status/region/Postgres version | Complete |
| Inspect live public tables and columns | Complete |
| Inspect applied migration history | Complete |
| Compare applied history with local migration files | Partial; labels/version mismatch requires detailed reconciliation |
| Inspect functions/triggers/RLS policies/table grants | Initial catalog inspection complete |
| Inspect Supabase security/performance advisors | Complete |
| Verify local Supabase CLI config | No config.toml found at expected path |
| Confirm backup and disposable DB availability | Not verified |
| Reconcile migration drift | Pending |
| Confirm accountant-approved valuation/tax policies | Pending |

**Phase 0 gate is NOT passed.** Do not implement BI schema migrations or write financial data until migration drift, backup/disposable database, source-of-truth and accounting policies are confirmed.


### 16.8 Migration-version reconciliation correction

A direct comparison of the exact version IDs shows that the mismatch is broader than only the two later local migrations:

| Live applied version | Local repository file | Assessment |
|---|---|---|
| `20261016223741` | `20261016223741_auth_customer_access.sql` | Version matches |
| `20261016224754` | `20261016225023_owner_dashboard_operations.sql` | Version mismatch; do not assume equivalence |
| `20261017033834` | `20261017120000_role_catalog_permissions.sql` | Version mismatch; do not assume equivalence |
| `20261029110125` | `20261029110125_atomic_customer_service_request.sql` | Version matches; stored migration name differs |

The local files `20261029180500_service_appointment_relationships.sql` and `20261105082906_staff_operational_workflows.sql` have no matching applied version in the live history. Conversely, the live versions `20261016224754` and `20261017033834` do not have same-version filenames in this checkout.

**Required action:** compare the SQL bodies and schema effects for the two mismatched historical migrations, determine the authoritative canonical migration history, and establish a safe baseline before any CLI migration list/push/pull operation. Do not rename migrations, edit applied history, or use db reset to force alignment.

### 16.9 What the un-applied local staff migration provides — and does not provide

The local-only `20261105082906_staff_operational_workflows.sql` proposes:
- `workshop_job_cards`
- `spare_parts`
- `job_card_parts`
- `finance_applications`
- `invoices`
- `invoice_items`
- `payments`
- RPCs for part consumption, one-line invoice creation, invoice payment recording, and appointment-to-job-card creation.

This is useful groundwork, but it is not a complete accounting or BI foundation:

- `vehicle_inventory.indicative_price` is not an acquisition-cost snapshot and is not proof of a finalized sale price.
- `spare_parts.unit_price` is copied into `job_card_parts.unit_price` when parts are consumed, suggesting a customer charge/sale-price snapshot; its actual business meaning is unverified. There is no distinct acquisition-cost field or receipt-cost layer.
- `job_card_parts` stores quantity and unit price but no cost snapshot, supplier/receipt reference, return/reversal quantity or stock-return workflow.
- `workshop_job_cards.final_cost` is an aggregate, not itemized performed labour with catalogue price/cost snapshots.
- `invoice_items` has description, quantity, unit_price, tax_rate and line_total, but no SKU/product/job-card-labour reference, cost snapshot, tax type, input-tax recoverability or explicit tax-exclusive line fields.
- The invoice RPC creates one line item only; it is not sufficient for complete multi-line product/service accounting without a reviewed extension.
- `payments` links directly to one invoice and supports recorded/reversed status, but there is no separate allocation/refund/reconciliation model in this migration.
- There are no expense, recurring expense, payroll, supplier, purchase-order, shipment, goods-receipt or supplier-payable tables in this migration.

Therefore, do not derive gross/net profit or GST-exclusive reporting from current invoice totals and price fields alone. Additional cost, product linkage, tax semantics, receipt and reversal structures are required.
