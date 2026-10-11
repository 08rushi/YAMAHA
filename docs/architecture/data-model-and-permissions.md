# Proposed Data Model & Permissions Specification
**Document:** `docs/architecture/data-model-and-permissions.md`  
**Governing Documents:** [`PROJECT_CONTEXT.md`](../../PROJECT_CONTEXT.md), [`AGENTS.md`](../../AGENTS.md), [`docs/architecture/backend-requirements.md`](backend-requirements.md)  
**Author:** Laptop B (Senior Database Architect)  
**Status:** Architecture Proposal & Specification (Post-Review Revision 2)  
**Date:** October 2026  

---

## 1. Executive Summary & Design Principles

This document defines the conceptual PostgreSQL schema, entity lifecycles, concurrency controls, and Row Level Security (RLS) architecture for the Yamaha Motorcycle Showroom & Service web portal.

### Core Architecture Principles
1. **Minimal & Proportionate for a Small Showroom:** Designed specifically for a single dealership facility staffed by 1 Owner/General Manager and 3–5 operational employees. The core schema is consolidated into **exactly 9 relational entities** (plus 1 singleton operational configuration entity, `public.workshop_settings`), eliminating speculative messaging tables and premature accounting subsystems for the MVP.
2. **Canonical Ingestion with Distinct Operational Lifecycles:** All public customer demand begins in a single canonical entity (`public.leads`). When an inquiry matures into physical operational execution (a test ride or workshop repair), it transitions into specialized lifecycle entities rather than overloading the lead table with contradictory statuses.
3. **Single Authoritative Customer Lookup:** The canonical `public.leads.reference_no` acts as the single primary customer-facing reference token across all inquiry and booking types, preventing customer confusion from multiple competing reference numbers.
4. **Strict Concurrency Protection:** Atomic slot and bay reservations enforced via database constraints and transaction boundaries. Naive `COUNT(*)` checks and static inventory row-locking anti-patterns are strictly prohibited.
5. **Authoritative Staff Role Enforcement:** The database table `public.user_profiles` is the single source of truth for authorization. Role checks do not rely exclusively on potentially stale JWT claims for privileged operations.
6. **No Speculative Implementations:** Online payment gateways, real-time banking loan underwriting, live parts inventory counts, and mandatory AI dependencies remain strictly excluded.

---

## 2. Proposed Data Model & Entity Specifications

```mermaid
erDiagram
    user_profiles ||--o{ leads : "assigned_to"
    user_profiles ||--o{ lead_activity_log : "recorded_by"
    leads ||--o{ lead_activity_log : "tracks"
    leads ||--o| test_ride_bookings : "provisional_booking"
    leads ||--o| service_appointments : "service_request"
    test_ride_units ||--o{ test_ride_bookings : "allocates"
    service_appointments ||--o| service_job_cards : "converts_to"
    spare_parts_catalog ||--o{ leads : "references_sku"
    leads ||--o{ consent_logs : "records_consent"
```

---

### 2.1 Staff & Identity Domain

#### Table: `public.user_profiles`
- **Purpose:** Single authoritative source of truth for showroom staff identity, assigned operational role, and activation status. Maps 1:1 to Supabase `auth.users`.
- **Columns & Conceptual Types:**
  - `id`: `UUID` (Primary Key, Foreign Key $\rightarrow$ `auth.users(id) ON DELETE CASCADE`).
  - `email`: `TEXT` (NOT NULL, UNIQUE, normalized lowercase).
  - `full_name`: `TEXT` (NOT NULL).
  - `phone`: `TEXT` (NULLABLE, 10-digit Indian format).
  - `role`: `TEXT` (NOT NULL, `CHECK (role IN ('owner', 'sales_consultant', 'service_advisor'))`).
  - `is_active`: `BOOLEAN` (NOT NULL, DEFAULT `true`).
  - `created_at`: `TIMESTAMPTZ` (NOT NULL, DEFAULT `now()`).
  - `updated_at`: `TIMESTAMPTZ` (NOT NULL, DEFAULT `now()`).
- **Uniqueness Rules & Indexes:**
  - `PRIMARY KEY (id)`
  - `UNIQUE (email)`
  - `CREATE INDEX idx_user_profiles_role ON public.user_profiles(role) WHERE is_active = true;`
- **Security Constraints:**
  - Modifying `role` or `is_active` is strictly restricted to the `owner` role via RLS and SQL permissions. Non-owner staff are prohibited from modifying their own role or activation state.
- **Justification:** Supabase `auth.users` contains sensitive authentication credentials managed by GoTrue. A public-schema profile table allows relational joins for lead assignment, audit logging, and RLS role evaluation without exposing authentication internals.

---

### 2.2 Canonical Lead & Enquiry Pipeline

#### Table: `public.leads`
- **Purpose:** The canonical entry point and tracking table for all public inquiries (vehicle purchase inquiries, test-ride requests, finance consultations, spare-parts quotes, and general contacts). Holds the authoritative customer-facing reference token.
- **Columns & Conceptual Types:**
  - `id`: `UUID` (Primary Key, DEFAULT `gen_random_uuid()`).
  - `reference_no`: `TEXT` (NOT NULL, UNIQUE) — Single authoritative collision-resistant public tracking token across all inquiry workflows (`ENQ-`, `TR-`, `SRV-`, `SP-`, `FIN-`).
  - `lead_type`: `TEXT` (NOT NULL, `CHECK (lead_type IN ('bike_purchase', 'test_ride', 'finance', 'spare_parts', 'service_booking', 'general'))`).
  - `status`: `TEXT` (NOT NULL, DEFAULT `'new'`, `CHECK (status IN ('new', 'assigned', 'contacted', 'scheduled', 'quoted', 'converted', 'lost', 'cancelled'))`).
  - `customer_name`: `TEXT` (NOT NULL, sanitized).
  - `customer_phone`: `TEXT` (NOT NULL, 10-digit Indian mobile format `^[6-9]\d{9}$`).
  - `customer_phone_hash`: `TEXT` (NOT NULL) — Salted SHA-256 hash for privacy-safe deduplication and search after redaction.
  - `preferred_contact_channel`: `TEXT` (NOT NULL, DEFAULT `'phone'`, `CHECK (preferred_contact_channel IN ('phone', 'whatsapp', 'sms'))`).
  - `opt_in_marketing`: `BOOLEAN` (NOT NULL, DEFAULT `false`) — **Current operational preference flag**. Updated immediately when a customer opts out of promotional campaigns.
  - `model_slug`: `TEXT` (NULLABLE) — References catalog models (e.g., `yamaha-r15m`, `aerox-155`).
  - `variant_color`: `TEXT` (NULLABLE, max 100 chars).
  - `finance_employment_type`: `TEXT` (NULLABLE, `CHECK (finance_employment_type IN ('Salaried', 'Self-Employed', 'Professional', 'Student'))`).
  - `finance_preferred_tenure`: `TEXT` (NULLABLE, `CHECK (finance_preferred_tenure IN ('12 Months', '24 Months', '36 Months', '48 Months', '60 Months'))`).
  - `finance_down_payment`: `TEXT` (NULLABLE, max 50 chars).
  - `spare_part_sku`: `TEXT` (NULLABLE, max 50 chars).
  - `spare_part_quantity`: `INTEGER` (NULLABLE, DEFAULT 1).
  - `customer_notes`: `TEXT` (NULLABLE, max 1000 chars).
  - `assigned_to`: `UUID` (NULLABLE, Foreign Key $\rightarrow$ `public.user_profiles(id) ON DELETE SET NULL`).
  - `assigned_at`: `TIMESTAMPTZ` (NULLABLE).
  - `last_contacted_at`: `TIMESTAMPTZ` (NULLABLE).
  - `next_followup_at`: `TIMESTAMPTZ` (NULLABLE) — Scheduled follow-up deadline.
  - `loss_reason`: `TEXT` (NULLABLE, mandatory if `status = 'lost'`).
  - `is_redacted`: `BOOLEAN` (NOT NULL, DEFAULT `false`).
  - `created_at`: `TIMESTAMPTZ` (NOT NULL, DEFAULT `now()`).
  - `updated_at`: `TIMESTAMPTZ` (NOT NULL, DEFAULT `now()`).
- **Uniqueness Rules & Indexes:**
  - `PRIMARY KEY (id)`
  - `UNIQUE (reference_no)`
  - `CREATE INDEX idx_leads_type_status ON public.leads(lead_type, status);`
  - `CREATE INDEX idx_leads_assigned_to ON public.leads(assigned_to) WHERE status NOT IN ('converted', 'lost', 'cancelled');`
  - `CREATE INDEX idx_leads_created_at ON public.leads(created_at DESC);`
  - `CREATE INDEX idx_leads_phone_hash ON public.leads(customer_phone_hash);`
  - `CREATE INDEX idx_leads_followup ON public.leads(next_followup_at) WHERE next_followup_at IS NOT NULL;`
- **Justification:** Unifies public lead ingestion into a single entity to simplify triage, lead counting, and deduplication. Keeps finance inquiries strictly non-transactional (capturing only loan preferences without financial PII).

---

### 2.3 Lead Activity & Audit History

#### Table: `public.lead_activity_log`
- **Purpose:** Append-only operational audit trail tracking every staff interaction, status transition, call note, assignment change, and redaction event.
- **Columns & Conceptual Types:**
  - `id`: `BIGINT GENERATED ALWAYS AS IDENTITY` (Primary Key).
  - `lead_id`: `UUID` (NOT NULL, Foreign Key $\rightarrow$ `public.leads(id) ON DELETE CASCADE`).
  - `performed_by`: `UUID` (NOT NULL, Foreign Key $\rightarrow$ `public.user_profiles(id)`).
  - `activity_type`: `TEXT` (NOT NULL, `CHECK (activity_type IN ('status_change', 'assignment', 'phone_call', 'whatsapp_sent', 'showroom_visit', 'quotation_shared', 'internal_note', 'redaction'))`).
  - `old_status`: `TEXT` (NULLABLE).
  - `new_status`: `TEXT` (NULLABLE).
  - `note`: `TEXT` (NOT NULL, max 1000 chars).
  - `is_redacted`: `BOOLEAN` (NOT NULL, DEFAULT `false`) — Flag indicating whether historical notes have been sanitized of exact customer PII matches.
  - `created_at`: `TIMESTAMPTZ` (NOT NULL, DEFAULT `now()`).
- **Uniqueness Rules & Indexes:**
  - `PRIMARY KEY (id)`
  - `CREATE INDEX idx_lead_activity_lead_id ON public.lead_activity_log(lead_id, created_at DESC);`
- **Justification:** Preserves accountability and an immutable timeline. Storing activity in a dedicated log prevents staff from overwriting previous call notes or tampering with status histories.

---

### 2.4 Test-Ride Bookings & Demo Units

#### Table: `public.test_ride_units`
- **Purpose:** Physical test-ride fleet inventory registered at the showroom.
- **Columns & Conceptual Types:**
  - `id`: `UUID` (Primary Key, DEFAULT `gen_random_uuid()`).
  - `model_slug`: `TEXT` (NOT NULL, e.g., `yamaha-r15m`, `aerox-155`).
  - `registration_plate`: `TEXT` (NOT NULL, UNIQUE, e.g., commercial/dealer demo registration).
  - `color`: `TEXT` (NOT NULL).
  - `is_active`: `BOOLEAN` (NOT NULL, DEFAULT `true`).
  - `notes`: `TEXT` (NULLABLE).
- **Unit Deactivation Rule:** Deactivating a demo unit (`is_active = false`) prevents new bookings from selecting that unit without corrupting or deleting historical booking records.
- **Private Fleet Security:** Direct anonymous access to this table is completely revoked (`REVOKE ALL`). Public model listings use approved static catalog data ([`utils/bikeData.ts`](../../utils/bikeData.ts)) or a narrowly scoped server endpoint/view (`public.available_test_ride_models`) that exposes only model slugs and public color options, exposing zero registration plates, internal notes, or physical-unit identifiers. Booking creation remains strictly gated behind trusted server-side authorization and validation.

#### Table: `public.test_ride_bookings`
- **Purpose:** Tracks scheduled test-ride time windows and physical unit allocations.
- **Columns & Conceptual Types:**
  - `id`: `UUID` (Primary Key, DEFAULT `gen_random_uuid()`).
  - `lead_id`: `UUID` (NOT NULL, UNIQUE, Foreign Key $\rightarrow$ `public.leads(id) ON DELETE CASCADE`).
  - `unit_id`: `UUID` (NOT NULL, Foreign Key $\rightarrow$ `public.test_ride_units(id)`).
  - `booking_date`: `DATE` (NOT NULL).
  - `slot_window`: `TEXT` (NOT NULL, `CHECK (slot_window IN ('morning', 'afternoon', 'evening'))`).
  - `status`: `TEXT` (NOT NULL, DEFAULT `'requested'`, `CHECK (status IN ('requested', 'confirmed', 'completed', 'no_show', 'cancelled'))`).
  - `license_verified`: `BOOLEAN` (NOT NULL, DEFAULT `false`).
  - `indemnity_signed`: `BOOLEAN` (NOT NULL, DEFAULT `false`).
  - `created_at`: `TIMESTAMPTZ` (NOT NULL, DEFAULT `now()`).
  - `updated_at`: `TIMESTAMPTZ` (NOT NULL, DEFAULT `now()`).
- **Uniqueness Rules & Integrity Constraints:**
  - `PRIMARY KEY (id)`
  - `UNIQUE (unit_id, booking_date, slot_window)` WHERE `status IN ('requested', 'confirmed')`
  - `UNIQUE (lead_id)`
- **Concurrency & Integrity Strategy:**
  - The partial unique constraint `(unit_id, booking_date, slot_window)` acts as the definitive database guarantee preventing conflicting active bookings.
  - The booking operation attempts allocation against an active demo unit. If a `23505 unique_violation` occurs, the operation attempts to allocate another eligible unit of that model. If all units of that model are booked for that slot, it cleanly returns `409 Conflict`.
  - Static inventory row locking (`SKIP LOCKED`) is **prohibited**, ensuring that concurrent bookings for different dates or slots are never blocked or erroneously reported as unavailable.
  - Cancellation updates `status = 'cancelled'`, which automatically frees the unique constraint slot without deleting records.

---

### 2.5 Workshop Service Appointments & Capacity Allocation

#### Table: `public.service_appointments`
- **Purpose:** Customer service booking requests, preferred time sessions, and workshop intake scheduling.
- **Columns & Conceptual Types:**
  - `id`: `UUID` (Primary Key, DEFAULT `gen_random_uuid()`).
  - `lead_id`: `UUID` (NOT NULL, UNIQUE, Foreign Key $\rightarrow$ `public.leads(id) ON DELETE CASCADE`).
  - `bike_model`: `TEXT` (NOT NULL).
  - `registration_number`: `TEXT` (NULLABLE, uppercase normalized).
  - `service_type`: `TEXT` (NOT NULL, `CHECK (service_type IN ('periodic_general', 'free_service_coupon', 'brake_drivetrain', 'electrical_diagnostics', 'mechanical_inspection'))`).
  - `appointment_date`: `DATE` (NOT NULL).
  - `session_window`: `TEXT` (NOT NULL, `CHECK (session_window IN ('morning_09_1130', 'noon_1130_1400', 'afternoon_1430_1700', 'evening_1700_1900'))`).
  - `assigned_slot_number`: `INTEGER` (NULLABLE for draft/cancelled; NOT NULL for active bookings) — Discrete session capacity slot within configured capacity range ($1 \dots N$).
  - `doorstep_pickup_requested`: `BOOLEAN` (NOT NULL, DEFAULT `false`).
  - `pickup_address`: `TEXT` (NULLABLE).
  - `reported_defects`: `TEXT` (NULLABLE).
  - `status`: `TEXT` (NOT NULL, DEFAULT `'requested'`, `CHECK (status IN ('requested', 'confirmed', 'admitted', 'cancelled', 'no_show'))`).
  - `created_at`: `TIMESTAMPTZ` (NOT NULL, DEFAULT `now()`).
  - `updated_at`: `TIMESTAMPTZ` (NOT NULL, DEFAULT `now()`).
- **Uniqueness Rules, Indexes & Check Constraints:**
  - `PRIMARY KEY (id)`
  - `UNIQUE (lead_id)`
  - `CREATE UNIQUE INDEX uq_service_appointments_slot ON public.service_appointments(appointment_date, session_window, assigned_slot_number) WHERE status IN ('requested', 'confirmed', 'admitted');`
  - `CREATE INDEX idx_service_appts_date_session ON public.service_appointments(appointment_date, session_window, status);`
  - `CONSTRAINT chk_service_appointments_active_slot CHECK ((status NOT IN ('requested', 'confirmed', 'admitted')) OR (assigned_slot_number IS NOT NULL AND assigned_slot_number >= 1));`
  - `CONSTRAINT chk_service_appointments_slot_ceiling CHECK (assigned_slot_number IS NULL OR assigned_slot_number <= 20);`
- **Abstract Capacity Slot vs. Physical Hydraulic Bay:** An assigned capacity slot ($1 \dots N$) represents a discrete unit of intake session capacity (e.g., maximum 4 concurrent intake slots per session), rather than a 1:1 binding to an individual physical hydraulic lift, as multiple vehicles may be staged, inspected, or worked on across shared bays during a 2.5-hour session window.
- **Active Booking Invariant Architecture:**
  - *Uniqueness:* Enforced by partial index `uq_service_appointments_slot`. Note that the partial unique index alone does **not** enforce nullability, positivity, or upper bound.
  - *Nullability & Positivity:* Enforced by `chk_service_appointments_active_slot`. Active bookings (`status IN ('requested', 'confirmed', 'admitted')`) can never have a null slot and must hold a strictly positive integer ($\ge 1$). Draft or cancelled records may hold `NULL`.
  - *Configurable Upper Bound ($N$) & Write-Path Lockdown:* Bounded by a static database sanity ceiling ($\le 20$), while the active operational limit ($N$) is enforced on every write path by a mandatory universal database trigger (`trg_enforce_service_appointment_capacity`) on `BEFORE INSERT OR UPDATE`, dynamically checking `current_configured_session_capacity()`. This prevents staff updates, administrative scripts, or direct SQL from bypassing the upper bound.
  - *Direct Table Write Revocation (Layer 2 SQL Grants):* Direct table `INSERT`, `UPDATE`, and `DELETE` privileges are **strictly revoked from all application-facing roles (`anon`, `authenticated`, and `service_role`)**. Because `service_role` possesses `BYPASSRLS` in Supabase, RLS policies alone cannot prevent accidental or rogue direct writes by server-side callers. Therefore, direct table DML is strictly revoked at the PostgreSQL grant layer. Any application code—whether client-side or server-side Route Handlers utilizing `SUPABASE_SERVICE_ROLE_KEY`—attempting a direct table write fails immediately at the PostgreSQL engine level (`ERROR 42501: permission denied for table service_appointments`). All appointment creations, slot reallocations, status transitions, and note updates must execute through dedicated `SECURITY DEFINER` database RPCs (`public.book_service_appointment`, `public.reschedule_service_appointment`, `public.update_service_appointment_status`, `public.update_service_appointment_notes`) owned by `postgres`, which alone possesses write privileges.
  - *Trigger Locking Behavior:* The trigger performs **validation only** and **does NOT acquire locks** on `public.workshop_settings`. Locking is handled strictly by the calling mutation routines, ensuring there is no conflicting lock ordering or risk of deadlock.
  - *Status Column Integrity:* `status` is defined as `TEXT NOT NULL DEFAULT 'requested' CHECK (...)`. Because `status` is strictly `NOT NULL`, null status values can never exist or bypass the active checks.
  - *Provisional Design Values:* The baseline capacity of $N = 4$ intake slots per session and the static sanity ceiling of 20 (`CHECK (assigned_slot_number <= 20)`) are strictly provisional engineering design values, not confirmed OEM specifications or business requirements. Operational capacity remains unresolved pending showroom owner confirmation.
  - *Trigger Scope vs. Privileged Operators:* The mandatory trigger protects ordinary application write paths (server actions, logged-in staff sessions, RPCs, and raw SQL). However, triggers are **not a security boundary against highly privileged database operators** (such as PostgreSQL superusers, `supabase_admin`, or administrators executing DDL like `ALTER TABLE ... DISABLE TRIGGER` or direct schema modifications). Privileged access via direct `psql` connections is explicitly classified as a **trusted administrative operator outside the ordinary application threat boundary**, governed through organizational key management, principle of least privilege, and administrative audit logging.
  - *Universal Transactional Coordination & Live Verification Notice:* All appointment mutations coordinate with `public.workshop_settings(id = 1)` via row-level locks (`FOR SHARE` during booking/rescheduling/status transitions; `FOR UPDATE` during administrative capacity changes) to eliminate stale-capacity allocation races. *These SQL grant boundaries and concurrency locking behaviors are architectural specifications; permissions and concurrency safety have not been tested or proven against a live Supabase project.*
- **Reference Semantics:** Customers look up their appointment using the canonical reference issued at booking (`SRV-YYMM-XXXXXX` stored in `leads.reference_no`), avoiding multiple competing reference numbers.
- **Justification:** Separates online intake scheduling from workshop mechanical execution (`service_job_cards`). Prevents data anomalies when appointments cancel before arrival or arrive unscheduled as walk-ins.

---

### 2.6 Active Service Job Cards

#### Table: `public.service_job_cards`
- **Purpose:** Manages active repair work orders once a vehicle is physically admitted to the workshop, tracking operational repair stages and mechanic assignments.
- **Columns & Conceptual Types:**
  - `id`: `UUID` (Primary Key, DEFAULT `gen_random_uuid()`).
  - `ticket_no`: `TEXT` (NOT NULL, UNIQUE) — Internal workshop job card number (e.g., `YAM-2026-8891`).
  - `appointment_id`: `UUID` (NULLABLE, Foreign Key $\rightarrow$ `public.service_appointments(id)`).
  - `customer_name`: `TEXT` (NOT NULL).
  - `customer_phone`: `TEXT` (NOT NULL).
  - `bike_model`: `TEXT` (NOT NULL).
  - `license_plate`: `TEXT` (NOT NULL).
  - `current_stage`: `TEXT` (NOT NULL, DEFAULT `'Received'`, `CHECK (current_stage IN ('Received', 'Inspection', 'Work In Progress', 'Washing & Detailing', 'Ready for Pickup', 'Delivered'))`).
  - `stage_progress`: `INTEGER` (NOT NULL, DEFAULT 15, `CHECK (stage_progress BETWEEN 0 AND 100)`).
  - `assigned_mechanic`: `TEXT` (NULLABLE).
  - `admitted_at`: `TIMESTAMPTZ` (NOT NULL, DEFAULT `now()`).
  - `estimated_completion_at`: `TIMESTAMPTZ` (NULLABLE).
  - `next_service_due_date`: `DATE` (NULLABLE).
  - `next_service_kilometers`: `INTEGER` (NULLABLE).
  - `notes`: `TEXT` (NULLABLE).
  - `created_at`: `TIMESTAMPTZ` (NOT NULL, DEFAULT `now()`).
  - `updated_at`: `TIMESTAMPTZ` (NOT NULL, DEFAULT `now()`).
- **Uniqueness Rules & Integrity Constraints:**
  - `PRIMARY KEY (id)`
  - `UNIQUE (ticket_no)`
  - `UNIQUE (appointment_id)` WHERE `appointment_id IS NOT NULL`
- **Duplicate Prevention & Idempotency:**
  - The conditional unique constraint guarantees that **at most one job card** can be created for any given service appointment.
  - Conversion requests from `service_appointments` must be handled idempotently: if a conversion request arrives for an appointment that already has a job card, the database/API returns the existing job card rather than attempting a duplicate insert.
  - Walk-in job cards remain supported by leaving `appointment_id = NULL`.
- **Scope Deferral Notice:**
  > [!NOTE]
  > Detailed legal GST billing breakdowns (`labor_charge`, `parts_cost`, `gst_tax_amount`, `invoice_id`, `payment_status`) are deferred from this table. Dealerships in India utilize authorized DMS software (Yamaha Y-DMS) or dedicated accounting software (Tally/Busy) for legal tax invoicing. Generating parallel tax invoices in this prototype creates duplicate bookkeeping risks until the showroom owner clarifies official billing integration.

---

### 2.7 Spare Parts Catalog Reference

#### Table: `public.spare_parts_catalog`
- **Purpose:** Read-only reference catalog of genuine spare parts and consumables for counter quoting and service allocation.
- **Columns & Conceptual Types:**
  - `id`: `UUID` (Primary Key, DEFAULT `gen_random_uuid()`).
  - `part_number`: `TEXT` (NOT NULL, UNIQUE) — OEM SKU (e.g., `2FB-E2111-00`).
  - `name`: `TEXT` (NOT NULL).
  - `category`: `TEXT` (NOT NULL, `CHECK (category IN ('Engine', 'Braking', 'Transmission', 'Electrical', 'Body & Accessories'))`).
  - `compatible_models`: `TEXT[]` (NOT NULL, DEFAULT '{}').
  - `indicative_price`: `NUMERIC(10, 2)` (NOT NULL).
  - `stock_status`: `TEXT` (NOT NULL, DEFAULT `'Pre-Order Only'`, `CHECK (stock_status IN ('In Stock', 'Pre-Order Only'))`).
  - `is_active`: `BOOLEAN` (NOT NULL, DEFAULT `true`).
  - `updated_at`: `TIMESTAMPTZ` (NOT NULL, DEFAULT `now()`).
- **Uniqueness Rules & Indexes:**
  - `PRIMARY KEY (id)`
  - `UNIQUE (part_number)`
  - `CREATE INDEX idx_spare_parts_category ON public.spare_parts_catalog(category);`
- **Scope Simplification:** Real-time numerical inventory counts (`stock_quantity`) are deferred for MVP to avoid unverified stock promises. Stock is managed via categorical status (`In Stock` vs `Pre-Order Only`).

---

### 2.8 Consent & Privacy Audit Trail

#### Table: `public.consent_logs`
- **Purpose:** Immutable audit record documenting customer privacy consent given during public form submissions.
- **Delineation of Purpose:**
  - `public.consent_logs` immutably captures the **timestamped historical audit trail** of consent declarations and disclaimer versions at the moment of submission.
  - In contrast, `public.leads.opt_in_marketing` holds the **current operational preference flag**. When a customer opts out, `opt_in_marketing = false` is updated on the lead record to immediately exclude them from marketing broadcasts.
- **Columns & Conceptual Types:**
  - `id`: `BIGINT GENERATED ALWAYS AS IDENTITY` (Primary Key).
  - `lead_id`: `UUID` (NOT NULL, Foreign Key $\rightarrow$ `public.leads(id) ON DELETE CASCADE`).
  - `consent_text_version`: `TEXT` (NOT NULL) — Identifier of the privacy disclaimer active at submission.
  - `client_ip_hash`: `TEXT` (NOT NULL) — Salted cryptographic hash of client IP.
  - `user_agent`: `TEXT` (NULLABLE).
  - `opt_in_marketing_selected`: `BOOLEAN` (NOT NULL, DEFAULT `false`).
  - `consented_at`: `TIMESTAMPTZ` (NOT NULL, DEFAULT `now()`).
- **Uniqueness Rules & Indexes:**
  - `PRIMARY KEY (id)`
  - `CREATE INDEX idx_consent_lead_id ON public.consent_logs(lead_id);`
- **Immutability:** SQL `UPDATE` and `DELETE` are permanently revoked on this table.

---

### 2.9 Staff In-App Workflow (MVP Simplification)
- **Design Decision:** The dedicated `staff_notifications` table proposed earlier is **deferred from the MVP**.
- **Rationale:** For a small single-location showroom with 3–5 staff members sharing a physical building, an extra notification table with polling or WebSocket overhead adds maintenance complexity without operational necessity. Staff triage leads directly from a shared dashboard inbox filtered by `status = 'new'` and sorted by `created_at DESC`.

---

### 2.10 Workshop Operational Configuration Settings

#### Table: `public.workshop_settings`
- **Purpose:** Singleton operational configuration record maintaining active workshop parameters (e.g., `session_capacity`).
- **Columns & Conceptual Types:**
  - `id`: `INTEGER` (Primary Key, `CHECK (id = 1)` to enforce singleton row).
  - `session_capacity`: `INTEGER` (NOT NULL, DEFAULT 4, `CHECK (session_capacity BETWEEN 1 AND 20)`).
  - `updated_at`: `TIMESTAMPTZ` (NOT NULL, DEFAULT `now()`).
  - `updated_by`: `UUID` (NULLABLE, Foreign Key $\rightarrow$ `public.user_profiles(id)`).
- **Uniqueness Rules & Integrity Constraints:**
  - `PRIMARY KEY (id)`
  - `CONSTRAINT chk_workshop_settings_singleton CHECK (id = 1)`
  - `CONSTRAINT chk_workshop_settings_capacity_range CHECK (session_capacity BETWEEN 1 AND 20)`
- **SQL Grants & RLS Policies (Layer 2 & Layer 3):**
  - `anon`: `REVOKE ALL ON public.workshop_settings FROM anon;` (Zero direct access).
  - `authenticated`: `GRANT SELECT ON public.workshop_settings TO authenticated;`
  - `service_role`: `GRANT SELECT ON public.workshop_settings TO service_role;`
  - `REVOKE INSERT, UPDATE, DELETE ON public.workshop_settings FROM anon, authenticated, service_role;`
  - `RLS`: Permitted for `SELECT` by authenticated staff (`public.current_staff_role() IS NOT NULL`). Direct table DML is completely revoked from application roles.
- **Mutations & Configuration Changes:**
  - Direct SQL writes (`UPDATE`, `INSERT`, `DELETE`) are strictly revoked from all application-facing roles (`anon`, `authenticated`, `service_role`).
  - Modifying session capacity requires invoking the owner-only RPC `public.set_workshop_session_capacity(p_new_capacity)`.

---

## 3. Booking Integrity, Concurrency & Locking Strategy

### 3.1 Test-Ride Booking Slot Isolation
1. **Physical Unit Allocation:** A test ride must be linked to a specific physical unit in `public.test_ride_units`.
2. **Database Constraint Guarantee:** The table `public.test_ride_bookings` enforces a conditional unique constraint:
   ```sql
   CREATE UNIQUE INDEX uq_test_ride_unit_slot 
     ON public.test_ride_bookings (unit_id, booking_date, slot_window)
     WHERE status IN ('requested', 'confirmed');
   ```
3. **Correctness & Concurrency Flow:**
   - The booking transaction queries for an active demo unit matching the requested model that does not have an active booking for that date and slot.
   - It attempts insertion. If a concurrent transaction books the same unit and slot simultaneously, the conditional unique index `uq_test_ride_unit_slot` acts as the definitive database guarantee and raises a `23505 unique_violation`.
   - The application transaction catches this exception and attempts the next eligible unit of that model, or cleanly returns `409 Conflict` if no units remain available for that slot.
   - Unrelated dates or slots are **never locked or skipped**, avoiding false availability rejections.

### 3.2 Workshop Session Capacity & Discrete Slot Reservation
Workshop capacity is governed by a **configurable session capacity limit** ($N$ intake slots per session), enforced via discrete slot reservations rather than fragile advisory locks.

1. **Abstract Capacity Slot vs. Physical Hydraulic Bay:**
   - **Abstract Capacity Slot (`assigned_slot_number`):** Represents an atomic intake reservation unit (Slots $1 \dots N$) for a given 2.5-hour session window.
   - **Physical Hydraulic Bay:** Represents physical workshop floor equipment. Because multiple vehicles can be staged, inspected, washed, or serviced across shared bays during a session window, software intake capacity is modeled as abstract session capacity slots ($1 \dots N$), decoupling intake limits from physical bay allocation.
2. **Database Constraint Architecture (Three Distinct Layers):**
   - *Layer 1 — Uniqueness Guarantee (Partial Unique Index):*
     ```sql
     CREATE UNIQUE INDEX uq_service_appointments_slot 
       ON public.service_appointments (appointment_date, session_window, assigned_slot_number)
       WHERE status IN ('requested', 'confirmed', 'admitted');
     ```
     *Boundary:* This partial index strictly guarantees that no two active appointments share the same slot. A partial unique index alone does **not** enforce nullability, does **not** enforce positivity, and does **not** enforce an upper capacity bound.
   - *Layer 2 — Active Slot Nullability & Positivity (Table CHECK Constraint):*
     ```sql
     CONSTRAINT chk_service_appointments_active_slot CHECK (
       (status NOT IN ('requested', 'confirmed', 'admitted'))
       OR (assigned_slot_number IS NOT NULL AND assigned_slot_number >= 1)
     );
     ```
     Guarantees that active appointments can never have a null slot and must hold a strictly positive integer ($\ge 1$). Draft or cancelled records may hold `NULL`.
   - *Layer 3 — Dynamic Upper Capacity Bound ($N$) Enforcement & Write-Path Lockdown:*
     - *The Problem:* A dynamic allocation function alone does not protect the upper-bound invariant if other permitted code (such as staff status updates, administrative scripts, or service-role clients) can directly insert or update active appointments.
     - *Coherent Enforcement Architecture:*
       1. *Static Sanity Ceiling (Provisional Design Value):* A table-level constraint `CHECK (assigned_slot_number IS NULL OR (assigned_slot_number >= 1 AND assigned_slot_number <= 20))` prevents arbitrary integer overflow or negative numbers. **Provisional Note:** The ceiling value of 20 is strictly a database sanity upper bound to prevent integer overflow or runaway loops, not a confirmed physical showroom limit or commitment of 20 bays.
       2. *Mandatory Universal Database Trigger:* A PostgreSQL `BEFORE INSERT OR UPDATE` trigger (`trg_enforce_service_appointment_capacity`) is attached directly to `public.service_appointments`. Whenever `status IN ('requested', 'confirmed', 'admitted')`, the trigger verifies:
          - `NEW.assigned_slot_number IS NOT NULL AND NEW.assigned_slot_number >= 1`
          - `NEW.assigned_slot_number <= current_configured_session_capacity()` (dynamically reading the active showroom setting, e.g. provisional default $N = 4$).
          If violated, the trigger raises a database exception (`P0001: Slot assignment exceeds configured session capacity limit`).
          Because a `BEFORE INSERT OR UPDATE` trigger fires on **every write path regardless of caller** (including direct staff `UPDATE`, service-role admin calls, or raw SQL), no code can bypass the upper-bound invariant.
       3. *Trigger Scope vs. Privileged Operators:* Database triggers protect ordinary application and API write paths. However, database triggers are **not a security boundary against highly privileged database operators** (such as PostgreSQL superusers, `supabase_admin`, or administrators executing DDL like `ALTER TABLE ... DISABLE TRIGGER` or direct schema modifications). Privileged operations must be governed through organizational key management, principle of least privilege, and administrative audit logging.
       4. *Status Column Integrity:* `status` is defined as `TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'confirmed', 'admitted', 'cancelled', 'no_show'))`. Because `status` is strictly `NOT NULL`, a null status can never exist or bypass the active-row check.
       5. *Unresolved Parameter:* The nominal session capacity ($N = 4$) is strictly a provisional engineering design baseline pending showroom owner confirmation.
3. **The Core Capacity Invariant:**
   - For any `(appointment_date, session_window)`, no two active records may share the same `assigned_slot_number`.
   - Every active booking (`status IN ('requested', 'confirmed', 'admitted')`) must hold a valid, non-null `assigned_slot_number` satisfying $1 \le \text{assigned\_slot\_number} \le N$.
4. **Lifecycle Transitions & Transaction Recovery Mechanisms:**
   - *PostgreSQL Transaction Aborted State & Supabase Architecture Reality:*
     In PostgreSQL, whenever any SQL statement within a transaction block (`BEGIN ... COMMIT`) raises a `23505 unique_violation`, PostgreSQL immediately places the transaction in an aborted state (`commands ignored until end of transaction block`). In raw SQL, any subsequent command fails immediately.
     Furthermore, **Supabase PostgREST executes each individual HTTP request in an isolated, autonomous single-statement transaction**. PostgREST does **not** support multi-request transaction blocks (`BEGIN ... COMMIT`) or client-side savepoints across multiple HTTP requests. Standard Supabase client calls (`supabase.from(...)`) cannot maintain transaction state across separate requests.
     Therefore, the **authoritative, primary pattern for Supabase is a single atomic database function (`supabase.rpc(...)`)** that encapsulates allocation and retry logic within one PostgreSQL transaction.
   - *Universal Transactional Coordination Between Appointment Mutations and Capacity Changes:*
     To prevent race conditions between customer booking transactions, staff status updates, and administrative capacity adjustments, the database mandates **one universal mutation and locking architecture**:
     1. **Storage of Configured Session Capacity:** Configured session capacity is maintained in a singleton configuration record (`public.workshop_settings(id = 1, session_capacity INTEGER NOT NULL CHECK (session_capacity BETWEEN 1 AND 20))`, initialized with provisional default $N = 4$). The helper `current_configured_session_capacity()` reads this record.
     2. **Race Conditions Prevented:**
        - *Stale-Capacity Booking Insertion:* A concurrent booking transaction reads an old capacity value $N_{old} = 4$ and allocates slot 4 while a capacity reduction to $N_{new} = 3$ is committing, leaving an orphaned booking in slot 4.
        - *Unreconciled Capacity Reduction:* An administrator reduces capacity to $N_{new} = 3$ when active appointments for future sessions already occupy slot 4.
        - *Uncoordinated Status Re-activation / Race:* A direct status update attempts to re-activate or modify an appointment while a capacity change is in flight.
     3. **Universal Lock Ordering Protocol across ALL Mutations:**
        - **Universal Lock Ordering Rule:** To guarantee complete deadlock freedom, every operation that creates, reschedules, cancels, admits, confirms, or otherwise modifies workshop appointments or session capacity must acquire row locks on `public.workshop_settings(id = 1)` **FIRST**, before querying or modifying `public.service_appointments`.
        - **All Appointment Mutation Routines (`book`, `reschedule`, `update_status`, `update_notes`):**
          - *Step 1 (Lock Acquisition):* Acquire a shared row lock on the configuration record:
            ```sql
            SELECT session_capacity INTO v_max_capacity 
            FROM public.workshop_settings 
            WHERE id = 1 FOR SHARE;
            ```
            *Concurrency Property:* In PostgreSQL, `FOR SHARE` locks are mutually compatible across concurrent booking transactions. Multiple concurrent bookings and status updates for different (or identical) dates and sessions proceed simultaneously without blocking each other.
          - *Step 2 (Mutation & Trigger Execution):* Mutate `public.service_appointments` (e.g. Mechanism A slot allocation loop, destination slot rescheduling, or stage update). The trigger `trg_enforce_service_appointment_capacity` fires to validate invariants.
          - *Step 3 (Commit):* Commit transaction, releasing the `FOR SHARE` lock.
        - **Capacity Modification Protocol (`public.set_workshop_session_capacity(p_new_capacity)`):**
          - Strictly restricted to the `owner` role via an authenticated administrative transaction / RPC.
          - *Step 1 (Exclusive Lock Acquisition):* Acquire an exclusive row lock on the configuration record:
            ```sql
            SELECT session_capacity INTO v_old_capacity 
            FROM public.workshop_settings 
            WHERE id = 1 FOR UPDATE;
            ```
            *Anti-Stale & Serialization Guarantee:* An exclusive `FOR UPDATE` lock blocks until all in-flight appointment mutations currently holding `FOR SHARE` have finished (committed or aborted). Conversely, any incoming appointment mutation attempting `FOR SHARE` will wait until the capacity update transaction commits, guaranteeing that new bookings and status changes can **never read or commit against a stale capacity value**.
          - *Step 2 (Capacity Reduction Guard & Why COUNT Alone Is Not a Concurrency Guarantee):*
            In PostgreSQL `READ COMMITTED`, a standalone `SELECT COUNT(*)` query evaluates only committed rows visible at that statement's snapshot; without locking, a concurrent transaction could insert a conflicting row immediately after the count executes. **The count query is reliable only because `FOR UPDATE` on `workshop_settings(id = 1)` serializes all appointment mutations:**
            ```sql
            IF p_new_capacity < v_old_capacity THEN
              SELECT COUNT(*) INTO v_conflict_count
              FROM public.service_appointments
              WHERE status IN ('requested', 'confirmed', 'admitted')
                AND assigned_slot_number > p_new_capacity
                AND appointment_date >= CURRENT_DATE;

              IF v_conflict_count > 0 THEN
                RAISE EXCEPTION 'Cannot reduce session capacity from % to %: % active upcoming appointments exist in slots exceeding the proposed limit. Active bookings must be reconciled (rescheduled or cancelled) before reducing capacity.',
                  v_old_capacity, p_new_capacity, v_conflict_count
                  USING ERRCODE = 'P0002';
              END IF;
            END IF;
            ```
            Because all appointment mutations must hold `FOR SHARE` on `id = 1`, all in-flight bookings must commit before this check runs, and no new bookings can begin until this transaction commits. The count evaluation therefore operates on a fully quiescent, guaranteed snapshot.
          - *Step 3 (Update & Commit):*
            If `v_conflict_count = 0` (or if capacity is expanding, `p_new_capacity >= v_old_capacity`):
            ```sql
            UPDATE public.workshop_settings 
            SET session_capacity = p_new_capacity, updated_at = now(), updated_by = auth.uid()
            WHERE id = 1;
            ```
            Releases the `FOR UPDATE` lock on commit. Waiting appointment transactions unblock, acquire `FOR SHARE`, and immediately read the newly committed capacity.
     4. **Trigger Locking Compatibility & Deadlock Prevention:**
        - The trigger `trg_enforce_service_appointment_capacity` performs **validation only** and **does NOT acquire locks** on `public.workshop_settings`.
        - *Rationale:* If the trigger attempted to acquire locks on `workshop_settings`, it would do so after PostgreSQL had already acquired row-level locks on `service_appointments`. This would invert the lock order relative to `set_workshop_session_capacity`, creating unavoidable deadlock risks (`40P01`).
        - By revoking direct table writes from all application-facing roles (`anon`, `authenticated`, and `service_role`) and ensuring all mutations go through controlled routines that lock `workshop_settings` **before** writing to `service_appointments`, lock ordering is strictly deterministic across the entire system.
     5. **Lifecycle Status Transitions & Capacity Interaction:**
        - *Cancellation (`status -> 'cancelled'`):* Executed via `public.update_service_appointment_status`. Acquires `FOR SHARE` on `workshop_settings(id = 1)` first. The partial index predicate automatically drops the cancelled row, freeing the slot. This operation allows staff to reconcile conflicting bookings down to 0 prior to capacity reduction.
        - *Rescheduling (`(date_A, session_A, slot_A) -> (date_B, session_B, slot_B)`):* Executed via `public.reschedule_service_appointment`. Acquires `FOR SHARE` on `workshop_settings(id = 1)` first. Reallocates the booking to an available destination slot $\le p_new_capacity$, resolving slot conflicts.
        - *Admission (`status -> 'admitted'`):* Executed via `public.update_service_appointment_status`. Acquires `FOR SHARE` on `workshop_settings(id = 1)` first. Admitted bikes remain in the active booking predicate throughout physical workshop execution, preventing capacity reductions that would invalidate bikes actively on site.
        - *No-Show (`status -> 'no_show'`):* Frees the slot reservation without deleting historical intake data.
     6. **Non-Capacity Updates (`update_service_appointment_notes`):**
        - *Analysis:* Non-capacity metadata updates (e.g. customer defect notes, customer remarks) modify only `reported_defects` and never alter `appointment_date`, `session_window`, `assigned_slot_number`, or `status`.
        - *Locking Protocol Participation:* To maintain universal uniformity across all appointment mutation paths, `update_service_appointment_notes` acquires `FOR SHARE` on `public.workshop_settings(id = 1)`. Because `FOR SHARE` locks are non-exclusive, concurrent notes updates, bookings, and status updates never block each other. It blocks only during the brief instant an owner updates session capacity (`FOR UPDATE`), ensuring complete serialization.
        - *Deadlock Safety Analysis if Omitted:* If an implementation chose to omit the `FOR SHARE` lock for notes updates, omitting it would not cause a capacity race (since notes do not alter slots or capacity) and would not cause a deadlock (since notes updates lock only a single row in `service_appointments`, while `set_workshop_session_capacity` only locks `workshop_settings` and does not lock appointment rows during its count check). Requiring `FOR SHARE` across all five routines ensures universal lock order determinism.
     7. **Privileged Database Operator Boundary vs. Ordinary Application Write Paths:**
        - Direct superuser access via `psql` (using `postgres` or `supabase_admin` administrative credentials) is explicitly classified as a **trusted privileged operator outside the ordinary application threat boundary**. Ordinary application code and server actions do not possess database superuser credentials and cannot execute direct superuser DML. Privileged operations are governed by infrastructure key management, separation of duties, and administrative audit logging.
   - *Supported Concurrency Mechanisms:*
     - **Mechanism A (Authoritative — Encapsulated PL/pgSQL Function with Subtransactions & Precision Constraint Checking):**
       The booking allocation is encapsulated inside a single PostgreSQL function (`public.book_service_appointment(...)`). In PL/pgSQL, each `BEGIN ... EXCEPTION WHEN unique_violation THEN ... END` block establishes an internal subtransaction (implicit savepoint).
       ```sql
       -- Step 1: Lock configuration record FOR SHARE (anti-stale coordination)
       SELECT session_capacity INTO max_capacity 
       FROM public.workshop_settings 
       WHERE id = 1 FOR SHARE;

       -- Step 2: Allocate slot via Mechanism A retry loop
       FOR s IN 1..max_capacity LOOP
         BEGIN
           INSERT INTO public.service_appointments (
             lead_id, bike_model, appointment_date, session_window, assigned_slot_number, status
           ) VALUES (
             p_lead_id, p_bike_model, p_date, p_session, s, 'requested'
           ) RETURNING id INTO v_appointment_id;
           
           v_allocated_slot := s;
           EXIT; -- Success: slot secured, exit loop
         EXCEPTION WHEN unique_violation THEN
           -- Precision Constraint Check: Catch ONLY the slot-uniqueness race!
           GET STACKED DIAGNOSTICS v_constraint_name = CONSTRAINT_NAME;
           IF v_constraint_name = 'uq_service_appointments_slot' THEN
             -- Subtransaction rolled back cleanly by engine; outer transaction remains healthy
             CONTINUE; -- Only retry if the failure is specifically a slot collision
           ELSE
             RAISE; -- Re-raise immediately if caused by another constraint (e.g. uq_service_appointments_lead_id)
           END IF;
         END;
       END LOOP;
       ```
       *Precision Error Handling Rationale:* Do NOT treat every `23505 unique_violation` as a slot collision! An attempt to book with a duplicate `lead_id` would trigger a `unique_violation` on `uq_service_appointments_lead_id`. Treating all uniqueness violations as slot races would cause the loop to wastefully cycle through all slots $1 \dots N$ before failing, or misdiagnose a duplicate lead as capacity exhaustion. The handler strictly inspects `CONSTRAINT_NAME = 'uq_service_appointments_slot'` before continuing.
       If all slots $1 \dots N$ conflict or are occupied, the function raises an application exception translated to HTTP `409 Conflict` (*"Selected session window is fully booked"*).
     - **Mechanism B (Alternative — Client-Side Explicit Savepoint Protocol):**
       *Prerequisite Connection Capability:* This approach requires a dedicated, stateful PostgreSQL direct connection pool (e.g., Node.js backend using `pg` / `node-postgres` with persistent connection checkouts). **Standard separate PostgREST / Supabase JS HTTP requests do NOT provide this capability.**
       1. On a dedicated connection: `BEGIN;`
       2. Prior to attempting insertion for slot $s$, issue: `SAVEPOINT slot_attempt;`
       3. Execute `INSERT ... (assigned_slot_number = s);`
       4. If a `23505 unique_violation` matching constraint `uq_service_appointments_slot` is returned, immediately issue: `ROLLBACK TO SAVEPOINT slot_attempt;` (clearing the aborted statement state while preserving the outer transaction).
       5. Attempt slot $s+1$ with a new savepoint.
       6. Once a slot is secured, issue: `RELEASE SAVEPOINT slot_attempt;` and `COMMIT;`.
       7. If $s > N$, execute `ROLLBACK;` and return HTTP `409 Conflict`.
   - *Atomic Rescheduling Guarantee:*
     Rescheduling an appointment from `(date_A, session_A, slot_A)` to `(date_B, session_B, slot_B)` executes within an atomic database function (`public.reschedule_service_appointment(...)`). It attempts allocation of destination slot $s_B \le N$ using the subtransaction loop. If destination capacity is exhausted or destination slot races fail, the entire transaction rolls back cleanly. **Preservation Invariant:** The original booking at `(date_A, session_A, slot_A)` remains **completely intact, active, and unchanged**. Under no failure scenario is an appointment left in an unallocated, corrupted, or lost state. Capacity exhaustion returns a clear conflict outcome without leaving partial changes.
   - *Cancellation:*
     Updates `status = 'cancelled'`. The partial index predicate (`WHERE status IN ('requested', 'confirmed', 'admitted')`) automatically excludes cancelled rows, immediately releasing the slot without deleting operational records.
   - *Admission:*
     Updating to `status = 'admitted'` preserves the slot reservation throughout mechanical intake, preventing the workshop from being overbooked while bikes are physically on-site.
   - *Operational Capacity Scaling & Reduction Guard:*
     - *Capacity Expansion ($N \rightarrow N+M$):* Immediately makes slots $N+1 \dots N+M$ allocatable with zero DDL migrations or index rebuilds.
     - *Capacity Reduction ($N \rightarrow N-M$):* Transactionally guarded. If any active upcoming bookings occupy slots $> N-M$, the reduction transaction is blocked at the database level and rolls back until an authorized reconciliation process reschedules or resolves those bookings.
   - *Verification Disclosure:*
     *These concurrency recovery behaviors, transaction mechanisms, and atomicity guarantees are architectural design requirements derived from PostgreSQL engine specifications. No automated concurrency load tests or multi-client race-condition simulations have been executed on this codebase. Concurrency correctness has not been proven through execution.*

### 3.3 Unresolved Operational Capacity Parameters
The following parameters remain provisional defaults and must be confirmed by the owner:
- Nominal workshop session capacity: Default set to 4 vehicles per 2.5-hour session across 2 working bays ($N = 4$ slots across 2 bays; provisional sanity ceiling: 20 slots).
- Operating days and same-day booking cutoffs.

---

## 4. Collision-Resistant Public Tracking References

### 4.1 Authoritative Customer Reference Strategy
- The canonical `public.leads.reference_no` is the **single authoritative customer-facing reference token** issued upon inquiry creation.
- Format: `[PREFIX]-YYMM-[BASE32]{6}`
  - Vehicle Purchase / General: `ENQ-YYMM-XXXXXX`
  - Test-Ride Request: `TR-YYMM-XXXXXX`
  - Workshop Service: `SRV-YYMM-XXXXXX`
  - Spare Parts Quote: `SP-YYMM-XXXXXX`
  - Finance Consultation: `FIN-YYMM-XXXXXX`
- Related child booking tables (`test_ride_bookings`, `service_appointments`) link directly to `leads.id`, allowing customers to quote their single reference for all customer-service inquiries.
- In `service_job_cards`, internal workshop ticket numbers (e.g., `YAM-2026-8891`) are operational repair identifiers, clearly distinguished from public booking references.

### 4.2 Entropy & Concurrency Collision Safety
- 6 characters of Base32 (`0-9, A-Z` excluding confusing glyphs `I, L, O, U`) provide $32^6 \approx 1.07 \text{ billion}$ distinct combinations per month.
- For a small showroom handling ~100–500 inquiries per month, the probability of collision within a month is less than $1 \text{ in } 10^7$.
- Generation occurs server-side using cryptographically secure random bytes. Fragile daily sequence resets are avoided.
- Uniqueness is strictly guaranteed by an explicit PostgreSQL `UNIQUE (reference_no)` constraint.
- The server insertion logic wraps the call in a controlled retry loop (maximum 3 attempts) to handle rare collisions gracefully before returning an error.
- Public references are **strictly free of customer PII** (no phone digits, names, or vehicle plates).

### 4.3 Privacy-Preserving Public Tracking Endpoint Architecture
- **Server-Side Endpoint Mediation:**
  - Direct anonymous access to `public.leads` is strictly revoked (`REVOKE ALL`).
  - Public tracking runs exclusively through a trusted Next.js server endpoint / Route Handler / Server Action (or appropriately secured internal RPC callable by the server tier). Anonymous clients cannot execute direct PostgREST queries against `leads`.
- **Dual-Input Defense-in-Depth Verification:**
  - Public lookup requires two inputs validated server-side:
    1. Public reference token (`reference_no`, e.g., `SRV-2610-8K2M9X`).
    2. Last 4 digits of the customer mobile phone number (`customer_phone`).
  - **Defense-in-Depth Classification:** The phone suffix match is explicitly treated as **defense-in-depth against automated enumeration, not strong proof of customer identity**.
- **Rate Limiting & Anti-Enumeration Throttling:**
  - IP-based rate limiting: Maximum 5 lookup attempts per IP per minute.
- **Generic Failure Responses (Enumeration Defense):**
  - If a lookup fails (token not found, phone suffix mismatch, or invalid format), the endpoint returns an **identical, neutral response**:
    *"If an enquiry matches the provided reference and contact details, its current status will appear below. Otherwise, please contact the showroom directly."*
  - The endpoint never confirms or denies whether a given reference token exists in the database.
- **Strict Data Minimization:**
  - When verified, returns strictly sanitized operational status: Model Name, Appointment Date & Session Window, Status Indicator.
  - Strictly excludes and never exposes: customer full name, full phone number, residential address, internal notes, activity logs, staff identities, or physical vehicle registration plates.

---

## 5. Role-Based Permissions Matrix (Proposed MVP)

### 5.1 Proposed MVP Roles & Principle of Least Privilege
- `owner`: Franchise Owner / GM. Full CRUD across all operational, financial, and staff entities.
- `sales_consultant`: Front-line sales staff. Manages purchase leads, test rides, and finance inquiries. **Strictly denied access to dealership financial margins, workshop job cards, staff administration, and modifying their own role.**
- `service_advisor`: Workshop service reception. Manages service bookings, job cards, and parts allocation. **Strictly denied access to vehicle sales leads, dealership profit margins, staff administration, and modifying their own role.**

### 5.2 CRUD Permissions Matrix

| Entity | `public` (Anon) | `sales_consultant` | `service_advisor` | `owner` | Enforcement Mechanism |
|---|---|---|---|---|---|
| **`leads`** (Create) | **YES** (Via API) | No | No | No | Server Action + Turnstile |
| **`leads`** (Read) | No | **Assigned / Sales types** | **Service / Spares types** | **ALL** | PostgreSQL RLS |
| **`leads`** (Update Status/Notes) | No | **YES** (Sales types) | **YES** (Service types) | **YES** | PostgreSQL RLS |
| **`leads`** (Assign Staff) | No | No | No | **YES** | Server Action + RLS |
| **`leads`** (Redact PII) | No | No | No | **YES** | Server Action (`owner` only) |
| **`lead_activity_log`** (Create) | No | **YES** (Assigned leads) | **YES** (Assigned leads) | **YES** | PostgreSQL RLS |
| **`lead_activity_log`** (Read) | No | **YES** (Permitted leads)| **YES** (Permitted leads)| **YES** | PostgreSQL RLS |
| **`lead_activity_log`** (Update/Delete)| No | **PROHIBITED** | **PROHIBITED** | **PROHIBITED** | SQL Grants Revoked |
| **`test_ride_units`** (Read) | No | **YES** (Active units) | No | **ALL** | PostgreSQL RLS / SQL Grants |
| **`test_ride_units`** (Create/Update/Delete)| No | No | No | **YES** | Server Action (`owner` only) |
| **`test_ride_bookings`** (Create/Reschedule)| **YES** (Via API) | **YES** | No | **YES** | Server Action |
| **`service_appointments`** (Create/Reschedule)| **YES** (Via API) | No | **YES** | **YES** | Database RPC (`book_service_appointment` / `reschedule_service_appointment`) |
| **`service_appointments`** (Update Status/Notes)| No | No | **YES** | **YES** | Database RPC (`update_service_appointment_status` / `update_service_appointment_notes`; direct table UPDATE revoked) |
| **`service_appointments`** (Read) | No | No | **YES** | **YES** | PostgreSQL RLS (direct table write grants revoked) |
| **`workshop_settings`** (Read) | No | **YES** | **YES** | **YES** | PostgreSQL RLS |
| **`workshop_settings`** (Update Capacity) | No | No | No | **YES** | Database RPC (`set_workshop_session_capacity`; direct table UPDATE revoked) |
| **`service_job_cards`** (Create/Update) | No | No | **YES** (Operational stages)| **YES** | PostgreSQL RLS |
| **`service_job_cards`** (Read) | No | No | **YES** | **YES** | PostgreSQL RLS |
| **`spare_parts_catalog`** (Read) | **YES** (Active items) | **YES** | **YES** | **YES** | PostgreSQL RLS |
| **`spare_parts_catalog`** (Update) | No | No | No | **YES** | PostgreSQL RLS |
| **`user_profiles`** (Read) | No | **Colleague names** | **Colleague names** | **ALL** | PostgreSQL RLS |
| **`user_profiles`** (Invite/Role Edit) | No | No | No | **YES** | Supabase Admin API |
| **`consent_logs`** (Read) | No | No | No | **YES** | PostgreSQL RLS (`owner` only) |
| **`consent_logs`** (Update/Delete)| No | **PROHIBITED** | **PROHIBITED** | **PROHIBITED** | SQL Grants Revoked |

> [!IMPORTANT]
> **Direct Table Write Revocation for `service_role` (Countering `BYPASSRLS`):**
> Because `service_role` possesses `BYPASSRLS` in Supabase, Row Level Security policies alone cannot protect `public.service_appointments` or `public.workshop_settings` against direct writes by backend scripts or server actions. In addition to revoking write grants from `anon` and `authenticated`, PostgreSQL table `INSERT, UPDATE, DELETE` permissions on `service_appointments` and `workshop_settings` are **strictly revoked from `service_role`**. All mutations must be mediated exclusively through `SECURITY DEFINER` RPCs owned by `postgres`. Direct superuser access via `psql` is classified as a trusted administrative operator outside the ordinary application threat boundary.

---

## 6. Supabase & PostgreSQL Security Architecture

### 6.1 Authoritative Identity & Stale JWT Mitigation
1. **Single Source of Truth:** `public.user_profiles` is the authoritative source for staff identity, assigned role (`role`), and operational status (`is_active`).
2. **Mitigation of Stale JWT Claims:**
   - Relying exclusively on `(auth.jwt() -> 'app_metadata' ->> 'role')` creates a vulnerability where demoted or deactivated staff retain access until their 1-hour JWT expires.
   - For privileged staff operations, RLS policies must evaluate active status and role via a fast PostgreSQL helper function:
     ```sql
     CREATE OR REPLACE FUNCTION public.current_staff_role()
     RETURNS TEXT
     LANGUAGE sql
     STABLE
     SECURITY DEFINER
     SET search_path = ''
     AS $$
       SELECT role FROM public.user_profiles
       WHERE id = auth.uid() AND is_active = true;
     $$;
     ```
   - **Security Definer Risk Mitigation:**
     - *Hardened Empty `search_path` (Anti-Shadowing Defense):* The function explicitly mandates `SET search_path = ''` (empty search path). In PostgreSQL, even if `search_path` is set to `public`, PostgreSQL automatically searches the session's temporary schema (`pg_temp`) first for unqualified objects. Setting an empty search path completely disables unqualified object resolution, neutralizing temporary-table shadowing and search-path injection exploits at the engine level. Every object referenced in the function body must be explicitly schema-qualified (`public.user_profiles`, `auth.uid()`).
     - *Status Check:* Returns `NULL` immediately if `is_active = false`.
   - **PostgREST Schema Exposure & Isolation Strategy:**
     - *Preferred Architectural Approach (Private Schema):* Where supported by the target Supabase project configuration, define the helper in a dedicated private internal schema (e.g., `auth_helpers.current_staff_role()` or `app_private.current_staff_role()`). The Supabase PostgREST configuration variable (`pgrst.db_schemas` or `db-schemas`) must be explicitly configured to expose only `public` and **strictly exclude** the private helper schema. By excluding `auth_helpers` from PostgREST exposure, the helper cannot be invoked as an HTTP RPC endpoint (`/rest/v1/rpc/...`), eliminating external attack surface while remaining fully executable by PostgreSQL's internal query engine for RLS policy evaluation.
       > [!NOTE]
       > Whether custom schemas can be excluded from PostgREST depends on the specific Supabase deployment tier and configuration tooling. This requirement must be verified during deployment setup; it has not been pre-verified or tested in this task.
     - *Standard Single-Schema Fallback (`public` schema):* In standard Supabase deployments where custom database schemas require extra configuration, defining the function in `public` is permissible only under strict ownership, empty search-path, and least-privilege execution constraints:
       ```sql
       REVOKE EXECUTE ON FUNCTION public.current_staff_role() FROM PUBLIC, anon;
       GRANT EXECUTE ON FUNCTION public.current_staff_role() TO authenticated;
       ```
       - **Intended Caller & Exposure Surface Analysis:** Granting `EXECUTE` to `authenticated` must not be assumed safe without analyzing the execution surface:
         - *Intended Caller:* The PostgreSQL query engine when evaluating Row Level Security policies on behalf of logged-in staff sessions (`SELECT ... WHERE leads.id ...`), and trusted server actions verifying caller authorization.
         - *HTTP RPC Surface:* Because PostgREST exposes all public functions with execute grants, an authenticated staff member could invoke `POST /rest/v1/rpc/current_staff_role` over HTTP.
         - *Exposure & Mutation Assessment:* The function accepts zero arguments, performs zero data mutations (`STABLE`), and strictly executes `WHERE id = auth.uid() AND is_active = true`. It cannot accept an arbitrary user ID, cannot query other staff rows, cannot access credentials, password hashes, or customer PII, and returns `NULL` if the caller is deactivated. Calling the function over HTTP reveals only the authenticated user's own operational role string (e.g., `'sales_consultant'`). Because callers can only observe their own verified role, this exposure is bounded and cannot be leveraged for lateral enumeration or privilege escalation.
     - *Prevention of Recursive RLS Loops:* RLS policies on `public.user_profiles` must **never** call `current_staff_role()`. Because `current_staff_role()` is `SECURITY DEFINER` and owned by the table owner (`postgres`), it bypasses RLS on `user_profiles` when querying `role`, cleanly avoiding recursive loop errors (`54001`).
3. **Session Revocation Realism:**
   - Demoted or deactivated staff are **immediately blocked at the database level** because `current_staff_role()` returns `NULL`.
   - Complete browser session revocation requires calling `auth.admin.signOut(user_id)` via the Supabase Admin API in trusted server code.

### 6.2 Escalation Prevention, SQL Grants & RPC Mutation Architecture

#### Distinction of PostgreSQL & Supabase Security Layers
In Supabase PostgreSQL architecture, four distinct privilege layers interact:
1. **Connection & Context Roles (`anon`, `authenticated`, `service_role`):**
   - `anon`: Unauthenticated public client requests.
   - `authenticated`: Logged-in staff members holding valid Supabase GoTrue JWTs (`auth.uid()` present).
   - `service_role`: Privileged administrative client utilized exclusively by server-side code (Next.js Server Actions, Route Handlers) possessing `SUPABASE_SERVICE_ROLE_KEY`. In Supabase, `service_role` possesses the `BYPASSRLS` role attribute.
2. **PostgreSQL Table Grants (Layer 2 Coarse Privilege Boundary):**
   - `REVOKE INSERT, UPDATE, DELETE ON public.service_appointments, public.workshop_settings FROM anon, authenticated, service_role;`
   - *Critical Architecture Rationale:* Because `service_role` possesses `BYPASSRLS`, RLS policies alone cannot prevent direct table mutations from server-side code. Revoking table-level SQL grants at Layer 2 ensures that neither client code nor server-side actions can directly write to these tables. Any direct `INSERT/UPDATE/DELETE` fails immediately at the PostgreSQL engine level (`ERROR 42501`).
3. **Row Level Security (RLS) Policies (Layer 3 Fine-Grained Row Filtering):**
   - Applies to `SELECT` operations for `authenticated` staff. Direct write RLS policies are unreachable because Layer 2 blocks direct writes.
4. **Function Execution Grants (Layer 4 Controlled Mutation Routines):**
   - Fine-grained control over which database roles may execute mutation RPCs. All mutation routines run with `SECURITY DEFINER` owned by the table owner (`postgres`), granting them elevated rights to mutate rows internally only after validating caller authorization and executing the mandatory configuration-locking protocol.

#### Escalation Protections Across Entities
- Client self-registration is permanently disabled in Supabase GoTrue settings.
- Direct table write access (`INSERT, UPDATE, DELETE`) is revoked from `anon` across all tables. Public lead submissions are mediated strictly by Next.js Server Actions with Turnstile validation.
- Staff members cannot modify `public.user_profiles.role` or `is_active`. RLS policies on `user_profiles` allow staff to update only their own contact phone and display name. Owner updates are executed via administrative server actions.

#### Controlled Mutation RPCs & Execution Grants
All mutations on `public.service_appointments` and `public.workshop_settings` execute exclusively via dedicated database RPCs:
- `public.book_service_appointment(...)`
- `public.reschedule_service_appointment(...)`
- `public.update_service_appointment_status(...)`
- `public.update_service_appointment_notes(...)`
- `public.set_workshop_session_capacity(...)`

Each routine satisfies strict implementation hardening:
- **Ownership & Mode:** Owned by `postgres` (or `supabase_admin`) and defined with `SECURITY DEFINER`.
- **Hardened Empty `search_path`:** Mandatory `SET search_path = ''` to prevent search-path injection and temporary-table shadowing (`pg_temp`). All references are fully schema-qualified (`public.service_appointments`, `public.workshop_settings`, `public.current_staff_role()`, `auth.uid()`).
- **Restricted Execution Grants:**
  ```sql
  REVOKE EXECUTE ON FUNCTION public.book_service_appointment FROM PUBLIC, anon;
  GRANT EXECUTE ON FUNCTION public.book_service_appointment TO authenticated, service_role;

  REVOKE EXECUTE ON FUNCTION public.reschedule_service_appointment FROM PUBLIC, anon;
  GRANT EXECUTE ON FUNCTION public.reschedule_service_appointment TO authenticated, service_role;

  REVOKE EXECUTE ON FUNCTION public.update_service_appointment_status FROM PUBLIC, anon;
  GRANT EXECUTE ON FUNCTION public.update_service_appointment_status TO authenticated, service_role;

  REVOKE EXECUTE ON FUNCTION public.update_service_appointment_notes FROM PUBLIC, anon;
  GRANT EXECUTE ON FUNCTION public.update_service_appointment_notes TO authenticated, service_role;

  REVOKE EXECUTE ON FUNCTION public.set_workshop_session_capacity FROM PUBLIC, anon;
  GRANT EXECUTE ON FUNCTION public.set_workshop_session_capacity TO authenticated, service_role;
  ```
  `anon` is permanently denied execute access. Anonymous HTTP requests cannot call these functions via `/rest/v1/rpc/...`.
- **Dynamic Caller Authorization (No Client-Supplied Roles):**
  - Parameter lists never accept client-asserted roles (e.g., `p_is_owner` or `p_role`).
  - Under authenticated staff context (`auth.uid() IS NOT NULL`):
    - `set_workshop_session_capacity` requires `public.current_staff_role() = 'owner'` (raises `42501` if non-owner).
    - Status transitions, rescheduling, and notes updates require `public.current_staff_role() IN ('service_advisor', 'owner')` (raises `42501` if unauthorized).
    - `book_service_appointment` permits intake booking by `service_advisor` or `owner`.
  - Under server-role context (`auth.uid() IS NULL` / Server Tier):
    - `book_service_appointment` accepts verified public bookings after server-side Turnstile and Zod validation.
    - Owner-only operations via Server Actions require prior server-side session authentication.

#### Privileged Database Operator Boundary
Direct superuser access via `psql` (using `postgres` or `supabase_admin` administrative credentials) is explicitly classified as a **trusted privileged operator outside the ordinary application threat boundary**. Ordinary application code and server actions do not possess database superuser credentials and cannot execute direct superuser DML. Privileged operations are governed by infrastructure key management, separation of duties, and administrative audit logging.

#### Live Verification Notice
*These SQL table grant revocations, SECURITY DEFINER execution grants, and concurrency locking behaviors are architectural specifications. Permissions and concurrency safety have not been tested or proven against a live Supabase project.*

---

## 7. Data Lifecycle, Privacy & Retention Mechanics

### 7.1 Consent Capture & Operational Opt-Out
- Public submissions record submission-time consent declarations immutably in `public.consent_logs` along with a salted SHA-256 hash of the client IP (`client_ip_hash`).
- When a customer opts out of marketing communications, `public.leads.opt_in_marketing` is set to `false`, immediately excluding them from promotional campaign exports.

### 7.2 Staff-Assisted Privacy Requests & Activity Log Scrubbing
1. Customer requests erasure/redaction via verified dealership contact.
2. The `owner` executes the redaction workflow from the management portal.
3. **Redaction Execution:**
   - In `public.leads`: `customer_name` and `customer_phone` are overwritten with `'[REDACTED]'`, `customer_notes` cleared to `NULL`, and `is_redacted = true`. The phone hash (`customer_phone_hash`) is retained to prevent duplicate lead resurrection while keeping raw contact numbers unrecoverable.
   - In `public.lead_activity_log`: Historical log records are sanitized by replacing exact customer name and phone matches with `'[REDACTED]'`, and flagging `is_redacted = true`.
   - **Audit Trade-Off & Prose Limitation:** Automated regex scrubbing cannot guarantee 100% removal of contextual PII written in arbitrary free-text notes without damaging historical audit integrity. Dealership staff must be trained not to record excessive sensitive personal data in operational follow-up notes.
   - An immutable entry is written to `public.lead_activity_log` documenting the administrative redaction event and staff author.

### 7.3 Unverified Statutory Retention & Invoicing Scope
- **Legal Disclaimer:** Claims regarding specific statutory retention periods (such as a 6-year GST retention requirement) are **unverified design proposals** in this specification and must not be treated as established legal requirements without authoritative review by the showroom owner's legal and tax counsel.
- **Configurable Retention:** The retention duration for unconverted leads (e.g., 180 vs 365 days) remains a configurable system parameter pending owner review of annual festival buying cycles.

---

## 8. System Invariants, Acceptance Criteria & Test Scenarios

### 8.1 Critical System Invariants
1. **Zero Double-Booking of Physical Units:** No two active bookings may hold the same `(unit_id, booking_date, slot_window)`.
2. **At Most One Job Card per Appointment:** An appointment record can convert to at most one job card (`UNIQUE(appointment_id)` WHERE `appointment_id IS NOT NULL`).
3. **Least Privilege & Role Isolation:** Sales staff cannot read workshop job cards; Service staff cannot read sales leads; neither can read dealership profit margins.
4. **Audit Immutability:** Entries in `public.lead_activity_log` and `public.consent_logs` cannot be updated or deleted through standard API operations.
5. **PII-Free Public Tokens:** Public reference tokens must never encode phone numbers, customer names, or vehicle registration plates.

### 8.2 Unresolved Business Decisions Blocking Final Implementation
1. **Test-Ride Demo Fleet Inventory:** The exact models, registration plates, and colors of demo bikes physically maintained at the showroom (blocks seeding `public.test_ride_units`).
2. **Service Bay Capacity ($N$):** The verified number of hydraulic service bays and technicians (provisional default set to 4 bikes per session across 2 bays).
3. **Advance Notice Booking Windows:** Confirmation whether same-day online service bookings are permitted or whether a 24-hour advance cutoff rule is enforced.
4. **Official Invoicing Ownership:** Confirmation whether legal tax invoices will be issued through Yamaha Y-DMS / Tally, or whether this portal is expected to generate legal tax invoices.
5. **Customer Data Retention Window:** Showroom owner determination of retention duration for unconverted leads (e.g., 180 days vs 365 days).
6. **Doorstep Vehicle Pickup Feasibility:** Confirmation whether pickup/drop service is operationally supported immediately or deferred.
7. **Telecom DLT SMS / WhatsApp Registration:** Status of telecom DLT entity registration and template approval under Indian TRAI regulations.
8. **Showroom Statutory Identity:** Legal business entity name, 15-digit GSTIN, and physical address for tax invoice generation.

---

*End of Specification — Prepared by Laptop B (Senior Database Architect)*
