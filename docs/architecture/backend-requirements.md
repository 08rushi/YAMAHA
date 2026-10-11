# Backend Architecture & Functional Requirements Specification
**Document:** `docs/architecture/backend-requirements.md`  
**Governing Documents:** [`PROJECT_CONTEXT.md`](../../PROJECT_CONTEXT.md), [`AGENTS.md`](../../AGENTS.md)  
**Author:** Laptop B (Backend Architecture Engineer)  
**Status:** Architecture Proposal & Specification (Post-Review Revision 2)  
**Date:** October 2026  

---

## 1. Document Purpose & Architectural Scope

This document specifies the backend requirements, entity behaviors, authorization rules, and data lifecycles for the Yamaha Motorcycle Showroom & Service dealership web portal.

### Boundaries & Constraints (Laptop B Protocol)
- **Zero Source Modifications:** This document defines specifications only. No application source code (`app/`, `components/`), dependencies, or SQL migrations are altered in this step.
- **Single Showroom Architecture:** Designed for a single physical dealership location staffed by 1 Owner/General Manager and 3–5 operational employees.
- **Unverified Data Isolation:** Dealership contact details, legal business credentials, official on-road price sheets, inventory allocations, test-ride fleet availability, and workshop bay capacities remain provisional placeholders pending showroom owner verification.
- **Strictly Deferred Capabilities:** Online payment gateway integration, real-time finance processing, and AI integrations are explicitly isolated and excluded from initial backend milestones.

---

## 2. Core Functional Requirements Breakdown

```mermaid
flowchart TD
    subgraph Public["Public Guest / Customer Domain"]
        TR["1. Test Ride Request"]
        PE["2. Purchase Enquiry"]
        FE["3. Finance Consultation"]
        SB["4. Service Appointment"]
        SP["5. Spare Parts Enquiry"]
    end

    subgraph Security["Edge Gateway & Security Controls"]
        RL["Rate Limiter & Turnstile CAPTCHA (Configurable Fallback)"]
        VAL["Input Validation Engine (Zod Schemas)"]
        DPDP["Consent & Privacy Audit Logger"]
    end

    subgraph CoreDB["PostgreSQL / Supabase Storage (RLS Enforced)"]
        Leads["public.leads (Canonical Entity)"]
        Appts["public.service_appointments"]
        Jobs["public.service_job_cards"]
        Parts["public.spare_parts_catalog"]
        Logs["public.lead_activity_log"]
        Consent["public.consent_logs"]
    end

    subgraph Staff["Authenticated Staff Domain (Proposed MVP RBAC)"]
        Owner["Owner / GM (Full Admin & Financials)"]
        Sales["Sales Consultant (Leads & Test Rides)"]
        Service["Service Advisor (Workshop & Spares)"]
    end

    Public --> RL --> VAL --> DPDP --> CoreDB
    CoreDB <--> Staff
```

---

### Requirement 1: Customer Enquiries for Motorcycle Purchases

- **Actor & Use Case:** Prospective motorcycle buyer (Guest/Public) submitting a purchase inquiry for a specific motorcycle or scooter model.
- **Required Input & Validation:**
  - `model_slug`: String, non-empty, must match an active model from [`utils/bikeData.ts`](../../utils/bikeData.ts) (e.g., `yamaha-r15m`, `aerox-155`).
  - `variant_color`: Optional string, max 100 characters, sanitized.
  - `customer_name`: String, 2 to 100 characters, alphabetic characters, spaces, and hyphens only.
  - `customer_phone`: String, strictly validated to 10-digit Indian mobile format (`^[6-9]\d{9}$`).
  - `preferred_contact_channel`: Enum (`phone`, `whatsapp`, `sms`). Default: `phone`.
  - `notes`: Optional string, max 500 characters, sanitized against XSS.
  - `consent_confirmed`: Boolean, mandatory `true` acknowledging contact consent.
- **Expected Behavior:**
  1. API endpoint validates input schema and Cloudflare Turnstile token (with configurable bypass in local/staging environments).
  2. Generates a collision-resistant public tracking reference (e.g., `ENQ-YYMM-XXXXXX` using a cryptographic Base32 string or monotonic database sequence). The reference encodes no customer PII, and uniqueness is strictly enforced by a database constraint.
  3. Inserts record into the canonical `public.leads` entity with `lead_type = 'bike_purchase'`, `status = 'new'`, and initializes `opt_in_marketing = false` (or `true` if marketing consent was checked).
  4. Records immutable submission-time consent details in `public.consent_logs`.
  5. The inquiry becomes immediately visible on the staff dashboard shared inbox upon page load or refresh.
  6. Returns an HTTP 201 response with tracking reference and neutral acknowledgment message.
- **Authorization Requirements:**
  - *Create:* Public unauthenticated (protected by IP/phone rate limiting).
  - *Read/Update:* Authenticated staff with role `owner` or `sales_consultant`.
- **Failure Scenarios:**
  - Invalid mobile format $\rightarrow$ `422 Unprocessable Entity` with field-specific error.
  - Missing consent checkbox $\rightarrow$ `400 Bad Request` citing contact consent requirement.
  - Exceeded rate limit (>3 requests per IP/phone per 15 min) $\rightarrow$ `429 Too Many Requests`.
- **Acceptance Criteria:**
  - Record persisted in canonical `public.leads` table with correct `lead_type`, initial status `'new'`, and timestamps.
  - Tracking reference is globally unique and contains no customer personal information.
  - Lead visible on Sales Consultant dashboard upon page load or refresh.
- **Confirmed Facts vs. Assumptions & Open Questions:**
  - *Confirmed:* Model catalog and categories are defined in [`utils/bikeData.ts`](../../utils/bikeData.ts).
  - *Assumption:* Indian 10-digit mobile number is the primary contact identifier.
  - *Open Question:* Does the showroom support trade-in/exchange inquiries within this purchase form?

---

### Requirement 2: Test-Ride Requests

- **Actor & Use Case:** Prospective rider (Guest/Public) scheduling a showroom test ride for a specific motorcycle model.
- **Provisional Operational Notice:**
  > [!NOTE]
  > Dedicated test-ride fleet availability, allowed models, and operating hours are provisional defaults. Public confirmation notices must clearly state that test rides are *subject to physical showroom unit availability and dealer confirmation*, avoiding unverified promises to customers.
- **Required Input & Validation:**
  - `model_slug`: String, must match an eligible model from [`utils/bikeData.ts`](../../utils/bikeData.ts).
  - `customer_name`: String, 2 to 100 characters.
  - `customer_phone`: String, 10-digit Indian mobile format (`^[6-9]\d{9}$`).
  - `requested_date`: ISO Date (`YYYY-MM-DD`), must be a future date within a provisional booking window (e.g., $\ge \text{today} + 1 \text{ day}$ and $\le \text{today} + 14 \text{ days}$).
  - `requested_slot`: Enum (`morning`, `afternoon`, `evening`), matching provisional showroom hours.
  - `has_valid_license`: Boolean, mandatory `true` certifying possession of a valid original Two-Wheeler with Gear (MCWG) Indian Driving License.
  - `consent_confirmed`: Boolean, mandatory `true`.
- **Expected Behavior:**
  1. Validates test-ride unit availability for the chosen model on the selected date/slot.
  2. Generates a collision-resistant public reference: `TR-YYMM-XXXXXX` (uniqueness enforced by database constraint on `public.leads.reference_no`).
  3. Inserts record into canonical `public.leads` with `lead_type = 'test_ride'`, `status = 'requested'`.
  4. Attempts allocation in `public.test_ride_bookings` against an active physical unit in `public.test_ride_units`.
  5. Concurrency protection is enforced strictly by a database-level conditional unique constraint on `(unit_id, booking_date, slot_window)`. If a conflict occurs, the booking operation either selects the next available unit for that model or returns `409 Conflict` without blocking or misreporting availability for unrelated dates or slots.
  6. Unit deactivation (marking a demo bike inactive) prevents new bookings from selecting that unit without corrupting historical records. Cancellation updates status to free the unique constraint slot.
  7. Sends provisional acknowledgment message reminding the customer: *"Please carry your original Driving License and helmet. Test rides are subject to showroom verification."*
- **Authorization Requirements:**
  - *Create:* Public unauthenticated.
  - *Read/Update/Reschedule/Cancel:* Authenticated `owner` or `sales_consultant`.
- **Failure Scenarios:**
  - Requested date is in the past $\rightarrow$ `422 Unprocessable Entity`.
  - All test-ride units for that model are genuinely booked for that slot $\rightarrow$ `409 Conflict` with next available slot suggestions.
  - Missing license declaration $\rightarrow$ `400 Bad Request`.
- **Acceptance Criteria:**
  - Database enforces that a single physical demo unit cannot be double-booked for the same date and slot window.
  - Sales staff can update status: `'requested' \rightarrow 'confirmed' \rightarrow 'completed' \rightarrow 'no_show'`.
- **Confirmed Facts vs. Assumptions & Open Questions:**
  - *Confirmed:* Public modal exists at [`components/ui/Modal.tsx#L67-L123`](../../components/ui/Modal.tsx#L67-L123).
  - *Provisional Assumption:* Test-ride window of 14 days and default morning/afternoon/evening slots.
  - *Open Question:* What exact bike models have dedicated, registered demo units available at this showroom? Is test-ride indemnity signed on paper or digitally?

---

### Requirement 3: Bike Servicing and Repair Requests

- **Actor & Use Case:** Two-wheeler owner (Guest or Registered Customer) requesting workshop maintenance or repair.
- **Provisional Operational Notice:**
  > [!NOTE]
  > Workshop session windows, daily bay capacities, advance notice cutoffs, and doorstep pickup services are provisional defaults pending showroom owner confirmation. Customer confirmations must indicate that booking requests are *provisional appointment requests subject to workshop confirmation*.
- **Required Input & Validation:**
  - `bike_model`: String, selected from verified Yamaha model list.
  - `registration_number`: String, optional on initial inquiry, validated against Indian vehicle registration format (`^[A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{4}$`) if provided.
  - `service_type`: Enum (`periodic_general`, `free_service_coupon`, `brake_drivetrain`, `electrical_diagnostics`, `mechanical_inspection`).
  - `preferred_date`: ISO Date, provisional working days (Monday–Saturday).
  - `preferred_session`: Enum (`morning_09_1130`, `noon_1130_1400`, `afternoon_1430_1700`, `evening_1700_1900`) matching [`components/services/ServiceSlotChecker.tsx#L192-L205`](../../components/services/ServiceSlotChecker.tsx#L192-L205).
  - `customer_name`: String, 2 to 100 characters.
  - `customer_phone`: String, 10-digit Indian mobile format (`^[6-9]\d{9}$`).
  - `doorstep_pickup`: Boolean (provisional feature). If `true`, `pickup_address` (string, 10–250 chars) is collected.
  - `reported_defects`: Optional string, max 1000 characters.
- **Expected Behavior:**
  1. Checks provisional workshop session capacity. Capacity and double-booking rules are enforced atomically at the database level.
  2. Generates a collision-resistant service reference: `SRV-YYMM-XXXXXX` (enforced as unique by database constraint on `public.leads.reference_no`).
  3. Inserts booking record into `public.service_appointments` with `status = 'requested'`, referencing the canonical lead in `public.leads` (`lead_type = 'service_booking'`).
  4. Dispatches confirmation notice with appointment token and provisional arrival instructions.
  5. **Idempotent Job Card Conversion:** Service Advisor can convert a confirmed appointment into an active `public.service_job_cards`. The schema enforces at most one job card per service appointment where `appointment_id` is present (`UNIQUE (appointment_id)` WHERE `appointment_id IS NOT NULL`). If a conversion request is repeated, the operation idempotently returns the existing job card rather than creating a duplicate. Walk-in job cards remain supported (`appointment_id` is nullable).
  6. Detailed financial billing breakdowns and formal tax invoicing remain provisional/deferred until the showroom owner clarifies whether legal tax invoicing is handled in Yamaha Y-DMS / Tally.
- **Authorization Requirements:**
  - *Create:* Public unauthenticated.
  - *Manage/Convert to Job Card/Update Stage:* Authenticated `owner` or `service_advisor`.
- **Failure Scenarios:**
  - Selected session reaches maximum provisional bay capacity $\rightarrow$ `409 Conflict`.
  - Workshop holiday selected $\rightarrow$ `422 Unprocessable Entity`.
- **Acceptance Criteria:**
  - Duplicate job card creation from a single appointment is strictly blocked by database constraints.
  - Service Advisor can transition active job cards across standard operational stages: `'Received' \rightarrow 'Inspection' \rightarrow 'Work In Progress' \rightarrow 'Washing & Detailing' \rightarrow 'Ready for Pickup' \rightarrow 'Delivered'`.
- **Confirmed Facts vs. Assumptions & Open Questions:**
  - *Confirmed:* Service sessions are modeled in [`components/services/ServiceSlotChecker.tsx`](../../components/services/ServiceSlotChecker.tsx).
  - *Provisional Assumption:* Workshop operates 4 sessions per day with a nominal capacity of 4 bikes per session across 2 working bays.
  - *Open Question:* What is the actual physical bay count and mechanic headcount? Is doorstep pickup operationally supported, or should it be deferred? Does the showroom use Yamaha Y-DMS for legal tax invoicing?

---

### Requirement 4: Spare-Parts Enquiries

- **Actor & Use Case:** Retail rider or local mechanic inquiring about genuine Yamaha spare parts pricing, SKU availability, or placing counter orders.
- **Required Input & Validation:**
  - `part_number_or_sku`: Optional string, max 40 characters (e.g., `2FB-E2111-00`).
  - `part_name`: String, 2 to 100 characters.
  - `compatible_model`: String, Yamaha motorcycle model and manufacturing year.
  - `customer_name`: String, 2 to 100 characters.
  - `customer_phone`: String, 10-digit Indian mobile format (`^[6-9]\d{9}$`).
  - `quantity`: Integer, min 1, max 10. Default: 1.
  - `consent_confirmed`: Boolean, mandatory `true`.
- **Expected Behavior:**
  1. Generates a collision-resistant tracking reference: `SP-YYMM-XXXXXX` (uniqueness enforced by database constraint on `public.leads.reference_no`).
  2. Inserts record into canonical `public.leads` with `lead_type = 'spare_parts'`, `status = 'new'`.
  3. Inquiry is visible to the Service Advisor and Owner on the shared inbox dashboard.
  4. Staff inspects physical stock or central depot lead time and updates the lead with confirmed price and availability status (`in_stock`, `ordered_from_depot`, `discontinued`). Real-time numerical stock quantities on the website are deferred for MVP to avoid unverified inventory claims.
  5. Customer notified with counter-pickup quote instructions.
- **Authorization Requirements:**
  - *Create:* Public unauthenticated.
  - *Manage & Update Inventory:* Authenticated `owner` or `service_advisor`.
- **Failure Scenarios:**
  - Incomplete contact information $\rightarrow$ `422 Unprocessable Entity`.
  - Rate limit triggered $\rightarrow$ `429 Too Many Requests`.
- **Acceptance Criteria:**
  - Parts inquiries are stored within canonical `public.leads` entity.
  - Online parts e-commerce checkout is excluded; inquiry is non-transactional and counter-pickup only.
- **Confirmed Facts vs. Assumptions & Open Questions:**
  - *Confirmed:* Illustrative catalog exists at [`components/services/SparePartsCatalog.tsx`](../../components/services/SparePartsCatalog.tsx).
  - *Confirmed:* Counter sales only; online payments deferred.
  - *Open Question:* Does the dealership maintain a live digital parts inventory, or is all counter fulfillment verified manually?

---

### Requirement 5: Finance Enquiries Only (Calculations & Processing Deferred)

- **Actor & Use Case:** Prospective buyer requesting information on vehicle financing schemes, indicative tenures, and retail lender tie-ups.
- **Explicit Scope Boundary:**
  > [!IMPORTANT]
  > Real-time credit scoring, CIBIL/Experian bureau checks, KYC document uploads (Aadhaar/PAN), loan underwriting, and online EMI approvals are **strictly deferred**. All retail lending decisions are executed offline by authorized financial representatives at the physical dealership facility.
- **Required Input & Validation:**
  - `model_slug`: String, valid model from [`utils/bikeData.ts`](../../utils/bikeData.ts).
  - `customer_name`: String, 2 to 100 characters.
  - `customer_phone`: String, 10-digit Indian mobile format (`^[6-9]\d{9}$`).
  - `employment_type`: Enum (`Salaried`, `Self-Employed`, `Professional`, `Student`) matching [`sections/FinanceCalculator.tsx#L116-L119`](../../sections/FinanceCalculator.tsx#L116-L119).
  - `preferred_tenure`: Enum (`12 Months`, `24 Months`, `36 Months`, `48 Months`, `60 Months`) matching [`sections/FinanceCalculator.tsx#L130-L134`](../../sections/FinanceCalculator.tsx#L130-L134).
  - `down_payment_preference`: Enum (`Minimum (15% - 20%)`, `Moderate (25% - 35%)`, `High (40% - 50%)`, `Discuss at Showroom`) matching [`sections/FinanceCalculator.tsx#L146-L149`](../../sections/FinanceCalculator.tsx#L146-L149).
  - `notes`: Optional string, max 500 characters.
  - `consent_confirmed`: Boolean, mandatory `true`.
- **Expected Behavior:**
  1. Generates a collision-resistant tracking reference: `FIN-YYMM-XXXXXX` (uniqueness enforced by database constraint on `public.leads.reference_no`).
  2. Inserts record into canonical `public.leads` with `lead_type = 'finance'`, `status = 'new'`.
  3. Visible to Sales Consultant on shared dashboard inbox.
  4. Returns explicit public acknowledgment: *"Financing consultation request received. Indicative loan schemes and document requirements will be communicated by our showroom finance desk. Loan approval remains subject to financier verification."*
- **Authorization Requirements:**
  - *Create:* Public unauthenticated.
  - *Read/Update:* Authenticated `owner` or `sales_consultant`.
- **Failure Scenarios:**
  - Missing mandatory fields $\rightarrow$ `422 Unprocessable Entity`.
  - Rate limit triggered $\rightarrow$ `429 Too Many Requests`.
- **Acceptance Criteria:**
  - Captures customer financing preferences without requesting or storing confidential financial PII (no bank account numbers, no salary slips, no PAN/Aadhaar).
  - Sales staff can triage leads according to down-payment preference.
- **Confirmed Facts vs. Assumptions & Open Questions:**
  - *Confirmed:* Form fields modeled in [`sections/FinanceCalculator.tsx`](../../sections/FinanceCalculator.tsx).
  - *Assumption:* Retail financing involves tie-up banks operating at the dealership.
  - *Open Question:* Does the dealership have exclusive tie-up financiers offering specific promotional interest rates?

---

### Requirement 6: Staff & Owner Authentication and Role Permissions

- **Actor & Use Case:** Showroom Owner and 3–5 authorized dealership employees accessing internal dashboards to manage leads, service jobs, parts, and billing.
- **Authoritative Source of Authorization Truth:**
  - The table `public.user_profiles` is the **single authoritative source of truth** for staff identity, assigned role (`role`), and operational status (`is_active`).
  - Modifying roles or active status from client-side `user_metadata` or profile updates is strictly prevented by SQL grants and RLS policies. Only the `owner` can alter user roles or deactivation states.
  - Privileged server actions and database RLS policies must verify current role and active status against `public.user_profiles` (via a fast security-definer helper with `SET search_path = public`) rather than relying exclusively on potentially stale JWT claims.
- **Demotion and Deactivation Behavior:**
  - When a staff member is deactivated (`is_active = false`) or demoted, database-level RLS policies immediately block access to protected rows.
  - Note: In Supabase GoTrue, existing browser JWTs may remain valid until their expiration (typically 1 hour) unless explicit administrative session termination (`auth.admin.signOut()`) is executed. Immediate session invalidation must not be assumed without this explicit administrative call.
- **Proposed MVP Role Model & Least Privilege:**

| Proposed MVP Role | Identifier | Target Team Member | Permitted Access | Strictly Denied Access |
|---|---|---|---|---|
| **Franchise Owner / GM** | `owner` | Dealership Owner | Full CRUD on all tables (`leads`, `appointments`, `job_cards`, `spare_parts_catalog`, `user_profiles`, `audit_logs`). | Cannot delete immutable audit logs. |
| **Sales Consultant** | `sales_consultant` | Sales Staff (1–2 members) | Read & Update on canonical `leads` (`bike_purchase`, `test_ride`, `finance`). Read-only on `spare_parts_catalog`. | Denied access to dealership `financials`, workshop `job_cards`, staff admin, and changing own role. |
| **Service Advisor** | `service_advisor` | Service Staff (1–2 members) | Full CRUD on `service_appointments`, `service_job_cards`, and parts allocation. Read-only on catalog. | Denied access to vehicle sales `leads`, dealership `financials`, staff admin, and changing own role. |

- **Authentication Specifications:**
  - Supabase Auth (email/password with minimum 12-character mixed-complexity passwords).
  - Multi-Factor Authentication (MFA / TOTP) recommended for `owner`.
  - Staff invitations managed strictly by the `owner` via Supabase Admin API. Public self-registration is disabled.
  - Idle sessions expire automatically after 8 hours.
- **Failure Scenarios:**
  - Invalid credentials $\rightarrow$ `401 Unauthorized` (locked after 5 consecutive failures for 15 minutes).
  - Unauthorized resource access or deactivated user attempt $\rightarrow$ Blocked by database-level RLS policies (`403 Forbidden`).
- **Acceptance Criteria:**
  - Strict least privilege: Sales staff cannot view workshop job cards; Service advisors cannot view sales leads; neither can view dealership profit margins.
  - Staff cannot self-elevate permissions or reactivate their own accounts.
- **Confirmed Facts vs. Assumptions & Open Questions:**
  - *Confirmed:* Staff containment redirect currently exists in [`app/login/page.tsx`](../../app/login/page.tsx).
  - *Provisional Proposal:* 3-role MVP model for 3–5 staff members.
  - *Open Question:* Will staff use dedicated dealership domain emails (e.g., `sales@dealer.com`) or verified personal accounts?

---

### Requirement 7: Lead Assignment, Follow-Up Tracking, Notes & Activity History

- **Actor & Use Case:** Owner and Sales/Service staff tracking customer interactions, logging call records, scheduling follow-ups, and managing lead statuses.
- **Required Input & Validation:**
  - `lead_id`: UUID, existing record in canonical `public.leads`.
  - `new_status`: Enum (`new`, `assigned`, `contacted`, `visit_scheduled`, `quoted`, `converted`, `lost`, `cancelled`).
  - `assigned_to`: UUID, valid user in `public.user_profiles` with compatible staff role.
  - `activity_type`: Enum (`phone_call`, `whatsapp_message`, `showroom_visit`, `quotation_shared`, `status_change`, `internal_note`, `redaction`).
  - `activity_note`: String, 2 to 1000 characters, sanitized.
  - `next_followup_at`: Optional future timestamp (ISO 8601).
  - `loss_reason`: Mandatory string if `new_status = 'lost'` (`price_too_high`, `bought_competitor`, `finance_declined`, `unresponsive`, `distance_too_far`).
- **Expected Behavior:**
  1. Updating lead status or adding a note appends an immutable entry to `public.lead_activity_log`.
  2. Automatically updates `updated_at`, `last_contacted_at`, and `next_followup_at` on the parent `public.leads` record.
  3. Dashboard displays an audit timeline of all historical interactions for that lead.
  4. Operational response times (e.g., initial contact within 2 hours) serve as internal targets, not guaranteed technical SLAs.
- **Authorization Requirements:**
  - `owner`: Unrestricted assignment and logging across all leads.
  - `sales_consultant`: Can update and log notes on assigned vehicle, test ride, and finance leads.
  - `service_advisor`: Can update and log notes on service bookings and job cards.
- **Failure Scenarios:**
  - Setting status to `'lost'` without `loss_reason` $\rightarrow$ `422 Unprocessable Entity`.
  - Modifying or deleting existing historical log entries $\rightarrow$ `403 Forbidden` (log is strictly append-only).
- **Acceptance Criteria:**
  - Every note, call attempt, and status change records the staff author's ID and timestamp.
  - Overdue follow-up reminders (`next_followup_at < now()`) flagged on the staff dashboard.
- **Confirmed Facts vs. Assumptions & Open Questions:**
  - *Confirmed:* Basic status updating exists in prototype at [`context/AppContext.tsx#L105-L107`](../../context/AppContext.tsx#L105-L107).
  - *Provisional Target:* Initial contact within 2 business hours during showroom operational days.
  - *Open Question:* Should unassigned leads distribute via round-robin, or be manually triaged by the Owner?

---

### Requirement 8: Appointment Booking, Rescheduling, Cancellation & Capacity Rules

- **Actor & Use Case:** Customers and staff managing test-ride slots and workshop service appointments without overbooking.
- **Required Input & Validation:**
  - `appointment_id`: UUID or alphanumeric booking reference.
  - `action`: Enum (`reschedule`, `cancel`).
  - `reschedule_date`: ISO Date, must satisfy provisional advance notice rules.
  - `reschedule_slot`: Valid slot with verified open capacity.
  - `cancellation_reason`: Enum (`schedule_conflict`, `vehicle_unavailable`, `serviced_elsewhere`, `other`).
- **Provisional Operational Defaults:**
  - *Test-Ride Capacity:* Maximum 1 customer per motorcycle model per hour. Overlapping test-ride slots for the same model prohibited.
  - *Workshop Bay Capacity:* Provisional default of maximum 4 vehicles per session across 2 working bays.
  - *Booking Cutoff:* Online bookings provisionally close 2 hours prior to session start time.
- **Expected Behavior:**
  1. Rescheduling executes inside an atomic database transaction: updates slot capacity and frees the vacated slot.
  2. Cancellation updates status to `'cancelled'` and restores slot availability.
  3. Triggers automated confirmation notice to the customer.
  4. Capacity limits and double-booking protection are enforced atomically at the database level.
- **Authorization Requirements:**
  - *Customer:* Can reschedule or cancel own appointment using matching phone number + verified reference token.
  - *Staff:* `owner`, `service_advisor`, `sales_consultant` can override and adjust schedules.
- **Failure Scenarios:**
  - Rescheduling to a slot that has reached maximum capacity $\rightarrow$ `409 Conflict`.
  - Cancelling an appointment that is already marked `'in_progress'` or completed $\rightarrow$ `400 Bad Request`.
- **Acceptance Criteria:**
  - Double-booking protection enforced atomically at the database level.
  - Real-time slot availability reflected on the public booking interface.
- **Confirmed Facts vs. Assumptions & Open Questions:**
  - *Confirmed:* Session structure defined in [`components/services/ServiceSlotChecker.tsx`](../../components/services/ServiceSlotChecker.tsx).
  - *Provisional Assumption:* Workshop operates 4 sessions per day with 4 bikes per session capacity.
  - *Open Question:* What is the exact physical bay count and dedicated test-ride fleet count at this dealership?

---

### Requirement 9: Customer Contact Preferences, Consent Withdrawal, Data Redaction & Retention

- **Actor & Use Case:** Customers exercising privacy rights, and dealership data retention enforcement.
- **Legal Context & Qualification:**
  > [!NOTE]
  > The provisions below are designed to align technically with data privacy best practices and general principles of India's Digital Personal Data Protection (DPDP) Act 2023 (purpose limitation, consent logging, data minimization, and right to correction/erasure). They do not constitute formal legal advice or a certified compliance guarantee; final policies remain subject to review by the showroom owner's legal counsel.
- **Consent vs. Operational Marketing Preferences:**
  - `public.consent_logs` immutably captures the timestamped submission-time audit history of consent declarations and privacy disclaimer versions.
  - `public.leads.opt_in_marketing` stores the **current operational preference flag**. When a customer opts out, `opt_in_marketing = false` is updated on the lead record to immediately exclude them from promotional campaigns.
- **Proposed Staff-Assisted Privacy Request Workflow (MVP):**
  - Customer contacts the showroom via verified phone, email, or counter visit requesting data erasure.
  - The Owner verifies customer identity and executes an administrative redaction.
  - *Redaction Scope & Activity Log Trade-Off:*
    - In `public.leads`: `customer_name` and `customer_phone` are overwritten with `'[REDACTED]'`, `customer_notes` cleared to `NULL`, and `is_redacted = true`. The phone hash (`customer_phone_hash`) is retained to prevent duplicate lead resurrection.
    - In `public.lead_activity_log`: Historical log records are scrubbed of exact customer name and phone matches, and marked `is_redacted = true`. An administrative audit entry documents who performed the redaction. Automated regex/matching cannot guarantee 100% removal of contextual PII written in unstructured free-text prose; staff must be trained not to record sensitive personal data in operational notes.
  - Completed service job cards and official billing records are retained in accordance with applicable tax and commercial record practices (provisional 6-year retention proposal subject to legal/tax counsel verification).
- **Data Retention Duration (Unresolved Business Choice):**
  - The exact retention duration for unconverted leads (e.g., 180 days vs 365 days) remains an **unresolved business decision** pending showroom owner review of annual festival buying cycles.
- **Authorization Requirements:**
  - Administrative redaction executable strictly by `owner`.
- **Failure Scenarios:**
  - Attempting erasure of an active service job card before bike delivery $\rightarrow$ `400 Bad Request` (operational hold).
- **Acceptance Criteria:**
  - Redacted records contain no identifiable phone numbers, names, or addresses.
  - Consent records preserved immutably for compliance auditing.
- **Confirmed Facts vs. Assumptions & Open Questions:**
  - *Confirmed:* General privacy principles of purpose limitation and consent logging.
  - *Provisional Proposal:* Staff-assisted privacy workflow for MVP (replacing complex OTP self-service portal).
  - *Open Question:* What is the dealership's desired retention policy for unconverted leads? Does the showroom have an approved privacy policy URL?

---

### Requirement 10: Staff and Owner Notifications

- **Actor & Use Case:** Alerting dealership staff and the Owner to new customer inquiries, urgent cancellations, delayed jobs, and daily summaries.
- **Notification Strategy (Proposed MVP Approach):**
  - **Primary MVP Channel:** Shared lead and appointment inbox on staff dashboards. Staff work from an inbox sorted by `created_at DESC` and filtered by `status = 'new'`. A dedicated database notification table or complex WebSocket/Redis broker is deferred for MVP to keep maintenance proportionate for a 3–5 person showroom.
  - **External SMS/WhatsApp Alerts (When Configured):** Dispatched asynchronously via background tasks. Delivery targets are internal operational targets, not guaranteed technical SLAs.
- **Graceful Failure & Resilience Behavior:**
  - If external SMS/WhatsApp gateways fail, are unconfigured, or reject templates:
    1. The customer's inquiry record is **already safely committed** in `public.leads` inside the primary database transaction.
    2. The inquiry remains fully visible in the staff in-app dashboard queue upon normal load or refresh.
    3. External notification provider outages **never cause a public customer inquiry to fail or drop**.
- **Authorization Requirements:**
  - Staff can view leads matching their permitted role scope; Owner can view all leads.
- **Acceptance Criteria:**
  - Inquiries are never lost due to external notification gateway failures.
- **Confirmed Facts vs. Assumptions & Open Questions:**
  - *Confirmed:* TRAI DLT regulations govern commercial SMS/WhatsApp in India.
  - *Provisional Proposal:* Shared inbox dashboard for MVP; external SMS/WhatsApp as an asynchronous enhancement.
  - *Open Question:* What SMS/WhatsApp API gateway provider will the dealership register with?

---

### Requirement 11: Future Payment Integration (Explicitly Deferred)

- **Status & Scope Boundary:**
  > [!CAUTION]
  > **STRICTLY EXCLUDED FROM INITIAL BACKEND IMPLEMENTATION.**
  > No payment gateways (Razorpay, Cashfree, PayU, Stripe), merchant keys, or banking webhook endpoints will be configured in this phase.
- **Current Operational Reality:**
  - All financial transactions—including vehicle booking advances, service job settlements, and spare parts purchases—remain **strictly offline counter transactions** conducted physically at the dealership showroom.
  - Current digital invoices ([`app/dashboard/user/UserDashboardView.tsx#L342-L372`](../../app/dashboard/user/UserDashboardView.tsx#L342-L372)) serve as printable offline estimates and payment receipts only.
- **Future Architecture Provision (When Authorized):**
  - Schema design will maintain nullable metadata fields: `payment_mode` (`cash`, `upi_qr_counter`, `pos_card`, `bank_neft`), `payment_status` (`unpaid`, `paid_at_counter`), and `offline_receipt_no`.
  - When online payments are approved in a subsequent milestone, a dedicated payment gateway webhook architecture will verify cryptographic signatures before mutating transaction states.
- **Acceptance Criteria:**
  - Initial backend code and dependencies contain zero payment gateway SDKs or unverified payment APIs.

---

### Requirement 12: AI Capabilities (Explicitly Separated from Essential Backend)

- **Status & Scope Boundary:**
  > [!NOTE]
  > **OPTIONAL FUTURE EXTENSION — STRICTLY DECOUPLED FROM CORE BACKEND.**
  > The core showroom database, lead pipeline, staff RBAC, and service tracking must operate with 100% functionality and zero dependency on AI or Large Language Model (LLM) services.
- **Core Reliability Rationale:**
  - Dealership operations (capturing sales leads, managing service bays, issuing job cards) cannot be vulnerable to third-party AI downtime, rate limits, latency, or model hallucinations.
  - All validation and business logic are implemented via deterministic TypeScript/Zod schemas and PostgreSQL relational constraints.
- **Potential Future Decoupled Enhancements (Post-Launch Evaluation Only):**
  - *Decoupled FAQ Chatbot:* An optional conversational widget answering static vehicle catalog questions after showroom hours. Must run in an isolated edge sandbox with read-only access to published motorcycle specs.
  - *Lead Urgency Classifier:* An optional asynchronous background task to suggest lead priority based on customer notes. Must never gate or block immediate lead persistence.
- **Acceptance Criteria:**
  - The system is fully operational and production-ready without any external AI API keys or model connections.

---

## 3. High-Level PostgreSQL Relational Entity Schema Design

The revised data model encompasses 7 core relational entities using `public.leads` as the canonical lead capture entity:

```
public.user_profiles           (Staff identities, proposed MVP roles: owner, sales_consultant, service_advisor)
public.leads                   (Canonical customer leads: bike_purchase, test_ride, finance, spare_parts, service_booking)
public.lead_activity_log       (Immutable history: notes, status changes, staff assignments)
public.test_ride_units         (Physical showroom demo fleet)
public.test_ride_bookings      (Unit slot allocations with atomic uniqueness constraints)
public.service_appointments    (Workshop booking slots, date/time sessions, doorstep pickup flag)
public.service_job_cards       (Active service work orders, operational repair stages)
public.spare_parts_catalog     (Parts reference catalog with categorical stock status)
public.consent_logs            (Immutable privacy compliance records, IP hash, consent text version)
```

---

## 4. Unresolved Decisions & Open Questions for Showroom Management

Before proceeding to schema definition, the following operational questions remain open pending showroom owner confirmation:

1. **Test-Ride Demo Fleet Availability:** Which exact motorcycle and scooter models have dedicated, registered demo units available for customer test rides?
2. **Physical Workshop Bay Count:** How many physical service bays and mechanics are operational, and what is the maximum number of vehicles accepted per session?
3. **Advance Notice for Service Bookings:** Are same-day online service bookings permitted, or is a 24-hour advance cutoff required?
4. **Doorstep Vehicle Pickup Service:** Does the dealership intend to offer doorstep pickup immediately, or should this provisional feature be deferred?
5. **Lead Assignment Protocol:** Should new sales leads automatically distribute to Sales Consultants via round-robin, or be manually triaged by the Owner/Manager?
6. **Customer Data Retention Window:** What is the desired retention duration for unconverted leads (e.g., 180 days vs 365 days) to accommodate two-wheeler festival sales cycles?
7. **Telecom DLT SMS / WhatsApp Registration:** Does the dealership possess an active commercial Entity Registration on an Indian Telecom DLT portal for transactional SMS/WhatsApp template approval?
8. **Statutory Dealership Credentials & Invoicing Ownership:** What is the registered corporate entity name, 15-digit GSTIN, and physical address? Will official tax invoices be issued via Yamaha Y-DMS / Tally, or is this web portal expected to generate legal tax invoices?

---

*End of Specification — Prepared by Laptop B (Backend Architecture Engineer)*
