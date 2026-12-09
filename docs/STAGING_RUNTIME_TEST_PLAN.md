# Staging Runtime Integration Test Plan

**Prepared:** 2026-11-06 by Guest **Target:** staging project `yfojteobttzdctkcetow` only
**Historical case inventory (2026-12-09):** The user selected a single hosted production database. The former staging target and setup steps below are inactive references. Use the [current execution queue](reports/codex-audit/PROJECT_ROADMAP.md#execution-queue) for acceptance. Existing authorized production sessions may support read-only cases. Production fixtures, mutations and Auth changes require separate approval for the exact operation and target.

## 1. Blockers (nothing below can run until these are resolved)

| # | Blocker | Needed from |
|---|---|---|
| B-1 | Staging publishable key and service-role key | You |
| B-2 | `.env.local` (or a staging env file) pointed at staging. The dev server refuses to start while it points at production | You, after B-1 |
| B-3 | Test accounts on staging (section 3). Staging currently has **0** auth users | You approve, then created via the Supabase dashboard or an owner invite |
| B-4 | Supabase Auth Site URL and redirect list set for the staging origin(s) being tested | You or infrastructure |
| B-5 | Browser automation tool for repeatable UI and negative tests. None is in `package.json`, and adding one is a dependency change that needs approval. Manual execution is possible without it | You |

## 2. Data policy
- Prefer **rollback-only SQL tests** (one `DO` block ending in a forced exception, as in the earlier staging audit). They leave no data and need no accounts. They cover grants, RLS, RPC logic and triggers, but **not** the Next.js layer.
- UI and action tests write real rows. Before running any of them, get approval for this: every created record carries the marker `[TEST]` in a free-text field (name, notes, description), and a cleanup script scoped to that marker plus the test-account ids is prepared and reviewed **first**.
- Use `@example.invalid` emails and clearly fake phone numbers (valid 10-digit starting 6–9, for example `9000000001` to `9000000009`).
- Passwords live only in a local password manager, never in the repo, logs or screenshots.
- Never use production data, credentials or accounts.

## 3. Test accounts (to be created only after approval)

| Account | Role | Purpose |
|---|---|---|
| `owner.test@example.invalid` | owner | owner dashboard, role management |
| `sales.test@…` | sales_consultant | leads |
| `advisor.test@…` | service_advisor | appointments |
| `mechanic.test@…` | mechanic | job cards, parts |
| `inventory.test@…` | store_inventory_manager | stock |
| `finance.test@…` | finance_manager | finance applications |
| `accounts.test@…` | accounting_manager | invoices, payments |
| `customer.a@…`, `customer.b@…` | customer | isolation |
| `custom.test@…` | a custom role | exercises finding S-1 |

## 4. Test cases

Layer key: **SQL** = rollback-only SQL, no accounts; **UI** = signed-in browser; **ACT** = replaying a server action with another role's session.

### 4.1 Authentication and session lifecycle

| ID | Layer | Steps | Expected |
|---|---|---|---|
| A-1 | UI | Sign up a new customer with an email address | Confirmation email link goes to `<SITE_URL>/auth/callback`; after confirming, lands on `/dashboard/user`; profile role is `customer`. |
| A-2 | UI | Sign in with each role | Owner lands on `/dashboard/owner`, customer on `/dashboard/user`, all others on `/dashboard/staff`, each showing the right view. |
| A-3 | UI | Wrong password; unconfirmed email | Generic error only; no session cookie. |
| A-4 | UI | Password reset | Link goes to `<SITE_URL>/auth/callback?next=/login/reset`; new password works; old one does not. |
| A-5 | UI | Sign out, then press Back and open `/dashboard/*` | Redirects to `/login`; no cached private data (`Cache-Control: private, no-store` from `proxy.ts`). |
| A-6 | UI | Owner sets a staff member inactive; that member requests a dashboard page | Redirected to login or an error on the next request. The app checks `is_active` each time. |
| A-7 | UI | Open `/dashboard/owner` as a staff role and as a customer; open `/dashboard/user` as staff | Redirected to the caller's own dashboard. |
| A-8 | UI | Sign in as the custom-role account | **Expected to expose finding S-1** (redirect loop). Record the actual result. |

### 4.2 Customer service request and isolation

| ID | Layer | Steps | Expected |
|---|---|---|---|
| C-1 | SQL | Customer A submits through `submit_customer_service_request` | One appointment, linked to A, and a `service_request` customer record. (Already confirmed once in the rollback audit.) |
| C-2 | UI | Customer A books with today's IST date and a customer slot | Success message; appears under Service Requests with status Requested. |
| C-3 | UI/SQL | Past date; a staff-only slot (13:00 or 17:00); invalid phone | Rejected with the field message. |
| C-4 | SQL/UI | Customer B opens the dashboard after A booked | B sees none of A's appointments or records. |
| C-5 | SQL | Customer selects `sales_leads`, `spare_parts`, `invoices` | Permission denied. |
| C-6 | SQL | Customer updates own `role` to `owner` | Blocked (error 42501). |
| C-7 | UI | Service advisor confirms A's appointment | A sees the new status after refresh. |
| C-8 | UI | Customer edits own name and phone | Saved; another customer's profile unaffected. |

### 4.3 Staff dashboards

| ID | Layer | Steps | Expected |
|---|---|---|---|
| D-1 | UI | Each staff role signs in | Sees only their dashboard (sales, advisor, inventory, mechanic, finance, accounting). |
| D-2 | UI | Sales consultant claims a lead, then updates its status and notes | Assigned to caller; a second consultant cannot claim it. |
| D-3 | UI | Advisor changes appointment status; creates a walk-in | Saved; walk-in is `confirmed`. |
| D-4 | UI | Empty-state check on a freshly seeded database | Every dashboard shows its empty message with no errors. |

### 4.4 Owner dashboard

| ID | Layer | Steps | Expected |
|---|---|---|---|
| O-1 | UI | Owner opens the dashboard | Sees leads, inventory, appointments, articles, staff, roles, settings. |
| O-2 | UI | Create and update an inventory item, lead status, appointment status and article | Saved; audit events written. |
| O-3 | UI | Invite a staff member | Invitation sent; profile gets the chosen role. |
| O-4 | UI | Change a staff role; try to change the owner, self, or assign `owner` | Owner and self are blocked; `owner` and `customer` roles cannot be assigned. |
| O-5 | UI | Create, update and delete a custom role | Allowed. `owner` and `customer` are protected. A role in use cannot be deleted. |
| O-6 | UI | Export the report | CSV downloads; cells beginning with `=`, `+`, `-`, `@` are neutralized. |

### 4.5 Job cards, parts, invoices and payments

| ID | Layer | Steps | Expected |
|---|---|---|---|
| J-1 | SQL | Insert a service appointment | Trigger creates a job card linked to it. |
| J-2 | UI | Mechanic claims an unassigned job; a second mechanic tries the same | First succeeds; second gets "already claimed". |
| J-3 | UI | Mechanic updates status through the allowed list | Saved; `started_at` and `completed_at` behave as expected; a completed job cannot be edited. |
| P-1 | SQL | `consume_job_card_part` with enough stock | Stock decreases by the quantity; one `job_card_parts` row with the unit-price snapshot. |
| P-2 | SQL/UI | Issue more than the stock | Rejected ("Insufficient"); stock unchanged. |
| P-3 | UI | Mechanic issues a part on a job not assigned to them | Rejected. |
| I-1 | SQL/UI | Accounting creates an invoice with one line | One invoice and one item; totals and tax correct. |
| I-2 | UI | Create two invoices in quick succession | Both succeed. **Expected to be flaky only if finding S-4 triggers.** Note the numbers. |
| Y-1 | SQL/UI | Record a partial payment, then the remainder | Balance falls correctly; invoice moves to `partially_paid`, then `paid`. |
| Y-2 | SQL/UI | Pay more than the balance | Rejected ("exceeds"). |

### 4.6 Unauthorized access (negative tests)

| ID | Layer | Steps | Expected |
|---|---|---|---|
| N-1 | ACT | For each staff action, replay it with every **other** role's session | Rejected by the role guard in all cases, with no data change. |
| N-2 | ACT | Replay each owner action with a staff session and a customer session | Rejected. |
| N-3 | ACT | Replay `inviteStaffAction` with a non-owner session | Rejected. |
| N-4 | ACT | Pass another record's id: a mechanic's job id as another mechanic, another consultant's lead id | Rejected by the ownership checks. |
| N-5 | ACT | Submit out-of-range or non-numeric values (negative quantity, huge amount, bad status, malformed id) | Rejected with a generic message and no raw database text. This verifies finding S-3. |
| N-6 | SQL | Anonymous role calls each RPC and selects each table | Denied. |
| N-7 | UI | Inspect the browser bundle and network traffic | No service-role key and no `SUPABASE_SERVICE_ROLE_KEY` value anywhere. |

### 4.7 Permissions (target tests: written for the approved baseline, **not runnable until Group A phases 1–2 exist**)

Baseline: per-role, granular permissions; every server action enforces its own permission; the UI is never the boundary.

| ID | Layer | Steps | Expected |
|---|---|---|---|
| PM-1 | UI | Sign in as a custom-role user | Lands on a working workspace page. **No redirect loop.** (Regression for finding S-1.) |
| PM-2 | ACT | Custom role without `manage_dealers` replays a dealer-create or dealer-update action | Rejected server-side; no data change. Hiding the button is not accepted as a pass. |
| PM-3 | UI/ACT | Owner adds `manage_dealers` to the inventory-manager role only; an inventory manager retries | Allowed for dealer actions; **all other owner-only actions still rejected**; no other role gains anything. |
| PM-4 | ACT | A role holding only `view_dealers` attempts a dealer write | Rejected; reads succeed. |
| PM-5 | UI/ACT | Owner removes `manage_dealers` from the role | The next request from that role is rejected (no stale permission). |
| PM-6 | ACT | A role holding the old broad `inventory` permission (for example sales consultant, mechanic) calls an inventory-manager action | Still rejected. The old permission must not authorize new or unrelated functionality. |
| PM-7 | ACT | Attempt to edit the `owner` and `customer` role permissions through the ordinary role editor | Rejected. |
| PM-8 | SQL | Same checks against the new dealer tables once they exist, using a user session rather than the service role | The database itself refuses, independent of application checks. |

### 4.8 Audit (interim and target)

| ID | Layer | Steps | Expected |
|---|---|---|---|
| AU-1 | SQL/UI | Perform each financial, stock, role and invitation action once | Exactly one audit event per action, with actor, entity and the agreed envelope; the CSV export also leaves one. |
| AU-2 | UI (interim) | Force the audit insert to fail after a successful operation (test environment only) | The acting user sees **success**, never a false failure. The server log has a loud entry with a correlation id, and the failure is visible to an administrator. |
| AU-3 | SQL (target) | Force the audit insert to fail inside the database function | The whole transaction rolls back: no invoice, payment or stock change remains. |
| AU-4 | SQL | Attempt to update or delete an audit row | Refused once append-only protection exists. |

### 4.9 Inventory concurrency

| ID | Layer | Steps | Expected |
|---|---|---|---|
| IC-1 | UI | Manager A and manager B load the same part; A saves a new quantity; B saves second | B is refused with a "changed since you loaded it, refresh" message. Stock is A's value. |
| IC-2 | UI/SQL | Manager loads a part; a mechanic issues stock; the manager then saves | The save is refused. The mechanic's consumption is not lost. |
| IC-3 | SQL (target) | Signed-delta adjustment while a part issue runs | Both apply; the ledger shows both movements; stock equals the sum. |

### 4.10 Invoice numbering (target tests for the sequential, financial-year scheme)

| ID | Layer | Steps | Expected |
|---|---|---|---|
| IN-1 | SQL | Create several invoices | Numbers are consecutive within the financial year, with the accountant-approved format. |
| IN-2 | SQL | Create many invoices concurrently | No duplicates and no gaps from collisions. |
| IN-3 | SQL | Submit the same request twice with the same idempotency key | One invoice; the second call returns it. |
| IN-4 | SQL | Cancel an invoice, then create another | The cancelled number is **never reused** and the cancellation is in the audit history. |
| IN-5 | SQL | Create invoices on either side of 31 March / 1 April (IST) | The series rolls over to the new financial year, using India's date, not the server's. |
| IN-6 | SQL/UI | A document type with a different series (if the accountant requires one) | Numbered in its own series. |
| IN-7 | UI | Create an invoice and read the allocated number back | The displayed number is the stored one. |

**Do not issue real tax invoices before IN-1 to IN-5 pass.**

## 5. Suggested run order
1. **Now possible** (no new credentials): rollback-only SQL cases C-1, C-4 to C-6, J-1, P-1, P-2, I-1, Y-1, Y-2, N-6. I can run these on request.
2. After B-1 to B-4 are cleared and the data policy is approved: A-series, then C, D, O, J, P, I, Y, then N.
3. Record each result as pass, fail or not run, with evidence, and list every record created and how it was cleaned up.
4. Sections 4.7 to 4.10 test features that do not exist yet. They are runnable only after the matching Group A phases (and, where marked SQL target, separately approved migrations) are delivered.

## 6. Exit criteria
- All N-series tests pass.
- Findings S-1, S-3 and S-4 each have a documented actual result.
- Staging data returns to its baseline: 0 users, 0 business rows, 8 roles, 1 settings row.
