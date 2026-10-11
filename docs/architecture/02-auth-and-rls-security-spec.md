# Supabase & PostgreSQL Security Specification
**Document:** `docs/architecture/02-auth-and-rls-security-spec.md`  
**Governing Documents:** [`PROJECT_CONTEXT.md`](../../PROJECT_CONTEXT.md), [`AGENTS.md`](../../AGENTS.md), [`docs/architecture/backend-requirements.md`](backend-requirements.md), [`docs/architecture/data-model-and-permissions.md`](data-model-and-permissions.md)  
**Author:** Laptop B (Senior PostgreSQL & Supabase Security Architect)  
**Status:** Security Architecture Specification (Documentation Only)  
**Date:** October 2026  

---

## 1. Threat Model & Trust Boundaries

For a single-location Yamaha motorcycle showroom in India operated by 1 Owner/General Manager and 3–5 staff members, security controls must defend against realistic threat vectors without introducing disproportionate enterprise complexity.

```mermaid
flowchart TD
    subgraph Untrusted["Untrusted Public Domain"]
        Guest["Anonymous Web User / Malicious Bot"]
        Attacker["Attacker Enumerating References / Scraping Leads"]
    end

    subgraph TrustBoundary1["Trust Boundary 1: Edge & Network"]
        WAF["Cloudflare Turnstile & IP/Phone Rate Limiter"]
    end

    subgraph ServerDomain["Trusted Next.js Server Environment"]
        ServerActions["Server Actions / Route Handlers (Zod Sanitization)"]
        ServiceRoleClient["Privileged Supabase Admin Client (Service-Role Secret)"]
    end

    subgraph TrustBoundary2["Trust Boundary 2: Database Role Privileges (SQL Grants)"]
        AnonRole["PostgreSQL Role: anon (Revoked Write Grants)"]
        AuthRole["PostgreSQL Role: authenticated (Staff Accounts)"]
    end

    subgraph DatabaseCore["PostgreSQL Core Engine (Supabase Storage)"]
        Helper["SECURITY DEFINER Helper: current_staff_role()"]
        RLS["Row Level Security Policies (Least Privilege)"]
        Tables["9 Relational Data Tables"]
        Logs["Immutable Audit & Consent Logs"]
    end

    Guest -->|Form Submission / Abuse| TrustBoundary1 --> WAF --> ServerActions
    Attacker -->|Token Enumeration| TrustBoundary1
    ServerActions -->|Turnstile Validated & Rate-Limited| TrustBoundary2
    ServerActions -.->|Owner-Only Provisoning & Redaction| ServiceRoleClient
    AuthRole --> RLS
    ServiceRoleClient -->|Bypasses RLS (Server-Only)| Tables
    RLS --> Helper --> Tables
```

### Threat Vector & Mitigation Matrix

| # | Threat Vector | Threat Actor | Trust Boundary Violated | Impact & Risk | Proposed Architectural Mitigation |
|---|---|---|---|---|---|
| **T1** | **Form Spam & Flooding** | Anonymous bot / abusive user | Public HTTP Gateway $\rightarrow$ Server Tier | Database exhaustion; spam leads degrading staff triage efficiency. | Server-side Zod input length caps, Cloudflare Turnstile CAPTCHA (configurable bypass in dev), and IP/phone-based rate limiting (max 3 submissions/15 min). |
| **T2** | **Horizontal Privilege Escalation (Staff $\rightarrow$ Owner)** | Authenticated `sales_consultant` or `service_advisor` | Client Application $\rightarrow$ PostgreSQL Table Grants | Sales/service staff viewing gross dealership profits, modifying staff roles, or accessing audit logs. | Row Level Security (RLS) policies driven by authoritative `public.user_profiles` check; direct client updates to `role` and `is_active` permanently revoked in PostgreSQL. |
| **T3** | **Stale Token Access (Deactivated Staff)** | Demoted or terminated employee | Client Session $\rightarrow$ Database Engine | Former staff accessing customer PII or operational records using valid 1-hour Supabase JWTs. | RLS policies verify `is_active = true` directly against `public.user_profiles` via a security-definer helper, blocking DB access immediately upon deactivation. Administrative deactivation calls `auth.admin.signOut()` to revoke session. |
| **T4** | **Public Reference Token Enumeration** | Competitor / malicious actor | Public Lookup API $\rightarrow$ Customer Leads | Scraping customer names, phone numbers, or vehicle ownership details by guessing sequential tokens. | High-entropy Base32 references (`ENQ-YYMM-[BASE32]{6}` $> 1 \text{ billion}$ combinations/mo); public lookup returns minimal sanitized status only; lookup rate-limited and requires secondary phone-suffix verification. |
| **T5** | **Race-Condition Overbooking** | Concurrent customer submissions | Concurrent Web Transactions $\rightarrow$ Booking Integrity | Double-booking physical test-ride units or exceeding workshop bay capacities under peak traffic. | Physical test-ride fleet enforced by database partial unique constraints (`uq_test_ride_unit_slot`); workshop capacity enforced atomically via discrete session capacity slot reservations (`assigned_slot_number` between 1 and $N$) backed by partial unique database index (`uq_service_appointments_slot`). Naive `COUNT(*)` checks and uncoordinated advisory locks prohibited. |
| **T6** | **Credential Exposure (Service-Role Secret)** | Malicious insider / accidental leak | Environment Variables $\rightarrow$ Client Bundle | Complete bypass of all Row Level Security policies across the entire PostgreSQL database. | Strict CI/CD and Next.js boundary enforcement: `SUPABASE_SERVICE_ROLE_KEY` is never prefixed with `NEXT_PUBLIC_`; restricted to server-only routes. Table privileges for `anon` strictly revoked. |
| **T7** | **PII Leakage in Operational Logs** | Internal staff member | Operational History $\rightarrow$ Internal Display | Unredacted customer phone numbers and names leaking into activity logs or public endpoints. | Public endpoints disallow access to activity logs. Administrative redaction scrubs exact customer name and phone matches from `lead_activity_log`, with staff trained to avoid free-text PII in notes. |

---

## 2. Authentication & Staff Provisioning Architecture

### 2.1 Identity Provider & Authoritative Truth
- **Authentication Engine:** Supabase Auth (GoTrue) handles user password hashing, JWT minting, and session issuance.
- **Authoritative Authorization Truth:** The table `public.user_profiles` is the **single authoritative source of truth** for staff identity, assigned operational role (`role`), and activation status (`is_active`).
- **Escalation Defense:** Client-editable `user_metadata` in Supabase Auth is strictly prohibited for authorization checks. While roles may optionally be mirrored into `app_metadata` for lightweight client UI rendering, database-level security and server-side authorization must **never** trust raw JWT claims alone.

### 2.2 Owner Bootstrap Process
To prevent public self-registration from ever granting administrative privileges:
1. Public self-registration (`enable_signup`) is **permanently disabled** in Supabase Auth project configuration.
2. The initial Showroom Owner account is bootstrapped exclusively through an administrative CLI seed or direct Supabase Dashboard creation by the authorized deployment engineer:
   - Generates user in `auth.users` with a strong random password (minimum 16 characters).
   - Inserts the corresponding profile in `public.user_profiles` with `role = 'owner'`, `is_active = true`.
3. No public API route, server action, or client-accessible endpoint exists that can assign the `owner` role during user creation.

### 2.3 Staff Invitation & Deactivation Workflow
- **Staff Provisioning (Owner Only):**
  1. The Owner enters the new employee's email, full name, phone, and assigned role (`sales_consultant` or `service_advisor`) in the management portal.
  2. A trusted Next.js Server Action verifies that the calling user has `role = 'owner'` and `is_active = true` in `public.user_profiles`.
  3. The server action calls the Supabase Admin API (`supabase.auth.admin.inviteUserByEmail()`) using the server-side service-role key.
  4. A PostgreSQL trigger on `auth.users` inserts the corresponding row into `public.user_profiles`.
- **Staff Deactivation & Role Modification (Owner Only):**
  1. The Owner deactivates an employee or changes their role in `public.user_profiles`.
  2. The update sets `is_active = false` (or updates `role`).
  3. **Immediate Database Block:** Any subsequent database query executed with the staff member's existing JWT fails immediately because the RLS helper `public.current_staff_role()` returns `NULL` when `is_active = false`.
  4. **Session Invalidation:** The server action calls `supabase.auth.admin.signOut(target_user_id)` to invalidate all active refresh tokens in GoTrue, terminating the browser session.

### 2.4 Protection Against Self-Modification
- Direct SQL `UPDATE` permissions on `public.user_profiles.role` and `public.user_profiles.is_active` are restricted strictly to the `owner` role.
- RLS policies on `public.user_profiles` permit non-owner staff to update **only** their own display name (`full_name`) and contact number (`phone`).
- A PostgreSQL database trigger acts as a defense-in-depth barrier, raising an exception if a non-owner user attempts to modify `role` or `is_active` on any row.

### 2.5 Multi-Factor Authentication (MFA)
- As a proposed security control, Multi-Factor Authentication (TOTP via Google Authenticator or Apple Keychain) is mandated for the `owner` role.
- Implementation requirement: Supabase Auth MFA must be enabled with recovery arrangements (downloadable recovery codes stored securely offline in the showroom safe) to prevent account lockout.

---

## 3. PostgreSQL Grants & Row Level Security (RLS)

PostgreSQL Table Grants (SQL permissions) and Row Level Security (RLS) are **separate, complementary layers of defense**:
- **SQL Table Grants:** Define the coarsest privilege boundary (`GRANT SELECT, INSERT ON ... TO role`). If a role lacks `INSERT` grants on a table, RLS policies are not even evaluated—access is denied at the engine level.
- **Row Level Security (RLS):** Evaluates fine-grained row filtering and conditional expressions (`USING (...)`, `WITH CHECK (...)`) once SQL grants permit the operation.

```
PostgreSQL Security Layers:
Layer 1: Network / Connection Auth (Supabase GoTrue JWT)
  └── Layer 2: SQL Role Grants (REVOKE ALL, GRANT SELECT/INSERT to authenticated/anon)
        └── Layer 3: Row Level Security Policies (FOR SELECT/INSERT/UPDATE per role)
              └── Layer 4: Column Level Triggers & Constraints (Check constraints, Foreign Keys)
```

### Table-by-Table Permission & Grant Specifications

#### 1. `public.user_profiles`
- **SQL Grants:**
  - `anon`: `REVOKE ALL` (Zero anonymous access).
  - `authenticated`: `GRANT SELECT, UPDATE ON public.user_profiles TO authenticated;` (No `INSERT` or `DELETE`).
- **RLS Policies:**
  - `SELECT`: `CREATE POLICY "Staff can view active colleagues" ON public.user_profiles FOR SELECT TO authenticated USING (is_active = true);`
  - `UPDATE`: `CREATE POLICY "Users can update own contact details" ON public.user_profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid() AND role IS NOT DISTINCT FROM (SELECT role FROM public.user_profiles WHERE id = auth.uid()) AND is_active IS NOT DISTINCT FROM (SELECT is_active FROM public.user_profiles WHERE id = auth.uid()));`
  - *Owner Administrative Updates:* Executed via trusted server-side action using the service-role client, bypassing RLS to update `role` and `is_active`.

#### 2. `public.leads`
- **SQL Grants:**
  - `anon`: `REVOKE ALL` (All public submissions mediated by Next.js Server Actions).
  - `authenticated`: `GRANT SELECT, UPDATE ON public.leads TO authenticated;` (No direct staff `INSERT` or `DELETE`).
- **RLS Policies:**
  - `SELECT (Owner)`: `CREATE POLICY "Owner views all leads" ON public.leads FOR SELECT TO authenticated USING (public.current_staff_role() = 'owner');`
  - `SELECT (Sales)`: `CREATE POLICY "Sales views sales leads" ON public.leads FOR SELECT TO authenticated USING (public.current_staff_role() = 'sales_consultant' AND lead_type IN ('bike_purchase', 'test_ride', 'finance', 'general'));`
  - `SELECT (Service)`: `CREATE POLICY "Service views service leads" ON public.leads FOR SELECT TO authenticated USING (public.current_staff_role() = 'service_advisor' AND lead_type IN ('service_booking', 'spare_parts', 'general'));`
  - `UPDATE (Status/Notes)`: `CREATE POLICY "Staff updates permitted leads" ON public.leads FOR UPDATE TO authenticated USING ((public.current_staff_role() = 'sales_consultant' AND lead_type IN ('bike_purchase', 'test_ride', 'finance')) OR (public.current_staff_role() = 'service_advisor' AND lead_type IN ('service_booking', 'spare_parts')) OR public.current_staff_role() = 'owner') WITH CHECK (is_redacted = false);`
- **Writes:** Public lead creation and customer data redaction occur strictly through trusted server actions using the service-role key.

#### 3. `public.lead_activity_log`
- **SQL Grants:**
  - `anon`: `REVOKE ALL`.
  - `authenticated`: `GRANT SELECT, INSERT ON public.lead_activity_log TO authenticated;` (Strictly `REVOKE UPDATE, DELETE`).
- **RLS Policies:**
  - `SELECT`: Evaluated against parent `public.leads` permissions:
    `CREATE POLICY "Staff views activity on permitted leads" ON public.lead_activity_log FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.leads WHERE leads.id = lead_activity_log.lead_id));`
  - `INSERT`: `CREATE POLICY "Staff appends activity notes" ON public.lead_activity_log FOR INSERT TO authenticated WITH CHECK (performed_by = auth.uid() AND public.current_staff_role() IS NOT NULL);`
- **Immutability:** Triggers raise an exception on any attempted `UPDATE` or `DELETE`.

#### 4. `public.test_ride_units`
- **SQL Grants:**
  - `anon`: `REVOKE ALL ON public.test_ride_units FROM anon;` (Zero direct anonymous access; physical demo fleet inventory is strictly private).
  - `authenticated`: `GRANT SELECT ON public.test_ride_units TO authenticated;` (No direct staff `INSERT`, `UPDATE`, or `DELETE`).
- **RLS Policies:**
  - `SELECT`: Permitted for `owner` and `sales_consultant` (where `is_active = true` or `owner` inspecting fleet). Denied to `service_advisor`.
  - `INSERT / UPDATE / DELETE`: Restricted strictly to `owner` via trusted server action.
- **Public Catalog Model Listings:**
  - The public booking UI never queries `public.test_ride_units` directly.
  - Public motorcycle and scooter model listings are populated strictly from approved static catalog data ([`utils/bikeData.ts`](../../utils/bikeData.ts)) or a narrowly scoped server endpoint / view (`public.available_test_ride_models`) that exposes only model slugs and customer-facing colors.
  - Commercial registration plates (`registration_plate`), physical unit IDs, and dealer internal maintenance notes (`notes`) are strictly shielded from public and anonymous clients.
  - Test-ride booking creation remains gated behind trusted server-side authorization, Turnstile validation, and input schema verification.

#### 5. `public.test_ride_bookings`
- **SQL Grants:**
  - `anon`: `REVOKE ALL`.
  - `authenticated`: `GRANT SELECT, UPDATE ON public.test_ride_bookings TO authenticated;`
- **RLS Policies:**
  - `SELECT`: Permitted for `sales_consultant` and `owner`. Denied to `service_advisor`.
  - `UPDATE`: Permitted for `sales_consultant` and `owner` (to mark `status IN ('confirmed', 'completed', 'no_show', 'cancelled')`).
- **Writes:** Initial public booking creation occurs via trusted server actions.

#### 6. `public.service_appointments`
- **SQL Grants (Layer 2 Coarse Privilege Boundary):**
  - `anon`: `REVOKE ALL ON public.service_appointments FROM anon;` (Zero direct access).
  - `authenticated`: `GRANT SELECT ON public.service_appointments TO authenticated;`
  - `service_role`: `GRANT SELECT ON public.service_appointments TO service_role;`
  - `REVOKE INSERT, UPDATE, DELETE ON public.service_appointments FROM anon, authenticated, service_role;`
  - *Direct Table Write Revocation Rationale (Including `service_role`):* Because `service_role` possesses `BYPASSRLS` in Supabase, RLS policies alone cannot prevent accidental or rogue direct writes by server-side callers. Therefore, direct table `INSERT`, `UPDATE`, and `DELETE` privileges are **strictly revoked from all application-facing roles, including `service_role`**. Any application code—whether client-side or server-side Route Handlers utilizing `SUPABASE_SERVICE_ROLE_KEY`—attempting a direct table write fails immediately at the PostgreSQL engine level (`ERROR 42501: permission denied for table service_appointments`).
  - *Trusted Function Owner:* The only database role possessing write privileges on `public.service_appointments` is the table owner (`postgres` / `supabase_admin`). The controlled mutation RPCs (`book_service_appointment`, etc.) run as `SECURITY DEFINER` owned by `postgres`, allowing them to mutate appointment rows after executing the mandatory configuration-locking protocol.
  - *Privileged Operator Boundary:* Direct superuser access via `psql` (using `postgres` administrative credentials) is explicitly classified as a **trusted privileged operator outside the ordinary application threat boundary**. Ordinary application code does not possess database superuser credentials and cannot execute direct superuser DML.
  - *Server-Only Secrets & Verification Notice:* The service-role key is strictly server-only. *These SQL grant boundaries and privilege revocations are architectural design specifications; permissions have not been verified against a live Supabase project.*
- **RLS Policies (Layer 3 Fine-Grained Row Filtering):**
  - `SELECT`: `CREATE POLICY "Service advisors and owner view appointments" ON public.service_appointments FOR SELECT TO authenticated USING (public.current_staff_role() IN ('service_advisor', 'owner'));`
  - `INSERT / UPDATE / DELETE`: Because SQL grants for `INSERT, UPDATE, DELETE` are completely revoked for application roles, RLS write policies are not reachable by client connections.
- **Universal Controlled Mutation Routines (RPCs):**
  All appointment mutations must execute through dedicated `SECURITY DEFINER` database functions that enforce authorization and the universal configuration-locking protocol:
  - `public.book_service_appointment(...)` — Discrete slot allocation and creation.
  - `public.reschedule_service_appointment(...)` — Destination slot reallocation and rescheduling.
  - `public.update_service_appointment_status(...)` — Status transitions (`'confirmed'`, `'admitted'`, `'cancelled'`, `'no_show'`).
  - `public.update_service_appointment_notes(...)` — Non-capacity metadata updates (defect notes, customer remarks).
- **Write Path Protection & Universal Trigger Guarantee:**
  - A mandatory `BEFORE INSERT OR UPDATE` trigger (`trg_enforce_service_appointment_capacity`) is attached directly to `public.service_appointments`. Whenever `status IN ('requested', 'confirmed', 'admitted')`, the trigger verifies:
    - `NEW.assigned_slot_number IS NOT NULL AND NEW.assigned_slot_number >= 1`
    - `NEW.assigned_slot_number <= current_configured_session_capacity()`
    If violated, raises `P0001: Slot assignment exceeds configured session capacity limit`.
  - *Trigger Locking Behavior:* The trigger performs **validation only** and **does NOT acquire locks** on `public.workshop_settings`. Locking is handled strictly by the calling mutation routines, ensuring there is no conflicting lock ordering or risk of deadlock.
  - `status` is defined as `TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'confirmed', 'admitted', 'cancelled', 'no_show'))`. Because `status` is strictly `NOT NULL`, a null status can never exist or bypass active-row checks.
- **Capacity Slot Invariant:** Every active appointment (`status IN ('requested', 'confirmed', 'admitted')`) must hold a valid, non-null `assigned_slot_number` within the configured capacity range ($1 \dots N$), enforced by the conditional unique constraint `uq_service_appointments_slot` and verified by `trg_enforce_service_appointment_capacity`.
- **Provisional Design Values & Scope Boundaries:**
  > [!NOTE]
  > The nominal capacity of $N = 4$ intake slots per session and the static sanity ceiling of 20 (`CHECK (assigned_slot_number <= 20)`) are strictly provisional engineering design values, not confirmed OEM specifications or business requirements. Operational capacity remains unresolved pending showroom owner confirmation.
  > 
  > **Trigger Boundary vs. Privileged Operators:** Database triggers protect ordinary application write paths (Next.js server actions, logged-in staff sessions, service-role RPCs, and raw SQL). However, triggers are **not a security boundary against highly privileged database operators** (such as PostgreSQL superusers, `supabase_admin`, or administrators executing DDL like `ALTER TABLE ... DISABLE TRIGGER` or direct schema modifications). Privileged operations must be governed through organizational key management, principle of least privilege, and administrative audit logging.

#### 7. `public.service_job_cards`
- **SQL Grants:**
  - `anon`: `REVOKE ALL`.
  - `authenticated`: `GRANT SELECT, INSERT, UPDATE ON public.service_job_cards TO authenticated;` (`REVOKE DELETE`).
- **RLS Policies:**
  - `SELECT`: Permitted for `service_advisor` and `owner`. Strictly denied to `sales_consultant`.
  - `INSERT / UPDATE`: Permitted for `service_advisor` and `owner` to transition stages (`'Received' \rightarrow 'Inspection' \rightarrow ...`).

#### 8. `public.spare_parts_catalog`
- **SQL Grants:**
  - `anon`: `GRANT SELECT ON public.spare_parts_catalog TO anon;`
  - `authenticated`: `GRANT SELECT ON public.spare_parts_catalog TO authenticated;`
- **RLS Policies:**
  - `SELECT`: Permitted for all roles where `is_active = true`.
  - `INSERT / UPDATE / DELETE`: Restricted strictly to `owner` via server actions.

#### 9. `public.consent_logs`
- **SQL Grants:**
  - `anon`: `REVOKE ALL`.
  - `authenticated`: `GRANT SELECT ON public.consent_logs TO authenticated;` (`REVOKE INSERT, UPDATE, DELETE`).
- **RLS Policies:**
  - `SELECT`: Restricted strictly to `owner` (`public.current_staff_role() = 'owner'`).
  - `INSERT`: Mediated strictly by server actions during public form submission.
- **Immutability:** Permanent revocation of `UPDATE` and `DELETE`.

#### 10. `public.workshop_settings`
- **Purpose:** Singleton configuration record maintaining active workshop operational parameters (e.g., `session_capacity`).
- **SQL Grants:**
  - `anon`: `REVOKE ALL`.
  - `authenticated`: `GRANT SELECT ON public.workshop_settings TO authenticated;`
  - `service_role`: `GRANT SELECT ON public.workshop_settings TO service_role;`
  - `REVOKE INSERT, UPDATE, DELETE ON public.workshop_settings FROM anon, authenticated, service_role;`
- **RLS Policies:**
  - `SELECT`: `CREATE POLICY "Staff can view workshop settings" ON public.workshop_settings FOR SELECT TO authenticated USING (public.current_staff_role() IS NOT NULL);`
- **Mutations:**
  - Direct SQL writes (`UPDATE, INSERT, DELETE`) are strictly revoked from all application-facing roles (`anon`, `authenticated`, `service_role`). Modifying session capacity requires invoking the owner-only RPC `public.set_workshop_session_capacity(p_new_capacity)`.

---

## 4. Security-Definer Helper Requirements

To evaluate staff authorization without introducing circular RLS evaluation or security vulnerabilities, the helper function `public.current_staff_role()` must be implemented under strict engineering parameters.

### 4.1 Function Specification
```sql
CREATE OR REPLACE FUNCTION public.current_staff_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT role FROM public.user_profiles
  WHERE id = auth.uid() AND is_active = true;
$$;
```

### 4.2 Required Protections
1. **Trusted Ownership:** The function must be created and owned by `postgres` or `supabase_admin`. Ownership must never be granted to `authenticated` or `anon`.
2. **Hardened Empty `search_path` (Anti-Shadowing Defense):**
   - The specification mandates `SET search_path = ''` (empty search path).
   - *Rationale:* In PostgreSQL, even if `search_path` is set to `public`, PostgreSQL automatically searches the session's temporary schema (`pg_temp`) first for unqualified objects. Setting an empty search path (`SET search_path = ''`) completely disables unqualified object resolution, neutralizing temporary-table shadowing and search-path injection exploits at the engine level.
   - Every object referenced in the function body must be explicitly schema-qualified (`public.user_profiles`, `auth.uid()`).
3. **Restricted `EXECUTE` Permissions:**
   - By default, PostgreSQL grants `EXECUTE` on new public functions to `PUBLIC`.
   - The security specification mandates:
     ```sql
     REVOKE EXECUTE ON FUNCTION public.current_staff_role() FROM PUBLIC, anon;
     GRANT EXECUTE ON FUNCTION public.current_staff_role() TO authenticated;
     ```
4. **PostgREST Schema Exposure & Isolation Strategy:**
   - *Preferred Architectural Approach (Private Schema):* Where supported by the target Supabase project configuration, define the helper in a dedicated private internal schema (e.g., `auth_helpers.current_staff_role()` or `app_private.current_staff_role()`). The Supabase PostgREST configuration variable (`pgrst.db_schemas` or `db-schemas`) must be configured to expose only `public` and **strictly exclude** the private helper schema. By excluding `auth_helpers` from PostgREST exposure, the helper cannot be invoked as an HTTP RPC endpoint (`/rest/v1/rpc/...`), eliminating external attack surface while remaining fully executable by PostgreSQL's internal query engine for RLS policy evaluation.
     > [!NOTE]
     > Whether custom schemas can be excluded from PostgREST depends on the specific Supabase deployment tier and configuration tooling. This requirement must be verified during deployment setup; it has not been pre-verified or tested in this task.
   - *Standard Single-Schema Fallback (`public` schema):* In standard Supabase deployments where custom database schemas require extra configuration, defining the function in `public` is permissible only under strict ownership, empty search-path, and least-privilege execution constraints:
     - `REVOKE EXECUTE ON FUNCTION public.current_staff_role() FROM PUBLIC, anon;` ensures anonymous callers receive `401 Unauthorized` if attempting to call `/rest/v1/rpc/current_staff_role`.
     - `GRANT EXECUTE ON FUNCTION public.current_staff_role() TO authenticated;`
     - **Intended Caller & Exposure Surface Analysis:** Granting `EXECUTE` to `authenticated` must not be assumed safe without analyzing the execution surface:
       - *Intended Caller:* The PostgreSQL query engine when evaluating Row Level Security policies on behalf of logged-in staff sessions (`SELECT ... WHERE leads.id ...`), and trusted server actions verifying caller authorization.
       - *HTTP RPC Surface:* Because PostgREST exposes all public functions with execute grants, an authenticated staff member could invoke `POST /rest/v1/rpc/current_staff_role` over HTTP.
       - *Exposure & Mutation Assessment:* The function accepts zero arguments, performs zero data mutations (`STABLE`), and strictly executes `WHERE id = auth.uid() AND is_active = true`. It cannot accept an arbitrary user ID, cannot query other staff rows, cannot access credentials, password hashes, or customer PII, and returns `NULL` if the caller is deactivated. Calling the function over HTTP reveals only the authenticated user's own operational role string (e.g., `'sales_consultant'`). Because callers can only observe their own verified role, this exposure is bounded and cannot be leveraged for lateral enumeration or privilege escalation.
5. **Prevention of Recursive RLS Loops:**
   - *Failure Mode:* If `current_staff_role()` queries `public.user_profiles`, and the RLS policy on `public.user_profiles` invokes `current_staff_role()`, an infinite recursive loop occurs, resulting in a database stack overflow error (`54001`).
   - *Resolution:* RLS policies on `public.user_profiles` must **never** call `current_staff_role()`. Instead, `user_profiles` uses direct non-recursive expressions (`id = auth.uid()`, or `USING (true)` for reading colleague profiles).
   - Furthermore, because `current_staff_role()` is `SECURITY DEFINER` and owned by the table owner (`postgres`), it bypasses RLS on `user_profiles` when querying `role`, cleanly avoiding any recursion.
6. **Real-Time Revocation vs. Stale Claims:**
   - Queries invoking `current_staff_role()` evaluate the current row in `public.user_profiles` in real-time.
   - If an employee is deactivated (`is_active = false`), the function returns `NULL` on the very next query, immediately revoking database read/write access even if the user holds an active, unexpired JWT.

### 4.3 Appointment Mutation RPC Authorization & Minimal Execution Grants

To maintain transactional serialization and prevent write-path bypasses, direct table DML (`INSERT`, `UPDATE`, `DELETE`) on `public.service_appointments` and `public.workshop_settings` is completely revoked from `anon`, `authenticated`, and `service_role`. All mutations must execute exclusively through controlled `SECURITY DEFINER` routines.

#### Distinction of PostgreSQL & Supabase Security Layers
In Supabase PostgreSQL architecture, four distinct privilege layers interact:
1. **Connection & Context Roles (`anon`, `authenticated`, `service_role`):**
   - `anon`: Unauthenticated public client requests.
   - `authenticated`: Logged-in staff members holding valid Supabase GoTrue JWTs (`auth.uid()` present).
   - `service_role`: Privileged administrative client utilized exclusively by server-side code (Next.js Server Actions, Route Handlers) possessing `SUPABASE_SERVICE_ROLE_KEY`. In Supabase, `service_role` possesses the `BYPASSRLS` role attribute.
2. **PostgreSQL Table Grants (Coarse DML Boundary):**
   - `REVOKE INSERT, UPDATE, DELETE ON public.service_appointments, public.workshop_settings FROM anon, authenticated, service_role;`
   - *Critical Architecture Rationale:* Because `service_role` possesses `BYPASSRLS`, RLS policies alone cannot prevent direct table mutations from server-side code. Revoking table-level SQL grants at Layer 2 ensures that neither client code nor server-side actions can directly write to these tables. Any direct `INSERT/UPDATE/DELETE` fails immediately at the PostgreSQL engine level (`ERROR 42501`).
3. **Row Level Security (RLS) Policies (Fine-Grained Row Filtering):**
   - Applies to `SELECT` operations for `authenticated` staff. Direct write RLS policies are unreachable because Layer 2 blocks direct writes.
4. **Function Execution Grants (`GRANT EXECUTE`):**
   - Fine-grained control over which database roles may execute mutation RPCs. All mutation routines run with `SECURITY DEFINER` owned by the table owner (`postgres`), granting them elevated rights to mutate rows internally only after validating caller authorization and executing the mandatory configuration-locking protocol.

#### Controlled Mutation RPCs & Signatures
Five dedicated database functions govern all mutations across `public.service_appointments` and `public.workshop_settings`:
1. `public.book_service_appointment(p_lead_id UUID, p_bike_model TEXT, p_appointment_date DATE, p_session_window TEXT, p_doorstep_pickup BOOLEAN, p_pickup_address TEXT, p_reported_defects TEXT) RETURNS UUID`
   - *Action:* Discrete slot allocation via Mechanism A subtransaction loop under `FOR SHARE` on `workshop_settings(id = 1)`.
2. `public.reschedule_service_appointment(p_appointment_id UUID, p_new_date DATE, p_new_session TEXT) RETURNS VOID`
   - *Action:* Destination slot reallocation and rescheduling under `FOR SHARE` on `workshop_settings(id = 1)`.
3. `public.update_service_appointment_status(p_appointment_id UUID, p_new_status TEXT) RETURNS VOID`
   - *Action:* Status transition (`'confirmed'`, `'admitted'`, `'cancelled'`, `'no_show'`) under `FOR SHARE` on `workshop_settings(id = 1)`.
4. `public.update_service_appointment_notes(p_appointment_id UUID, p_reported_defects TEXT) RETURNS VOID`
   - *Action:* Non-capacity metadata update (defect notes, customer remarks) under `FOR SHARE` on `workshop_settings(id = 1)`.
5. `public.set_workshop_session_capacity(p_new_capacity INTEGER) RETURNS VOID`
   - *Action:* Reconfigures `workshop_settings.session_capacity` under exclusive `FOR UPDATE` lock after verifying zero active conflicts.

#### Function Implementation & Hardening Requirements
Every mutation RPC must satisfy the following security standards:
1. **Trusted Ownership:** Created and owned by `postgres` (or `supabase_admin`).
2. **Definer Security Mode:** Defined with `SECURITY DEFINER`.
3. **Hardened Empty `search_path`:** Mandatory `SET search_path = ''` to prevent search-path injection and temporary-table shadowing (`pg_temp`). All table and function references must be fully schema-qualified (`public.service_appointments`, `public.workshop_settings`, `public.current_staff_role()`, `auth.uid()`).
4. **Restricted Execution Grants:**
   ```sql
   REVOKE EXECUTE ON FUNCTION public.book_service_appointment(UUID, TEXT, DATE, TEXT, BOOLEAN, TEXT, TEXT) FROM PUBLIC, anon;
   GRANT EXECUTE ON FUNCTION public.book_service_appointment(UUID, TEXT, DATE, TEXT, BOOLEAN, TEXT, TEXT) TO authenticated, service_role;

   REVOKE EXECUTE ON FUNCTION public.reschedule_service_appointment(UUID, DATE, TEXT) FROM PUBLIC, anon;
   GRANT EXECUTE ON FUNCTION public.reschedule_service_appointment(UUID, DATE, TEXT) TO authenticated, service_role;

   REVOKE EXECUTE ON FUNCTION public.update_service_appointment_status(UUID, TEXT) FROM PUBLIC, anon;
   GRANT EXECUTE ON FUNCTION public.update_service_appointment_status(UUID, TEXT) TO authenticated, service_role;

   REVOKE EXECUTE ON FUNCTION public.update_service_appointment_notes(UUID, TEXT) FROM PUBLIC, anon;
   GRANT EXECUTE ON FUNCTION public.update_service_appointment_notes(UUID, TEXT) TO authenticated, service_role;

   REVOKE EXECUTE ON FUNCTION public.set_workshop_session_capacity(INTEGER) FROM PUBLIC, anon;
   GRANT EXECUTE ON FUNCTION public.set_workshop_session_capacity(INTEGER) TO authenticated, service_role;
   ```
   *Execution Scope:* `anon` is **permanently denied** execution grants on all mutation routines. Anonymous HTTP clients cannot invoke `/rest/v1/rpc/...`. Public website submissions are mediated strictly by Next.js Server Actions on the server tier.

#### Caller Identity & Internal Authorization Verification (No Client-Supplied Roles)
Inside each function body, caller identity and operational roles are verified dynamically and authoritatively:
- **No Client-Supplied Roles:** Functions **never accept** client-supplied role strings or boolean flags (e.g., `p_caller_role`, `p_is_owner`). Any role assertion provided by the caller is ignored.
- **Verification Under Authenticated Staff Context (`auth.uid() IS NOT NULL`):**
  When invoked by a logged-in user through PostgREST:
  - `set_workshop_session_capacity`: Evaluates `public.current_staff_role()`. Requires `role = 'owner'`. If not `owner`, raises `42501: Access denied: Only showroom owner can modify workshop session capacity`.
  - `update_service_appointment_status`, `reschedule_service_appointment`, `update_service_appointment_notes`: Evaluates `public.current_staff_role()`. Requires `role IN ('service_advisor', 'owner')`. If called by `sales_consultant` or deactivated staff (`current_staff_role() IS NULL`), raises `42501: Access denied: Unauthorized staff role for workshop appointment operations`.
  - `book_service_appointment`: Evaluates `public.current_staff_role()`. Permitted for `role IN ('service_advisor', 'owner')` when staff creates an intake appointment directly.
- **Verification Under Service-Role Context (`auth.uid() IS NULL` / Server Tier Execution):**
  When invoked from trusted Next.js Server Actions using `SUPABASE_SERVICE_ROLE_KEY`:
  - `book_service_appointment`: Permitted for public online booking ingestion after the server action validates Turnstile tokens, Zod schemas, and inserts the canonical `public.leads` record.
  - Administrative routines (`set_workshop_session_capacity`, status transitions) invoked via `service_role` must be called from Server Actions that have verified the caller's server-side session credentials. For `set_workshop_session_capacity`, the Server Action must independently verify that the caller is authenticated as `owner` before dispatching the call.

#### Participation in the Locking Protocol & Non-Capacity Updates
All five mutation routines strictly participate in the configuration-locking protocol:
- `book_service_appointment`: Acquires `FOR SHARE` on `workshop_settings(id = 1)` prior to allocating slots.
- `reschedule_service_appointment`: Acquires `FOR SHARE` on `workshop_settings(id = 1)` prior to destination slot allocation.
- `update_service_appointment_status`: Acquires `FOR SHARE` on `workshop_settings(id = 1)` prior to updating status (ensuring active status transitions coordinate with capacity reductions).
- `set_workshop_session_capacity`: Acquires `FOR UPDATE` on `workshop_settings(id = 1)`, waits for in-flight bookings to complete, and evaluates the active conflict count on a guaranteed quiescent snapshot.
- `update_service_appointment_notes` (Non-Capacity Updates):
  - *Analysis:* This routine updates only metadata fields (`reported_defects`, `notes`) and never alters `appointment_date`, `session_window`, `assigned_slot_number`, or `status`.
  - *Locking Decision:* The specification mandates that `update_service_appointment_notes` **acquires `FOR SHARE` on `public.workshop_settings(id = 1)`**, maintaining 100% uniformity across all appointment mutation paths. Because `FOR SHARE` locks are shared and non-exclusive, multiple concurrent notes updates, bookings, and status updates never block each other. It blocks only during the brief instant an owner reconfigures capacity (`FOR UPDATE`), ensuring complete transactional serenity.
  - *Deadlock Safety Analysis if Omitted:* If an alternative implementation chose to omit the `FOR SHARE` lock for notes updates, omitting it would not cause a capacity race (since notes do not alter slots or capacity) and would not cause a deadlock (since notes updates lock only a single row in `service_appointments`, while `set_workshop_session_capacity` only locks `workshop_settings` and does not lock appointment rows during its count check). Requiring `FOR SHARE` across all five routines provides universal consistency and eliminates all edge cases.

#### Privileged Operator Boundary
Direct superuser access via `psql` (using `postgres` or `supabase_admin` credentials) is explicitly classified as a **trusted privileged operator outside the ordinary application threat boundary**. Ordinary application code and server actions do not possess database superuser credentials and cannot execute direct superuser DML. Privileged operations are governed by infrastructure key management, separation of duties, and audit logging.

#### Live Verification Notice
*These SQL table grant revocations, SECURITY DEFINER execution grants, and concurrency locking behaviors are architectural specifications. Permissions and concurrency safety have not been tested or proven against a live Supabase project.*

---

## 5. Public Enquiry Endpoints & Reference Lookups

Public endpoints are exposed to the open internet and represent the primary attack surface for spam, denial-of-service, and customer data scraping.

### 5.1 Ingestion Security Controls
1. **Server-Side Validation:** All incoming payloads are validated via strict Zod schemas enforcing regex patterns (Indian mobile `^[6-9]\d{9}$`), string length caps (name: 100 chars, notes: 1000 chars), and strict enum whitelists.
2. **Cloudflare Turnstile Verification:**
   - Production environments mandate a valid Turnstile token before form processing.
   - Configurable bypass: In local development and staging environments, Turnstile verification is bypassed when an explicit environment flag (`TURNSTILE_ENABLED=false`) is set, preventing local development blocks.
3. **Rate Limiting:**
   - IP-based rate limiting: Maximum 5 submissions per IP per 15 minutes.
   - Phone-based rate limiting: Maximum 3 inquiries per mobile number per hour.
4. **Reference Uniqueness & Bounded Retries:**
   - Server-side token generation generates 6 characters of Base32 entropy (`ENQ-YYMM-[BASE32]{6}`).
   - If an extremely rare database `23505 unique_violation` occurs, the server action catches it, regenerates the token, and retries (maximum 3 attempts) before failing safely.
5. **Resilient Notification Failure:**
   - The customer inquiry is **committed to `public.leads` first** within the primary database transaction.
   - External SMS/WhatsApp alerts are dispatched asynchronously in a separate try/catch block.
   - An outage of the third-party SMS gateway **never causes the public lead submission to fail or rollback**.
6. **Information Leakage Prevention:**
   - Server actions catch all internal database exceptions and return a generic user-facing message: *"Your request could not be processed at this time. Please contact the showroom directly."*
   - Internal database error strings, table names, or PostgreSQL error codes must **never** be returned in client responses.

### 5.2 Privacy-Preserving Public Tracking Lookup
To allow prospective riders to check the status of their test ride or service appointment without exposing customer personal data:
1. **Server Endpoint Mediation:**
   - Because direct anonymous access to `public.leads` is completely revoked (`REVOKE ALL`), public tracking **runs exclusively through a trusted Next.js server endpoint / Route Handler / Server Action** (or an appropriately secured internal RPC callable by the server tier).
   - Anonymous clients are strictly prohibited from querying PostgREST tables directly for lead or booking status.
2. **Dual-Input Defense-in-Depth Verification:**
   - Public lookup requires two inputs validated server-side:
     1. The public reference token (`reference_no`, formatted `[PREFIX]-YYMM-[BASE32]{6}`).
     2. The **last 4 digits of the customer mobile phone number** used during submission.
   - **Defense-in-Depth Classification:** The phone suffix match is explicitly designed as a **defense-in-depth barrier against automated token enumeration and scraping, not strong cryptographic proof of identity**.
3. **Rate Limiting & Anti-Enumeration Throttling:**
   - IP-based rate limiting: Maximum 5 lookup attempts per IP per minute.
   - Repeated invalid attempts trigger progressive exponential backoff.
4. **Generic Failure Responses (Enumeration Defense):**
   - If a lookup fails—whether the reference does not exist, the phone suffix does not match, or the record is invalid—the endpoint returns an **identical, neutral response**:
     *"If an enquiry matches the provided reference and contact details, its current status will appear below. Otherwise, please contact the showroom directly."*
   - The endpoint never confirms or denies whether a given reference token exists in the database.
5. **Strict Data Minimization in Public Responses:**
   - When both the reference and phone suffix match, the response projects only minimal operational metadata:
     - Vehicle Model Name (`Yamaha R15M`)
     - Appointment Date & Session Window (`15 Oct 2026, Morning Window`)
     - Operational Status Indicator (`Confirmed`)
   - The response **strictly excludes and never transmits**:
     - Customer full name or residential address
     - Full mobile phone numbers
     - Customer notes or internal staff activity logs
     - Mechanic identities, staff names, or technician remarks
     - Physical demo unit registration plates, chassis numbers, or dealer internal inventory notes

---

## 6. Booking Integrity & Lifecycle Authorization

### 6.1 Test-Ride Booking Slot Integrity
- **Integrity Rule:** No two active bookings may occupy the same physical demo bike for the same date and slot window.
- **Enforcement:** Enforced strictly by PostgreSQL conditional unique index:
  ```sql
  CREATE UNIQUE INDEX uq_test_ride_unit_slot 
    ON public.test_ride_bookings (unit_id, booking_date, slot_window)
    WHERE status IN ('requested', 'confirmed');
  ```
- **Lifecycle Transitions:**
  - *Create / Reschedule:* Attempts insert or update with target `unit_id`. If `23505 unique_violation` is raised, transaction cleanly catches it and attempts the next active demo unit of that model or returns `409 Conflict`.
  - *Cancellation:* Updates `status = 'cancelled'`. The partial index predicate automatically excludes cancelled rows, immediately restoring slot availability.
  - *Unit Deactivation:* Setting `test_ride_units.is_active = false` prevents the unit from appearing in new booking queries without corrupting historical booking rows.

### 6.2 Workshop Service Session Capacity

Because a workshop supports multiple concurrent vehicles per session ($N > 1$), capacity cannot be enforced by a simple unique constraint on date and session alone.

#### Distinction Between Abstract Capacity Slots and Physical Bays
- **Abstract Capacity Slot (`assigned_slot_number`):** Represents an atomic unit of workshop intake capacity during a 2.5-hour session window (e.g., Slots 1 through 4).
- **Physical Hydraulic Bay:** Represents physical service equipment in the workshop (e.g., Bay 1, Bay 2). A single physical bay may service or stage multiple motorcycles across a session (e.g., 2 periodic services in sequence or quick inspections).
- Therefore, the database enforces capacity using an **abstract session capacity slot** ($1 \le \text{assigned\_slot\_number} \le N$), decoupling software intake guarantees from physical lift assignments.

#### Capacity Invariants & Database Constraint Architecture
To enforce the capacity invariants without logical gaps, three complementary database controls must be distinguished:

1. **Slot Uniqueness Constraint (Partial Unique Index):**
   ```sql
   CREATE UNIQUE INDEX uq_service_appointments_slot 
     ON public.service_appointments (appointment_date, session_window, assigned_slot_number)
     WHERE status IN ('requested', 'confirmed', 'admitted');
   ```
   *Scope Boundary:* This partial index strictly enforces that no two active appointments share the same slot on the same date and session. By PostgreSQL design, **a partial unique index alone does not enforce nullability, does not enforce positivity, and does not enforce an upper capacity bound**.
2. **Active Slot Nullability and Positivity Constraint (Table CHECK):**
   ```sql
   CONSTRAINT chk_service_appointments_active_slot CHECK (
     (status NOT IN ('requested', 'confirmed', 'admitted'))
     OR (assigned_slot_number IS NOT NULL AND assigned_slot_number >= 1)
   )
   ```
   *Enforcement Guarantee:*
   - Active appointments (`'requested'`, `'confirmed'`, `'admitted'`) can **never have a null slot** and must hold a strictly positive integer ($\ge 1$).
   - Cancelled or draft appointments may hold `NULL` (or retain their historical slot number without violating the check).
3. **Dynamic Upper Capacity Bound ($N$) Enforcement & Write-Path Lockdown:**
   - *The Problem:* A dynamic allocation function alone does not protect the upper-bound invariant if other permitted code (such as staff status updates, administrative scripts, or service-role clients) can directly insert or update active appointments.
   - *Coherent Enforcement Architecture:*
     1. *Static Sanity Ceiling (Provisional Design Value):* A table-level constraint `CHECK (assigned_slot_number IS NULL OR (assigned_slot_number >= 1 AND assigned_slot_number <= 20))` prevents arbitrary integer overflow or negative numbers. **Provisional Note:** The ceiling value of 20 is strictly a database sanity upper bound to prevent integer overflow or runaway loops, not a confirmed physical showroom limit or commitment of 20 bays.
     2. *Mandatory Universal Database Trigger:* A PostgreSQL `BEFORE INSERT OR UPDATE` trigger (`trg_enforce_service_appointment_capacity`) is attached directly to `public.service_appointments`. Whenever `status IN ('requested', 'confirmed', 'admitted')`, the trigger verifies:
        - `NEW.assigned_slot_number IS NOT NULL AND NEW.assigned_slot_number >= 1`
        - `NEW.assigned_slot_number <= current_configured_session_capacity()` (dynamically reading the active showroom setting, e.g. provisional default $N = 4$).
        If violated, the trigger raises a database exception (`P0001: Slot assignment exceeds configured session capacity limit`).
        Because a `BEFORE INSERT OR UPDATE` trigger fires on **every write path regardless of caller** (including direct staff `UPDATE`, service-role admin calls, or raw SQL), no code can bypass the upper-bound invariant.
     3. *Trigger Scope vs. Privileged Operators:* Database triggers protect ordinary application and API write paths. However, database triggers are **not a security boundary against highly privileged database operators** (such as PostgreSQL superusers, `supabase_admin`, or administrators executing DDL like `ALTER TABLE ... DISABLE TRIGGER` or direct schema modifications). Privileged operations must be governed through organizational key management, principle of least privilege, and administrative audit logging.
     4. *Status Column Integrity:* `status` is defined as `TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'confirmed', 'admitted', 'cancelled', 'no_show'))`. Because `status` is strictly `NOT NULL`, a null status can never exist or bypass the active-row check.
     5. *Unresolved Parameter:* The nominal session capacity ($N = 4$) is strictly a provisional engineering design baseline pending showroom owner confirmation.

#### Concurrency, Transaction Recovery & Atomic Lifecycle Transitions

##### PostgreSQL Transaction-Aborted State & Supabase Architecture Reality
In PostgreSQL, whenever any SQL statement within a transaction block (`BEGIN ... COMMIT`) triggers a uniqueness conflict (`23505 unique_violation`), PostgreSQL immediately marks the entire transaction as aborted (`ERROR: current transaction is aborted, commands ignored until end of transaction block`). In raw SQL, any subsequent command fails immediately.

Furthermore, **Supabase PostgREST executes each individual HTTP request in an isolated, autonomous single-statement transaction**. PostgREST does **not** support multi-request transaction blocks (`BEGIN ... COMMIT`) or client-side savepoints across multiple HTTP requests. Standard Supabase client calls (`supabase.from(...)`) cannot maintain transaction state across separate requests.

Therefore, the **authoritative, primary pattern for Supabase is a single atomic database function (`supabase.rpc(...)`)** that encapsulates allocation and retry logic within one PostgreSQL transaction.

##### Universal Transactional Coordination Between Appointment Mutations and Capacity Changes

To prevent race conditions between customer booking transactions, staff status updates, and administrative capacity adjustments, the database mandates **one universal mutation and locking architecture**:

1. **Storage of Configured Session Capacity:**
   Configured session capacity is maintained in a singleton configuration record (`public.workshop_settings(id = 1, session_capacity INTEGER NOT NULL CHECK (session_capacity BETWEEN 1 AND 20))`, initialized with provisional default $N = 4$). The helper `current_configured_session_capacity()` reads this record.
2. **Race Conditions Prevented:**
   - *Stale-Capacity Booking Insertion:* A concurrent booking transaction reads an old capacity value $N_{old} = 4$ and allocates slot 4 while a capacity reduction to $N_{new} = 3$ is committing, leaving an orphaned booking in slot 4.
   - *Unreconciled Capacity Reduction:* An administrator reduces capacity to $N_{new} = 3$ when active appointments for future sessions already occupy slot 4.
   - *Uncoordinated Status Re-activation / Race:* A direct status update attempts to re-activate or modify an appointment while a capacity change is in flight.
3. **Universal Lock Ordering Protocol across ALL Mutations:**
   - **Universal Lock Ordering Rule:** To guarantee complete deadlock freedom, every operation that creates, reschedules, cancels, admits, confirms, or otherwise modifies workshop appointments or session capacity must acquire row locks on `public.workshop_settings(id = 1)` **FIRST**, before querying or modifying `public.service_appointments`.
   - **All Appointment Mutation Routines (`book`, `reschedule`, `update_status`, `update_notes`):**
     - *Step 1 (Lock Acquisition):* Acquire a shared row lock on the configuration record:
       ```sql
       SELECT session_capacity INTO v_max_capacity 
       FROM public.workshop_settings 
       WHERE id = 1 FOR SHARE;
       ```
       *Concurrency Property:* In PostgreSQL, `FOR SHARE` locks are mutually compatible across concurrent booking transactions. Multiple concurrent bookings and status updates for different (or identical) dates and sessions proceed simultaneously without blocking each other.
     - *Step 2 (Mutation & Trigger Execution):* Mutate `public.service_appointments` (e.g. Mechanism A slot allocation loop, destination slot rescheduling, or stage update). The trigger `trg_enforce_service_appointment_capacity` fires to validate invariants.
     - *Step 3 (Commit):* Commit transaction, releasing the `FOR SHARE` lock.
   - **Capacity Modification Protocol (`public.set_workshop_session_capacity(p_new_capacity)`):**
     - Strictly restricted to the `owner` role via an authenticated administrative transaction / RPC.
     - *Step 1 (Exclusive Lock Acquisition):* Acquire an exclusive row lock on the configuration record:
       ```sql
       SELECT session_capacity INTO v_old_capacity 
       FROM public.workshop_settings 
       WHERE id = 1 FOR UPDATE;
       ```
       *Anti-Stale & Serialization Guarantee:* An exclusive `FOR UPDATE` lock blocks until all in-flight appointment mutations currently holding `FOR SHARE` have finished (committed or aborted). Conversely, any incoming appointment mutation attempting `FOR SHARE` will wait until the capacity update transaction commits, guaranteeing that new bookings and status changes can **never read or commit against a stale capacity value**.
     - *Step 2 (Capacity Reduction Guard & Why COUNT Alone Is Not a Concurrency Guarantee):*
       In PostgreSQL `READ COMMITTED`, a standalone `SELECT COUNT(*)` query evaluates only committed rows visible at that statement's snapshot; without locking, a concurrent transaction could insert a conflicting row immediately after the count executes. **The count query is reliable only because `FOR UPDATE` on `workshop_settings(id = 1)` serializes all appointment mutations:**
       ```sql
       IF p_new_capacity < v_old_capacity THEN
         SELECT COUNT(*) INTO v_conflict_count
         FROM public.service_appointments
         WHERE status IN ('requested', 'confirmed', 'admitted')
           AND assigned_slot_number > p_new_capacity
           AND appointment_date >= CURRENT_DATE;

         IF v_conflict_count > 0 THEN
           RAISE EXCEPTION 'Cannot reduce session capacity from % to %: % active upcoming appointments exist in slots exceeding the proposed limit. Active bookings must be reconciled (rescheduled or cancelled) before reducing capacity.',
             v_old_capacity, p_new_capacity, v_conflict_count
             USING ERRCODE = 'P0002';
         END IF;
       END IF;
       ```
       Because all appointment mutations must hold `FOR SHARE` on `id = 1`, all in-flight bookings must commit before this check runs, and no new bookings can begin until this transaction commits. The count evaluation therefore operates on a fully quiescent, guaranteed snapshot.
     - *Step 3 (Update & Commit):*
       If `v_conflict_count = 0` (or if capacity is expanding, `p_new_capacity >= v_old_capacity`):
       ```sql
       UPDATE public.workshop_settings 
       SET session_capacity = p_new_capacity, updated_at = now(), updated_by = auth.uid()
       WHERE id = 1;
       ```
       Releases the `FOR UPDATE` lock on commit. Waiting appointment transactions unblock, acquire `FOR SHARE`, and immediately read the newly committed capacity.
4. **Trigger Locking Compatibility & Deadlock Prevention:**
   - The trigger `trg_enforce_service_appointment_capacity` performs **validation only** and **does NOT acquire locks** on `public.workshop_settings`.
   - *Rationale:* If the trigger attempted to acquire locks on `workshop_settings`, it would do so after PostgreSQL had already acquired row-level locks on `service_appointments`. This would invert the lock order relative to `set_workshop_session_capacity`, creating unavoidable deadlock risks (`40P01`).
   - By revoking direct table writes from all application-facing roles (`anon`, `authenticated`, and `service_role`) and ensuring all mutations go through controlled routines that lock `workshop_settings` **before** writing to `service_appointments`, lock ordering is strictly deterministic across the entire system.
5. **Lifecycle Status Transitions & Capacity Interaction:**
   - *Cancellation (`status -> 'cancelled'`):* Executed via `public.update_service_appointment_status`. Acquires `FOR SHARE` on `workshop_settings(id = 1)` first. The partial index predicate automatically drops the cancelled row, freeing the slot. This operation allows staff to reconcile conflicting bookings down to 0 prior to capacity reduction.
   - *Rescheduling (`(date_A, session_A, slot_A) -> (date_B, session_B, slot_B)`):* Executed via `public.reschedule_service_appointment`. Acquires `FOR SHARE` on `workshop_settings(id = 1)` first. Reallocates the booking to an available destination slot $\le p_new_capacity$, resolving slot conflicts.
   - *Admission (`status -> 'admitted'`):* Executed via `public.update_service_appointment_status`. Acquires `FOR SHARE` on `workshop_settings(id = 1)` first. Admitted bikes remain in the active booking predicate throughout physical workshop execution, preventing capacity reductions that would invalidate bikes actively on site.
   - *No-Show (`status -> 'no_show'`):* Frees the slot reservation without deleting historical intake data.

##### Supported Concurrency Mechanisms

- **Mechanism A (Authoritative — Encapsulated PL/pgSQL Function with Subtransactions & Precision Constraint Checking):**
  The booking allocation is encapsulated inside a single PostgreSQL function (`public.book_service_appointment(...)`). In PL/pgSQL, each `BEGIN ... EXCEPTION WHEN unique_violation THEN ... END` block establishes an internal subtransaction (implicit savepoint).
  ```sql
  -- Step 1: Lock configuration record FOR SHARE (anti-stale coordination)
  SELECT session_capacity INTO max_capacity 
  FROM public.workshop_settings 
  WHERE id = 1 FOR SHARE;

  -- Step 2: Allocate slot via Mechanism A retry loop
  FOR s IN 1..max_capacity LOOP
    BEGIN
      INSERT INTO public.service_appointments (
        lead_id, bike_model, appointment_date, session_window, assigned_slot_number, status
      ) VALUES (
        p_lead_id, p_bike_model, p_date, p_session, s, 'requested'
      ) RETURNING id INTO v_appointment_id;
      
      v_allocated_slot := s;
      EXIT; -- Success: slot secured, exit loop
    EXCEPTION WHEN unique_violation THEN
      -- Precision Constraint Check: Catch ONLY the slot-uniqueness race!
      GET STACKED DIAGNOSTICS v_constraint_name = CONSTRAINT_NAME;
      IF v_constraint_name = 'uq_service_appointments_slot' THEN
        -- Subtransaction rolled back cleanly by engine; outer transaction remains healthy
        CONTINUE; -- Only retry if the failure is specifically a slot collision
      ELSE
        RAISE; -- Re-raise immediately if caused by another constraint (e.g. uq_service_appointments_lead_id)
      END IF;
    END;
  END LOOP;
  ```
  *Precision Error Handling Rationale:* Do NOT treat every `23505 unique_violation` as a slot collision! An attempt to book with a duplicate `lead_id` would trigger a `unique_violation` on `uq_service_appointments_lead_id`. Treating all uniqueness violations as slot races would cause the loop to wastefully cycle through all slots $1 \dots N$ before failing, or misdiagnose a duplicate lead as capacity exhaustion. The handler strictly inspects `CONSTRAINT_NAME = 'uq_service_appointments_slot'` before continuing.
  If all slots $1 \dots N$ conflict or are occupied, the function raises an application exception translated to HTTP `409 Conflict` (*"Selected session window is fully booked"*).

- **Mechanism B (Alternative — Client-Side Explicit Savepoint Protocol):**
  *Prerequisite Connection Capability:* This approach requires a dedicated, stateful PostgreSQL direct connection pool (e.g., Node.js backend using `pg` / `node-postgres` with persistent connection checkouts). **Standard separate PostgREST / Supabase JS HTTP requests do NOT provide this capability.**
  1. On a dedicated connection: `BEGIN;`
  2. Prior to attempting insertion for slot $s$, issue: `SAVEPOINT slot_attempt;`
  3. Execute `INSERT ... (assigned_slot_number = s);`
  4. If a `23505 unique_violation` matching constraint `uq_service_appointments_slot` is returned, immediately issue: `ROLLBACK TO SAVEPOINT slot_attempt;` (clearing the aborted statement state while preserving the outer transaction).
  5. Attempt slot $s+1$ with a new savepoint.
  6. Once a slot is secured, issue: `RELEASE SAVEPOINT slot_attempt;` and `COMMIT;`.
  7. If $s > N$, execute `ROLLBACK;` and return HTTP `409 Conflict`.

##### Lifecycle Transitions & Invariant Preservation
1. **Creation:** Queries active bookings for `(appointment_date, session_window)` and selects the lowest free slot $s \in [1, N]$. Secures the slot using Mechanism A (via `supabase.rpc`). If all $N$ slots are filled, returns `409 Conflict`.
2. **Atomic Rescheduling Guarantee:**
   - Rescheduling an existing appointment from `(date_A, session_A, slot_A)` to `(date_B, session_B, slot_B)` executes within a single atomic database function (`public.reschedule_service_appointment(...)`).
   - It attempts allocation of destination slot $s_B \le N$ using the subtransaction loop.
   - If destination capacity is exhausted or all destination slots fail due to concurrency races, the transaction issues a full rollback.
   - **Preservation Invariant:** The original booking at `(date_A, session_A, slot_A)` remains **completely intact, active, and unchanged**. Under no failure scenario is an appointment left in an unallocated, corrupted, or lost state. Capacity exhaustion returns a clear conflict outcome without leaving partial changes.
3. **Cancellation:**
   - Updates `status = 'cancelled'`.
   - The partial index predicate (`WHERE status IN ('requested', 'confirmed', 'admitted')`) automatically drops the cancelled record, immediately freeing the slot without deleting operational history.
4. **Admission:**
   - Transitioning an appointment to `'admitted'` retains the slot reservation throughout mechanical intake, preventing the workshop from being overbooked by new online bookings while bikes are on-site.
5. **Operational Capacity Scaling & Reduction Guard:**
   - *Capacity Expansion ($N \rightarrow N+M$):* Immediately makes slots $N+1 \dots N+M$ allocatable with zero DDL migrations or index rebuilds.
   - *Capacity Reduction ($N \rightarrow N-M$):* Transactionally guarded. If any active upcoming bookings occupy slots $> N-M$, the reduction transaction is blocked at the database level and rolls back until an authorized reconciliation process reschedules or resolves those bookings.

##### Unresolved Operational Parameters & Design Specification Disclosure
- The physical bay count and nominal session capacity limit ($N$) remain **unresolved pending showroom owner confirmation** (provisional baseline: $N = 4$ slots per session across 2 working bays; provisional sanity ceiling: 20 slots). Cooperative advisory locks (`pg_advisory_xact_lock`) are formally superseded.
- **Design Specification Notice:** *These concurrency recovery behaviors, transaction mechanisms, and atomicity guarantees are architectural design requirements derived from PostgreSQL engine specifications. No automated concurrency load tests or multi-client race-condition simulations have been executed on this codebase. Concurrency correctness has not been proven through execution.*

### 6.3 Idempotent Job Card Conversion
- To prevent duplicate job cards from network retries or double-clicking:
  ```sql
  CREATE UNIQUE INDEX uq_job_cards_appointment_id 
    ON public.service_job_cards (appointment_id) 
    WHERE appointment_id IS NOT NULL;
  ```
- **Idempotent Handling:** The conversion server action checks if an active job card already references `appointment_id`. If found, it idempotently returns the existing job card ID rather than raising an error or attempting a duplicate insert.
- **Walk-in Handling:** Walk-in repairs without an online appointment insert with `appointment_id = NULL`, which is excluded by the partial unique index predicate.

---

## 7. Privacy, Consent & Retention Mechanics

### 7.1 Consent vs. Operational Marketing Preferences
- `public.consent_logs` immutably records the exact consent version, timestamp, and salted client IP hash (`client_ip_hash`) at the time of submission.
- `public.leads.opt_in_marketing` stores the **current mutable preference**. If a customer requests marketing opt-out, this flag updates to `false`, immediately filtering them out of promotional exports.

### 7.2 Staff-Assisted Privacy Requests & Activity Log Redaction
To protect privacy without breaking database relational integrity:
1. Customer requests erasure via verified dealership contact (phone/email/counter).
2. The Owner verifies identity and triggers the administrative redaction workflow.
3. **Redaction Procedure:**
   - In `public.leads`: `customer_name` and `customer_phone` overwritten with `'[REDACTED]'`, `customer_notes` cleared to `NULL`, and `is_redacted = true`. The phone hash (`customer_phone_hash`) is retained to prevent duplicate lead resurrection while keeping raw contact numbers unrecoverable.
   - In `public.lead_activity_log`: Historical log records are sanitized by replacing exact customer name and phone matches with `'[REDACTED]'`, and flagging `is_redacted = true`.
   - **Prose Limitation Disclosure:** Automated regex scrubbing cannot guarantee 100% removal of contextual PII written in arbitrary free-text notes. Dealership staff must be trained not to record excessive sensitive personal data in operational follow-up notes.
   - An immutable entry is written to `public.lead_activity_log` documenting the administrative redaction event and the staff author.

### 7.3 Data Retention & Legal Review Boundaries
- Claims regarding specific statutory retention periods (such as a 6-year GST retention requirement) are **unverified design proposals** in this specification and must not be treated as established legal requirements without authoritative review by the showroom owner's legal and tax counsel.
- The retention duration for unconverted leads (e.g., 180 vs 365 days) remains a configurable system parameter pending owner review of annual festival buying cycles.

---

## 8. Operational Security & Small-Showroom Practicality

### 8.1 Secret Isolation & Server-Side Execution
- `SUPABASE_SERVICE_ROLE_KEY` must never be included in client-side Next.js code or prefixed with `NEXT_PUBLIC_`.
- All administrative operations (staff invitation, deactivation, and customer redaction) execute inside secure Node.js Server Actions running on the trusted server tier.

### 8.2 Logging & Privacy-Conscious Error Handling
- Server-side logging must never write unencrypted customer phone numbers, Aadhaar/PAN details, or service-role keys to stdout or third-party loggers.
- Logs capture high-level audit events: `lead_id`, `timestamp`, `action`, `performed_by`.

### 8.3 Backup & Disaster Recovery Architecture
- **Automated Backups:** Supabase Pro tier provides automated daily physical PostgreSQL backups with 7-day retention.
- **Recovery Point Objective (RPO):** Maximum 24 hours of data loss under catastrophic failure.
- **Recovery Time Objective (RTO):** Database restore completed within 2 hours.
- Point-In-Time Recovery (PITR) remains an optional add-on if operational volume warrants continuous archiving.

### 8.4 Maintainability for 3–5 Staff Members
To avoid high operational overhead for a small team:
- Dedicated real-time WebSocket servers, Redis message brokers, and complex background worker queues are **strictly deferred**.
- Staff work from a shared lead and appointment inbox sorted by status and date.
- Third-party notification gateways (SMS/WhatsApp) operate in asynchronous fire-and-forget mode with graceful fallbacks.

---

## 9. Security Verification Plan
*(Planned Test Scenarios — NOT Executed in this Task)*

The following test suite must be formally designed and executed once backend implementation is authorized:

| Test ID | Test Scenario | Expected Security Result | Status |
|---|---|---|---|
| **SEC-01** | Anonymous user attempts `SELECT * FROM public.leads;` via PostgREST API. | `401 Unauthorized` or empty result set (`0 rows`). | **PLANNED (NOT EXECUTED)** |
| **SEC-02** | Authenticated `sales_consultant` attempts `SELECT * FROM public.service_job_cards;`. | `403 Forbidden` or empty result set (`0 rows`). | **PLANNED (NOT EXECUTED)** |
| **SEC-03** | Authenticated `service_advisor` attempts `SELECT * FROM public.leads WHERE lead_type = 'bike_purchase';`. | `403 Forbidden` or empty result set (`0 rows`). | **PLANNED (NOT EXECUTED)** |
| **SEC-04** | Authenticated staff member attempts `UPDATE public.user_profiles SET role = 'owner' WHERE id = auth.uid();`. | Transaction fails with PostgreSQL RLS or trigger exception. | **PLANNED (NOT EXECUTED)** |
| **SEC-05** | Deactivated staff member (`is_active = false`) executes a lead query using an unexpired JWT. | `current_staff_role()` returns `NULL`; query returns 0 rows. | **PLANNED (NOT EXECUTED)** |
| **SEC-06** | Public lookup attempts to query `reference_no` with an incorrect phone suffix. | Lookup rejected with generic not-found response; rate limiter decrements quota. | **PLANNED (NOT EXECUTED)** |
| **SEC-07** | Concurrent simulation: 10 parallel requests attempt to book the identical test-ride unit and slot. | Exactly 1 request succeeds with `201 Created`; 9 requests fail with `409 Conflict`. | **PLANNED (NOT EXECUTED)** |
| **SEC-08** | Idempotency test: Repeat appointment-to-job-card conversion endpoint twice for the same appointment. | Exactly 1 job card exists in database; second call returns existing job card ID. | **PLANNED (NOT EXECUTED)** |
| **SEC-09** | Staff user attempts `DELETE FROM public.lead_activity_log WHERE id = 1;`. | Operation fails with SQL permission denied (`REVOKE DELETE`). | **PLANNED (NOT EXECUTED)** |
| **SEC-10** | Service-role key leak inspection: Scan client JavaScript chunks and network requests for secret patterns. | Zero presence of `service_role` secrets in client bundles. | **PLANNED (NOT EXECUTED)** |

---

*End of Specification — Prepared by Laptop B (Senior PostgreSQL & Supabase Security Architect)*
