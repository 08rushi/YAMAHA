# Customer portal development roadmap

**Reviewed December 6, 2026** against `22e6d07` in the ChatGPT workspace and the same-day read-only production schema review. This roadmap covers the signed-in customer experience and the database work that supports it. It expands Phase 6 of the [master roadmap](reports/codex-audit/PROJECT_ROADMAP.md).

## Current baseline

Customer signup, login, password recovery, contact editing, request submission and account-record history have application code. The user-approved main Yamaha database now has the [customer relationship migration](../supabase/migrations/20261206095114_customer_service_relationships.sql): new customer requests can atomically link an appointment and history record, while six older appointments retain unknown customer/source values. Own-row appointment RLS and column-only customer reads exclude internal notes. The customer dashboard queries only approved appointment fields. Authenticated profile edits remain limited to `full_name` and `phone`. The old [relationship draft](drafts/20261029180500_service_appointment_relationships.sql) is preserved outside migrations. Browser-session acceptance and the deliberate second-insert rollback check remain open. The user's main-database direction for this Owner-related work superseded the isolated-target assumption in the original CUST-01 plan below. [Customer dashboard](../app/dashboard/user/page.tsx) · [Customer actions](../app/dashboard/user/actions.ts)

**First milestone after environment setup:** A signed-in customer can submit one service request, see it in their own portal, and see the status after the service desk updates it. Their existing request history remains available throughout the rollout.

## Milestones and exit criteria

### 1. Verify customer accounts and prepare the database rehearsal

**Priority P0 · Blocked on confirmed isolated test targets · Master tasks P02-11–13, P03-01, P06-02, P06-08**

| Task | Work | Acceptance |
|---|---|---|
| CUST-01 · Test environments | Confirm a disposable Supabase database for migrations and a staging app for real Auth/browser tests. Confirm project and redirect configuration, and seed synthetic Customer A, Customer B, inactive customer and wrong-role sessions. Reconcile local migration files with recorded production history before planning a rollout. | The target and migration baseline are documented. Browser and SQL tests are isolated from production. |
| CUST-02 · Account and profile | Verify signup, email confirmation, sign-in, reset, logout, expired sessions and contact edits. Check accessible form feedback on mobile and keyboard. Review profile and customer-record policies and grants, including direct access with an inactive account's existing session. | Customers edit only their own name and phone. Cross-customer reads and writes, protected-column edits, and wrong-role actions are denied. Inactive-account behavior is consistent across application and database, with any policy gaps resolved before release. |

### 2. Link service requests to customer-visible appointments

**Priority P1 · Draft database work and partial UI · Depends on CUST-01 · Master tasks P06-01, P06-05, P06-08**

| Task | Work | Acceptance |
|---|---|---|
| CUST-03 · Appointment ownership and migration | Review the draft customer-to-appointment and appointment-to-record links, foreign-key behavior, indexes for owner-scoped history queries, slot/source constraints, and the replacement RPC. Inventory legacy rows and backfill only from an unambiguous verified relationship. Preserve unlinked request history and test the rollout and rollback sequence. | One successful request writes one linked appointment and one linked customer record in the same transaction. The [rollback test](../tests/integration/customer-service-request-rollback.sql) confirms a failed history write leaves no orphan appointment. Legacy history still loads. |
| CUST-04 · Customer-only appointment reads | Verify own-row RLS, minimum grants and active-account behavior. Review the draft's table-wide SELECT grant and the dashboard's `notes` query before enabling reads. Expose only customer-facing fields and status, with a separate boundary for internal notes. Keep appointment writes behind authorized actions or a narrowly scoped RPC. | Customer A sees only their own approved fields. Customer B, inactive callers, and anonymous callers cannot read A's booking. Customers cannot directly change ownership, staff status, or internal notes. |
| CUST-05 · Status and request history UI | Connect the dashboard to linked appointments. Show pending confirmation, confirmed, cancelled, and completed states using the agreed status mapping. Distinguish empty history, partial data, and load failure. Show the next relevant booking and a refresh path. Verify that a service-desk update reaches the customer's view. | A customer can submit a request, see their own pending request, refresh after a status update, and still see historical requests while appointment data is unavailable. |

### 3. Complete booking changes and workshop history

**Priority P1 · Pending business decisions and implementation · Depends on CUST-03–05 · Master tasks P06-04–05, P07-02, P07-09**

| Task | Work | Acceptance |
|---|---|---|
| CUST-06 · Capacity, cancellation and rescheduling | Confirm the six customer slots versus eight internal slots, capacity, closures, same-day cutoff and cancellation policy. Decide whether customers request a change or can make it directly. Design database-side capacity and transition checks, atomic rescheduling and retry protection. Add the corresponding forms and feedback. | Simultaneous requests respect the approved capacity rule. Repeated submissions do not duplicate a booking. A customer can change only an eligible booking they own, and a failed reschedule preserves the original booking. |
| CUST-07 · Completed service history | Define customer-visible milestones and a completion summary. Use a verified appointment-to-job relationship, and design a customer-scoped read path or record producer with repeat-safe writes. Build the service timeline and completed visit detail. The production workshop schema is a dependency for job-derived history. | Verified job completion produces one customer-visible history entry. Internal diagnosis, mechanic notes, and other customer records stay private. Unlinked historical records remain readable by their owner. |

### 4. Extend the customer portal

**Priority P2 · Pending · Master tasks P06-03–04, P06-06–08, Phase 10**

| Task | Customer experience | Database and integration work | Acceptance |
|---|---|---|---|
| CUST-08 · My Yamaha Garage | List, add, edit and archive vehicles. Select a vehicle on a service request and filter history by vehicle. | Define customer-to-vehicle ownership, supported identifiers, duplicate handling, retention and transfer rules. Add ownership-aware RLS and optional links so legacy records still work. | Customers manage only their own vehicles. Archiving preserves the associated service history. |
| CUST-09 · Enquiry and test-ride tracking | Show submitted enquiries with a reference and approved status. Introduce booking confirmation when a verified scheduling workflow exists. | Define a customer-owned enquiry record or a verified link to an existing lead. Publish customer-visible status only. Treat anonymous enquiry linking and confirmed vehicle or test-ride booking as separate integration work that needs an identity and booking policy. | A signed-in customer sees their own verified enquiries and status, with no access to internal lead notes. A request is shown as confirmed only after the verified booking step. |
| CUST-10 · Invoices and service documents | Show and download documents associated with the customer's service or purchase. | Confirm the billing source, ownership link, and document URL/storage access policy. Production invoice tables are currently absent. Match only approved records to the customer and keep downloads private. | A customer can open their own issued documents, and another account cannot read or download them. |
| CUST-11 · Notifications | Start with in-app updates for verified service events. Choose email, SMS, or WhatsApp after channel and consent decisions. | Store customer-scoped events/preferences. Add deduplication, delivery status and retry handling for approved channels. | Each eligible event creates one customer-visible update. Opt-outs are respected and failed delivery can be retried without duplicating notifications. |

## Decisions and release checks

- Confirm operating hours, slot capacity, same-day booking and changes with the service desk. Confirm customer data retention, vehicle ownership rules, billing source and notification consent with the owner before building the features that depend on those decisions. [Owner decisions](architecture/showroom-owner-decisions.md)
- Use the [staging test plan](STAGING_RUNTIME_TEST_PLAN.md) for real Auth and browser cases and the [environment guide](ENVIRONMENT_CONFIGURATION.md) for current target-selection rules. Exercise the actual server actions and database functions. Include India-midnight validation, two-customer isolation, retries, concurrent capacity requests, migration/restore rehearsal, and mobile and keyboard flows for the scope being released.
- Record approval and acceptance by milestone. Start with CUST-01 through CUST-05. CUST-06 through CUST-11 can follow in separate releases as their policies and upstream workflows are verified.
