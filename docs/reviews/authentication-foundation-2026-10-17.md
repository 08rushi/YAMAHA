## SENTINEL — Login and Authentication Foundation

Date: 2026-10-17
Worktree: C:\Core\YAMAHA
Branch: feature/Laptop-B-BackendWork

### Current state verified
- app/login/page.tsx explicitly says secure authentication/session control are not implemented.
- app/dashboard/owner/page.tsx and app/dashboard/user/page.tsx both redirect to /login.
- components/ui/AuthModal.tsx has a quick-demo login and credential form that both call loginAsRole without validating credentials.
- context/AppContext.tsx sets currentUser to a client-side seeded profile; it is React state, not a server-verified session.
- Owner/customer dashboard views use seeded records; these must not be represented as live/persisted operational data.
- No configured auth provider or environment configuration was found in the repository inspection; no Supabase/Auth.js/Better Auth dependency was found in package.json. No credential or secret values were read.
- The repository has extensive uncommitted changes. Keep branch and worktree intact.

### Security decision
Do not implement a home-grown password database, plaintext credentials, client-only role checks, localStorage-based auth, or unsigned cookies. Do not make the dashboard appear authenticated until a real identity provider and server-side session are configured.

### Target role model
Owner/staff: identity verified by provider; role assigned server-side by an administrator/trusted provisioning workflow, never by the submitted form or client-selected tab. Owner capabilities require role and permission checks on every server route/action/API endpoint. Do not grant the role Yamaha Official without independent authorization evidence; use showroom-owner/staff where appropriate.

Customer: identity verified by the provider or an intentionally chosen customer auth method. Customer access is scoped to that authenticated customer's own records only. A customer must not read another customer's service history, invoices, personal details, or requests by changing an ID.

Unauthenticated visitor: public catalogue and showroom content remains accessible. Login failures do not disclose whether an email/account exists.

### Proposed request/session flow
1. User opens /login?next=...; validate next as a local allowlisted path to avoid open redirects.
2. User chooses the intended portal (owner/staff or customer) and submits credentials to the chosen identity provider.
3. Provider verifies identity; server obtains a trusted session.
4. Server resolves role/permissions from trusted provider claims or server-side role records, not submitted role.
5. Server redirects to /dashboard/owner or /dashboard/user only when role is authorized; otherwise return safe unauthorized/forbidden behavior.
6. Every protected page, Server Action, Route Handler, and data access checks the session on the server. Middleware alone is not the only security boundary.
7. Logout revokes/clears the session and returns to a public route. Expired sessions and role mismatches fail closed.

### Implementation gates
Before live authentication can be completed, project owner must confirm: identity provider and tenant; authorized redirect origins; owner/staff invitation and role-provisioning process; customer sign-up/login policy (email/password, OTP, or provider); password reset/recovery policy; production secret management, HTTPS, cookie settings, and rate limiting; and whether dashboard data remains demo-only or migrates to durable storage. Authentication does not make seeded data real.

### First implementation milestone
- Remove fake quick-login/role-switch bypass from the public authentication modal.
- Keep /login and dashboard routes fail-closed until provider is configured.
- Add role-specific entry points and clear status copy without claiming authentication works.
- Preserve existing dashboard components for later integration; do not expose them by removing redirects.
- Add tests for unauthenticated redirect, role mismatch, invalid next, and session logout once a provider is selected.
