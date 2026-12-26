# Customer database release review · 19 December 2026

**HOLD — no migration is cleared for execution.** Target Yamaha production `ckbqnhgvdbakwdpveepe`. Source `3551db6`. No database writes, ledger repairs or restores were performed. Never use a blanket push against the local 16-file sequence.

## Signed-in production verification

The [hosted ledger](https://supabase.com/dashboard/project/ckbqnhgvdbakwdpveepe/database/migrations) lists 16 entries for 16 local files. Eight versions match directly and eight use different timestamps. All four changes previously considered pending were recorded on December 18, after the [earlier rehearsal](CUSTOMER_RELEASE_REHEARSAL.md). **Skip all four.** The table shows stored versions in UTC and matching SHA-256 prefixes (20 hexadecimal characters) after removing carriage returns and trimming outer whitespace.

| Local file | Hosted version | Fingerprint prefix |
|---|---|---|
| [Workshop](../supabase/migrations/20261217120557_workshop_completion_history.sql) | 20261218104521 | `aa548a5afc393c69ad2a` |
| [Garage](../supabase/migrations/20261217124907_customer_garage.sql) | 20261218104529 | `cb1fb04e46abfd9a4959` |
| [Invoices](../supabase/migrations/20261218090253_customer_invoice_release.sql) | 20261218104538 | `b98a8479e70615f5798a` |
| [Notices](../supabase/migrations/20261218094035_customer_service_notices.sql) | 20261218104547 | `8f0927dec01f83defbf3` |

Read-only catalog queries found all 13 installed function bodies in the four stored scripts. All 14 inspected functions including the legacy helper had an empty search path and denied anonymous execution. All five new tables had RLS enabled. These are metadata checks. Signed-in business workflows remain untested here.

- Workshop completion, invoice release protection and service notice capture triggers were enabled for normal writes. The history index was valid, ready and unique on non-null appointment links for service history.
- Garage reads require an active customer matching the account. The six authenticated SELECT columns matched the file. The vehicle and customer foreign key preserves the appointment on vehicle deletion. Four Garage RPCs allow authenticated execution, so verify advisor and ownership checks in real sessions.
- Among anonymous, authenticated and service roles, only the service role can execute numbered issuance and review. None can execute the legacy helper directly. The two billing and two notice tables had no table-level SELECT, INSERT, UPDATE or DELETE grants for those roles.
- Customer invoice reads, notice reads and reminder preferences allow authenticated and service execution. Notice deduplication depends on the transition trigger. The only unique event index covers the primary key. Recheck repeated and concurrent transitions in isolation.

## Ledger reconciliation

The four earlier [version aliases](reports/codex-audit/DATABASE_ARCHITECTURE.md#ex-14-production-migration-version-map) were confirmed in the signed-in ledger. Across all 16 files, 13 comparison prefixes matched after removing line comments, whitespace and trailing semicolons. The remaining three matched after accounting for the differences below. This secondary check uses 16 hexadecimal SHA-256 characters and ignores whitespace even inside literals. It does not prove byte identity, current seed data or full schema equivalence.

| Local | Hosted | Review |
|---|---|---|
| 20261016225023 | 20261016224754 | Owner operations. Previously matched after comment and formatting normalization. |
| 20261017120000 | 20261017033834 | Role catalog matched after normalizing optional TABLE in grants and revocations. |
| 20261105082906 | 20261216054221 | Staff operations matched after excluding the hosted timeouts and preflight block. |
| 20261216120000 | 20261216065917 | Payment idempotency matched after excluding hosted lock and statement timeouts. |

Version 20261029110125 has a timestamp in its hosted name. Keep its existing version. Earlier catalog comparisons matched 58 selected checks but did not prove identical historical scripts. Preserve both histories. Do not reapply seeds or change ledger entries to align timestamps.

### EX-02 migration preflight

Run the [read-only planner](../scripts/plan-migrations.mjs) with a fresh ledger export shaped as `{"migrations":[{"version":"20261016223741"}]}`. The export must contain the complete applied version list.

```sh
node scripts/plan-migrations.mjs path/to/ledger.json
```

The planner returns pending filenames in migration order. It stops on missing baseline versions, duplicate or unknown timestamps, and out-of-order changes. The [regressions](../tests/migration-plan.test.mjs) exercise all eight reviewed historical aliases, partial rollout and later migrations. On the observed Yamaha production ledger, the planner selected the eight [release migrations](RELEASE_ACCEPTANCE.md#database-release-dependency). A PostgreSQL 17.12 rehearsal started from the 16 historical source migrations, replayed only the eight planned files and passed the booking, invoice, analytics and notification SQL checks. Adding the eight versions to the disposable ledger produced an empty plan on the next run.

### Read-only checks for an authorized SQL session

Confirm the project reference above before querying. These queries inspect metadata only. Compare actual definitions against the linked files, including the roles and search paths. An absent result requires investigation.

```sql
select version, name, cardinality(statements) as statement_count
from supabase_migrations.schema_migrations order by version;

select tgrelid::regclass, tgname, tgenabled, pg_get_triggerdef(oid)
from pg_trigger where not tgisinternal
and tgrelid in (to_regclass('public.workshop_job_cards'),
               to_regclass('public.invoices'), to_regclass('public.service_appointments'))
and tgname in ('workshop_job_complete_visit','invoice_release_guard','capture_service_notice');

select indisvalid, indisready, indisunique, pg_get_indexdef(indexrelid)
from pg_index where indexrelid =
  to_regclass('public.customer_records_one_history_per_appointment_idx');

select p.oid::regprocedure, p.prosecdef, p.proconfig,
       has_function_privilege('anon',p.oid,'execute') as anon_exec,
       has_function_privilege('authenticated',p.oid,'execute') as user_exec,
       has_function_privilege('service_role',p.oid,'execute') as service_exec
from pg_proc p where p.pronamespace='public'::regnamespace and proname in
 ('finish_linked_workshop_visit','save_garage_vehicle','garage_review_queue',
  'review_garage_vehicle','submit_garage_service_request','create_invoice_with_item',
  'issue_numbered_invoice','review_invoice','invalidate_invoice_release',
  'customer_released_invoices','capture_service_notice','set_service_reminders',
  'service_reminder_due','customer_service_notices') order by 1;

select relname, relrowsecurity, relacl from pg_class
where relnamespace='public'::regnamespace and relname in
 ('customer_vehicles','invoice_counters','invoice_reviews',
  'service_notice_events','service_reminder_preferences');
```

## Decision and recovery

1. If the ledger and definitions agree, skip that file. If objects exist without a matching version, a version lacks objects, or definitions differ, stop and review a forward correction separately. A different timestamp alone does not justify replay. Only consider genuinely absent changes after dependency review and an isolated rehearsal against the current baseline.
2. **Recovery blocked.** The signed-in [scheduled backups](https://supabase.com/dashboard/project/ckbqnhgvdbakwdpveepe/database/backups/scheduled) page states the Free plan excludes project backups. [Point-in-time recovery](https://supabase.com/dashboard/project/ckbqnhgvdbakwdpveepe/database/backups/pitr) is an unavailable add-on here. No managed recovery point or retention window was available. Independent copies are unknown. Confirm an approved backup source, timestamp, retention, recovery operator and data-loss and downtime targets. Rehearse an authorized restore in isolation and verify the ledger, grants, records, balances and recovery time. The previous disposable snapshot does not prove hosted recoverability.
3. Before any change, obtain explicit approval for the exact project, remaining versions and application commit. Capture the current deployment and a fresh recovery point. Pause affected writes and billing retries. Follow the [cutover and recovery procedure](CUSTOMER_RELEASE_REHEARSAL.md#direct-cutover-and-recovery). Verify the runner's transaction boundaries, timeouts and version recording. Stop at the first mismatch.
4. Recheck the ledger and catalog after each approved change. Verify the matching application and authorized customer isolation, workshop completion, invoice release and notice deduplication before reopening writes. For committed failures keep writes paused, preserve later transactions and reconcile retries. An application rollback alone cannot restore legacy issuance. Any database restore or forward fix requires separate approval.
