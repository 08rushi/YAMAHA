# SENTINEL Backend Integration Contract & Demo Boundary
**Date:** 2026-10-17  
**Status:** Proposal for review — not implemented  
**Scope:** Integration seam for public customer journeys now and owner/employee/customer dashboards later.

## 1. Current-state findings (verified in the checked-out worktree)
- There is no `app/api` directory; no application API route handlers were found.
- Public test-ride and service forms explicitly say they are previews and do not transmit or save requests. Their handlers only update local component state.
- `context/AppContext.tsx` initializes inquiries, job cards, customers, financials, blogs, reviews, and offers from `utils/dataStore.ts`. Mutations use React state only; they are not durable across reloads or shared between devices.
- `components/ui/AuthModal.tsx` routes to a dashboard by calling `loginAsRole`; the entered email/password are not verified. This is demo role selection, not authentication.
- `requestSparePartQuote` currently substitutes a hard-coded phone number when none is supplied. A real customer request must never silently substitute contact data.
- `addInquiry` currently derives the date but hard-codes month/year. Production records must derive date fields consistently on the server in the showroom timezone.
- Dashboard figures, invoices, job cards, profiles, and sample inquiries include seeded example data. They must be labelled as demo/sample until replaced with verified real data.

## 2. Contract principles
1. Keep preview-only behavior honest until the matching endpoint is deployed and tested. A local success state must not imply a booking, enquiry, payment, or publication was received.
2. The server is authoritative for identity, role, IDs, timestamps, workflow status, totals, and audit fields.
3. Separate **contact detail verification** from **Yamaha authorization/brand affiliation**. Do not infer either from the other.
4. Do not overwrite owner-verified showroom content or vehicle catalogue facts as part of API integration.
5. Keep personally identifiable customer data out of logs and analytics. Validate and rate-limit all public write endpoints.
6. Do not connect dashboard mutations to in-memory demo state and call them persistent. API errors must leave the UI in an honest error state and preserve entered form values.

## 3. Proposed public API boundary (not yet implemented)
All JSON endpoints should return a consistent envelope: success responses contain `data` and, where relevant, `requestId`; errors contain `error.code`, safe `error.message`, optional field-level `details`, and `requestId`. Use appropriate HTTP status codes.

| Endpoint | Purpose | Minimum request fields | Expected behavior |
|---|---|---|---|
| `POST /api/public/test-rides` | Test-ride enquiry | `customerName`, `phone`, `bikeId`, optional `preferredDate`, `preferredWindow`, required privacy/consent acknowledgement if policy requires it | Validate bike ID against catalogue; create an enquiry only after persistence succeeds; return server-generated reference and `received` status, never confirmed booking unless capacity is actually reserved. |
| `POST /api/public/service-requests` | Workshop appointment request | `customerName`, `phone`, `bikeId` or model, `serviceType`, `preferredDate`, `preferredSession`, `doorstepPickupRequested` | Validate date and session; treat requested slot as a preference until availability is checked and reserved; do not imply a confirmed appointment from a request alone. |
| `POST /api/public/part-enquiries` | Spare-part quote request | `customerName` if collected, `phone`, stable `partId` or part description | Never fabricate a phone number, price, compatibility, or stock result; create a lead and return a reference only after persistence succeeds. |
| `POST /api/public/contact-enquiries` | General contact / bike buying lead | `customerName`, `phone`, `enquiryType`, optional `bikeId`, `message` | Normalize and validate inputs, rate-limit, persist, and return a reference. |
| `POST /api/public/reviews` | Customer feedback | `rating`, `subject`, `comment` plus verified account or approved moderation path | New reviews are pending moderation by default; never accept a client-supplied `verified: true`. |
| `POST /api/public/rider-stories` | Community story submission | `title`, `content` plus authenticated identity or moderated guest identity | Create as pending review; publication is a separate authorized action. |

Public endpoints are a proposed boundary, not a commitment to this exact URL scheme. Confirm it against the selected persistence/auth stack before implementation.

## 4. Proposed dashboard/API boundary (for the later dashboard phase)
- `GET /api/owner/summary`: authorized owner summary, with date range and currency/timezone metadata.
- `GET /api/owner/inquiries?status=&type=&cursor=`: paginated leads with server-backed status.
- `PATCH /api/owner/inquiries/:id`: validated status transition and optional internal note; audit actor/time.
- `GET /api/customer/service-jobs`: only jobs associated with the authenticated customer.
- `GET /api/customer/invoices/:id`: only invoices the authenticated customer is entitled to view.
- `POST /api/owner/blogs` and `POST /api/customer/stories`: authenticated, role-checked content creation; drafts/pending moderation should be distinct from published content.
- Employee endpoints and permissions should be specified with the role matrix before implementation; do not treat an employee as an owner by default.

## 5. Shared domain shape recommendations
- **Lead/enquiry:** `id`, `type`, `customerName`, normalized `phone`, optional `bikeId`/`partId`, `message`, `status`, `createdAt`, `updatedAt`, `source`, optional `preferredDate`/`preferredWindow`, `consentVersion` when applicable.
- **Service request:** lead reference plus `serviceType`, requested date/session, pickup request, and separate `bookingStatus` (`requested`, `confirmed`, `declined`, `cancelled`). A request is not a confirmed slot.
- **Content:** `draft`, `pending_review`, `published`, `rejected`; server-owned `authorId`, `createdAt`, `publishedAt`. Do not allow a public form to assign itself an official author type.
- **Audit event:** actor ID/role, action, entity type/ID, timestamp, and minimal change metadata. Do not store raw passwords or unnecessary PII in audit payloads.

## 6. Security and data integrity gates
- Real authentication must verify credentials through the selected auth provider; never use a client-selected role as authorization.
- Protect server routes and data access, not only dashboard page navigation. Enforce least-privilege owner/employee/customer permissions on every operation.
- Validate request bodies server-side, allowlist enum values, bound string lengths, normalize Indian phone numbers, reject invalid/expired dates, and verify referenced catalogue IDs.
- Add rate limiting and anti-spam controls to public submissions; consider idempotency for retries to avoid duplicate leads.
- Use server timestamps and generated IDs; derive month/year from the timestamp and configured timezone.
- Do not expose financials, customer lists, invoices, or service records to unauthenticated users or another customer.
- No real payment, inventory deduction, appointment reservation, or customer verification should be claimed until its authoritative workflow exists and is tested.

## 7. Acceptance criteria before switching a journey from demo to live
- Endpoint and database migration are deployed to a test environment; schema and API contracts are agreed.
- Valid request persists and can be retrieved from a fresh session/device.
- Invalid payload returns field-level errors without persistence; UI retains input and shows a clear error.
- Simulated network/server failure never shows success; retries do not silently create duplicates.
- Owner/employee/customer access checks are tested server-side, including cross-customer access attempts.
- Success copy distinguishes `request received` from `appointment confirmed`.
- Logs are useful for debugging but do not contain passwords or unnecessary personal details.
- Demo/sample metrics and seeded customer/job/invoice records are clearly marked or removed only after owner approval and a migration plan.

## 8. Decisions needed before implementation
1. Persistence choice and deployment environment (for example, the project’s approved Supabase setup or another agreed database).
2. Authentication provider, account provisioning, password reset, and owner/employee/customer role matrix.
3. Whether test rides and service requests are just leads initially or require real slot inventory and confirmation.
4. Data retention, privacy notice/consent wording, contact permissions, and moderation rules.
5. Which sample dashboard data is approved for demos versus which records are verified showroom data.

**Next step:** review and approve the domain/API contract and selected infrastructure first. Then implement one vertical slice end-to-end (test-ride enquiry is a reasonable candidate), including persistence, authorization where relevant, error handling, and tests. Keep all other journeys in explicit demo mode until individually integrated.
