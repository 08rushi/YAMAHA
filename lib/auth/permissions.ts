export type PermissionCatalogueItem = Readonly<{
  id: string;
  label: string;
  description: string;
  sensitive: boolean;
  ownerOnly: boolean;
}>;

export const PERMISSION_CATALOGUE: readonly PermissionCatalogueItem[] = [
  { id: 'view_dealers', label: 'View dealers', description: 'View dealer directory', sensitive: false, ownerOnly: false },
  { id: 'manage_dealers', label: 'Manage dealers', description: 'Create and edit dealer records', sensitive: false, ownerOnly: false },
  { id: 'view_inventory', label: 'View inventory', description: 'View vehicle and parts inventory', sensitive: false, ownerOnly: false },
  { id: 'manage_inventory', label: 'Manage inventory', description: 'Create and update inventory', sensitive: false, ownerOnly: false },
  { id: 'approve_purchases', label: 'Approve purchases', description: 'Approve purchases within authority', sensitive: true, ownerOnly: true },
  { id: 'create_purchase_orders', label: 'Create purchase orders', description: 'Create purchase orders', sensitive: false, ownerOnly: false },
  { id: 'manage_purchase_orders', label: 'Manage purchase orders', description: 'Edit and manage purchase orders', sensitive: false, ownerOnly: false },
  { id: 'receive_purchases', label: 'Receive purchases', description: 'Record accepted goods receipts', sensitive: false, ownerOnly: false },
  { id: 'track_shipments', label: 'Track shipments', description: 'View and update shipment tracking', sensitive: false, ownerOnly: false },
  { id: 'manage_expenses', label: 'Manage expenses', description: 'Record and manage expenses', sensitive: true, ownerOnly: false },
  { id: 'view_financial_reports', label: 'View financial reports', description: 'View financial reports', sensitive: true, ownerOnly: false },
  { id: 'view_payroll', label: 'View payroll', description: 'View authorized salary statements', sensitive: true, ownerOnly: false },
  { id: 'manage_payroll', label: 'Manage payroll', description: 'Manage salary statements and payments', sensitive: true, ownerOnly: false },
  { id: 'manage_dealer_pricing', label: 'Manage dealer pricing', description: 'Manage dealer-specific pricing', sensitive: true, ownerOnly: false },
  { id: 'manage_roles', label: 'Manage roles', description: 'Create roles and assign permissions', sensitive: true, ownerOnly: true },
  { id: 'manage_settings', label: 'Manage settings', description: 'Manage showroom-wide settings', sensitive: true, ownerOnly: true },
].sort((a, b) => a.id.localeCompare(b.id));

export const BUILT_IN_STAFF_ROLES = [
  'sales_consultant', 'service_advisor', 'store_inventory_manager',
  'mechanic', 'finance_manager', 'accounting_manager',
] as const;

const PERMISSION_BY_ID = new Map(PERMISSION_CATALOGUE.map((item) => [item.id, item]));
const OWNER_ONLY_IDS = new Set(PERMISSION_CATALOGUE.filter((item) => item.ownerOnly).map((item) => item.id));
const PROTECTED_ROLE_KEYS = new Set(['owner', 'customer']);

export type PermissionId = (typeof PERMISSION_CATALOGUE)[number]['id'];
export const ALL_PERMISSION_IDS: readonly string[] = PERMISSION_CATALOGUE.map(({ id }) => id);

export function isBuiltInStaffRole(role: string): boolean {
  return (BUILT_IN_STAFF_ROLES as readonly string[]).includes(role);
}

export function isPermissionId(value: unknown): value is PermissionId {
  return typeof value === 'string' && PERMISSION_BY_ID.has(value);
}

export function normalizePermissions(values: readonly unknown[] | null | undefined): readonly string[] {
  return [...new Set((values ?? []).filter(isPermissionId))].sort();
}

export function normalizeDelegatedRolePermissions(values: readonly unknown[] | null | undefined): readonly string[] {
  return normalizePermissions(values).filter((id) => !PERMISSION_BY_ID.get(id)?.ownerOnly);
}

export function normalizeCustomRolePermissions(values: readonly unknown[] | null | undefined): readonly string[] {
  return normalizeDelegatedRolePermissions(values);
}

export function hasPermission(permissions: readonly string[], permission: string): boolean {
  return permissions.includes(permission);
}

/** Effective server-side permission decision, shared by page/action guards and tests. */
export function roleHasPermission(role: string, permissions: readonly string[], permission: string): boolean {
  if (!isPermissionId(permission) || role === 'customer') return false;
  if (role === 'owner') return true;
  return hasPermission(permissions, permission);
}

export function resolveRolePermissions(role: string, stored: readonly unknown[] | null | undefined): readonly string[] {
  if (role === 'owner') return ALL_PERMISSION_IDS;
  if (role === 'customer') return [];
  return isBuiltInStaffRole(role) ? normalizeDelegatedRolePermissions(stored) : normalizeCustomRolePermissions(stored);
}

export function canEditRolePermissions(roleKey: string, isSystem: boolean): boolean {
  if (PROTECTED_ROLE_KEYS.has(roleKey)) return false;
  return isBuiltInStaffRole(roleKey) ? isSystem : !isSystem;
}

/** Stored strings that are not catalogue ids: legacy navigation ids, removed ids, typos. They authorize nothing. */
export function storedUnrecognisedPermissions(current: unknown): string[] {
  const existing = Array.isArray(current) ? current.filter((item): item is string => typeof item === 'string') : [];
  return [...new Set(existing.filter((id) => !isPermissionId(id) && !OWNER_ONLY_IDS.has(id)))].sort();
}

/**
 * Replace recognized grants with the submitted set and handle stored legacy/unknown strings.
 *  - `keepUnrecognised` omitted: every stored unrecognised string is preserved (callers that never showed them).
 *  - `keepUnrecognised` given: only those that are ALREADY stored are kept; the rest were explicitly removed.
 * A value that was not already stored can never be added through this list.
 */
export function mergeRolePermissions(
  current: unknown,
  submitted: readonly string[],
  keepUnrecognised?: readonly string[],
): string[] {
  const stored = storedUnrecognisedPermissions(current);
  const kept = keepUnrecognised === undefined ? stored : stored.filter((id) => keepUnrecognised.includes(id));
  return [...new Set([...kept, ...submitted])].sort();
}
