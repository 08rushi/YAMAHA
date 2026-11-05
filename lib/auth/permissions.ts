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

export type PermissionId = (typeof PERMISSION_CATALOGUE)[number]['id'];
export const ALL_PERMISSION_IDS: readonly string[] = PERMISSION_CATALOGUE.map(({ id }) => id);
const PERMISSION_BY_ID = new Map(PERMISSION_CATALOGUE.map((item) => [item.id, item]));

export function isPermissionId(value: unknown): value is PermissionId {
  return typeof value === 'string' && PERMISSION_BY_ID.has(value);
}

/** Recognized IDs only; unknown/deprecated values remain stored but are not exposed at runtime. */
export function normalizePermissions(values: readonly unknown[] | null | undefined): readonly string[] {
  return [...new Set((values ?? []).filter(isPermissionId))].sort();
}

/** Custom roles cannot receive owner-only permissions, even if malformed storage contains them. */
export function normalizeCustomRolePermissions(values: readonly unknown[] | null | undefined): readonly string[] {
  return normalizePermissions(values).filter((id) => !PERMISSION_BY_ID.get(id)?.ownerOnly);
}

export function hasPermission(permissions: readonly string[], permission: string): boolean {
  return permissions.includes(permission);
}
