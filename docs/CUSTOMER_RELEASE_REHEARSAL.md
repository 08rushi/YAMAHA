# Customer release rehearsal, 18 December 2026

**Direct production release plan.** No staging environment will be created. The working tree based on `6c1d9e6` passed disposable database tests. Hosted checks used metadata and two approved aggregate counts. No customer details were returned and no hosted resources changed.

## Hosted compatibility check, 18 December 2026

- Vercel reported the latest production deployment ready from `Production` at `6c1d9e6e`. The five visible project variables for site URL, app environment and Supabase were production-only. There were preview deployments but no custom environment. Preview readiness alone does not establish a working staging backend.
- The historical Supabase staging project was inactive. The active production project had no database branches. Local development points to production. Keep synthetic writes and failure tests in disposable databases. A local app started with the current environment can write to production.
- Production PostgreSQL 17.11 listed 12 migrations. The local tree has 16. The four new migrations below are absent from the hosted ledger. Metadata also confirmed the new Garage, billing review and notification tables and workshop history index were absent.

| Earlier migration | Hosted version | Local version |
|---|---|---|
| Owner dashboard operations | 20261016224754 | 20261016225023 |
| Role catalog permissions | 20261017033834 | 20261017120000 |
| Staff operational workflows | 20261216054221 | 20261105082906 |
| Payment request idempotency | 20261216065917 | 20261216120000 |

The atomic service request version matches at `20261029110125`, though the hosted name includes an additional timestamp prefix. Review these differences before any CLI push. Do not replay older scripts solely because the timestamps differ.

All 15 selected catalog fingerprints matched a local replay through `20261216165727`. Checks covered column names, types and nullability on profiles, leads, appointments, customer records, job cards, invoices, invoice items and payments. Function checks covered submission, invoice creation and both payment functions, including signatures, bodies and definer flags. Policy comparisons covered the three tables with policies in this set. An expanded comparison matched 58 of 58 catalog fingerprints after reproducing hosted default privileges for anon, authenticated and service_role. This covered selected constraints, triggers, indexes, role grants and workflow functions. The initial difference was service_role execution of the appointment job-card trigger function. No remote permission change was required.

Six of twelve historical scripts matched after normalizing line endings and outer whitespace. Three more matched after ignoring whitespace and line comments. Role catalog permissions, staff operational workflows and payment request idempotency still differed. Catalog checks do not establish script equivalence or identical role seed data. Preserve the hosted ledger and use a reviewed list of just the four new versions. Do not mark earlier migrations repaired or reapply their seed statements based on name matching.

## Combined journey

The [integration test](../tests/integration/customer-journey.mjs) exercises the actual request, Garage, booking, preference and billing actions and the customer page through its view props. Synthetic sessions replace Auth. A test adapter translates the database calls to PostgreSQL with authenticated or service roles. Workshop transitions are direct staff-role database writes using the service client role. This excludes live PostgREST, browser sign-in, redirects, real cookies and staff button submissions.

| Check | Local result |
|---|---|
| Signed-in enquiry | The visible reference matched the receipt. The second account received no enquiry. |
| Vehicle review and booking | A pending entry became approved through the advisor action. The completed visit retained its vehicle link. |
| Service updates | The first account saw request, confirmation, progress and completion once each. The second account had no updates and reminders remained off. |
| Billing | A retry issued one invoice. Verification alone kept it private. Release displayed the expected total of ₹80 on the matching account. Withdrawal removed it. |
| Concurrent operations | Competing confirmations produced one confirmation event. Separate invoices received consecutive numbers and matching retries returned one invoice. Payment race checks passed. |

To repeat, use an empty disposable loopback PostgreSQL cluster with synthetic Supabase roles, Auth schema and migrations applied in filename order. Run the exported `verifyCustomerJourney(sql)` with a postgres.js client under Node with `--experimental-vm-modules --experimental-strip-types`. Use a fresh cluster for each run. The test commits synthetic fixtures and is separate from the 337 automated tests. The shared dashboard test helper fixes the overview date, so this run does not establish India-midnight behavior.

## Upgrade and rollback

An isolated PGlite rehearsal applied migrations through `20261216165727`, inserted a historical visit, linked history record and private invoice, then took a data directory snapshot. All four pending migrations applied in order. The original title, invoice number and amount survived. No historical notices or invoice releases were generated. A fresh instance restored the snapshot with the old records and schema. This tested the local snapshot mechanism only.

1. **Workshop completion** (`20261217120557`). Duplicate linked history prevented the unique index from being created in a separate negative test. Rolling back left both records intact. The approved production check returned zero duplicate groups.
2. **Garage** (`20261217124907`). Verify advisor permissions and the vehicle verification and transfer policy. Keep historical appointments without a known vehicle link unassigned.
3. **Invoice release** (`20261218090253`). Coordinate migration and application cutover. The old application loses access to its issuance function and the new application expects the new columns and RPCs. Pause issuance during cutover, reconcile outstanding submissions and verify the approved financial-year series. Rolling back the application alone cannot restore the old issuance workflow.
4. **Service notices** (`20261218094035`). Check existing appointment ownership and opt-in defaults. No prior events are backfilled. Reminders update on page load or refresh.

## Read-only production preflight

On 18 December 2026 the approved checks returned **0 duplicate history groups** and **0 existing invoice series matches**. These are point-in-time results. The second check measures overlap with the proposed format, not the total number of invoices.

```sql
select
  (select count(*) from (
    select service_appointment_id from public.customer_records
    where record_type = 'service_history' and service_appointment_id is not null
    group by service_appointment_id having count(*) > 1
  ) duplicates) as duplicate_history_groups,
  (select count(*) from public.invoices
    where invoice_number ~ '^INV[0-9]{4}-[0-9]{6}
  ) as existing_series_matches;
```

## Direct cutover and recovery

1. Before authorizing writes, confirm the [showroom decisions](CUSTOMER_DEVELOPMENT_ROADMAP.md#decisions-and-release-checks), capture the current deployment and migration ledger, and verify a production recovery point, its timestamp, restore access and recovery responsibility. The connector did not expose backup status. The disposable snapshot verifies local recovery only.
2. Review the release diff and the four migration files above. Include all new application files in the candidate. Verify the production build before promotion. Keep the existing Production branch and exclude scheduling, file downloads and outbound notifications.
3. With explicit release authorization, coordinate a write pause for affected workflows, including billing retries. Apply only the four listed migrations in order using a process that records each version. Verify the resulting functions, grants and ledger before switching application traffic. Confirm whether the runner commits per file or supports a single transaction.
4. Before commit, abort on failure. A forced exception after all four scripts in a single disposable transaction restored the old issuance permission, removed the new history index and tables and preserved historical data. This result does not apply to already committed migrations.
5. After commit, keep affected writes paused on failure. Compare the ledger with the intended versions. If the billing migration committed, reverting Vercel alone leaves old issuance disabled. Prefer a tested forward correction. If database recovery is necessary, obtain explicit authorization, preserve post-backup writes for reconciliation and coordinate the matching app version. Verify invoice numbers, balances and duplicate submissions before reopening.
6. Use existing authorized production sessions for read-only checks of customer and staff dashboards, access boundaries and unavailable states. Confirm the deployed commit and inspect errors without exposing personal data. Keep new accounts, test submissions, production mutations and external sends outside these checks unless separately approved. Use the [runtime scenarios](STAGING_RUNTIME_TEST_PLAN.md) as a reference only.
