# Showroom Owner Decision Checklist & Operational Register

**Document:** `docs/architecture/showroom-owner-decisions.md`  
**Governing Documents:** [`PROJECT_CONTEXT.md`](../../PROJECT_CONTEXT.md), [`AGENTS.md`](../../AGENTS.md), [`docs/architecture/backend-requirements.md`](backend-requirements.md), [`docs/architecture/data-model-and-permissions.md`](data-model-and-permissions.md), [`docs/architecture/02-auth-and-rls-security-spec.md`](02-auth-and-rls-security-spec.md)  
**Author:** Laptop B (Backend Architecture & Security Team)  
**Target Audience:** Showroom Owner, General Manager, Dealership Leadership  
**Status:** Active Decision Register (All 8 items initially `Pending`)  
**Date:** October 2026  

---

## 1. Executive Overview for Dealership Leadership

The web application developed for your Yamaha motorcycle showroom currently features a complete public user interface, vehicle catalog, telemetry comparison tools, and workshop service previews. In addition, the underlying database schema and security architecture have been fully designed.

Before connecting live database services, enabling online customer bookings, and issuing staff accounts, **eight critical operational decisions** must be reviewed and confirmed by dealership leadership.

### Business Decisions vs. Technical & Regulatory Dependencies
To make your review straightforward and efficient, this document clearly distinguishes:
- **Business Operational Decisions:** Real-world showroom policies that only you and your management team can decide (e.g., physical working hours, dedicated demo bikes, service bay intake limits, invoicing workflows).
- **Technical & Regulatory Dependencies:** Software configurations, database security rules, and Indian statutory registrations (such as Telecom DLT registration, GSTIN validation, and privacy compliance) that depend on your operational choices.

> [!NOTE]
> **Provisional Engineering Proposals Notice:**  
> All numbers, hours, capacities, retention windows, and operational workflows described in this document and visible in website prototypes are **provisional engineering proposals and assumptions** created to develop the software. None of them represent approved dealership commitments until you explicitly confirm your choice in this register.

> [!IMPORTANT]
> **Legal & Tax Advisory Disclaimer:**  
> The technical engineering team provides software specifications only. The suggestions in this document regarding data retention windows under India's Digital Personal Data Protection (DPDP) Act 2023, Goods and Services Tax (GST) invoicing rules, and India Yamaha Motor franchise agreements do not constitute legal or tax advice. Dealership leadership must review and confirm compliance with qualified legal counsel and chartered accountants before finalizing these policies.

---

## 2. Executive Decision Register (Quick Snapshot)

| ID | Operational Area | Decision Required | Provisional Engineering Proposal (Unconfirmed) | Status |
|---|---|---|---|---|
| **DEC-01** | **Workshop Intake Capacity & Booking Windows** | Intake slots per session, number of working bays, session duration, and advance notice cutoff. | 4 bikes per session across 2 bays; 4 daily sessions; 2-hour advance cutoff. | `Pending` |
| **DEC-02** | **Physical Test-Ride Demo Fleet** | Registered demo models, registration numbers, colors, and public test-ride scope. | Flagship models available for 3 daily slots (morning, afternoon, evening). | `Pending` |
| **DEC-03** | **Official Invoicing & DMS Ownership** | Whether legal tax invoices remain in Yamaha Y-DMS / Tally or are issued via this portal. | Invoicing deferred to dealer DMS/Tally; portal manages scheduling and repair stages. | `Pending` |
| **DEC-04** | **Customer Data Retention & Privacy Policy** | Retention duration for unconverted sales leads before redaction (e.g., 6 vs. 12 months). | 180 days (6 months) for inactive leads; staff-assisted redaction on request (subject to legal review). | `Pending` |
| **DEC-05** | **Same-Day Service & Doorstep Pickup** | Offering doorstep pickup/drop service and allowing same-day service bookings. | Doorstep pickup deferred for MVP; same-day allowed with 2-hour cutoff. | `Pending` |
| **DEC-06** | **Dealership Statutory Identity & Contacts** | Verified trade name, 15-digit GSTIN, street address, official phone lines, and franchise code. | Neutral placeholder notices on all public contact cards (`isVerified = false`). | `Pending` |
| **DEC-07** | **SMS & WhatsApp Gateway Readiness** | Active Indian Telecom DLT registration, approved SMS templates, and chosen gateway provider. | In-app dashboard inbox for MVP; external SMS/WhatsApp decoupled until DLT ready. | `Pending` |
| **DEC-08** | **Staff Roles & Administrative Authority** | Staff user list, email accounts, and approval authority for capacity changes and cancellations. | 3-tier MVP role model (`owner`, `sales_consultant`, `service_advisor`). | `Pending` |

---

## 3. Detailed Decision Register

---

### DEC-01: Workshop Capacity, Working Bays, Session Duration & Booking Windows

#### Current behavior verified on December 16, 2026

The Customer portal and production booking function use six one-hour slots between 10:00 and 17:00 IST, excluding 13:00–14:00. Staff and Owners also have 13:00–14:00 and 17:00–18:00. The booking function rejects past dates using India time. Same-day requests remain eligible by date. The current implementation has no per-slot capacity, holiday closures, time-of-day cutoff, or Customer cancellation and rescheduling workflow.

| Rule | Decision needed |
|---|---|
| Schedule | Keep the current Customer and internal slots or provide the actual service desk schedule and closed days. |
| Capacity | Specify intake per slot, which statuses consume capacity, and whether walk-ins share it. |
| Same-day cutoff | Specify required notice in IST or whether customers must book for a later day. |
| Changes | Specify who can cancel or reschedule, which statuses can change, and when capacity is released. |

#### 1. Why this decision matters
Workshop capacity needs to match the service desk's ability to accept motorcycles. Capacity enforcement must reserve intake atomically once the showroom decides which appointment statuses consume a slot.

#### 2. The exact question to ask the owner
> *"How many physical hydraulic service bays and active mechanics operate simultaneously in your workshop, how many motorcycle intake appointments should the website accept for each 2.5-hour time window, and how far in advance must customers book their service?"*

#### 3. Available Choices & Supported Architecture Options
- **Session Intake Capacity ($N$):**
  - **Option 1A (Provisional Engineering Proposal):** Accept a maximum of **4 customer bikes per session** (provisional assumption based on 2 working bays handling parallel inspections and periodic maintenance).
  - **Option 1B (Alternative Proposal — Conservative):** Accept a maximum of **2 customer bikes per session** (suggested if bay capacity is constrained or bays are shared with walk-in repairs).
  - **Option 1C (Alternative Proposal — Higher Capacity):** Accept a maximum of **6 or more customer bikes per session** (for larger facilities with 3–4 dedicated quick-service bays). The database architecture supports any configured limit between 1 and 20.
- **Session Schedule:**
  - **Provisional 4-Window Model Proposal:**
    - Session 1 (Morning): 09:00 AM – 11:30 AM
    - Session 2 (Noon): 11:30 AM – 02:00 PM
    - Session 3 (Afternoon): 02:30 PM – 05:00 PM
    - Session 4 (Evening): 05:00 PM – 07:00 PM
  - *Alternative:* Custom window timings to match physical showroom shift patterns.
- **Advance Booking Cutoff Rule:**
  - **Option 2A (Provisional Engineering Proposal):** Allow online bookings up to **2 hours prior** to session start time.
  - **Option 2B (Alternative Proposal — 24-Hour Notice):** Require bookings at least **1 full business day in advance** (no same-day online bookings).

> [!NOTE]
> **Proposal vs. Owner Decision:** The 4-bike capacity, 2.5-hour session duration, and 2-hour cutoff are provisional technical proposals only. The owner may select any capacity or cutoff that fits physical operations.

#### 4. Consequence of leaving unresolved
The service desk must check capacity before confirming requests until the showroom approves and the application enforces a capacity rule.

#### 5. Status
`Pending`

#### 6. Owner Confirmation Record
- **Owner's Binding Decision:** `[Pending Owner Input — Select Option or Specify Custom Intake Capacity, Sessions & Cutoff]`
- **Confirmed By (Name & Title):** `[Pending]`
- **Date of Confirmation:** `[Pending]`
- **Confirmation Reference / Source:** `[Pending]`

---

### DEC-02: Physical Test-Ride Fleet (Available Models, Units & Public Colors)

#### 1. Why this decision matters
The website allows prospective buyers to book test rides for specific models. To prevent double-booking a physical motorcycle, the database tracks each dedicated showroom demo unit individually (by model, commercial registration plate, and color). We cannot activate real test-ride bookings without knowing which exact motorcycles are physically insured, registered, and available for customer rides at your showroom.

#### 2. The exact question to ask the owner
> *"Which specific Yamaha motorcycle and scooter models are physically registered and dedicated as showroom demo vehicles, what are their registration numbers and colors, and should test rides be offered for all models or only select flagship models?"*

#### 3. Available Choices & Supported Architecture Options
- **Test-Ride Offering Scope:**
  - **Option A (Provisional Engineering Proposal — Flagship Fleet Focus):** Offer test rides only for registered flagship and high-demand models (for example: R15M, MT-15 V2, Aerox 155, and RayZR 125 Hybrid). Other models display an "Inquire at Showroom" message.
  - **Option B (Alternative Proposal — Full Catalog Fleet):** Offer test rides across all 11 catalog models (requires entering a dedicated demo unit for each model).
  - **Option C (Alternative Proposal — Inquiry-Only Mode):** Customers submit a test-ride inquiry with preferred model and date; staff calls the customer to confirm bike availability before locking the schedule.
- **Required Data per Demo Bike (To Be Provided by Owner):**
  - Model Name (e.g., Yamaha R15M)
  - Vehicle Registration Number / Commercial Demo Plate
  - Color (e.g., Metallic Grey)
  - Current Operational Status (Active / Under Maintenance)

> [!WARNING]
> **Unverified Fleet Notice:** Zero test-ride demo units, registration plates, or unit colors are currently verified in this codebase. All unit details must be provided directly by dealership management before test-ride scheduling can be seeded or activated.

#### 4. Consequence of leaving unresolved
The database table `public.test_ride_units` cannot be seeded with real bikes. The public website will remain in demonstration preview mode, and customer test-ride requests cannot be confirmed automatically.

#### 5. Status
`Pending`

#### 6. Owner Confirmation Record
- **Owner's Binding Decision:** `[Pending Owner Input — Select Fleet Scope and Provide Demo Bike Details]`
- **Confirmed By (Name & Title):** `[Pending]`
- **Date of Confirmation:** `[Pending]`
- **Confirmation Reference / Source:** `[Pending]`

---

### DEC-03: Official Invoicing Ownership & Existing Billing Software

#### 1. Why this decision matters
All authorized Yamaha dealerships in India generate legal GST tax invoices containing dealership 15-digit GSTIN, customer details, HSN/SAC codes, and SGST/CGST/IGST tax splits. Most dealerships already use Yamaha Motor India's official Dealer Management System (Yamaha Y-DMS) or accounting software like Tally Prime or Busy. If this web application tries to generate parallel tax invoices, your accounting team will face double-entry discrepancies, tax reporting conflicts, and audit complications.

#### 2. The exact question to ask the owner
> *"Does your dealership already use Yamaha Y-DMS, Tally, or another software to issue official GST tax invoices for vehicle sales, service repairs, and spare parts? Should this web application only handle appointment scheduling and repair job stages (leaving official tax billing in your existing software), or do you expect this portal to generate legal tax invoices?"*

#### 3. Available Choices & Supported Architecture Options
- **Option A (Provisional Engineering Proposal for MVP): Existing DMS / Tally Manages Legal Tax Invoicing.**
  - This web portal manages online appointments, customer communication, and internal workshop repair stages (`Received` $\rightarrow$ `Inspection` $\rightarrow$ `Work in Progress` $\rightarrow$ `Ready for Pickup` $\rightarrow$ `Delivered`).
  - When the customer pays at the counter, your service advisor enters the invoice in Yamaha Y-DMS or Tally as usual.
  - The web portal stores a simple reference (such as Job Card Number or Y-DMS Bill Number) without calculating legal GST tax line items.
- **Option B (Alternative Proposal): Web Portal Generates Legal GST Tax Invoices.**
  - Requires entering your 15-digit GSTIN, official billing address, statutory tax sequences, parts HSN codes, labor SAC codes, and digital signing procedures into the portal database.

> [!NOTE]
> **Accounting & Tax Review Notice:** Recommending that tax invoicing remain in your existing DMS is a provisional engineering suggestion intended to prevent duplicate bookkeeping. Final invoicing ownership must be confirmed with your dealership's chartered accountant or tax advisor.

#### 4. Consequence of leaving unresolved
Detailed financial billing columns remain excluded from the workshop database. The web portal will track mechanical stages only, and no tax invoices can be printed or emailed through the website until billing ownership is decided.

#### 5. Status
`Pending`

#### 6. Owner Confirmation Record
- **Owner's Binding Decision:** `[Pending Owner Input — Confirm Option A (DMS Invoicing) or Option B (Portal Invoicing)]`
- **Confirmed By (Name & Title):** `[Pending]`
- **Date of Confirmation:** `[Pending]`
- **Confirmation Reference / Source:** `[Pending]`

---

### DEC-04: Customer Data Retention & Privacy Policy

#### 1. Why this decision matters
From a data privacy and operational management standpoint, customer personal contact data (names, mobile phone numbers, addresses) should not be accumulated indefinitely without an active business purpose. While India's Digital Personal Data Protection (DPDP) Act 2023 establishes general principles of purpose limitation and data minimization, **it does not prescribe specific statutory day-count retention periods (such as 180 or 365 days) for retail sales leads**. Any chosen retention duration is a business policy decision that must be reviewed and confirmed with appropriate legal counsel.

#### 2. The exact question to ask the owner
> *"How long should the dealership retain unconverted sales leads (customers who inquired about a bike or finance but did not purchase) before customer contact details are automatically redacted (for example, 6 months vs. 12 months to cover annual festival buying cycles)? And do you approve the staff-assisted privacy procedure where the Owner can redact a customer's record upon verified request?"*

#### 3. Available Choices & Supported Architecture Options
- **Unconverted Lead Retention Duration:**
  - **Option A (Provisional Engineering Proposal): 180 Days (6 Months):** A provisional proposal for discussion, aligned with standard retail vehicle follow-up cycles.
  - **Option B (Alternative Proposal): 365 Days (12 Months):** Recommended for two-wheeler dealerships whose buyers often defer purchases between major festival seasons (e.g., from Navratri/Diwali to Gudi Padwa/Akshaya Tritiya).
  - **Option C (Alternative Proposal): Custom Duration:** Any retention period specified by your legal or commercial counsel.
- **Privacy Redaction Procedure (Proposed Technical Design):**
  - Customer contacts showroom requesting deletion $\rightarrow$ Owner verifies identity $\rightarrow$ Owner triggers administrative redaction in portal.
  - Customer name and phone are overwritten with `[REDACTED]`, while an anonymized cryptographic phone hash is kept so duplicate spam inquiries can still be recognized. Historical audit logs scrub customer names.
  - Active workshop service records cannot be deleted while a motorcycle is physically undergoing repair.

> [!IMPORTANT]
> **Mandatory Legal Review:** Neither 180 days nor 365 days is a statutory requirement under the DPDP Act. These durations are operational engineering proposals based on retail sales cycle considerations. Dealership leadership must review and establish the final data retention schedule in consultation with qualified legal counsel.

#### 4. Consequence of leaving unresolved
Customer leads will accumulate indefinitely in the database, increasing data privacy exposure under DPDP principles. Scheduled automated purging routines cannot be configured without a confirmed retention period.

#### 5. Status
`Pending`

#### 6. Owner Confirmation Record
- **Owner's Binding Decision:** `[Pending Owner Input — Confirm Retention Duration and Approve Redaction Procedure]`
- **Confirmed By (Name & Title):** `[Pending]`
- **Date of Confirmation:** `[Pending]`
- **Confirmation Reference / Source:** `[Pending]`

---

### DEC-05: Same-Day Service Bookings & Doorstep Vehicle Pickup Availability

#### 1. Why this decision matters
The current website prototype includes an optional checkbox for "Doorstep vehicle pickup & drop" and allows selecting preferred service appointment dates. If your dealership does not have dedicated transport drivers, offering doorstep pickup online will mislead customers into expecting a pickup that cannot be fulfilled. Similarly, allowing same-day online bookings when your workshop has a morning walk-in rush can overwhelm service advisors.

#### 2. The exact question to ask the owner
> *"Does your showroom physically offer doorstep motorcycle pickup and drop service (and if so, what is the operational service radius and fee)? And should customers be allowed to book same-day service appointments online, or must all online bookings be made at least 24 hours in advance?"*

#### 3. Available Choices & Supported Architecture Options
- **Doorstep Vehicle Pickup & Drop:**
  - **Option A (Provisional Engineering Proposal for MVP): Defer Pickup Service.** Remove or disable the doorstep pickup option on the public booking form. All online service appointments will require the customer to bring the vehicle to the workshop reception.
  - **Option B (Alternative Proposal): Offer Doorstep Pickup Immediately.** The online form will collect the customer's pickup address. Showroom staff will assign a pickup driver and confirm the pickup time by phone.
- **Same-Day Online Booking Rule:**
  - **Option 1 (Provisional Engineering Proposal): Allow Same-Day Bookings** (with a minimum 2-hour advance cutoff before session start time).
  - **Option 2 (Alternative Proposal): Mandatory 24-Hour Advance Booking** (bookings for today are disabled; customers must select tomorrow or a future date).

> [!NOTE]
> **Proposal vs. Owner Decision:** Deferring doorstep pickup and allowing same-day bookings with a 2-hour cutoff are provisional engineering suggestions. The owner may decide to offer doorstep pickup or enforce a strict 24-hour advance booking policy.

#### 4. Consequence of leaving unresolved
If doorstep pickup remains in a provisional state, customers may check the box expecting pickup while mechanics wait for the bike to arrive at the counter. If same-day rules are unresolved, online bookings may clash with physical morning walk-in queues.

#### 5. Status
`Pending`

#### 6. Owner Confirmation Record
- **Owner's Binding Decision:** `[Pending Owner Input — Confirm Pickup Availability and Same-Day Booking Cutoff]`
- **Confirmed By (Name & Title):** `[Pending]`
- **Date of Confirmation:** `[Pending]`
- **Confirmation Reference / Source:** `[Pending]`

---

### DEC-06: Verified Dealership Legal Identity, Address, Contact Details & Authorization Claims

#### 1. Why this decision matters
Under Indian consumer protection and commercial disclosure rules, the website must display verified business details. Currently, the website displays neutral fallback notices (such as *"Showroom address to be confirmed"*, *"Contact lines to be confirmed"*), and direct-dial telephone and WhatsApp buttons are disabled (`isVerified = false` in `utils/showroomData.ts`) to prevent displaying inaccurate information.

#### 2. The exact question to ask the owner
> *"What is your official registered business entity name, physical showroom street address, official customer service telephone number, official WhatsApp business number, official email address, and official Yamaha Motor India dealership authorization / dealer code?"*

#### 3. Required Data to Provide
1. **Registered Legal Entity Name:** (e.g., *M/s [Exact Company Name]* — unverified)
2. **Trade / Display Name:** (e.g., *[Dealership Brand Name] Yamaha Showroom & Service* — unverified)
3. **Showroom Street Address:** Complete street address, nearby landmark, city, state, and 6-digit PIN code.
4. **Showroom Operating Hours:**
   - Weekday hours (e.g., Monday to Saturday: 09:00 AM – 08:00 PM)
   - Sunday hours (e.g., 10:00 AM – 02:00 PM, or Closed)
5. **Customer Contact Lines:**
   - Primary calling number (landline or mobile)
   - Official WhatsApp Business number
   - Official customer service email address
6. **Dealership Franchise Information:**
   - Official Dealer Code issued by India Yamaha Motor Pvt. Ltd.
   - Authorized territory / city name
7. **Statutory Tax Identification:**
   - 15-character GSTIN (Goods and Services Tax Identification Number)

> [!WARNING]
> **Zero Verified Dealership Facts:** Currently, **zero** dealership credentials, physical addresses, telephone numbers, GSTIN records, or Yamaha Motor India dealer agreements are verified in this codebase. All references in frontend code (such as [`utils/showroomData.ts`](../../utils/showroomData.ts)) are unverified neutral notices. No dealership fact will be presented as verified without written documentation from the owner.

#### 4. Consequence of leaving unresolved
The website cannot be published as an official dealership web portal. Footer links, contact cards, and about pages will continue showing neutral fallback notices, and direct-call / WhatsApp chat links will remain disabled.

#### 5. Status
`Pending`

#### 6. Owner Confirmation Record
- **Owner's Binding Decision:** `[Pending Owner Input — Provide Verified Business Information and Franchise Credentials]`
- **Confirmed By (Name & Title):** `[Pending]`
- **Date of Confirmation:** `[Pending]`
- **Confirmation Reference / Source:** `[Pending]`

---

### DEC-07: SMS & WhatsApp Gateway Readiness & Indian Telecom DLT Registration

#### 1. Why this decision matters
In India, commercial transactional SMS is strictly regulated by the Telecom Regulatory Authority of India (TRAI). Dealerships must have an active Enterprise Registration on an approved Telecom Distributed Ledger Technology (DLT) portal (such as Jio, Airtel, Vodafone Idea, or BSNL) with approved Sender Headers (e.g., `YM-DEALER`) and pre-registered message templates. Similarly, sending official WhatsApp notifications requires a verified Meta WhatsApp Business Account.

#### 2. The exact question to ask the owner
> *"Does your dealership currently have an active Indian Telecom DLT registration with approved transactional SMS headers and templates? Which SMS or WhatsApp gateway provider (for example: Gupshup, MSG91, Twilio, Fast2SMS, or Meta Cloud API) do you currently use or plan to contract with?"*

#### 3. Available Choices & Supported Architecture Options
- **Business Operational Choices:**
  - **Option A (Provisional Engineering Proposal for MVP Launch): Dashboard-First Operations.**
    - All customer inquiries and service bookings are instantly recorded in the secure database and appear immediately on the staff dashboard upon page load or refresh.
    - Customers receive on-screen confirmation with their unique reference code (`ENQ-YYMM-XXXXXX` or `SRV-YYMM-XXXXXX`).
    - External SMS/WhatsApp alerts are left disabled until the dealership completes DLT registration and template approvals. (Inquiry data is never lost or delayed if external messaging is offline).
  - **Option B (Alternative Proposal): Connect Active SMS / WhatsApp Gateway Immediately.**
    - Dealership provides gateway API keys, DLT Principal Entity ID, registered Template IDs, and sender headers. Automated booking confirmations are dispatched to customer mobile phones immediately.
- **Technical & Regulatory Dependencies (When External Messaging is Selected):**
  - Commercial contract with an SMS/WhatsApp gateway vendor (business expense).
  - Telecom DLT Entity Registration and Template ID registration (regulatory requirement under TRAI rules).
  - API token and secret key configuration in server environment variables.

> [!NOTE]
> **Proposal vs. Owner Decision:** Recommending dashboard-first operations is a provisional engineering suggestion to avoid launch delays from telecom paperwork. The owner may decide to contract with an SMS/WhatsApp vendor immediately.

#### 4. Consequence of leaving unresolved
The backend will operate in decoupled dashboard-only mode. Staff will manage all leads and appointments directly through their web dashboard inbox, but customers will not receive automated text messages on their mobile phones until DLT registration details are provided.

#### 5. Status
`Pending`

#### 6. Owner Confirmation Record
- **Owner's Binding Decision:** `[Pending Owner Input — Confirm Option A (Dashboard Only) or Option B (External Gateway)]`
- **Confirmed By (Name & Title):** `[Pending]`
- **Date of Confirmation:** `[Pending]`
- **Confirmation Reference / Source:** `[Pending]`

---

### DEC-08: Staff Roles, Permissions & Administrative Approval Authority

#### 1. Why this decision matters
The web portal includes secure, separate dashboards for different showroom team members. To create accounts and configure database permissions, we need to know who works at the dealership, what their email addresses are, and who has the authority to approve operational changes (such as inviting staff, modifying workshop capacity, or canceling customer appointments).

#### 2. The exact question to ask the owner
> *"Who will hold the primary Owner / General Manager administrator login for this dealership? How many sales executives and service advisors need access, what are their work email addresses, and is it agreed that only the Owner can invite/deactivate staff, change workshop session capacity, and perform customer data redaction?"*

#### 3. Available Choices & Supported Architecture Options
- **Proposed MVP Role Structure (Provisional Engineering Proposal for 3–5 Team Members):**
  - **1. Franchise Owner / General Manager (`owner`):**
    - 1 primary account.
    - Full access to all sales leads, service appointments, job cards, and parts inquiries.
    - Exclusive authority to invite and deactivate staff, adjust workshop session capacity limits, and perform customer data redactions.
  - **2. Sales Consultant (`sales_consultant`):**
    - 1–2 accounts.
    - Manages vehicle purchase inquiries, test-ride bookings, and finance consultation leads.
    - Strictly denied access to workshop job cards, dealership profit margins, staff administration, and changing their own role.
  - **3. Service Advisor (`service_advisor`):**
    - 1–2 accounts.
    - Manages workshop service appointments, updates repair job stages (`Received` $\rightarrow$ `Delivered`), and handles spare parts inquiries.
    - Strictly denied access to vehicle sales leads, dealership profit margins, staff administration, and changing their own role.
- **Staff Email Domain Policy:**
  - **Option 1:** Dedicated dealership domain emails (e.g., `owner@dealership.com`, `sales@dealership.com`).
  - **Option 2:** Verified individual work email accounts (e.g., designated Google Workspace or business email accounts).

> [!NOTE]
> **Proposal vs. Owner Decision:** The 3-tier role structure is a provisional proposal suited for small dealerships. The owner must confirm the specific staff members, their roles, and their authorized email addresses.

#### 4. Consequence of leaving unresolved
Staff accounts cannot be created in the database. The staff login portal will remain in demonstration redirect mode (`/dashboard/*` redirecting to `/login`), and showroom employees cannot log in to triage customer leads.

#### 5. Status
`Pending`

#### 6. Owner Confirmation Record
- **Owner's Binding Decision:** `[Pending Owner Input — Designate Owner Account, Staff Accounts & Email Domain Policy]`
- **Confirmed By (Name & Title):** `[Pending]`
- **Date of Confirmation:** `[Pending]`
- **Confirmation Reference / Source:** `[Pending]`

---

## 4. Next Steps Following Leadership Confirmation

Once dealership leadership reviews this checklist and records decisions in the confirmation records above:
1. **Database Schema & Inventory Seeding:** Laptop B will translate confirmed workshop capacities, demo fleet rows, and staff profiles into production-ready PostgreSQL migration scripts.
2. **Frontend Coordination (Laptop A):** Confirmed showroom contact details, opening hours, and verified dealership credentials in `utils/showroomData.ts` will be updated on the public-facing pages, setting `isVerified = true`.
3. **Staff Account Provisioning:** Owner and staff user accounts will be seeded in Supabase Auth, enabling real operational use of the management dashboards.

---

*End of Checklist — Prepared by Laptop B (Backend Architecture & Security Team)*
