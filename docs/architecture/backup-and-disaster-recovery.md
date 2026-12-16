# MVP Backup & Disaster-Recovery Specification

**Document:** `docs/architecture/backup-and-disaster-recovery.md`  
**Governing Documents:** [`PROJECT_CONTEXT.md`](../../PROJECT_CONTEXT.md), [`AGENTS.md`](../../AGENTS.md), [`docs/architecture/backend-requirements.md`](backend-requirements.md), [`docs/architecture/data-model-and-permissions.md`](data-model-and-permissions.md), [`docs/architecture/02-auth-and-rls-security-spec.md`](02-auth-and-rls-security-spec.md), [`docs/architecture/showroom-owner-decisions.md`](showroom-owner-decisions.md)  
**Author:** Laptop B (Backend Architecture & Security Team)  
**Target Audience:** Showroom Owner, Technical Maintainers, Deployment Engineers  
**Status:** Architecture Proposal & Specification (Proposed for MVP — Not Implemented or Tested)  
**Date:** October 2026  

---

## 1. Scope & Current Project State

### 1.1 Document Purpose
This document establishes the proposed Backup and Disaster-Recovery (DR) strategy for the upcoming Minimum Viable Product (MVP) backend of the Yamaha Motorcycle Showroom & Service dealership web portal. It provides dealership management and technical maintainers with a clear, practical plan to safeguard customer records, restore service after an outage, and prevent catastrophic data loss.

### 1.2 Production recovery checkpoint

On December 16, a read-only check of the live Yamaha Supabase project confirmed migration `20261216065917` and RLS on all 17 inspected application tables. The inventory includes Auth-linked profiles, `sales_leads`, `service_appointments`, `customer_records`, `workshop_job_cards`, inventory, finance, invoices, payments, and audit records. The remainder of this document describes the original proposal and includes table names from the proposed schema. Use the [production database architecture](../reports/codex-audit/DATABASE_ARCHITECTURE.md) for current names and migration mappings.

| Recovery step | Verification needed |
|---|---|
| Identify a usable backup | Record the last restorable timestamp and retention from the production project's Backups page. Confirm whether point-in-time recovery and independent backups are configured. [Supabase backups](https://supabase.com/docs/guides/platform/backups) |
| Verify a restore | Select a recovery target before starting. Compare migration versions and aggregate row counts, then verify Auth-to-profile links, customer access, job and appointment links, and invoice and payment totals. Account for retained `QA-20261216-7E91` records. |
| Verify an app rollback | Record the current and previous successful deployment IDs and confirm the earlier app supports the live database schema. Verify public routes, callback handling and signed-in dashboards after rollback. Database recovery is a separate operation. [Vercel Instant Rollback](https://vercel.com/docs/instant-rollback) |

Backup availability and recovery time remain unverified. A restore rehearsal has no approved recovery target, and hosted deployment inspection requires Vercel team access.

---

## 2. Data Categories & Recovery Priorities

To design a proportionate disaster-recovery plan for a small dealership (1 Owner, 3–5 operational staff), data assets are categorized by their operational impact if lost or corrupted:

```
┌────────────────────────────────────────────────────────────────────────┐
│ Tier 1: Mission-Critical (Immediate Operational Paralysis if Lost)     │
│ - Active Service Appointments (public.service_appointments)             │
│ - Active Repair Job Cards (public.service_job_cards)                   │
│ - Upcoming Test-Ride Bookings (public.test_ride_bookings)              │
├────────────────────────────────────────────────────────────────────────┤
│ Tier 2: High Business Value (Commercial & Customer Relationship Risk) │
│ - Customer Leads & Inquiries (public.leads)                            │
│ - Follow-Up Notes & Activity Logs (public.lead_activity_log)            │
│ - Staff Profiles & Operational Roles (public.user_profiles)            │
├────────────────────────────────────────────────────────────────────────┤
│ Tier 3: Regulatory & Compliance Records (Audit Trail Requirements)     │
│ - Privacy & Marketing Consent Logs (public.consent_logs)               │
├────────────────────────────────────────────────────────────────────────┤
│ Tier 4: Reference & Configuration Data (Easily Reconstructed)         │
│ - Workshop Capacity Settings (public.workshop_settings)                │
│ - Physical Demo Units Inventory (public.test_ride_units)               │
│ - Genuine Spare Parts Catalog (public.spare_parts_catalog)             │
└────────────────────────────────────────────────────────────────────────┘
```

### Detailed Impact Assessment by Category

1. **Active Workshop Appointments (`public.service_appointments`):**
   - *Operational Impact:* **Critical.** Losing upcoming appointment records means service advisors will not know which customers are scheduled to arrive, causing bay overbooking, customer disputes at reception, and mechanic scheduling chaos.
2. **Active Workshop Job Cards (`public.service_job_cards`):**
   - *Operational Impact:* **Critical.** Motorcycles physically admitted to the workshop rely on job cards to track reported customer defects, assigned mechanics, and repair stages (`Received` $\rightarrow$ `Delivered`). Losing active job cards halts workshop deliveries and billing.
3. **Test-Ride Bookings & Demo Units (`public.test_ride_bookings`, `public.test_ride_units`):**
   - *Operational Impact:* **High.** Losing upcoming test-ride bookings leads to double-booking demo motorcycles, missed customer appointments, and negative customer first impressions.
4. **Customer Leads & Inquiries (`public.leads`):**
   - *Operational Impact:* **High.** Prospective vehicle buyers, finance inquiries, and parts requests represent potential revenue. Unconverted leads represent active sales pipeline investments.
5. **Staff Activity History (`public.lead_activity_log`):**
   - *Operational Impact:* **Moderate-to-High.** Contains staff interaction notes, customer price expectations, and follow-up deadlines. Losing logs harms sales follow-up continuity.
6. **Privacy Consent Logs (`public.consent_logs`):**
   - *Operational Impact:* **Moderate (Compliance).** Immutably captures submission-time consent versions and hashed client IP addresses. Losing logs degrades historical compliance audit readiness under DPDP principles.
7. **Staff Identity & Authoritative Roles (`public.user_profiles`):**
   - *Operational Impact:* **Moderate.** Controls Row Level Security (RLS) role checks (`owner`, `sales_consultant`, `service_advisor`). Losing profiles locks staff out until re-seeded.
8. **Workshop Settings (`public.workshop_settings`):**
   - *Operational Impact:* **Low.** Singleton configuration row storing the active session capacity limit ($N$). Can be re-inserted in seconds.
9. **Spare Parts Catalog (`public.spare_parts_catalog`):**
   - *Operational Impact:* **Low.** Reference SKUs, part descriptions, and indicative prices can be quickly re-seeded from dealership parts price sheets.

---

## 3. Recovery Objectives: RPO & RTO

Disaster recovery readiness is measured using two industry-standard metrics:

- **Recovery Point Objective (RPO):** *"How much data can the business afford to lose in terms of time?"*  
  RPO represents the maximum age of data that must be restored from backup after a catastrophic event. For example, an RPO of 24 hours means the dealership might lose up to 1 day's worth of new inquiries or status updates recorded since the last nightly backup.
- **Recovery Time Objective (RTO):** *"How quickly must the business restore operations?"*  
  RTO represents the maximum acceptable duration of system downtime from the moment a disaster is declared to the moment the database is back online and accepting traffic.

### Proposed Recovery Targets (For Showroom Owner Discussion)

The following targets are **provisional technical proposals for owner review**, not contractual service level agreements:

| Metric | Proposed MVP Baseline (Nightly Snapshots) | Proposed High-Resilience Alternative (Continuous Archiving / PITR) |
|---|---|---|
| **RPO (Maximum Data Loss Window)** | **$\le$ 24 Hours** | **$\le$ 5 to 15 Minutes** |
| **RTO (Maximum Downtime Window)** | **$\le$ 2 Hours** | **$\le$ 1 Hour** |
| **Hosting Plan Requirement** | Standard Managed PostgreSQL / Supabase Base Tier | Paid Supabase Tier + Point-In-Time Recovery (PITR) Add-on |
| **Estimated Infrastructure Complexity** | **Low:** Nightly automated dumps + offsite bucket copy. | **Moderate:** Continuous Write-Ahead Logging (WAL) stream. |
| **Operational Impact of 24h Loss** | Staff must manually re-contact customer leads and re-enter appointment bookings submitted within the last 24 hours. | Near-zero transaction loss; bookings up to minutes before crash are preserved. |

### Cost & Operational Trade-Off Analysis
- **The Case for the Proposed MVP Baseline (24h RPO / 2h RTO):** For a single-location showroom with 3–5 staff members handling ~10–25 inquiries and bookings per day, a 24-hour RPO is manageable. In the rare event of a database crash, staff can switch to manual intake sheets for 2 hours and call back customers from that day. This keeps hosting subscription costs minimal.
- **The Case for Continuous Archiving (PITR):** If online bookings become high-volume and losing a single customer booking is unacceptable, dealership leadership can approve upgrading to continuous archiving (PITR). This decision depends on the owner's hosting budget.

---

## 4. Proposed Backup Strategy

When the Supabase PostgreSQL backend is provisioned, the backup strategy must combine **managed host snapshots** with **independent offsite logical backups** to guard against vendor outages, account compromise, or catastrophic accidental deletion.

```
┌────────────────────────────────────────────────────────────────────────┐
│ Primary Database (Managed Supabase PostgreSQL in Production)           │
└───────────────────┬────────────────────────────────┬───────────────────┘
                    │                                │
                    ▼                                ▼
┌──────────────────────────────────────┐  ┌──────────────────────────────┐
│ Host-Level Backups (Supabase Native) │  │ Offsite Logical Backups      │
│ - Daily physical snapshots           │  │ - Scheduled pg_dump script   │
│ - Managed by hosting infrastructure  │  │ - Encrypted with AES-256     │
│ - Retention subject to plan tier     │  │ - Stored in separate cloud   │
└──────────────────────────────────────┘  │   bucket (AWS S3 / Cloudflare│
                                          │   R2 / Google Cloud Storage) │
                                          │ - Write-Once (Object Lock)   │
                                          └──────────────────────────────┘
```

### 4.1 Dual-Tier Backup Architecture

1. **Tier 1: Hosting Provider Native Backups (Supabase):**
   - The specific automated snapshot frequency and retention window must be verified against the final chosen hosting plan (e.g., Free vs. Pro tier differences; never assume automated backups exist without checking subscription terms).
   - Used for rapid self-service restoration via the hosting dashboard in routine hardware or infrastructure failure scenarios.
2. **Tier 2: Independent Offsite Logical Backups (`pg_dump`):**
   - An automated background worker or secure cron script executes a logical database dump (`pg_dump -Fc` or compressed `.sql.gz`) on a daily schedule.
   - The dump is exported to a completely independent cloud storage provider (e.g., AWS S3, Cloudflare R2, or Google Cloud Storage) located in a separate region.
   - *Rationale:* Protects the dealership if the primary Supabase account is locked, compromised, or experiences an catastrophic regional outage.

### 4.2 Security, Encryption & Access Controls

- **Encryption in Transit & at Rest:** All backups must be encrypted in transit using TLS 1.3 and encrypted at rest using AES-256 (via server-side KMS keys or client-side GPG encryption prior to upload).
- **Separation of Production Credentials:** The offsite backup storage bucket must use dedicated service credentials. The application database connection string and `SUPABASE_SERVICE_ROLE_KEY` must **never** hold read, write, or delete permissions on the backup bucket.
- **Access Control & Least Privilege:** Only the designated Technical Maintainer and Showroom Owner hold administrative credentials to access the backup storage bucket. Operational staff accounts hold zero access.
- **Protection Against Ransomware & Accidental Deletion (Object Lock):** The offsite storage bucket should be configured with **Object Lock / Versioning in Compliance Mode (WORM: Write Once, Read Many)** for a minimum of 14 days. Once written, a backup file cannot be overwritten, modified, or deleted by any compromised API key or rogue administrator.
- **Proposed Retention Schedule (Provisional):**
  - Daily backups: Retained for 14 days.
  - Weekly backups: Retained for 4 weeks.
  - Monthly archives: Retained for 3 months (or longer if advised by legal/tax counsel).

---

## 5. Restore Procedure (Incident Runbook)

> [!CAUTION]
> **Cardinal Disaster Recovery Rule:**  
> **NEVER attempt disaster recovery by overwriting the existing production database in place.**  
> Always restore the backup into a fresh, isolated staging database instance. Overwriting production destroys forensic evidence, risks compounding data corruption, and makes rollback impossible if the backup itself is damaged.

### Step-by-Step Restoration Runbook

```mermaid
flowchart TD
    Step1["1. Declare Incident & Appoint Lead"] --> Step2["2. Secure Environment & Put Up Maintenance Banner"]
    Step2 --> Step3["3. Identify Clean Recovery Snapshot"]
    Step3 --> Step4["4. Restore into Isolated Staging Database"]
    Step4 --> Step5["5. Execute Invariant & Security Verification Suite"]
    Step5 --> Step6{"Passes Verification?"}
    Step6 -- No --> Step3
    Step6 -- Yes --> Step7["6. Present Evidence & Obtain Owner Sign-Off"]
    Step7 --> Step8["7. Production DNS / Secret Cutover"]
    Step8 --> Step9["8. Reopen Traffic & Conduct Post-Mortem"]
```

#### Step 1: Declare Incident & Appoint Incident Lead
- The Showroom Owner or Technical Maintainer formally declares a database outage or data corruption event.
- The Technical Maintainer is designated as Incident Lead with sole operational authority to execute the recovery.

#### Step 2: Secure Environment & Containment
- If data corruption or unauthorized tampering is suspected, immediately rotate administrative credentials and database passwords.
- Switch the public website to a static maintenance notice (*"Showroom booking system temporarily undergoing maintenance. For urgent service, please call the showroom directly."*). This prevents new customer submissions from being lost during restoration.

#### Step 3: Identify the Recovery Point
- Locate the most recent uncorrupted backup from either the Supabase snapshot catalog or the independent offsite storage bucket.
- Verify the backup file integrity and checksum (e.g., `SHA-256`).

#### Step 4: Restore into an Isolated Staging Instance
- Provision a clean, empty PostgreSQL instance (isolated from production).
- Import the backup dump into the isolated instance using `pg_restore`.

#### Step 5: Verify Data Integrity & Security Invariants Before Cutover
Before any live customer or staff traffic is redirected to the restored database, the Incident Lead must execute the following five verification gates:

1. **Table Schema & Row Count Check:** Verify that all 9 relational entities (`public.leads`, `service_appointments`, `service_job_cards`, `test_ride_bookings`, `test_ride_units`, `spare_parts_catalog`, `consent_logs`, `lead_activity_log`, `user_profiles`) and the singleton configuration table `public.workshop_settings` exist with expected row counts.
2. **Layer 2 SQL Grant Revocation Check:** Verify that direct table writes (`INSERT, UPDATE, DELETE`) on `public.service_appointments` and `public.workshop_settings` remain strictly revoked from `anon`, `authenticated`, and `service_role`.
3. **Layer 3 Row Level Security (RLS) Policy Check:** Verify that RLS is enabled and forced on all sensitive tables (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`), and that role segregation policies block unauthorized cross-role queries.
4. **Workshop Capacity Invariant Check:** Execute validation query ensuring that no two active appointments share `(appointment_date, session_window, assigned_slot_number)` and that all active slots satisfy $1 \le \text{assigned\_slot\_number} \le N$.
5. **Consent & Audit Immutability Check:** Verify that `public.consent_logs` and `public.lead_activity_log` match parent lead records and contain zero nullified compliance records.

#### Step 6: Obtain Leadership Sign-Off
- The Incident Lead presents the verification report (restore timestamp, row counts, invariant check results) to the Showroom Owner.
- The Showroom Owner reviews the report and gives explicit authorization to cut over.

#### Step 7: Production Cutover
- Update application server environment variables (`DATABASE_URL`, Supabase project URL and API keys) in the Next.js production hosting dashboard (e.g., Vercel / Cloudflare).
- Invalidate server caches, restart application instances, and execute a live smoke test using internal staff credentials.

#### Step 8: Reopen Traffic & Post-Mortem
- Remove the maintenance banner and resume normal public booking intake.
- Document the incident timeline, root cause, data loss window (actual RPO), downtime duration (actual RTO), and corrective measures in an incident post-mortem report.

---

## 6. Responsibilities & Incident Communication

### 6.1 Role & Responsibility Matrix

| Role | Key Incident Responsibilities |
|---|---|
| **Showroom Owner / General Manager** | - Formally declares business downtime and authorizes recovery operations.<br>- Makes business decisions regarding offline counter operations.<br>- Approves final cutover sign-off based on technical verification evidence.<br>- Authorizes official customer and staff communications. |
| **Technical Maintainer / DevOps Lead** | - Acts as Incident Lead during technical recovery.<br>- Executes restoration runbook into isolated staging instance.<br>- Executes invariant verification suite (RLS, grants, slot capacity).<br>- Rotates compromised credentials and manages hosting provider support.<br>- Authors post-mortem report and maintains backup scripts. |
| **Service Advisors & Sales Staff** | - Switch immediately to physical paper intake sheets during downtime.<br>- Record walk-in and phone customer details (name, phone, bike model, time).<br>- Avoid quoting unverified slot bookings until system is restored.<br>- Back-enter manual intake sheets into portal once restored. |

### 6.2 Incident Communication Considerations

- **Staff Communication:** The Owner informs staff immediately via the showroom internal communication channel (e.g., morning briefing or WhatsApp group): *"The booking portal is undergoing technical recovery. Please use manual intake logbooks for all customer arrivals until further notice."*
- **Customer Communication:** Transparent, professional handling:
  - If the database is restored to a snapshot from the previous night, any online bookings submitted during the outage window will not appear in the restored database.
  - Staff will review phone logs or incoming customer calls to identify missing bookings, contact affected customers, and politely re-confirm their arrival time.
- **Legal Notification Boundary Notice:**  
  > [!NOTE]
  > This specification does not make speculative claims regarding statutory data-breach reporting timelines under the DPDP Act 2023 or CERT-In directives. In the event of an incident involving suspected unauthorized data exfiltration or cyberattack, the Showroom Owner must consult legal counsel to determine mandatory regulatory notification obligations based on verified incident facts.

---

## 7. Verification Schedule & Acceptance Criteria

A disaster recovery plan that has never been tested cannot be trusted during a real crisis. The following testing schedule is proposed:

### 7.1 Proposed Drill Schedule & Record Template

| Drill ID | Test Type | Frequency | Target Objective | Execution Status |
|---|---|---|---|---|
| **DR-01** | **Offsite Backup Restoration Drill** | Semi-Annual (Every 6 Months) | Restore latest offsite dump into isolated staging instance; verify row counts and slot invariants within target RTO ($\le 2$ hours). | `Not performed` |
| **DR-02** | **Credential Rotation & Failover Drill** | Annual (Every 12 Months) | Simulate compromised database credentials; rotate keys, update environment variables, and verify application reconnects without data corruption. | `Not performed` |

### 7.2 Drill Execution Record

For every restore drill executed, the maintainer must log evidence in this permanent register:

```
Drill Identifier: [e.g., DR-01-2026-OCT]
Drill Date & Time: [Date, Start Time, End Time]
Incident Lead: [Name & Title]
Backup Snapshot Used: [Timestamp & SHA-256 Hash of Backup File]
Measured RTO (Time to Complete Restore): [e.g., 42 minutes]
Measured Data Gap (RPO Evaluation): [e.g., 6 hours]
Verification Gates Passed:
  [ ] Table schema and row counts verified
  [ ] Layer 2 SQL table grants verified (service_appointments DML revoked)
  [ ] Layer 3 Row Level Security (RLS) active and verified
  [ ] Workshop capacity slot invariants validated (0 collisions, 0 out-of-range slots)
  [ ] Privacy consent logs and audit trails intact
Drill Outcome: [Successful / Remediations Required]
Sign-off: [Showroom Owner Signature / Approval Date]
```

---

## 8. Open Decisions & Next Steps

Before this backup and disaster recovery plan can be finalized and operationalized, the following decisions and technical dependencies must be addressed:

### 8.1 Showroom Owner Decisions
1. **Approval of Target RPO & RTO:** Confirm whether the proposed baseline ($\le 24$h RPO / $\le 2$h RTO via nightly backups) is acceptable, or if continuous point-in-time recovery (PITR) is required.
2. **Hosting & Infrastructure Budget:** Approve the hosting subscription tier and budget for offsite cloud backup storage (e.g., AWS S3 / Cloudflare R2).
3. **Designation of Primary Incident Contacts:** Formally designate the emergency technical lead and secondary owner contact for out-of-hours incidents.

### 8.2 Technical & Deployment Dependencies
1. **Hosting Plan Selection:** Review and confirm the specific backup capabilities, automated snapshot frequency, and retention policies provided by the chosen Supabase project tier.
2. **Automated Dump Script Setup:** Implement and test an automated scheduled script (`pg_dump`) exporting encrypted dumps to the offsite storage bucket.
3. **Bucket Object Lock Configuration:** Configure the offsite storage bucket with WORM retention rules to protect against ransomware.
4. **Initial Baseline Restore Test:** Once the production database is first seeded, execute a live baseline restore drill to empirically verify RTO and record the first entry in the drill register.

---

*End of Specification — Prepared by Laptop B (Backend Architecture & Security Team)*
