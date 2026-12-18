import test from 'node:test';
import assert from 'node:assert/strict';
import { dashboardPathForRole, isStaffDashboardRole, signInPathForRoles } from '../lib/auth/routing.ts';
import { canEditRolePermissions, mergeRolePermissions, resolveRolePermissions, roleHasPermission, ALL_PERMISSION_IDS } from '../lib/auth/permissions.ts';

test('only customer-only routes preselect Customer sign-in for a missing session', () => {
  assert.equal(signInPathForRoles(['customer']), '/login?reason=sign-in&portal=customer');
  for (const roles of [['owner'], ['service_advisor'], ['customer', 'owner'], []]) {
    assert.equal(signInPathForRoles(roles), '/login?reason=sign-in');
  }
});

test('dashboard routing sends owner/customer to their own workspaces and every staff/custom role to staff', () => {
  assert.equal(dashboardPathForRole('owner'), '/dashboard/owner');
  assert.equal(dashboardPathForRole('customer'), '/dashboard/user');
  assert.equal(dashboardPathForRole('store_inventory_manager'), '/dashboard/staff');
  assert.equal(dashboardPathForRole('warranty_coordinator'), '/dashboard/staff');
  assert.equal(isStaffDashboardRole('owner'), false);
  assert.equal(isStaffDashboardRole('customer'), false);
  assert.equal(isStaffDashboardRole('warranty_coordinator'), true);
});

test('owner may edit built-in staff role permissions but never owner/customer or arbitrary system roles', () => {
  assert.equal(canEditRolePermissions('store_inventory_manager', true), true);
  assert.equal(canEditRolePermissions('sales_consultant', true), true);
  assert.equal(canEditRolePermissions('owner', true), false);
  assert.equal(canEditRolePermissions('customer', true), false);
  assert.equal(canEditRolePermissions('mystery_system_role', true), false);
  assert.equal(canEditRolePermissions('warranty_coordinator', false), true);
  assert.equal(canEditRolePermissions('warranty_coordinator', true), false);
});

test('built-in inventory manager can receive manage_dealers while legacy navigation IDs are preserved', () => {
  const existing = ['overview', 'inventory', 'reports'];
  const merged = mergeRolePermissions(existing, ['manage_dealers', 'view_dealers']);
  assert.deepEqual(merged, ['inventory', 'manage_dealers', 'overview', 'reports', 'view_dealers']);
  assert.deepEqual(resolveRolePermissions('store_inventory_manager', [...merged, 'approve_purchases']), ['manage_dealers', 'view_dealers']);
});

test('delegated permissions are enforced by the shared server-side role gate', () => {
  const granted = resolveRolePermissions('store_inventory_manager', ['manage_dealers']);
  const ungranted = resolveRolePermissions('store_inventory_manager', ['view_inventory']);
  assert.equal(roleHasPermission('store_inventory_manager', granted, 'manage_dealers'), true);
  assert.equal(roleHasPermission('store_inventory_manager', ungranted, 'manage_dealers'), false);
  assert.equal(roleHasPermission('customer', ['manage_dealers'], 'manage_dealers'), false);
  assert.equal(roleHasPermission('owner', [], 'manage_dealers'), true);
  assert.equal(roleHasPermission('owner', [], 'not_a_real_permission'), false);
});

test('custom role permissions cannot receive owner-only IDs; customer has no permissions', () => {
  assert.deepEqual(resolveRolePermissions('warranty_coordinator', ['manage_dealers', 'manage_roles']), ['manage_dealers']);
  assert.deepEqual(resolveRolePermissions('customer', ['manage_dealers']), []);
  assert.deepEqual(resolveRolePermissions('owner', []), ALL_PERMISSION_IDS);
});
