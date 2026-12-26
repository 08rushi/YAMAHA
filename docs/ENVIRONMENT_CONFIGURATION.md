# Environment Configuration: Local, Staging, Production

## Credential-free verification (December 26)

After `npm ci --no-audit --no-fund`, run `node scripts/verify-offline.mjs` from the repository. It runs TypeScript, the Node regression suite and a production build using the installed locked tools. Failure stops the sequence and returns a nonzero exit status.

This command blanks the application database credentials and environment marker only in child processes; it does not edit local environment files. It is useful when local settings contain placeholders. Its generated build is for offline verification, **not deployment**. Rebuild with the target environment before deploying. It does not verify hosted authentication, database workflows, notifications or recovery.

December 26 verification: Next.js 16.5.2, React 19.3.1, 468 regression tests, TypeScript and credential-free build passed; npm audit reported zero vulnerabilities. The previously installed Next.js 16.4.3 and React 19.2.8 did not match the lockfile.

After the offline build, `node tests/integration/offline-routes.mjs` starts a temporary loopback production server on port 3029 and checks 11 public HTML routes, four signed-out dashboard redirects and the 404 response. It terminates its server when finished. This check passed on December 26; it does not replace browser accessibility or authenticated database acceptance.

Add `--timings` for a warm sequential loopback baseline (20 full-response samples per route, nearest-rank p50/p95). December 26 Windows/Next.js 16.5.2 results in milliseconds: home 3.53/4.80, motorcycles 1.99/2.45, services 2.29/2.82, login 4.46/5.87. These are development-machine measurements, not production SLOs, load capacity, database latency or browser Web Vitals. P13-09 remains partial pending those measurements and agreed performance targets.

**Current decision (2026-12-09):** The main Yamaha Supabase project is the sole hosted database. The staging project and deployment instructions below are historical references. The existing startup guard and configuration remain as documented.
**Do not** put real keys in this file, in `.env.example`, or in any commit.

## 1. Projects

| Environment | Supabase project | Reference | URL |
|---|---|---|---|
| Local development | production (`yamaha-dealership`) | `ckbqnhgvdbakwdpveepe` | `https://ckbqnhgvdbakwdpveepe.supabase.co` |
| Historical staging (unused) | staging | `yfojteobttzdctkcetow` | `https://yfojteobttzdctkcetow.supabase.co` |
| Production | production (`yamaha-dealership`) | `ckbqnhgvdbakwdpveepe` | `https://ckbqnhgvdbakwdpveepe.supabase.co` |

Use existing authorized sessions and read-only metadata for production checks. Account creation, test submissions, Auth setting changes and database mutations require approval for the exact operation. Migration and restore rehearsals use an approved disposable local environment.

## 2. Variables the application reads

Verified by searching the code. The first four are the Supabase-related variables. `NEXT_PUBLIC_APP_ENV` is the environment marker used by the startup guard (section 5).

| Variable | Used by | Exposed to browser? | Per-environment? |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | browser, server and `proxy.ts` clients, all admin clients, startup guard | Yes (public) | Yes |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | browser, server and `proxy.ts` clients | Yes (public by design) | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | server actions and `server-only` modules | **Never** | Yes |
| `NEXT_PUBLIC_SITE_URL` | auth redirect URLs (`app/login/actions.ts`) | Yes (public) | Yes |
| `NEXT_PUBLIC_APP_ENV` | startup guard in `next.config.mjs` only (`local`, `staging` or `production`) | Yes (public, inlined like the others) | Yes |

Rules:
- The service-role key must never get a `NEXT_PUBLIC_` prefix and must never be imported from a client component.
- `NEXT_PUBLIC_*` values are inlined into the browser bundle **at build time**. Changing one in a deployment needs a new build.
- A shell environment variable overrides a value in an `.env*` file.

## 3. Required values per environment

### 3.1 Local development, connected directly to production
File: `.env.local` (gitignored) in every Yamaha workspace.

```
NEXT_PUBLIC_SUPABASE_URL=https://ckbqnhgvdbakwdpveepe.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<production publishable key>
SUPABASE_SERVICE_ROLE_KEY=<production service-role / secret key>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_APP_ENV=production
```
This is the deliberate operating configuration: local development in every workspace uses the live `yamaha-dealership` project. Any create, update, delete, signup, invitation, or workflow action performed locally may change production data immediately. Keep `.env.local` gitignored and never commit or expose the service-role key.

### 3.2 Historical staging configuration
Set in the hosting provider's environment settings (not a file), scoped to the staging deployment only.

```
NEXT_PUBLIC_SUPABASE_URL=https://yfojteobttzdctkcetow.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<staging publishable key>
SUPABASE_SERVICE_ROLE_KEY=<staging service-role / secret key>
NEXT_PUBLIC_SITE_URL=https://<staging-origin>
NEXT_PUBLIC_APP_ENV=staging
```

### 3.3 Production, connected to production
Set in the hosting provider's **Production** scope only.

```
NEXT_PUBLIC_SUPABASE_URL=https://ckbqnhgvdbakwdpveepe.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<production publishable key>
SUPABASE_SERVICE_ROLE_KEY=<production service-role / secret key>
NEXT_PUBLIC_SITE_URL=https://<production-origin>
NEXT_PUBLIC_APP_ENV=production
```

## 4. What `NEXT_PUBLIC_SITE_URL` must be

The value is the exact public origin of **that** deployment: scheme, host and optional port, with no path. The code strips a trailing `/`.

It is used to build these links in auth emails and redirects (`app/login/actions.ts`):
- signup confirmation: `<SITE_URL>/auth/callback`
- password reset: `<SITE_URL>/auth/callback?next=/login/reset`
- staff invitation: `<SITE_URL>/auth/callback`

| Environment | Value | Notes |
|---|---|---|
| Local development | `http://localhost:3000` | Must match the port you actually run (`next dev -p <port>`). If unset in development the code defaults to `http://localhost:3000`. |
| Deployed staging | `https://<staging-origin>` | The staging deployment's real origin. **Not yet known**, so it is a placeholder here. |
| Production | `https://<production-origin>` | The final production domain, over HTTPS. **Not yet known.** |

Important behaviors:
- A deployed staging or production build runs with `NODE_ENV=production`. If `NEXT_PUBLIC_SITE_URL` is unset there, sign-up, password reset and staff invitation **throw an error**. It must be set for every deployed environment.
- The value must also be registered in the matching Supabase project's Auth settings: the **Site URL**, and a **Redirect URL** entry such as `<SITE_URL>/auth/callback` (a `/**` wildcard form is also accepted by Supabase). This is configured in the Supabase dashboard, not in code. **Not verified** for either project.
- Never register the production origin in the staging project, or the reverse.

## 5. Startup guard (`next.config.mjs` + `lib/config/supabase-environment.mjs`)

`next.config.mjs` runs on every `next dev`, `next build` and `next start`, **after** Next.js has loaded the `.env*` files and the host's variables. It passes the Next.js phase to `enforceSupabaseEnvironment`, which applies one rule set per phase.

### 5.1 Development server (`next dev`)
| Situation | Result |
|---|---|
| Production project (`yamaha-dealership`) | Starts — explicitly approved for all local Yamaha workspaces |
| Paused staging project | Refuses to start |
| Local Supabase stack (`localhost`, `127.0.0.1`, `[::1]`) | Starts |
| Any other hosted project | Refuses to start |
| URL missing or malformed | Refuses to start |

The marker is ignored in development; the URL allowlist controls the target. This deliberately removes the previous production safety block. Local app writes now affect the live database.

### 5.2 Production build and server (`next build`, `next start`)
The marker `NEXT_PUBLIC_APP_ENV` must match the Supabase project in `NEXT_PUBLIC_SUPABASE_URL`.

| Marker | URL must be | Otherwise |
|---|---|---|
| `staging` | the staging project (`yfojteobttzdctkcetow`) | build/start refused |
| `production` | the production project (`ckbqnhgvdbakwdpveepe`) | build/start refused |
| `local` | production project or a local Supabase stack (same rule as `next dev`) | build/start refused |
| (none) | URL also unset: **allowed** (unconfigured build, public pages only) | URL set but no marker: build/start refused |
| anything else (for example `prod`) | n/a | build/start refused |

Local Supabase stacks and other hosted projects are **not** accepted for `staging` or `production`.

### 5.3 How it interacts with Next.js build and runtime configuration
- `NEXT_PUBLIC_*` values, including the marker, are **inlined at build time**. The build-time check therefore validates exactly the values that ship. On serverless hosts such as Vercel the build is the gate: a mismatched deployment fails to build and never goes live.
- `next start` (self-hosted or a local production run) checks again at startup against the real process environment.
- The correct production configuration still builds: `NEXT_PUBLIC_APP_ENV=production` with the production URL passes (verified by a real `next build`).
- An unconfigured build (no marker, no URL), which is what the verification build in `AGENTS.md` does, still passes.
- The hosted production scope requires `NEXT_PUBLIC_APP_ENV=production` paired with the main URL. The development guard ignores the marker. A local presence-only check found the main URL configured and the marker absent. A local build/start with that URL must satisfy the matrix above.
- Error messages name the environment variables but never print the URL, a project reference or a key.

### 5.4 Limits
- It checks the URL only. It cannot tell whether the keys belong to the same project as the URL.
- It cannot detect a wrong marker that happens to agree with the URL (for example, a staging marker on a staging URL that is accidentally used as "production"). Setting the right marker per host scope is a deployment responsibility (section 6).
- When `NEXT_PUBLIC_APP_ENV=production`, build and startup require `NEXT_PUBLIC_SITE_URL` to be a non-local HTTPS origin without credentials, a path, a query, or a fragment. The guard cannot verify the hosted origin or Supabase redirect allowlist.

## 6. Hosting checklist (Vercel or similar)
1. Configure only the Production hosting scope for the main database. Set the matching URL and keys, production site URL and `NEXT_PUBLIC_APP_ENV=production`.
2. Leave hosted previews unconfigured for public-page checks. A preview run in a local workspace can use an approved disposable Supabase instance with the `local` marker. The former hosted staging setup is historical.
3. Keep the production service-role key in the Production hosting scope.
4. After changing a `NEXT_PUBLIC_*` value, redeploy so the build includes it.
5. Verify the production origin in the main project's Auth Site URL and callback allowlist. Auth changes require separate approval.

## 7. Open items
- Hosted Production settings and the production site origin still need verification.
- Confirm that the hosted publishable and service-role keys match the main project without exposing key values.
- Verify the main project's Auth Site URL and callback allowlist, then verify existing authorized sessions where available.
