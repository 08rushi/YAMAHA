# Role Permission Enforcement Contract

## Role categories

- **Owner:** full access to every recognized permission. The owner role remains protected and is not editable through the role manager.
- **Customer:** no staff permissions. The customer role remains protected.
- **Built-in staff roles:** system role records remain is_system = true, cannot be renamed or deleted through the role manager, but an owner may delegate recognized non-owner-only permissions.
- **Custom staff roles:** non-system role records remain editable/deletable subject to existing usage checks and cannot receive owner-only permissions.

## Delegation flow

1. The owner opens Role Management and edits a built-in staff role, for example store_inventory_manager.
2. The owner grants manage_dealers and saves. The server validates the permission against the single catalogue, rejects owner-only grants, preserves legacy navigation strings, and updates only the existing role's permissions column while requiring the expected is_system value.
3. On the next authenticated request, getAuthenticatedProfile() loads the user's role definition from app_roles. It verifies built-in staff roles still map to is_system = true, normalizes recognized permission IDs, and returns the effective permissions.
4. New dealer pages and server actions must enforce manage_dealers on the server using requirePermission('manage_dealers') or requireStaffPermissionAdminClient('manage_dealers'). UI visibility helpers are not authorization.
5. The owner always passes recognized permission checks; customers never pass staff permission checks.

## Compatibility and safety

- Existing role keys and legacy navigation IDs such as overview, inventory, and reports are preserved in storage while editing a role. They are not treated as granular authorization permissions.
- Built-in staff role records must already exist in app_roles with is_system = true. Missing or inconsistent role definitions fail closed at authentication-profile resolution.
- No schema change or migration is required: the existing app_roles.permissions text[] column supports this contract.
- Do not use requireStaffAdminClient([...role keys]) for newly delegated features. That helper intentionally preserves legacy role-specific action allowlists until each workflow is explicitly migrated.
- Never trust a permission array supplied by the browser. Permission resolution and enforcement happen server-side for every request/action.