import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { forbiddenRedirectPath } from '../lib/auth/routing.ts';
import { mergeRolePermissions, storedUnrecognisedPermissions } from '../lib/auth/permissions.ts';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

// ---------- forbidden page redirect (contract C-12)
test('a forbidden page redirect goes to the user\'s own dashboard with a notice, never to a staff page twice', () => {
  assert.equal(forbiddenRedirectPath('owner'), '/dashboard/owner?notice=forbidden');
  assert.equal(forbiddenRedirectPath('customer'), '/dashboard/user?notice=forbidden');
  assert.equal(forbiddenRedirectPath('store_inventory_manager'), '/dashboard/staff?notice=forbidden');
  assert.equal(forbiddenRedirectPath('warranty_coordinator'), '/dashboard/staff?notice=forbidden');
});

// ---------- legacy / unrecognised stored permissions (contract C-18)
test('stored unrecognised permissions are listed without owner-only or catalogue ids', () => {
  assert.deepEqual(
    storedUnrecognisedPermissions(['overview', 'view_inventory', 'manage_roles', 'legacy_x', 'overview', 7, null]),
    ['legacy_x', 'overview'],
  );
  assert.deepEqual(storedUnrecognisedPermissions(null), []);
  assert.deepEqual(storedUnrecognisedPermissions('not-an-array'), []);
});

test('when the editor never showed stored values, they are all preserved', () => {
  assert.deepEqual(
    mergeRolePermissions(['overview', 'inventory'], ['manage_dealers']),
    ['inventory', 'manage_dealers', 'overview'],
  );
});

test('when the owner reviews stored values, only the ticked ones are kept', () => {
  assert.deepEqual(
    mergeRolePermissions(['overview', 'inventory', 'reports'], ['view_dealers'], ['inventory']),
    ['inventory', 'view_dealers'],
  );
  // Untick everything: all legacy values are explicitly removed.
  assert.deepEqual(mergeRolePermissions(['overview', 'inventory'], ['view_dealers'], []), ['view_dealers']);
});

test('a value that was not already stored can never be added through the keep list', () => {
  assert.deepEqual(mergeRolePermissions(['overview'], [], ['overview', 'injected_value']), ['overview']);
  assert.deepEqual(mergeRolePermissions([], ['view_dealers'], ['injected_value']), ['view_dealers']);
});

test('owner-only ids stored on a role are never preserved by the merge', () => {
  assert.deepEqual(mergeRolePermissions(['manage_roles', 'approve_purchases', 'overview'], ['view_dealers'], undefined), ['overview', 'view_dealers']);
});

// ---------- every failure site names its own action
function failureNames(source, pattern) {
  return [...source.matchAll(pattern)].map((match) => match[1]);
}

test('operational actions no longer share one generic action name', () => {
  const source = read('app/dashboard/staff/operational-actions.ts');
  assert.ok(!source.includes("'staff.operational'"));
  const names = failureNames(source, /fail\([^)]*?'(staff\.[a-z_.]+)'\)/g);
  assert.ok(names.length >= 12, `expected a name at every failure site, found ${names.length}`);
  // 12 exported actions, each with its own name.
  assert.equal(new Set(names).size, 12);
});

test('staff and owner actions each log their own name', () => {
  const staff = read('app/dashboard/staff/actions.ts');
  assert.ok(!staff.includes("'staff.action'"));
  assert.equal(new Set(failureNames(staff, /err\(e, '(staff\.[a-z_.]+)'\)/g)).size, 4);

  const owner = read('app/dashboard/owner/actions.ts');
  assert.ok(!owner.includes("owner.action'"));
  assert.equal(new Set(failureNames(owner, /err\(e,\s*'(owner\.[a-z_.]+)'\)/g)).size, 9);
});

// ---------- authorization guards throw typed errors and keep redirect out of actions
test('server-side guards throw ForbiddenError / ConfigurationError, not plain errors', () => {
  const owner = read('lib/owner/admin.ts');
  assert.match(owner, /throw new ForbiddenError\(/);
  assert.match(owner, /throw new ConfigurationError\(/);
  assert.ok(!/throw new Error\(/.test(owner));

  const staff = read('lib/staff/admin.ts');
  assert.match(staff, /throw new ForbiddenError\(/);
  assert.equal((staff.match(/throw new ConfigurationError\(/g) ?? []).length, 2);
  assert.ok(!/throw new Error\(/.test(staff));
});

test('requirePermission (for actions) never redirects; requirePagePermission (for pages) does', () => {
  const source = read('lib/auth/authorization.ts');
  const action = source.slice(source.indexOf('export async function requirePermission('), source.indexOf('export async function requirePagePermission('));
  assert.ok(!action.includes('redirect('), 'redirect() throws and an action catch-all would swallow it');
  assert.match(action, /throw new ForbiddenError\(\)/);
  const page = source.slice(source.indexOf('export async function requirePagePermission('), source.indexOf('export function profileHasPermission'));
  assert.match(page, /redirect\('\/login\?reason=sign-in'\)/);
  assert.match(page, /redirect\(forbiddenRedirectPath\(profile\.role\)\)/);
});

test('the action wrappers route failures through failureResult', () => {
  for (const file of [
    'app/dashboard/staff/operational-actions.ts',
    'app/dashboard/staff/actions.ts',
    'app/dashboard/owner/actions.ts',
    'app/dashboard/owner/role-actions.ts',
  ]) {
    const source = read(file);
    assert.ok(source.includes('failureResult'), `${file} should use failureResult`);
    assert.ok(!source.includes('unexpectedActionResult'), `${file} should not call unexpectedActionResult directly`);
  }
});

// ---------- role update uses a real version check
test('updating a role requires the version it was loaded with and applies it conditionally', () => {
  const actions = read('app/dashboard/owner/role-actions.ts');
  assert.match(actions, /value\(formData, 'expected_updated_at', 80\)/);
  assert.match(actions, /\.eq\('updated_at', expectedUpdatedAt\)/);
  assert.match(actions, /classifyOptimisticUpdate\(/);
  const manager = read('app/dashboard/owner/RoleManager.tsx');
  assert.match(manager, /name="expected_updated_at" value=\{role\.updated_at\}/);
  assert.match(manager, /key=\{`\$\{role\.role_key\}:\$\{role\.updated_at\}`\}/);
  assert.match(read('app/dashboard/owner/page.tsx'), /select\('role_key,label,permissions,is_system,updated_at'\)/);
  // The token must be used exactly as received: no Date conversion on any line that mentions it.
  for (const line of actions.split('\n')) {
    if (/expectedUpdatedAt|expected_updated_at/.test(line)) assert.ok(!/new Date\(|Date\.parse/.test(line), line);
  }
});

test('the role editor lists stored legacy values and lets the owner remove them', () => {
  const manager = read('app/dashboard/owner/RoleManager.tsx');
  assert.match(manager, /name="stored_reviewed" value="yes"/);
  assert.match(manager, /name="keep_stored" value=\{id\}/);
  const actions = read('app/dashboard/owner/role-actions.ts');
  assert.match(actions, /formData\.get\('stored_reviewed'\) === 'yes'/);
  assert.match(actions, /formData\.getAll\('keep_stored'\)/);
});
