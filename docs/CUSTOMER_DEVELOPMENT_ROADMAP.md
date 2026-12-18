# Customer portal development roadmap

**Release review, December 17, 2026.** This update reconciles the December 6 baseline with the [master execution queue](reports/codex-audit/PROJECT_ROADMAP.md#execution-queue). Database results below come from recorded checks. No live tests were repeated for this review.

## Current baseline

Customer signup, login, password recovery, contact editing, request submission and account history have application code. The [customer relationship migration](../supabase/migrations/20261206095114_customer_service_relationships.sql) and active Customer read restrictions are deployed. Six legacy appointments remained unlinked at migration time. The December 9 rollback check confirmed that a failed history insert leaves no orphan appointment. Signed-in isolation and the service desk status update still need browser evidence. [Customer dashboard](../app/dashboard/user/page.tsx) · [Customer actions](../app/dashboard/user/actions.ts)

**First milestone after environment setup:** A signed-in customer can submit one service request, see it in their own portal, and see the status after the service desk updates it. Their existing request history remains available throughout the rollout.

## Milestones and exit criteria

### 1. Verify customer accounts and prepare the database rehearsal

**Priority P0 · Hosted callback and authorized sessions pending · Master tasks P02-11–13, P03-01, P06-02, P06-08**

| Task | Work | Acceptance |
|---|---|---|
| CUST-01 · Test environments | Verify the hosted callback and authorized sessions under EX-01. Use the [environment guide](ENVIRONMENT_CONFIGURATION.md) for target selection. Reserve migration and restore rehearsals for an approved disposable local database under EX-14. | Record the target, redirect configuration and permitted test scope. Track unresolved migration history and rehearsal separately from read-only browser checks. |
| CUST-02 · Account and profile | Verify signup, email confirmation, sign-in, reset, logout, expired sessions and contact edits. Check accessible form feedback on mobile and keyboard. Review profile and customer-record policies and grants, including direct access with an inactive account's existing session. | Customers edit only their own name and phone. Cross-customer reads and writes, protected-column edits, and wrong-role actions are denied. Inactive-account behavior is consistent across application and database, with any policy gaps resolved before release. |

### 2. Link service requests to customer-visible appointments

**Priority P1 · Database links deployed, browser acceptance pending · Depends on CUST-01 · Master tasks P06-01, P06-05, P06-08**

| Task | Work | Acceptance |
|---|---|---|
| CUST-03 · Appointment ownership and migration | Preserve verified links and unlinked legacy history. Rehearse migration and restore using the applied versions. Keep the [superseded draft](drafts/20261029180500_service_appointment_relationships.sql) outside the rollout. | A successful request creates one linked appointment and one history record. A failed history write leaves neither. Legacy history remains readable after restore. |
| CUST-04 · Customer-only appointment reads | Verify deployed ownership policies and column grants through authenticated sessions and direct reads. | Customer A sees only their own approved fields. Customer B, inactive and anonymous callers cannot read A's booking. Customers cannot change ownership, staff status or internal notes. |
| CUST-05 · Status and request history UI | Connect the dashboard to linked appointments. Show pending confirmation, confirmed, cancelled, and completed states using the agreed status mapping. Distinguish empty history, partial data, and load failure. Show the next relevant booking and a refresh path. Verify that a service-desk update reaches the customer's view. | A customer can submit a request, see their own pending request, refresh after a status update, and still see historical requests while appointment data is unavailable. |

### 3. Complete booking changes and workshop history

**Priority P1 · Pending business decisions and implementation · Depends on CUST-03–05 · Master tasks P06-04–05, P07-02, P07-09**

| Task | Work | Acceptance |
|---|---|---|
| CUST-06 · Capacity, cancellation and rescheduling | Confirm the six customer slots versus eight internal slots, capacity, closures, same-day cutoff and cancellation policy. Decide whether customers request a change or can make it directly. Design database-side capacity and transition checks, atomic rescheduling and retry protection. Add the corresponding forms and feedback. | Simultaneous requests respect the approved capacity rule. Repeated submissions do not duplicate a booking. A customer can change only an eligible booking they own, and a failed reschedule preserves the original booking. |
| CUST-07 · Completed service history | Implement the [EX-16 decision](TEAM_TASK_REGISTER.md#ex-16-workshop-completion-checkpoint). Mechanic completion automatically closes the eligible linked appointment and creates one history entry for its Customer in the same transaction. Build the service timeline and completed visit detail. | A retry creates no duplicate. A failed history write rolls back completion. Diagnosis and mechanic notes stay private. Existing history remains readable by its owner. |

### 4. Extend the customer portal

**Priority P2 · Pending · Master tasks P06-03–04, P06-06–08, Phase 10**

| Task | Customer experience | Database and integration work | Acceptance |
|---|---|---|---|
| CUST-08 · My Yamaha Garage | List, add, edit and archive vehicles. Select a vehicle on a service request and filter history by vehicle. | Define customer-to-vehicle ownership, supported identifiers, duplicate handling, retention and transfer rules. Add ownership-aware RLS and optional links so legacy records still work. | Customers manage only their own vehicles. Archiving preserves the associated service history. |
| CUST-09 · Enquiry and test-ride tracking | Show submitted enquiries with a reference and approved status. Introduce booking confirmation when a verified scheduling workflow exists. | Define a customer-owned enquiry record or a verified link to an existing lead. Publish customer-visible status only. Treat anonymous enquiry linking and confirmed vehicle or test-ride booking as separate integration work that needs an identity and booking policy. | A signed-in customer sees their own verified enquiries and status, with no access to internal lead notes. A request is shown as confirmed only after the verified booking step. |
| CUST-10 · Invoices and service documents | Show and download documents associated with the customer's service or purchase. | Confirm the billing source, ownership link and private download policy. The December 16 audit confirmed production invoice tables. Customer access remains pending. | A customer can open their own issued documents, and another account cannot read or download them. |
| CUST-11 · Notifications | Start with in-app updates for verified service events. Choose email, SMS, or WhatsApp after channel and consent decisions. | Store customer-scoped events/preferences. Add deduplication, delivery status and retry handling for approved channels. | Each eligible event creates one customer-visible update. Opt-outs are respected and failed delivery can be retried without duplicating notifications. |

### CUST-08 implementation tasks

**December 18 local checkpoint.** The [Garage migration](../supabase/migrations/20261217124907_customer_garage.sql) and dashboard changes are local only. Production has no saved-vehicle relationship. Existing model text cannot establish which physical vehicle was serviced. No historical appointments are matched automatically.

| Task | Status | Deliverable and acceptance |
|---|---|---|
| CUST-08.1 | Interim rule agreed | Staff approval is required to book a saved vehicle. Staff review duplicates and transfers. Final evidence and retention rules await showroom approval. |
| CUST-08.2 | Local SQL tested | Active Customers read their own vehicles. Changes use authenticated functions. Service Advisors review pending entries. |
| CUST-08.3 | Local UI implemented | Customers add, edit and archive vehicles. A changed model requires another review. A nickname edit preserves booking approval. |
| CUST-08.4 | Local SQL and actions tested | The saved-vehicle request locks the approved row and checks the revision, uses the stored model and links the appointment in one transaction. Manual entry stays available. |
| CUST-08.5 | Local history filtering tested | Visits use appointment IDs across the latest 100 account records. Archived entries remain selectable in history. Manual and unlinked records appear only in the unfiltered list. |

#### Ownership proposal for showroom review

Keep approval limited to service booking. Customers enter a model and nickname. A Service Advisor checks the customer and vehicle offline. The portal has no dedicated registration or chassis fields, and approval makes no legal ownership claim. Confirm who may perform this check, what evidence they accept for owners and authorized riders, and how to handle disputes before rollout.

Flag same-model entries on one account for staff review. Two motorcycles can share a model. A model match on another account offers a transfer candidate only. Staff must verify the vehicle and both accounts before selecting the source. Transfer archives the source and approves a separate destination entry. Prior appointments and history stay with the original Customer. Decide how long archived data should be retained under DEC-04. No automatic deletion is scheduled.

The [disposable database test](../tests/integration/customer-garage.sql) covered approval, access denial, model snapshots, transfer and history. Separate local PostgreSQL connections raced booking against archive. Archive first produced zero rows. Booking first preserved one appointment, request and job card. Desktop and mobile checks used synthetic dashboards. Signed-in hosted acceptance is outstanding.

#### Garage acceptance scenarios

Use two test Customer accounts in an approved test environment. Give Customer A two distinct vehicles of the same model and Customer B a third vehicle of that model. Record the appointment and history counts before each rejected booking.

| Scenario | Expected result |
|---|---|
| A books each vehicle, then changes one nickname. | Each vehicle filter returns only its own visit. Both visits retain the model recorded at booking. |
| A enters the same model manually without selecting a vehicle. | The visit appears in unfiltered history alongside legacy visits. Neither vehicle filter claims it. |
| A opens the booking form, archives the selected vehicle in another tab, then submits the original form. | The write rejects the stale selection. Appointment and history counts stay unchanged. A can select another vehicle or explicitly enter a model. Earlier visits remain accessible. |
| B supplies A's vehicle ID directly when reading, editing, archiving, filtering history or booking. | B receives no private details. A's vehicle and history stay unchanged. No appointment or history entry is created for B. |
| A saves a vehicle but loses the response. | After reloading, A can determine whether the save succeeded. Retry behavior follows the duplicate policy approved in 08.1. |
| A transfers a vehicle to B, if transfers are approved. | B cannot see A's visits. A cannot use the transferred entry for new bookings or see B's later visits. |

### CUST-09 implementation tasks

The [request action](../app/request/actions.ts) links a website enquiry to the active Customer signed in at submission. Anonymous submissions and failed identity lookups leave the lead unlinked. The local [customer read](../app/dashboard/user/enquiries.ts) uses the existing [verified links](../supabase/migrations/20261209020727_owner_customer_lead_links.sql) when My Enquiries opens or refreshes. No schema changes are required.

| Task | Status | Deliverable and acceptance |
|---|---|---|
| CUST-09.1 | Approved for local work | Use the five categories, 90-day window and labels below. Sales review remains pending for release. |
| CUST-09.2 | Implemented locally | Require an active Customer session, that profile's ID, website source and authenticated submission provenance. Return only category, receipt reference, submission timestamp and public label. |
| CUST-09.3 | Implemented locally | List newest first with dates in India time. Show loading, empty and unavailable states, guest guidance and read-only retry. |
| CUST-09.4 | Pending scheduling decisions | Show a confirmed test ride only when a verified scheduling record links it to the Customer's enquiry. A preferred date, staff follow-up or service appointment cannot confirm a test ride. |

Local verification used mocked authentication and database reads for access, filtering, receipt collisions, status mapping and pagination. A synthetic Edge preview at 390 and 1366 pixels covered populated, unavailable, retry and empty states. Hosted sessions and live reads remain untested.

#### Enquiry visibility proposal for showroom review

Pending Sales approval, show the last 90 days of signed-in website submissions, measured from `created_at` in UTC. Include the cutoff instant. This window controls portal visibility only and does not delete leads. A receipt-only alternative would omit the status column entirely.

The [request action](../app/request/actions.ts) writes the category and model together in `interest`. Match an exact category followed by the form separator (` — `) on the server. Return only the fixed category label, never the model suffix or notes. Allow Test Ride, Service Booking, Finance Consultation, Spare Parts and Accessories. Omit unrecognized formats pending review. Label Service Booking as a service enquiry to distinguish it from a workshop appointment.

| Internal lead status | Proposed customer label |
|---|---|
| `new` | Received |
| `contacted`, `qualified` | Follow-up in progress |
| `converted`, `closed` | Closed |
| Missing or unrecognized | Status unavailable |

Sales should verify that conversion ends follow-up before approving the Closed label. No lead status establishes a purchase, finance approval, parts reservation or confirmed ride. Keep ride confirmation disabled until the showroom names a scheduling authority and identifies a linked record with a confirmed slot and cancellation state.

#### Enquiry acceptance scenarios

The receipt uses `YMH-` followed by the first eight uppercase characters of the lead ID. This short reference can repeat. Use it for display only.

| Scenario | Expected result |
|---|---|
| A submits while signed in. B supplies the same phone and email on a separate request. | Each Customer sees only their own enquiry. The displayed reference matches their receipt. |
| A submits anonymously or the profile lookup fails, then A signs in. | The unlinked lead stays outside the portal even if the contact details match. |
| B supplies A's lead ID or reference, or two test leads share a reference. | No cross-account details appear. Distinct authorized rows remain separate. |
| A's account becomes inactive or the session expires. | A fresh read returns no enquiry data. |
| Staff add private notes or set an unmapped status. | The response excludes notes and raw status values. The portal follows the approved fallback. |
| A requests a preferred test-ride date and the enquiry list later fails to load. | The receipt makes no booking promise. The portal offers a read retry without resubmitting the enquiry. |

### CUST-10 implementation tasks

The [December 16 invoice checkpoint](reports/codex-audit/PROJECT_ROADMAP.md#ex-19-invoice-checkpoint) describes the production baseline. The local [billing migration](../supabase/migrations/20261218090253_customer_invoice_release.sql) preserves private tables and introduces separate issuance, verification, release and withdrawal. An invoice number, matching phone number or name cannot establish account ownership.

| Task | Status | Deliverable and acceptance |
|---|---|---|
| CUST-10.1 | Local invoice implementation | The issue date selects the April–March year. The proposed local format uses its starting year, e.g. INV2026-000001. A retry of the same mounted form preserves its request key. Check the register before starting a new submission after a reload. |
| CUST-10.2 | Implemented locally | Accounting checks the underlying record, enters the account ID and evidence reference, and verifies before explicitly releasing. Service invoices require the same account's completed visit ID. Withdraw before reassigning. Review history remains private. |
| CUST-10.3 | Local invoice reads | The session-scoped function returns number, type, issue date, status, subtotal, tax and total. The dashboard has no direct invoice table access. Receipt files, line details and downloads remain outside this scope. |
| CUST-10.4 | Local invoice list | The Invoices tab lists releases newest first with empty, unavailable and refresh states. Older account summaries appear separately. |

#### Billing proposal for Owner and Accounting review

The local [Customer dashboard](../app/dashboard/user/page.tsx) reads the latest 100 account records across all categories separately from released invoices. Its account summaries cannot establish issuance, payment, or the absence of older documents. Accounting's register currently loads up to 500 invoices. Older entries outside that window need a separate lookup before review.

The [access rehearsal](../tests/integration/customer-invoices.sql) and [concurrency tests](../tests/integration/accounting-concurrency.mjs) passed on disposable loopback PostgreSQL with synthetic identities. Desktop and mobile previews used synthetic records. Hosted sessions, deployment and production data remain untested for this change. Coordinate the application and migration at rollout because the previous issuance function becomes private.

| Decision | Proposed rule |
|---|---|
| Number assignment | Allocate the next number inside the invoice transaction using a counter per April–March financial year based on the issue date. Keep the unique constraint. Check existing numbers before initializing a counter, preserve historical numbers and never reuse cancelled numbers. Confirm the series format and backdating policy with Accounting. |
| Ownership | Accounting verifies the account against the underlying sale or visit before linking. Record reviewer, time and evidence reference. Require a matching Customer on a service visit. Leave ambiguous, historical and unlinked rows private until reviewed. |
| Release | Require a separate Accounting release for an issued, partially paid, paid or overdue invoice. Recheck the active session, linked account and release on each list, detail or download request. Hide drafts, cancellations and withdrawals. |
| Corrections | Withdraw the old release before changing the account or replacing the document. Preserve the review trail and require a new release. Confirm retention and how the showroom supplies corrected copies. |
| Receipts and service files | Require a separately issued receipt tied to a verified payment or a released service file tied to the same Customer's visit. A paid status alone cannot supply a receipt. Keep downloads disabled pending an approved private file source and retention policy. |

Before rollout, rehearse simultaneous issues in one financial year, March 31 and April 1 issues, failed transactions, duplicate retries and cancellation followed by reissue. Verify the displayed number and totals against the issued copy.

#### Document acceptance scenarios

Use synthetic documents in an approved test environment. Check both the portal and direct file requests.

| Scenario | Expected result |
|---|---|
| A opens an issued invoice and a released service document. | Each download matches the selected reference and visit or purchase. Invoice line items and totals match the issued copy. |
| B shares A's phone number and requests A's document ID or copied download link. | B receives neither document details nor file contents. |
| An invoice has no Customer link, or a document points to another Customer's visit. | Neither account gains access through contact details, model text or the document reference. |
| A signs out or becomes inactive after loading the list. | A new download request fails even with the previously displayed link. |
| Staff withdraw a document from Customer access while A has the list open. | The old link stops working. A refresh reflects the approved correction or cancellation policy. |
| One file is missing or the document list fails to load. | A missing file leaves other downloads usable. A list failure offers retry and does not claim the Customer has no documents. |

### CUST-11 implementation tasks

The [Customer dashboard](../app/dashboard/user/UserDashboardView.tsx) displays existing `account_notice` records from the latest 100 account records across categories. It counts the notices shown and displays event times in India time. The [Phase 10 review](reports/codex-audit/PROJECT_ROADMAP.md#phase-10---notifications-and-communication) found no delivery queue or notification preferences. Saving a phone number does not subscribe a Customer to messages or calls.

| Task | Status | Deliverable and acceptance |
|---|---|---|
| CUST-11.1 | Approved locally | Six service events, a 90-day display window and optional dashboard reminders in India time. |
| CUST-11.2 | Implemented locally | The [migration](../supabase/migrations/20261218094035_customer_service_notices.sql) records a distinct event in the appointment transaction. Rollbacks, repeated writes of the same status or schedule and unlinked appointments produce no notices. |
| CUST-11.3 | Implemented locally | [Account Notices](../app/dashboard/user/ServiceNotices.tsx) shows event times and a reminder toggle. The session-scoped read checks current appointment ownership. No appointment links or read receipts are exposed. Existing account notices have an independent error state. |
| CUST-11.4 | Separate channel approval required | Before enabling email, SMS or WhatsApp, approve each channel and its consent process. Recheck the recipient, verified destination, preferences and current appointment before each send or retry. Track delivery attempts separately from the in-app notice. |

#### Local in-app service notices

Show verified service events for 90 days from the event time, separately from existing account notices. This visibility window leaves historical records intact. Keep routine updates in the account and make visit reminders optional, off by default. Provide a reminder preference in Account Notices. No external delivery is included.

| Appointment change | Customer wording |
|---|---|
| New request | Service request received. The showroom still needs to confirm your visit. |
| Confirmation | Service appointment confirmed. Show the confirmed date and slot. |
| Date or slot change | Visit time changed. Show the new date, slot and current confirmation status. |
| Work starts | Service in progress. |
| Completion | Service completed. |
| Cancellation | Service appointment cancelled. |

Use one event per committed transition. For a combined status and time change, show the new status with its updated schedule. Ignore edits to staff notes and unchanged status retries. A later return to a previous slot counts as a new change.

For opted-in Customers, calculate reminders from the current confirmed visit when the dashboard loads or refreshes. Show one per visit starting at 09:00 Asia/Kolkata on the preceding calendar day. Stop at the slot start. Recheck cancellation, rescheduling, account access and preferences on every read. A dashboard reminder does not imply a background alert.

The [local SQL tests](../tests/integration/customer-service-notices.sql) cover time boundaries, access, retries, rollback, rescheduling, cancellation and preference changes. The [Garage rehearsal](../tests/integration/customer-garage.sql) covers request, progress, mechanic completion and transfer isolation. Two simultaneous confirmations on disposable PostgreSQL produced one confirmation event. Existing appointments receive no historical backfill. A confirmed visit can still qualify for a reminder. A page left open requires refresh to reflect time or schedule changes. No external sends or production changes were made.

#### Notification acceptance scenarios

Use synthetic accounts and a simulated delivery provider. Keep external sends disabled.

| Scenario | Expected result |
|---|---|
| A submits a service request. Staff later confirm the appointment. | If both events are approved, A sees two distinct notices. Only the second says the appointment is confirmed. |
| A transaction rolls back or the appointment has no verified Customer link. | No notice or outbound delivery is created. Matching contact details cannot supply the missing link. |
| Two workers process the same event. B tries to open A's notice and linked appointment. | A sees one notice. B receives no notice or appointment details. |
| Staff reschedule or cancel a visit after a reminder is queued. | The old reminder is suppressed. Any replacement uses the approved timing and current appointment details. |
| A opts out or changes the destination before a retry. | The retry respects the opt-out. It sends nothing to the old address or number, or to an unverified replacement. |
| A provider times out after accepting a message. | Delivery stays unconfirmed until reconciled. A retry cannot duplicate the message or the in-app notice. |
| The notice query fails, then succeeds with zero records. | The first view reports unavailability without a zero count. Only the successful read shows an empty list. |

## Decisions and release checks

See the [December 18 combined rehearsal](CUSTOMER_RELEASE_REHEARSAL.md) for CUST-08 through CUST-11, the local upgrade and restore results, and remaining release checks.

**CUST-01 through CUST-05 remain open for acceptance.** Start with the [hosted callback checkpoint](TEAM_TASK_REGISTER.md#ex-01-auth-readiness-checkpoint). Use the [runtime plan](STAGING_RUNTIME_TEST_PLAN.md) for case IDs only. The former staging project is retired. Use existing authorized sessions for read-only production checks. Account creation, recovery emails, contact edits, bookings and status changes require approval for the specific action and target.

### First release checklist

| Check | Evidence on record | Evidence still needed |
|---|---|---|
| [ ] CUST-01 · EX-01, EX-14 | Local callback tests and migration inventory | Verify the hosted callback allowlist and signed-in landing page. Record migration discrepancies and the disposable restore rehearsal result separately. |
| [ ] CUST-02 · EX-04 | SQL contact and protected-column checks passed | Run A-1 through A-5, A-7 and C-8. Verify expired and inactive sessions cannot read or edit private data. Repeat form feedback checks with keyboard and mobile input. |
| [ ] CUST-03 · C-1, C-3 | Linked write and second-insert rollback verified | Exercise the real request action at India midnight. Verify invalid inputs leave both tables unchanged and legacy history remains visible. |
| [ ] CUST-04 · EX-05 | SQL history ownership and inactive-account checks passed | Run C-4 through C-6 with separate Customer sessions and direct access checks. Verify internal notes are absent from responses and protected writes fail. |
| [ ] CUST-05 · C-2, C-7 | Dashboard and staff actions exist | Trace one permitted request from submission through staff confirmation and Customer refresh. Fail each history and appointment read separately in isolation. Verify the other panel remains usable and a failed read never shows an empty result. |

For each check, record the date, commit, target, role, case ID, expected and observed results, redacted evidence link and reviewer. Mark blocked cases with their dependency. Keep identifiers, contact details, session tokens and reset links out of evidence. Check a row only when its evidence is reviewed.

### Decisions for later releases

Use the [owner decision register](architecture/showroom-owner-decisions.md) to record the approver, date and scope of each decision. Reuse the acceptance scenarios above for each approved release.

| Scope | Decision required before implementation |
|---|---|
| CUST-06 | Service desk and owner resolve DEC-01 and DEC-05, including six customer versus eight internal slots, closures, cutoff, capacity and change rights. Test concurrent requests, retries and failed reschedules. |
| CUST-07 | Workshop lead approves customer-visible milestones and completion details. Confirm the verified job link and retention under DEC-04. |
| CUST-08 | Owner approves vehicle verification, duplicate handling, transfers and retention under DEC-04. |
| CUST-09 | Sales lead approves public statuses and the confirmation authority. Resolve demo fleet availability under DEC-02 before offering confirmed rides. |
| CUST-10 | Owner and billing team resolve DEC-03 and EX-19, including document issuance, numbering, ownership and withdrawal. |
| CUST-11 | Owner approves service events and preferences. Resolve DEC-04 and DEC-07 for applicable channels before enabling external sends. |

- Confirm operating hours, slot capacity, same-day booking and changes with the service desk. Confirm customer data retention, vehicle ownership rules, billing source and notification consent with the owner before building the features that depend on those decisions. [Owner decisions](architecture/showroom-owner-decisions.md)
- Use the [staging test plan](STAGING_RUNTIME_TEST_PLAN.md) for real Auth and browser cases and the [environment guide](ENVIRONMENT_CONFIGURATION.md) for current target-selection rules. Exercise the actual server actions and database functions. Include India-midnight validation, two-customer isolation, retries, concurrent capacity requests, migration/restore rehearsal, and mobile and keyboard flows for the scope being released.
- Record approval and acceptance by milestone. Start with CUST-01 through CUST-05. CUST-06 through CUST-11 can follow in separate releases as their policies and upstream workflows are verified.
