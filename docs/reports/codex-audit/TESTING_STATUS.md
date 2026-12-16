# Testing and deployment verification status

## December 16 public browser smoke check

Chrome passed the public enquiry check against the local Next.js production build at 1280 px and 390 px. The form had associated labels, the date minimum loaded, choosing Service Booking with the keyboard made the date required, and Tab moved from the notes field to Submit without entering the hidden field. The mobile form fit the viewport and its submit button rendered. The Owner, staff, and Customer dashboards redirected signed-out visitors to login.

The browser run did not submit any enquiries. Current signed-in Customer, Owner, and staff acceptance still requires authorized sessions.

## December 16 dependency upgrade

Updated the manifest and lockfile together. The workspace versions now match the lockfile for all 20 direct dependencies. Next.js is at 16.5.2, React and React DOM at 19.3.1, Supabase JS at 2.120.1, Vite at 8.4.4, Motion at 15.0.3, and React Router DOM at 7.18.7. The Node type package uses the Node 22 line to match the verification runtime. Packages already at the selected stable version were retained.

The full lockfile audit reported zero advisories. A clean `npm ci` in a temporary source copy preserved the lockfile and passed all 267 tests, TypeScript, and the Next.js production build. The workspace build also passed 17 HTTP smoke checks. The legacy Vite build passed with third-party `use client` warnings from Rolldown and wrote its output to a temporary directory.

## December 16 pre-upgrade baseline

The manifest and lockfile agree. Node 22.14.0 satisfies the declared engine requirements of the locked Windows x64 packages. Three direct dependencies differ from the installed tree used for the 267-test run and local production build:

| Package | Locked | Installed |
|---|---:|---:|
| `next` | 16.5.0 | 16.3.0 |
| `@supabase/supabase-js` | 2.118.0 | 2.117.3 |
| `vite` | 7.3.7 | 7.3.6 |

The read-only production lockfile audit (`npm audit --omit=dev --package-lock-only`) reported one high and two moderate findings. The affected packages are `react-router` and its direct parent `react-router-dom`, both locked at 7.18.2, and `semver` at 6.3.1. The direct React Router import is in the preserved `src/main.jsx` prototype. Check the relevant dependency paths after remediation. [React Router advisory](https://github.com/advisories/GHSA-2rq8-3rm6-2w8f) · [Semver advisory](https://github.com/advisories/GHSA-rfgr-cjwv-66j6)

Before release, run `npm ci` from the existing lockfile in an isolated verification directory, then repeat tests, TypeScript and build there. Dependency installation and advisory remediation require approval under `AGENTS.md`.

## November 15 historical baseline

Date: 2026-11-15. Node 25.8.1 / npm 11.11.0. No dependencies installed; no runtime server, database test, public form submission or deployment was run.

## Executed in this audit

| Check | Exact command | Genuine result |
|---|---|---|
| Automated local tests | `node --test tests/*.test.mjs tests/customer-service-request.mjs` | Exit 0; 126 tests, 20 suites, 126 passed, 0 failed/cancelled/skipped/todo; reported duration 17182.1608ms |
| TypeScript | `node node_modules/typescript/bin/tsc --noEmit --incremental false` | Exit 0, no diagnostics. Direct installed compiler equivalent to npx tsc, with incremental cache writes disabled |
| Production build | `npm.cmd run build` | Exit 1 at next.config environment guard, before compilation; not a successful production build |
| Baseline diff whitespace | `git diff --check` | Exit 0; repeated after report generation |
| Invoice-number source probe | Pure in-memory calculation of current suffix formula | Same-year number repeats for timestamps 1,000,000ms apart; no DB calls |
| CSV source inspection | Read/extract literal argument of final join | Confirmed escaped backslash r/n sequence in source; no action invocation/export/browser operation |

Build error:

```text
NEXT_PUBLIC_SUPABASE_URL is set but NEXT_PUBLIC_APP_ENV is not.
Set NEXT_PUBLIC_APP_ENV to local, staging or production so the Supabase project can be verified
(see docs/ENVIRONMENT_CONFIGURATION.md).
```

The target was classified as production without printing environment values. No marker was added, no values overridden and no guard bypass attempted. This failure proves the startup check runs; it does not evaluate compilation, prerendering or production readiness. Next printed its version 16.4.3 and `.env.local` filename only. The shell's bare npm launcher failed with access denied during version inventory; `npm.cmd` worked. No dependency-fetching npx command was needed.

## What the automated suite actually covers

| Test file | Evidence type and boundary |
|---|---|
| action-result.test.mjs | Imports production safe-result helper; logging/reference/error/forbidden unit behavior |
| appointment-slots.test.mjs | Imports production slot/date/status helper; six/eight tiers, India midnight and transition graph |
| audit-logger.test.mjs | Imports production logger with mocked client; insert success/failure/throw and redaction; emitted AUDIT_WRITE_ERROR/EXCEPTION are deliberate fixtures |
| customer-service-request.mjs | Reimplements input/RPC logic and simulates transaction behavior in JavaScript; **does not execute action or PostgreSQL** |
| dashboard-contract-ui.test.mjs | Production UI result/permission helpers plus static source assertions about form/version wiring |
| dashboard-presentation.test.mjs | Status labels and India date unit behavior |
| feature-availability.test.mjs | Schema-error classifier and source assertions; not proof missing schema is handled in a real browser |
| optimistic-update.test.mjs | Production conflict/not-found/unavailable classifier, no actual concurrent database updates |
| permissions.test.mjs | Catalogue and normalization helper behavior |
| rate-limiter.test.mjs | Production in-memory limiter, masking and synthetic header extraction; no multi-instance/host edge test |
| review-followups.test.mjs | Routing/permission merge helpers and static source safety expectations |
| role-authorization.test.mjs | Role/permission/routing pure helpers; no real authenticated Server Action calls |
| stock-form-version-key.test.mjs | Version-key semantics and source regex checks; no React browser remount experiment |
| supabase-environment.test.mjs | Pure guard and next.config phase wiring against synthetic test values; no connection |

The reported 126 historical baseline is now reproduced for these selected files. That count includes helper/static/simulation tests; it must not be presented as 126 integrated authorization/database checks. There is no package test script. `scratch/test-crm-workflows.mjs` exists and reproduces guard logic with assertions; it was inspected but not executed or added to the 126 count.

## Database integration test

`tests/integration/customer-service-request-rollback.sql:1` explicitly requires a disposable database. It creates an intentional failing trigger, invokes the request RPC using seeded customer JWT claims, asserts no orphan appointment, and rolls back. It was **not run**: no staging/disposable target, credentials and data policy were verified. Even a passing run would primarily establish rollback behavior under its execution role; direct authenticated grants, role isolation and Next action integration require separate tests.

No tests exercise actual invoice/item atomicity, payment row locking/overpayment races, stock concurrency, trigger staff identity, custom-role revocation, inactive direct RLS or real profile A/B isolation. No external vulnerability scan, dependency advisory audit or secret scanner was run; code searches are not substitutes.

## Deployment readiness

Local config fails safely; production build remains blocked in this environment. Existing docs describe Vercel deployment and prior staging/production observations, but no current Vercel project/branch/environment/auth redirect/status/logs were queried. No CI workflow or browser test dependency/config was found. Existing `.next` output is historical and not proof of current build success. The production database migration list, backups and recovery validity remain unknown.

## Next verification milestone

1. Approve staging environment and test data policy, exact credentials/origin/redirects and account fixtures. Never use production for these tests.
2. Reconcile local schema/grants/RPCs with staging; rehearse draft migrations in disposable isolation with reviewed rollback criteria.
3. Test each real Server Action with anonymous, allowed, wrong-role, inactive and custom-role sessions; test two customers and protected columns directly through authenticated Data API.
4. Inject audit failures and invite partial failures; test concurrent claims, stale edits, stock issuance, duplicate payments and invoice numbering.
5. Run normal TypeScript/tests/build; execute staged browser flows including keyboard/mobile/error states and verify SQL outcomes.
6. Record test account IDs/cleanup evidence privately as appropriate, no secrets/PII in reports; release approval follows independently.

No implementation phase or configuration change is authorized by this test plan itself.

## Subsequent approved Phase 2 batch (2026-11-15)

The baseline above is retained as historical evidence for the audit. The approved follow-up added `tests/server-action-authorization.test.mjs` and its isolated VM helper. The same full-suite command, with TAP reporter, now passes **200/200 tests** (20 suites, zero skipped/failed; exit 0). TypeScript passes. Production build remains blocked at the existing missing environment marker; no guard bypass occurred.

The 74 new tests invoke real action/guard modules against mocked infrastructure, including 608 denied-caller invocations over 31 dashboard actions plus invitation, allowed-role boundary controls, protected-field/payload scoping and permission revocation. They improve on pure helper/simulation coverage but do not prove live RLS, real Auth/session or browser/HTTP behavior. See [PHASE2_AUTHORIZATION_VERIFICATION.md](PHASE2_AUTHORIZATION_VERIFICATION.md) for scope, results and staging blocker.
