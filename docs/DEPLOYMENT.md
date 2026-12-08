# Deployment Guide: Production (Vercel + Supabase)

**Prepared:** 2026-11-11 **Target:** the existing production Supabase project `yamaha-dealership` (`ckbqnhgvdbakwdpveepe`).
**This deployment makes NO database change.** No migration is applied, so it can be rolled back by redeploying the previous version.

**Status update, 2026-12-06:** This November deployment guide is historical. The Owner customer-search RPC (`20261206085638`) and customer relationship migration (`20261206095114`) have since been applied to the main Yamaha database at the user's direction. Do not apply the preserved `20261029180500_service_appointment_relationships` draft. The staff operational migration remains unapplied. Review the current [Owner roadmap](OWNER_DEVELOPMENT_ROADMAP.md) and migration history before any further rollout.

## 1. What is ready, and what is not

| Ready on production as it stands today | Not enabled yet (needs migrations that are not applied) |
|---|---|
| Public site: home, motorcycles, scooters, electric, compare, bike pages, services, accessories, about, blog, request form | Inventory manager: **spare-parts** stock (vehicle stock works) |
| Sign-in, sign-out, password reset, role-based routing | Mechanic workshop job cards |
| Owner dashboard: leads, stock, appointments, articles, staff access, role editor, settings, CSV export | Finance manager applications |
| Sales consultant dashboard | Accounting manager invoices and payments |
| Service advisor dashboard | Customer **live appointment status** (the request history still works) |
| Customer profile, service request form, request history | |

The "not enabled yet" workspaces show a plain "not enabled yet" message instead of an error. Enabling them later means applying the two pending migrations (`20261029180500_service_appointment_relationships`, `20261105082906_staff_operational_workflows`) after a dry run, as was done on staging.

## 2. Before deploying

1. **Merge the Guest PR into `YAMAHA/PreDevelop`** (it holds the startup guard and the form fixes). Deploy from the branch you treat as production.
2. **Confirm the Supabase URL has no path.** It must be exactly `https://ckbqnhgvdbakwdpveepe.supabase.co`. A URL ending in `/rest/v1/` breaks every login (404). The build now refuses it.

## 3. Vercel environment variables (Production scope only)

| Variable | Value | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://ckbqnhgvdbakwdpveepe.supabase.co` | No path, no trailing `/rest/v1/` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | the production `sb_publishable_…` key | Supabase dashboard, Settings, API Keys. Public by design. |
| `SUPABASE_SERVICE_ROLE_KEY` | the production **secret** key | **Server only.** Never prefix with `NEXT_PUBLIC_`. Keep it out of Git and chat. |
| `NEXT_PUBLIC_SITE_URL` | your live address, for example `https://yourdomain.com` | HTTPS, no trailing slash, no path. If unset, sign-up, reset and invitations fail. |
| `NEXT_PUBLIC_APP_ENV` | `production` | **Required.** Without it the build refuses to run. It must match the production project. |

Do **not** copy the staging project's keys into Production scope. Staging (`yfojteobttzdctkcetow`) is a separate test project.

## 4. Supabase Auth settings (production project)

In the Supabase dashboard, Authentication, URL Configuration:
- **Site URL:** your live address (same as `NEXT_PUBLIC_SITE_URL`).
- **Redirect URLs:** add `https://yourdomain.com/**` (or the two exact paths `/auth/callback` and `/auth/callback?next=/login/reset`).

Without this, confirmation and password-reset links will not return to your site. Sign-in with email and password still works.

## 5. Deploy and verify

1. In Vercel: import the repository, set the Production branch, add the variables above, deploy.
2. Open the live address and check:
   - Home, motorcycles and blog load. The test-ride and enquiry forms show their demonstration notice.
   - `/login` loads. Sign in as the **owner** and confirm `/dashboard/owner` shows leads, stock and appointments.
   - Sign in as a **sales** and a **service** user and confirm each lands on `/dashboard/staff` with data.
   - Sign in as a **customer**, open Service Requests, and submit one test request.
   - Signed out, `/dashboard/owner` redirects to `/login`.
3. If anything is wrong, use Vercel's **Instant Rollback** to the previous deployment. No database change needs undoing.

## 6. Before the showroom or the public uses it

- **Demo accounts:** production holds demo accounts created earlier (owner, sales, service, inventory, mechanic, finance, accounting, customer) with temporary passwords, and **two owners**. Change those passwords or disable the accounts you do not need, and remove the second owner, before real use.
- **Demo data** is labelled (`[DEMO DATA]`, `DEMO-` stock codes). Remove it when the showroom starts entering real records.
- **Showroom details** (address, hours, phone) are the ones you supplied. Check the email address `uniqueyamaha@gmail.com`, which was never confirmed.
- **Test-ride, finance, service, parts and accessories enquiry controls** say they are in demonstration mode. Check that wording is what you want publicly.

## 7. Known limits of this release
- No rate limiting on the public enquiry form.
- Staff and owner actions use the service-role key and rely on application-level role checks.
- The audit trail is best effort and is not yet transactional.
- Nothing has been exercised in a real browser against production data by the automated checks. Do the smoke checks in section 5.
