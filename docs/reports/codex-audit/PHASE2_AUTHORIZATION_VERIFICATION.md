# Phase 2: offline authorization verification batch

Date: 2026-11-15. Approved follow-up to the onboarding audit. Phase 2 remains PARTIALLY COMPLETED; this batch adds executable verification without changing application behavior, database schema, environment configuration or deployment state.

## Scope and acceptance

Problem: the initial 126 tests mostly exercised helpers, source assertions and simulations; they did not call the actual protected Server Actions and their authorization guards together.

This batch executes the repository's actual TypeScript action/authorization modules, using Node VM modules and built-in TypeScript stripping. Infrastructure imports alone are replaced: Next redirect/revalidation, cookie client creation, Supabase service-client construction and server-only marker. Production guard, role resolution, permission helper and action implementations remain the imported code.

Acceptance achieved: all 31 dashboard actions plus staff invitation reject anonymous, wrong-role, inactive and missing-profile callers before service-client construction, cookie mutation, RPC or cache invalidation. Each noncustomer action also has an allowed-role control that reaches the service-client boundary, preventing a pre-guard validation rejection from falsely satisfying a denial test. The service-client stub deliberately stops allowed calls before any admin query/write. Customer success/failure tests use a mock cookie query builder.

## Files

- `tests/server-action-authorization.test.mjs`: standard Node test entry, launches isolated VM child and reports each case separately. No new dependency, package script or test-runner flag required for the normal suite.
- `tests/helpers/server-action-authorization.mjs`: explicit action-role matrix, restricted source loader, fake Auth/profile/catalogue boundaries, denied/allowed scenarios and customer payload tests. It never reads environment files or imports the real Supabase SDK. VM environment values are inert offline fixtures; fetch throws.

The action inventory check fails if a dashboard action export lacks a matrix entry. There are 74 new test entries, including one harness completeness check and 73 scenario groups. The 32 guarded entry points each run 19 denied-caller combinations, for 608 negative invocations. Positive boundary controls cover 30 privileged entry points; customer action tests cover cookie update and RPC argument construction.

Additional checks prove:

1. Profile queries use the Auth user's ID, not submitted identity.
2. Forged victim ID, role, email, active flag and updated_at are excluded from profile update payload; only full_name/phone are sent, with caller ID predicate.
3. A zero-row update returns failure without invalidating the page.
4. Database exception text is not returned to the customer.
5. Customer service RPC receives no caller-supplied customer ID.
6. Missing role catalogue entries and invalid system/custom-role definitions fail closed.
7. The actual permission guard permits an exact custom grant and rejects its removal before constructing a service client.

## Current results

| Check | Result |
|---|---|
| `node --test --test-reporter=dot tests/server-action-authorization.test.mjs` | Passed for initial 74-entry suite; final expanded caller combinations included in full run |
| `node --test --test-reporter=tap tests/*.test.mjs tests/customer-service-request.mjs` | 200 tests, 20 suites, 200 passed, zero failed/skipped; exit 0; 7553.6728ms |
| `node node_modules/typescript/bin/tsc --noEmit --incremental false` | Exit 0, no diagnostics |
| `npm.cmd run build` | Exit 1 at existing missing NEXT_PUBLIC_APP_ENV guard; compilation not evaluated |
| `git diff --check` | Passed; untracked test/report whitespace checked separately |

The first focused run exposed a fixture-state reset bug (isSystem from a previous scenario persisted). The fixture was corrected and tests rerun successfully; no application defect was inferred from that fixture failure.

## Environment and connected-project evidence

Read-only Supabase management calls `list_projects` and `get_project` confirmed:

| Project | Reference | Management status | Scope interpretation |
|---|---|---|---|
| yamaha-dealership | ckbqnhgvdbakwdpveepe | ACTIVE_HEALTHY | Production, matching the original handover |
| unique-yamaha-automobiles | yfojteobttzdctkcetow | INACTIVE | Designated staging from the handover |

The user clarified that yamaha-dealership is the active project. This confirms the production project's identity; it is not permission to restore staging or run production write tests. No SQL, customer/account reads, project restore, key retrieval or remote mutation was performed. Local normal build still fails the environment guard. No environment file was edited and no production marker was added to bypass it.

Runtime staging profile A/B, column-grant/RLS tests, SQL rollback/concurrency, browser actions and migration reconciliation remain BLOCKED by inactive/unverified staging and absent approved runtime configuration/test-data setup. No new claim about deployed tables/policies/functions is made.

## What this batch does not prove

These are application-module tests with mocked infrastructure, not HTTP Server Action replay, session-cookie integration, live RLS, real database constraints or an end-to-end Next build/browser run. A forged-ID payload test proves application scoping only, not customer A/B database isolation. Allowed-role controls stop at service-client construction and do not establish business validation, transaction correctness or ownership within staff workflows.

Customer requireRole redirect exceptions are still caught as generic errors. Legacy actions still use fixed-role gates. Audit persistence/failure semantics, stock/job/invoice workflow issues and all audit findings remain unchanged.

## Next implementation contracts, before remediation

Authorization: retain existing fixed-role scope until a reviewed capability mapping names every action and allowed role/ownership predicate. Do not equate broad `manage_inventory` with mechanic access, or remove existing operational access merely because migration defaults contain legacy navigation IDs. New capability rules must include denial/revocation tests and a migration/rollout plan before switching guards.

Audit: high-impact mutations should eventually record business change, actor and event in one transaction, with actor derived from the verified caller. A failed audit insert after a committed mutation must not be returned as a plain failure inviting a duplicate retry. For existing best-effort paths, design explicit successful-mutation/audit-pending feedback with a correlation ID and recovery procedure. This requires an approved ActionResult/UI contract; it was not silently introduced here. Financial/stock operations should prefer durable transactional events rather than extending best effort.

Runtime gate: either explicitly restore the designated staging project, or approve another isolated nonproduction target. Then verify origin, keys, schema and test-account/cleanup policy before writes. Production yamaha-dealership remains untouched. Stop after this verification batch; no financial, role, database, configuration or deployment remediation is included.

## Git preservation

Branch remains YAMAHA/Develop at 35a11c55520f15bffb7406f4f560a7079bcbd9ae. The preserved customer file hashes to `0b0766e3ae4712478ca8e1fed77af08cc923dbc6`, matching the initial audit blob. New tests and reports are unstaged. No commit/push/branch switch or dependency change occurred.
