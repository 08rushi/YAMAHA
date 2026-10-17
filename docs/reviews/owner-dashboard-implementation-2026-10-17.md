# SENTINEL — Owner dashboard implementation

Date: 2026-10-17
Worktree: C:\Core\YAMAHA
Branch: feature/Laptop-B-BackendWork

## Implemented owner workspace
- Replaced the previous demo-oriented owner view with an authenticated, server-rendered owner route and responsive management workspace.
- Sections: Overview, Sales & Leads, Vehicle Inventory, Service Operations, Website Content, Staff & Access, Reports & Export, and Showroom Settings.
- Overview counts derive from stored rows only; empty records remain empty and are never replaced by fabricated sample metrics.
- Sales leads: search/filter and status changes.
- Vehicle inventory: add stock records, indicative ex-showroom price field, search, quantity/status changes, unique stock code.
- Service operations: create owner-entered service appointments in showroom 10 AM–6 PM slots and update appointment status. This is not a customer booking confirmation.
- Content: create draft/published management records and update article status. Public blog rendering is not yet connected to this table; Yamaha corporate attribution must not be fabricated.
- Staff: invitation-only owner-managed staff provisioning and active/inactive access control for sales consultant/service advisor accounts.
- Reports: owner-only CSV export for leads, stock, service, content, and staff. Export includes contact fields and should be stored securely.
- Settings: persist showroom display/contact/address/hours; owner must verify values before public publishing. Settings do not assert Yamaha franchise authorization.
- Supported management mutations write owner audit events.
- Accessibility: semantic sections/headings and table captions, keyboard-focus indicators, skip link, labelled fields and select controls, live form feedback, responsive navigation/layout and horizontal table scrolling, reduced-motion handling.

## Security boundaries
- Owner route continues to call server-side requireRole(['owner']); all management server actions independently re-check the active owner profile.
- Operational tables have RLS enabled and direct anon/authenticated table grants revoked. Management access is server-mediated via a server-only service-role key; the key is never a NEXT_PUBLIC variable or client import.
- No dummy login, hard-coded credential, localStorage session, or client-side role override was added.
- A dummy owner identity has NOT been created. The repository does not contain a trusted owner email or password, and the owner service key is not configured in the local environment. Use a dedicated Supabase Auth test identity and promote its verified profile through a trusted administrative path.
- SUPABASE_SERVICE_ROLE_KEY is required to load or mutate management tables and to use staff invitation workflows. Until configured, the dashboard remains server-protected and shows a setup warning.

## Database
Hosted Supabase project: yamaha-dealership (ckbqnhgvdbakwdpveepe, ap-south-1).
Applied owner_dashboard_operations migration adding:
- sales_leads
- vehicle_inventory
- service_appointments
- content_articles
- showroom_settings
- owner_audit_events
All six tables have RLS enabled and no policies; this is intentional deny-by-default because the browser roles receive no direct table grants and server actions use owner-verified server credentials. Public/browser access should not be enabled without explicit role/ownership policies.

## Verification
- npx tsc --noEmit: passed.
- git diff --check: passed; Git emitted existing LF/CRLF normalization warnings.
- npm run build: passed with /dashboard/owner dynamic server-rendered.
- Supabase schema inspection confirmed all new tables have RLS enabled; showroom_settings seed row exists.
- Security advisor reports informational rls_enabled_no_policy findings for the six operational tables. These are deliberate deny-by-default tables; do not create broad authenticated policies to silence the lint.
- Performance advisor notes unindexed foreign keys and currently unused indexes; review as data volume grows.
- Not yet tested with an actual owner login, real staff invitation email, operational CRUD through the browser, assistive technology, or full viewport/browser matrix because no owner test identity and no server service-role environment are configured.


## Final follow-up checks
- Configured ignored .env.local with the Supabase project URL, publishable key, and localhost site URL. No service-role/secret key was added. Git confirms .env.local is ignored.
- Rebuilt with .env.local present: production build passed.
- Production HTTP smoke test: /login returned 200; /dashboard/owner returned 307 to /login?reason=sign-in with cache-control private, no-store.
- Supabase schema check after applying the operations migration: all six operational tables are present with RLS enabled; showroom_settings has its singleton default row.
- Current project profile table contains no users, so there is not yet an owner account to authenticate. No user identity/password was fabricated or created by bypassing Supabase Auth.
