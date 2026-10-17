# SENTINEL — Supabase Auth implementation review

Date: 2026-10-17
Worktree: C:\Core\YAMAHA
Branch: feature/Laptop-B-BackendWork

## Infrastructure inspection
- Existing Next.js app uses the App Router and Next.js 16.3; no Supabase client package, auth provider, environment file, or Supabase CLI project configuration was present before this work.
- The connected Supabase project selected by its existing name, yamaha-dealership, is active in ap-south-1. It had no public application tables and no recorded SQL migrations before the auth foundation.
- Added pinned dependencies @supabase/ssr@0.12.7 and @supabase/supabase-js@2.118.0.
- No secret values were read or written to the repository. No .env file was created.

## Implemented
- Cookie-based SSR Supabase clients and Next.js 16 proxy.ts session refresh. The proxy is not the authorization boundary.
- Server action sign-in using email/password, customer self-registration, password recovery, password update, and sign-out.
- Server-side profile lookup uses auth.getUser() and public.user_profiles, not submitted role or user-editable user_metadata.
- Protected owner, staff, and customer dashboard routes call requireRole() on the server and are force-dynamic.
- Owner-only staff invitation server action uses server-only SUPABASE_SERVICE_ROLE_KEY; invited staff roles are restricted to sales_consultant and service_advisor.
- Customer dashboard queries customer_records with the authenticated profile ID; PostgreSQL RLS independently enforces ownership.
- Database migration creates user_profiles, customer_records, a default-customer profile trigger, and RLS policies. The trigger ignores client role metadata and always creates a customer role.
- No demo authentication, fake quick-login, localStorage session, or client-selected authorization was added.
- Existing dashboard widgets/data remain unconnected; new authenticated dashboard pages disclose that operational data is not yet persisted.

## Database changes
Migration applied to connected yamaha-dealership project:
- public.user_profiles with allowed roles owner, sales_consultant, service_advisor, customer, active state and contact fields.
- public.customer_records with account ownership foreign key.
- RLS enabled; anonymous access revoked; profile read/update restricted to own profile and own contact fields; customer records are SELECT-only and scoped by auth.uid() = customer_id.
- auth.users trigger provisions a customer profile and cannot accept role elevation from public metadata.

## Required setup before live use
1. Copy .env.example to a local, ignored .env.local; set NEXT_PUBLIC_SUPABASE_URL to the connected project URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to its publishable key. Set NEXT_PUBLIC_SITE_URL to the exact deployed HTTPS origin for production. Never place SUPABASE_SERVICE_ROLE_KEY in a NEXT_PUBLIC_ variable or browser bundle.
2. Configure Supabase Auth email confirmation, SMTP/delivery, allowed redirect URLs for localhost and the production origin, password policy, and rate limits in Supabase dashboard.
3. Bootstrap the first owner deliberately: create/invite the owner's identity through the trusted Supabase Auth dashboard; verify the exact identity and execute the following statement in Supabase SQL editor, replacing the email literal with the verified owner email:
   update public.user_profiles set role = 'owner', is_active = true, updated_at = now() where lower(email) = lower('verified-owner@example.com');
   Verify exactly one row was updated. Do not expose a public owner registration or owner role selector. If no row was updated, stop and reconcile the Auth identity/profile before continuing.
4. Set SUPABASE_SERVICE_ROLE_KEY only in the trusted server deployment environment before enabling owner staff invitations.
5. Test real email confirmation/recovery delivery and owner/staff/customer flows using dedicated test accounts. These were not simulated as successful here.
6. Review Supabase security and performance advisors and verify deployment HTTPS, cookie, cache, and secret handling before production use.

## Important boundaries
- Applying the migration establishes the schema; it does not create the first owner or prove email delivery works.
- Existing seeded records are not converted into customer records or represented as live operational data.
- This review is not a production certification. Build/type-check and route-level security tests must be completed and recorded before release.
## Verification performed
- `npx tsc --noEmit`: passed.
- `git diff --check`: passed; Git emitted only existing LF/CRLF normalization warnings.
- `npm run build`: passed. Next.js 16.4 produced dynamic routes for /login, /login/reset, /auth/callback, /dashboard/owner, /dashboard/staff, and /dashboard/user.
- Production HTTP smoke test with Supabase environment intentionally absent: `/login` returned 200; `/dashboard/owner`, `/dashboard/staff`, and `/dashboard/user` returned 307 to `/login?reason=sign-in`.
- Queried hosted PostgreSQL: both application tables have RLS enabled; policies restrict profile reads/updates to auth.uid() = id and customer-record reads to auth.uid() = customer_id; the profile trigger is enabled. Table-level grants showed authenticated SELECT only for these tables; profile contact updates are column-level grants.
- Supabase security advisors returned no findings. Performance advisor reported two unused indexes on the newly created tables; this is informational before application traffic and was not treated as a security finding.
- Real email delivery, login/signup/recovery with live credentials, staff invitation delivery, role-mismatch requests with authenticated accounts, and two-customer isolation were not executed because no deployment environment was configured and no test identities were created.