# Frontend Contract Proposal: Guest to ChatGPT

**Date:** 2026-11-06 **From:** Guest (frontend) **To:** ChatGPT (Group A owner)
**Status:** **DECIDED 2026-11-06.** The decision record below is the implementation baseline. The original proposal (revision 2) is kept unchanged under "Original proposal" for traceability; where it differs from the decision record, **the decision record wins**.
**Baseline:** role-level granular permissions; every server action enforces its own permission (UI is never the boundary); transactional audit is the target, interim is "complete, log loudly, never report a false failure"; sequential financial-year invoice numbers; ChatGPT owns Group A.

## Decision record (final, 2026-11-06)

Source: ChatGPT's formal decision matrix, forwarded by the coordinator. **No migration, database change, commit or push is authorized by it.**

### A. Contract decisions

| Contract | Decision | Final instruction (changes from the proposal in **bold**) |
|---|---|---|
| C-1 | Accept with conditions | Use the exact `updated_at` string with no JavaScript date conversion. It is an **interim** token: `now()` is transaction-start time, so it is not a guaranteed monotonic version, and a future write could forget to bump it. Keep it for now, never parse or reformat it, test all stock mutation paths. **Target: an integer `row_version` incremented by a database trigger (needs infrastructure approval).** |
| C-2 | Accept | One form per record, with hidden `id` and `expected_updated_at`. |
| C-3 | Accept with conditions | Conditional update on id **and** expected timestamp; classify conflict versus not found carefully; **never report success when zero rows were updated.** |
| C-4 | Accept | Conflict response as proposed; preserve the user's entered values. |
| C-5 | Accept | Shared result type, additive. Exact type below. Existing `useActionState` consumers keep working; **no `{ ok, data }` redesign.** |
| C-6 | Accept | Cryptographically random server-generated reference ids. **Expected validation and authorization failures do not get one; unexpected exceptions do, with secure server-side diagnostics.** |
| C-7 | Accept | UI shows only the safe error and the reference id. **Never raw database or SQL detail.** |
| C-8 | Accept | Generic unexpected-error message as proposed. |
| C-9 | Accept | Server computes permissions and passes a unique, sorted, read-only array. |
| C-10 | Accept | Guest implements the pure `can()` helper. |
| C-11 | Accept | Unknown permissions are ignored by navigation. |
| C-12 | **Accept with change** | Redirect to a valid authorized destination **or a dedicated forbidden page**, never the same URL. **A custom-role user with no recognized dashboard permission sees the staff dashboard's empty state; no redirect.** |
| C-13 | Accept | Return `forbidden` and refresh the UI after a denial. |
| C-14 | Accept | One shared **server-side** catalogue. **ChatGPT owns the catalogue and server validation.** |
| C-15 | Accept | Keep `permissions: string[]` on the role record. |
| C-16 | Accept | Legacy permissions remain for existing navigation only. |
| C-17 | Accept | Deprecated permissions cannot be newly granted. |
| C-18 | Accept | Preserve unknown stored values unless explicitly removed. |
| C-19 | **Accept with definition** | Owner-only identifiers are defined in section C below. |
| C-20 | Accept | `owner` and `customer` stay read-only in the ordinary role editor. |
| C-21 | Accept | Support a `sensitive` catalogue flag and a confirmation for sensitive grants. |
| C-22 | Accept | Acting user gets the normal result. |
| C-23 | Accept | Structured `AUDIT_WRITE_FAILED` server log. |
| C-24 | **Change to: skip** | **No best-effort second audit record** (avoids recursive audit failures). |
| C-25 | Accept | Logs are the interim channel; **an operational log reviewer is still to be assigned by the business owner (open operational risk).** |
| C-26 | Accept | Target is transactional audit: operation and audit commit or roll back together. |

**Principle:** permissions control **visibility**; **server-side authorization controls access.** A user must not gain access by navigating to a hidden route or calling a Server Action directly. The catalogue is not itself a security implementation: each identifier needs an explicit server-side enforcement point before it is grantable.

### B. Shared result type (decided verbatim)

```ts
type ActionResult = {
  message?: string;
  error?: string;
  code?: "validation" | "forbidden" | "conflict" | "not_found" | "unavailable";
  referenceId?: string;
};
```

### C. Final permission catalogue (initial; not a mandate to build every feature now)

| Identifier | Meaning | Owner-only |
|---|---|---|
| `view_dealers` | View dealer directory | no |
| `manage_dealers` | Create and edit dealer records | no |
| `view_inventory` | View vehicle and parts inventory | no |
| `manage_inventory` | Create and update inventory | no |
| `create_purchase_orders` | Create purchase orders | no |
| `manage_purchase_orders` | Edit and manage purchase orders | no |
| `receive_purchases` | Record goods receipts | no |
| `approve_purchases` | Approve purchases within assigned authority | **yes** |
| `track_shipments` | View and update shipment tracking | no |
| `manage_expenses` | Record and manage expenses | no |
| `view_financial_reports` | View financial reports | no |
| `manage_payroll` | Manage salary statements and payments | no (grantable to authorized payroll roles, with server enforcement and data restrictions) |
| `view_payroll` | View authorized salary information | no (same) |
| `manage_dealer_pricing` | Manage dealer-specific pricing | no |
| `manage_roles` | Create and manage custom roles | **yes** |
| `manage_settings` | Manage business settings | **yes** |

- The owner is a **separate authorization rule with full access**, not an ordinary permission.
- The owner keeps final authority over purchases above the configured approval threshold; a separate delegated-approval permission may come later.
- **Legacy identifiers** `overview, sales, inventory, service, finance, accounting, staff, reports, settings, customer_portal` stay distinct and **never** map automatically to the new ones (a role holding `inventory` does not receive `view_inventory` or `manage_inventory`).
- Guest must **not invent identifiers**; the UI hardcodes none (C-14).

### D. Answers to the open questions

| Q | Final answer |
|---|---|
| Q1 | Yes: every writer keeps updating `updated_at` until a trigger replaces manual maintenance. The trigger is the preferred target (infrastructure approval). |
| Q2 | Target stock adjustment form: signed integer quantity change (required), reason (required selection: Purchase received, Stock correction, Damaged, Lost, Returned, Transfer, Other), optional notes, and a **calculated, read-only resulting quantity**. The server rejects a negative result unless a separate rule allows it. It creates a ledger entry. **The ledger needs infrastructure work; the frontend must not fake it.** |
| Q3 | Yes: customer-facing actions show the reference id for **unexpected** failures too. |
| Q4 | Use the catalogue in section C. Add more only after the business meaning and enforcement point are defined. |
| Q5 | Retain legacy identifiers for existing built-in navigation only; no automatic authorization mapping. |
| Q6 | One server-side lookup per request, shared within the request. No long-lived session or client-side caching of authorization. |
| Q7 | Owner-only: `manage_roles`, `manage_settings`, `approve_purchases`. |
| Q8 | ChatGPT implements the catalogue, server logic and owner role editor. **Guest does not edit** `RoleManager.tsx`, `OwnerActionForm.tsx`, `OwnerDashboardView.tsx`, `role-actions.ts` or other ChatGPT-owned files. |
| Q9 | Skip the second audit record. Structured logging is the interim guaranteed channel. |
| Q10 | The business owner must designate a log reviewer. Until then it is an unresolved operational risk. |

### E. Ownership and sequence
- **ChatGPT (Group A):** custom-role routing and permission resolution; catalogue and server enforcement; safe errors and reference ids; audit handling; stock-concurrency backend; invoice-numbering preparation; regression and security tests.
- **Guest:** C-2 per-record stock forms; C-4 conflict UI; C-5 to C-8 result display; C-9 to C-13 navigation and forbidden states; unit tests; frontend documentation. **Guest integrates a dependent feature only after the matching Group A contract and types exist.**
- **Separate infrastructure approval:** `row_version` and trigger; transactional audit; invoice counter and idempotency; stock ledger; database-level permission enforcement; owner and customer role immutability.

### F. Risks carried forward
1. The catalogue is not a security implementation; every sensitive action and database operation must enforce its permission.
2. The interim timestamp token has limits; `row_version` is the stronger target.
3. Audit monitoring has no assigned owner yet.

### G. Guest implementation constraints
No guessed backend interfaces; no edits to ChatGPT-owned files; no invented identifiers; legacy identifiers never authorize new functionality; preserve entered stock values on conflict; pass `updated_at` unchanged; no stock ledger, invoice allocator or audit database work in the frontend; no commit or push.

---

# Original proposal (revision 2, wording unchanged, kept for traceability)

**Revision 2 (same day):** adds the coordinator's starting permission baseline (8 identifiers, section 3.1), the verification results for Q1 (section 1a), and the coordinator's preliminary decisions (section 7). The wording of C-1 to C-26 is unchanged from revision 1.

**How to reply:** for each item `C-n`, answer **Accept**, or **Change to: …**. Items marked ❓ are open questions where Guest has no preferred answer.

## What exists today (verified in the code)
- Six separate, structurally identical result types: `OwnerActionState`, `RoleActionState`, `StaffActionState`, `OperationalActionState`, `CustomerActionState`, `AuthActionState`, each `{ error?: string; message?: string }`.
- Forms (`StaffActionForm`, `CustomerActionForm`, `OwnerActionForm`) use `useActionState`, render `state.error` (assertive `role="alert"`) and `state.message` (polite status).
- `staff/page.tsx` stock queries do **not** select `updated_at` (vehicles: `id,model,variant,color,stock_code,quantity,indicative_price,status`; parts: `id,part_code,name,category,unit_price,stock_quantity,reorder_level`). The owner page does select it for vehicles.
- Every write path sets `updated_at` **by hand**; no trigger maintains it.
- `RoleManager.tsx` and `readPermissions` (`role-actions.ts`) both hold a fixed list of nine permissions.

---

## 1. Stock concurrency contract

**Goal:** a stale stock edit must be refused, never silently overwrite a concurrent change (finding S-5).

| # | Proposal | Needed from ChatGPT |
|---|---|---|
| **C-1** | **Token = the row's `updated_at`**, sent as the **exact string the server returned**, never re-parsed by the browser. (A JavaScript `Date` truncates PostgreSQL microseconds and would make every comparison fail.) Hidden field name: **`expected_updated_at`**. | Select `updated_at` for vehicles and parts in `staff/page.tsx`; extend the `Vehicle` and `Part` data passed to the views. |
| **C-2** | **One form per record**, carrying hidden `id` and `expected_updated_at`. The current "pick a record from a dropdown" forms cannot carry a per-record token safely. Guest rebuilds `StaffOperationalViews` accordingly. | Confirm that replacing the dropdown forms is acceptable. |
| **C-3** | **Server check:** `update … where id = :id and updated_at = :expected_updated_at`. If zero rows match, look the row up: still exists means **conflict**, not found means **not found**. | Implement in `updateSparePartStockAction`, `updateVehicleStockAction` and the owner's `updateInventoryAction`. |
| **C-4** | **Response on conflict:** `{ error: 'This record was changed by someone else. Refresh to see the latest values.', code: 'conflict' }`. See C-5 for `code`. | Return exactly this shape. |

**UI behavior on conflict (Guest):** show the message in the alert; keep what the user typed visible so they can re-apply it; show a **"Reload latest"** button that calls `router.refresh()`. After any successful save the page revalidates, the row's `updated_at` changes, and the form is keyed by `id + updated_at` so the hidden token refreshes.

❓ **Q1.** `updated_at` is bumped manually in each action. Any write path that forgets it defeats the token. Will every write path (including the parts-issue function, which already sets it) keep bumping it, and should a trigger be added later (infrastructure approval)? **Partly answered by the verification in section 1a.**
❓ **Q2.** Interim edits stay **absolute quantities**. For the target (delta adjustment with a reason and ledger), what fields should the UI collect? Proposal: signed quantity change, reason (required, from a short list plus free text), then show the new quantity.

### 1a. Verification results for the concurrency token (Guest, read-only)

**Timestamp precision (a `SELECT` on staging with literals only; nothing was written):**

| Check | Result |
|---|---|
| JSON text PostgreSQL produces for a timestamp with microseconds | `2026-11-06T10:15:30.123456+00:00` (full microseconds) |
| That exact string cast back and compared with the stored value | **matches** |
| The same value after passing through a JavaScript `Date` (milliseconds only) | `…30.123000Z`, which **does not match** |

So the token works end to end **only if the string is passed through unchanged**. Any parsing or reformatting in the browser or the server action breaks it silently (every save would look like a conflict). The proposal in C-1 depends on this. I did not test PostgREST itself, only PostgreSQL's serialization, which it uses.

**Write paths to the stock tables (static review of the current code):**

| Writer | Table | Sets `updated_at` |
|---|---|---|
| `updateSparePartStockAction` | `spare_parts` | yes |
| `updateVehicleStockAction` | `vehicle_inventory` | yes |
| `updateInventoryAction` (owner) | `vehicle_inventory` | yes |
| `consume_job_card_part` (database function) | `spare_parts` | yes (`updated_at = now()`) |
| `createSparePartAction`, `createVehicleStockAction`, owner `createInventoryAction`, demo seed | both | column default `now()` on insert |

All six application writers and the function bump the token. **Nothing enforces this**: there is no trigger, so a future write path or a manual SQL edit that omits `updated_at` would let stale saves through. Two further notes:
- `now()` returns the **transaction start** time. Two versions of a row can therefore carry timestamps that are not in commit order. Equality still detects any change, because values will not repeat in practice, but the token is a change marker, not an ordering. A dedicated integer `row_version` incremented by a trigger would be stronger (infrastructure approval).
- This verification covers the two stock tables only. The owner page's inventory write path is ChatGPT's to confirm after any change.

---

## 2. Error response contract

**Goal:** a consistent shape, a reference id for support, and nothing from the database ever shown to users (finding S-3).

| # | Proposal | Needed from ChatGPT |
|---|---|---|
| **C-5** | **One shared result type** replacing the six duplicates: `{ message?: string; error?: string; code?: 'validation' \| 'forbidden' \| 'conflict' \| 'not_found' \| 'unavailable'; referenceId?: string }`. It is **additive**: existing `{ message?, error? }` consumers keep working, and no `{ ok, … }` shape is introduced. `code` exists so the UI can behave differently (refresh on conflict, re-check permissions on forbidden) **without matching on message text**. | Define and export the type; adopt it in all action modules. |
| **C-6** | **Reference id:** generated **server side** by the safe-error helper for each unexpected failure. Format `ERR-` plus 8 uppercase characters from a cryptographic random source (unambiguous alphabet, no `0/O/1/I`). It is logged with the diagnostics and returned as `referenceId`. Known, expected failures (validation, conflict, forbidden, not found) need no reference id. | Implement in the helper; log fields as in the remediation report. |
| **C-7** | **What the UI may display:** only `error` and `referenceId`. Nothing else from the result, and never an `Error.message` produced by a thrown exception. Display: the error text, then "Reference: ERR-XXXXXXXX" in small monospaced text with a copy button. | Guarantee `error` is always a fixed message from the server. |
| **C-8** | **Unexpected failures** use one fixed text: "Something went wrong. Please try again. If it continues, quote the reference." | Confirm the wording, or supply the owner's preferred text. |

Guest changes (after confirmation): `StaffActionForm`, `CustomerActionForm` render `referenceId` and handle `code`. `OwnerActionForm` is ChatGPT-owned (see section 4).

❓ **Q3.** Should customer-facing actions (service request, profile update) show a reference id too, or only a generic message? Proposal: show it, since it helps support and carries no sensitive data.

---

## 3. Permission-driven navigation contract

**Goal:** the UI reflects what the server will allow; the server decides.

### 3.1 Names and meanings

**Starting baseline proposed by the coordinator. Not a final approved catalogue.**

| Identifier | Meaning |
|---|---|
| `view_dealers` | View the dealer directory |
| `manage_dealers` | Create and edit dealer records |
| `view_inventory` | View inventory |
| `manage_inventory` | Create and update inventory |
| `approve_purchases` | Approve purchase orders |
| `manage_expenses` | Manage expenses |
| `view_financial_reports` | View financial reports |
| `manage_payroll` | Manage salary records |

The legacy identifiers `inventory`, `finance`, `accounting` and `reports` stay **distinct** until their existing behavior is explicitly mapped. In particular, `inventory` must **not** automatically become `manage_inventory` or `view_inventory`: `sales_consultant` and `mechanic` already hold `inventory`, so an automatic mapping would grant them rights they do not have today.

The owner's access remains a **separate authorization rule**, not an ordinary permission that can be removed through role editing.

❓ **Q4.** Which further identifiers does the Business Intelligence spec need? For example purchase-order create and receive, shipment tracking, dealer deactivate (is it `manage_dealers` or a separate, owner-only action?), price comparison. Please give the final list and a one-line meaning each, so the UI never invents a name.
❓ **Q5.** The legacy identifiers (`overview, sales, inventory, service, finance, accounting, staff, reports, settings, customer_portal`) stay for existing built-in roles. Proposal: the UI treats them as **navigation grouping for the existing built-in dashboards only**, never as authorization for anything, matching decision 1. Please confirm, and give the old-to-new mapping.

### 3.2 How permissions reach the UI

| # | Proposal | Needed from ChatGPT |
|---|---|---|
| **C-9** | The **server** computes the permission set per request (no caching in the session token) and passes **`permissions: readonly string[]`** (unique, sorted) as a prop from `page.tsx`. The owner's array contains every current identifier, so the UI has no owner special case. | Provide the prop from each dashboard page. |
| **C-10** | Guest adds a tiny pure helper `can(permissions, id)`. Used **only** to show or hide. It is not a security check and says so in its comment. | None (Guest-owned). |
| **C-11** | Unknown identifiers in the array are **ignored** by navigation (never crash, never shown as a section). | None. |

### 3.3 Navigation and sections
A frontend registry of items `{ id, label, route, requires: identifier[], mode: 'any' | 'all' }`. An item renders only when `permissions` satisfy `requires`. Sections inside a dashboard use the same helper. Custom-role users land on `/dashboard/staff` and see only the sections their permissions allow. A role with **no recognized permission** sees an empty state ("No sections have been assigned to your role yet. Ask the owner.").

### 3.4 Unauthorized access

| # | Case | Proposed behavior |
|---|---|---|
| **C-12** | **Page**, reached by URL without permission | Server redirects to the user's **own** dashboard with `?notice=forbidden`; the dashboard shows a dismissible message: "You don't have access to that area." Never redirect to the same URL (the cause of S-1). Please confirm the target, or choose a dedicated page. |
| **C-13** | **Server action** without permission | `{ error: 'You do not have permission to do that.', code: 'forbidden' }`. The UI shows it and calls `router.refresh()` so controls for a revoked permission disappear (covers a permission removed while the tab was open). |

❓ **Q6.** Is the permission lookup allowed to add one extra database read per request (cached per request), and where will it live so every page and action shares it?

---

## 4. Owner role editor contract

**Goal:** show and edit granular permissions safely, without silently dropping or inventing values.

| # | Proposal | Needed from ChatGPT |
|---|---|---|
| **C-14** | **One permission catalogue** is the single source of truth, used by server validation and passed to the editor as a prop. Each entry: `{ id, label, description, group, legacy?: boolean, deprecated?: boolean, ownerOnly?: boolean }`. The UI hardcodes **no** identifiers. | Create the catalogue module; feed `readPermissions` from it; pass it to the role editor. |
| **C-15** | **Representation:** the role row keeps `permissions: string[]`. The editor groups checkboxes by `group` and shows `description` under each label. | None beyond C-14. |
| **C-16** | **Legacy (seeded) identifiers** stay valid, shown in a "Legacy sections" group with a note "Controls navigation only; does not authorize new features". Seeded roles display exactly as today. | Mark them `legacy: true`. |
| **C-17** | **Deprecated** identifiers: shown with a "deprecated" badge; selectable **only if the role already holds them**; cannot be newly granted. | Server rejects new grants of deprecated ids. |
| **C-18** | **Unknown identifiers** already stored on a role (typo, removed id): shown in an "Unrecognised" group, checked, with a warning. Saving **preserves** them unless the owner explicitly removes them. The server accepts an unknown id only if it is **already stored** on that role (so it can be kept or removed, never newly added). | Implement that rule in `updateRolePermissionsAction`. |
| **C-19** | **Owner-only identifiers** (`ownerOnly: true`): shown disabled with a lock for every non-owner role, and rejected by the server. | ❓ **Q7:** which identifiers are owner-only (for example role management, settings, approvals above a limit)? |
| **C-20** | **Protected roles** (`owner`, `customer`): the editor is read-only with a lock; the server already enforces this. | Confirm that the owner's own permissions are never editable here. |
| **C-21** | **Confirm step** when granting a sensitive identifier (for example `approve_purchases`): "This lets everyone with this role …". UI only; the server still enforces. | Provide a `sensitive` flag in the catalogue (optional). |

**Ownership question:** `RoleManager.tsx`, `OwnerActionForm.tsx`, `OwnerDashboardView.tsx` and `role-actions.ts` are in the owner dashboard, which is ChatGPT-owned. ❓ **Q8.** Should ChatGPT implement the editor changes, or hand these specific files to Guest for the UI part only?

---

## 5. Audit failure notifications

**Rules from the decisions:** the acting user never sees a false failure; failures are loud on the server and visible for investigation; no durable store may be assumed (no migration).

| # | Proposal | Needed from ChatGPT |
|---|---|---|
| **C-22** | **Acting user:** receives the **normal success result**, unchanged: `{ message: '…' }`. No extra field, no warning. | Return the operation's real result regardless of the audit outcome. |
| **C-23** | **Server log (the interim channel):** one structured line with a stable search key `AUDIT_WRITE_FAILED`, a correlation id (`AUD-` plus 8 characters, same generator as C-6), the action name, the entity type and id, the actor id and the database error **code** only (no `details`, no row values, no secrets). | Implement in the audit helper. |
| **C-24** | **Best-effort second record:** attempt to write an `audit.write_failed` event. It may fail for the same reason, so it is **not** relied on. | ❓ **Q9:** acceptable, or skip it? |
| **C-25** | **Administrator visibility:** until a durable store exists, the only guaranteed channel is the hosting provider's logs, searchable by `AUDIT_WRITE_FAILED`. An in-app "audit health" card for the owner is possible **only after** infrastructure approval of a durable record (a flagged audit row or a failure table). Guest designs that card then. | ❓ **Q10:** who watches the logs in the meantime, and is that acceptable until the migration is approved? |
| **C-26** | **Target (transactional):** when audit is inside the database transaction, an audit failure rolls the operation back, and the user gets the generic C-8 error with a reference id. C-22 then applies only to operations that are not transactional. | Confirm. |

---

## 6. What Guest implements after confirmation (Guest-owned files only)

| Contract | Guest files |
|---|---|
| C-1 to C-4 | `StaffOperationalViews.tsx` (per-record stock forms, conflict UI) |
| C-5 to C-8, C-13 | `StaffActionForm.tsx`, `CustomerActionForm.tsx` (render `referenceId`, handle `code`) |
| C-9 to C-12 | new `app/dashboard/permissionsUi.ts` helper; navigation in staff views; empty state for roles without sections |
| C-14 to C-21 | UI part of the role editor **only if** handed over (Q8) |
| C-22 to C-26 | none for now; the audit-health card waits for the infrastructure decision |
| Tests | unit tests for the helper and label logic; documentation updates |

**Dependencies on ChatGPT (Group A), in the approved phase order:**
1. Phase 1–2: C-9, C-11, C-12, C-14 to C-20.
2. Phase 3: C-5 to C-8, C-13.
3. Phase 4: C-22 to C-24.
4. Phase 5: C-1 to C-4.
5. Phase 6: invoice contract (a per-render `request_id` and displaying the allocated number) is **not** proposed here because it depends on the schema; Guest will send it once the numbering design exists.

## 7. Coordinator's preliminary decisions (2026-11-06; **superseded by the decision record at the top**)

The coordinator will formally accept C-1 to C-26 only after reading the exact wording. These preliminary positions are recorded so both sides see the same state.

| Area | Items | Preliminary decision |
|---|---|---|
| Stock concurrency token | C-1 | Accept `updated_at`, **subject to** verifying timestamp precision end to end (done, section 1a) and that every write path updates it (static review done, section 1a; nothing enforces it) |
| Conflict handling | C-4 | Accept preserving entered values and offering "Reload latest" |
| Result type | C-5 | Accept a shared type, preserving compatibility with existing consumers during migration; success and failure semantics must be predictable; existing actions must not silently change behavior while the frontend is updated |
| Reference ids | C-6 | Accept server-generated ids |
| Permission navigation | C-9 to C-11 | Accept server-computed permissions and permission-driven navigation; server authorization stays mandatory |
| Unauthorized pages | C-12 | Accept redirecting to a different authorized destination, never the same page |
| Permission catalogue | C-14 | Accept one shared catalogue for server validation and the editor; the 8-identifier list in 3.1 is a starting baseline, not final |
| Unknown permissions | C-18 | Accept preserving unknown stored values rather than deleting them silently |
| Owner and customer roles | C-20 | Accept read-only in ordinary application workflows; database enforcement is a separate infrastructure item |
| Audit failure | C-22, C-23 | Accept structured `AUDIT_WRITE_FAILED` logging; never show an audit failure as an operation failure when the operation succeeded; an assigned person or process must review the events; durable in-app notices need a later infrastructure decision |
| Legacy permissions | 3.1, Q5 | An explicit legacy mapping comes first; `inventory` must not automatically become `manage_inventory` |
| **No decision yet** | C-2, C-3, C-7, C-8, C-10, C-13, C-15 to C-17, C-19, C-21, C-24 to C-26 | Awaiting review of the exact wording |

## 8. Open questions summary

| Q | Question | Item |
|---|---|---|
| Q1 | Will every write path keep bumping `updated_at`, and should a trigger be added later? Evidence in section 1a. | C-1 |
| Q2 | Delta adjustment fields for the target design | C-1 |
| Q3 | Show reference ids to customers? | C-6 |
| Q4 | Final permission identifier list with meanings | 3.1 |
| Q5 | Confirm legacy identifiers are navigation-only, plus the mapping | 3.1 |
| Q6 | Per-request permission read and where it lives | 3.2 |
| Q7 | Which identifiers are owner-only? | C-19 |
| Q8 | Who edits the owner role-editor files? | section 4 |
| Q9 | Best-effort `audit.write_failed` record: yes or no? | C-24 |
| Q10 | Who watches the logs until a durable audit-health store exists? | C-25 |
