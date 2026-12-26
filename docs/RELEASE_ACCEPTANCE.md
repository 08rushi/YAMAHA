# ChatGPT branch release acceptance

**Decision for the current release scope: HOLD.** The browser and database rehearsals use disposable data. Hosted acceptance requires the approved candidate, authorized role sessions, a confirmed recovery point and an alert responder.

## Candidate checks

| Scope | Evidence and status |
|---|---|
| P04-07 and P04-08 | Public navigation and test-ride dialogs use native modal focus and Escape handling. The public [browser check](../tests/integration/public-accessibility.mjs) covers navigation, reduced motion, form labels, focus restoration and FAQ keyboard interaction at 320, 390, 768, 1024 and 1280 px in Chromium. Dashboard feedback retains the separate Firefox and Orca checks. |
| P12-01 to P12-03 and P12-07 | The catalogue pilot classifies English questions using labelled examples in the visitor's browser. It returns published facts with model links and refers prices, availability and unsupported questions to the existing enquiry flow. Question processing stays in the browser and uses only the public catalogue. The [regressions](../tests/catalogue-assistant.test.mjs) cover catalogue coverage, answer relevance, privacy and fallback. The pilot uses local computation because the pinned Next.js version deprecates its Edge Runtime. |
| P12-04 to P12-06 | Private sales insights, service recommendations and business intelligence assistance remain queued behind their data access, review and measurement decisions. |
| P13-01 to P13-08 | All 464 regression tests, TypeScript and the locked production build passed at `26be3e4`. The same run passed disposable PostgreSQL, Firefox and Orca, and real role sessions in a disposable preview, including finance application and note persistence. [Candidate run](https://github.com/08rushi/YAMAHA/actions/runs/51936448488). |
| EX-22, EX-23 and P13-11 to P13-14 | The public production origin returned HTTP 200 on five public routes and redirected signed-out requests from all three dashboard entry points to sign-in. GitHub reported a successful Vercel build for the observed `Production` branch head `b139d7e`. The serving deployment ID, signed-in acceptance, recoverable backup, rollback rehearsal and test alert still need operator evidence. [Vercel build](https://vercel.com/08rushis-projects/yamaha/9c8QbKvMvWqkDQpWZvh4884ofii1). |

## Database release dependency

A read-only inspection found 16 applied production versions, consistent with the [historical version map](MILESTONE_1B.md#ledger-reconciliation). All eight versions below were absent from the ledger. A second catalogue query confirmed the absence of the new booking, slot, stock, job, billing and notification tables.

| Migration | Affected workflows |
|---|---|
| [20261226120100](../supabase/migrations/20261226120100_booking_receipts.sql) | Booking receipts and duplicate submissions |
| [20261226120200](../supabase/migrations/20261226120200_workshop_slot_capacity.sql) | Workshop slot capacity |
| [20261226130100](../supabase/migrations/20261226130100_stock_history.sql) | Stock movements |
| [20261226130200](../supabase/migrations/20261226130200_job_materials.sql) | Workshop materials and labour |
| [20261226130300](../supabase/migrations/20261226130300_itemized_billing.sql) | Itemized invoices, credits and receipt matching |
| [20261226130400](../supabase/migrations/20261226130400_close_cancelled_workshop.sql) | Workshop cancellation and reservation release |
| [20261226140100](../supabase/migrations/20261226140100_owner_analytics.sql) | Owner analytics and export |
| [20261226140200](../supabase/migrations/20261226140200_notifications.sql) | Preferences, sales follow-ups and delivery queue |

## Release exit checks

1. Reconcile a fresh applied ledger against the selected candidate with the [EX-02 preflight](MILESTONE_1B.md#ex-02-migration-preflight). Rehearse the pending migration list against a disposable copy of the applied baseline and verify workshop, billing, reporting and notice behavior.
2. Record the approved deployment target, serving deployment ID and rollback candidate. Verify a production recovery point and compatible rollback in isolation. Confirm the alert responder and observe a test delivery.
3. Verify hosted Auth callback continuity, Owner and staff access, two distinct Customer sessions and record isolation on the approved candidate. Verify every enabled critical workflow with approved records and account scopes.
4. Record the release owner's decision after the checks above. Production migrations and deployment require authorization for the exact operations and target.

See the [master execution queue](reports/codex-audit/PROJECT_ROADMAP.md#execution-queue) for dependencies. EX-01 and EX-06 need authorized sessions. EX-02 passed on PostgreSQL 17.12. The rehearsal skipped 16 applied versions, applied the eight planned files once, passed six SQL regressions and returned an empty plan on the next run. The Owner roadmap starts with lead assignment and staff administration after core acceptance. [Owner milestones](OWNER_DEVELOPMENT_ROADMAP.md#ordered-milestones).
