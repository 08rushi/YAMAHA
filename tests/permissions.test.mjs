import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_PERMISSION_IDS,
  PERMISSION_CATALOGUE,
  normalizeCustomRolePermissions,
  normalizePermissions,
} from '../lib/auth/permissions.ts';

test('permission catalogue IDs are unique and sorted', () => {
  const ids = PERMISSION_CATALOGUE.map((item) => item.id);
  assert.deepEqual(ids, [...new Set(ids)].sort());
  assert.deepEqual(ALL_PERMISSION_IDS, ids);
});

test('normalization returns recognized unique sorted IDs and keeps owner-only IDs', () => {
  assert.deepEqual(
    normalizePermissions(['view_inventory', 'manage_roles', 'view_inventory', 'legacy_reports', null]),
    ['manage_roles', 'view_inventory'],
  );
});

test('custom-role normalization excludes owner-only IDs but does not mutate storage input', () => {
  const stored = ['view_inventory', 'approve_purchases', 'legacy_reports', 'manage_settings'];
  assert.deepEqual(normalizeCustomRolePermissions(stored), ['view_inventory']);
  assert.deepEqual(stored, ['view_inventory', 'approve_purchases', 'legacy_reports', 'manage_settings']);
});

test('catalogue exposes required serializable metadata', () => {
  for (const item of PERMISSION_CATALOGUE) {
    assert.equal(typeof item.id, 'string');
    assert.equal(typeof item.label, 'string');
    assert.equal(typeof item.description, 'string');
    assert.equal(typeof item.sensitive, 'boolean');
    assert.equal(typeof item.ownerOnly, 'boolean');
  }
  assert.equal(PERMISSION_CATALOGUE.find((item) => item.id === 'approve_purchases')?.ownerOnly, true);
  assert.equal(PERMISSION_CATALOGUE.find((item) => item.id === 'manage_roles')?.ownerOnly, true);
  assert.equal(PERMISSION_CATALOGUE.find((item) => item.id === 'manage_settings')?.ownerOnly, true);
});
