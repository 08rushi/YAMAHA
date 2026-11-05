import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { describeActionResult } from '../app/dashboard/actionResult.ts';
import { can, canAll, canAny, isVisible, normalizePermissions } from '../app/dashboard/permissionsUi.ts';

describe('describeActionResult (contracts C-4 to C-8, C-13)', () => {
  it('keeps today\'s { message } and { error } results working unchanged', () => {
    assert.deepEqual(describeActionResult({ message: 'Saved.' }), {
      successText: 'Saved.', offerReload: false, refreshAfterShow: false,
    });
    assert.deepEqual(describeActionResult({ error: 'Check the values.' }), {
      errorText: 'Check the values.', referenceId: undefined, offerReload: false, refreshAfterShow: false,
    });
  });

  it('handles empty, null and undefined results', () => {
    for (const state of [{}, null, undefined]) {
      assert.deepEqual(describeActionResult(state), { successText: undefined, offerReload: false, refreshAfterShow: false });
    }
  });

  it('offers "Reload latest" only for a conflict that has error text', () => {
    const conflict = describeActionResult({ error: 'This record was changed by someone else.', code: 'conflict' });
    assert.equal(conflict.offerReload, true);
    assert.equal(conflict.refreshAfterShow, false);
    // A code with no safe error text must not invent any UI text or controls.
    const silent = describeActionResult({ code: 'conflict' });
    assert.equal(silent.errorText, undefined);
    assert.equal(silent.offerReload, false);
  });

  it('asks for a data refresh after a permission denial, and only then', () => {
    assert.equal(describeActionResult({ error: 'You do not have permission to do that.', code: 'forbidden' }).refreshAfterShow, true);
    for (const code of ['validation', 'conflict', 'not_found', 'unavailable']) {
      assert.equal(describeActionResult({ error: 'x', code }).refreshAfterShow, false, code);
    }
  });

  it('ignores unknown and malformed codes', () => {
    for (const code of ['boom', 'CONFLICT', 42, null, {}]) {
      const model = describeActionResult({ error: 'Something went wrong.', code });
      assert.equal(model.offerReload, false, String(code));
      assert.equal(model.refreshAfterShow, false, String(code));
    }
  });

  it('shows a reference id only together with an error, trimmed and length-limited', () => {
    assert.equal(describeActionResult({ error: 'Failed.', referenceId: ' ERR-7K3Q9XAB ' }).referenceId, 'ERR-7K3Q9XAB');
    assert.equal(describeActionResult({ error: 'Failed.', referenceId: 'E'.repeat(200) }).referenceId.length, 40);
    // No error: the id is not shown, even if present.
    assert.equal(describeActionResult({ message: 'Saved.', referenceId: 'ERR-AAAAAAAA' }).referenceId, undefined);
    for (const bad of ['', '   ', 7, {}, null]) {
      assert.equal(describeActionResult({ error: 'Failed.', referenceId: bad }).referenceId, undefined, String(bad));
    }
  });

  it('never shows a success message next to an error', () => {
    const model = describeActionResult({ error: 'Failed.', message: 'Saved.' });
    assert.equal(model.errorText, 'Failed.');
    assert.equal(model.successText, undefined);
  });

  it('exposes only the fields the UI is allowed to render (C-7)', () => {
    const allowed = new Set(['errorText', 'referenceId', 'successText', 'offerReload', 'refreshAfterShow']);
    for (const state of [
      { error: 'a', code: 'conflict', referenceId: 'ERR-AAAAAAAA', sql: 'select 1', stack: 'at x', details: { row: 1 } },
      { message: 'ok', sql: 'select 1' },
    ]) {
      for (const key of Object.keys(describeActionResult(state))) assert.ok(allowed.has(key), key);
    }
  });
});

describe('permissionsUi (contracts C-9 to C-11): visibility helpers, not security', () => {
  it('normalizes to a unique, sorted list of non-empty strings', () => {
    assert.deepEqual(normalizePermissions(['b', 'a', 'b', ' a ', '', '  ', 7, null, {}]), ['a', 'b']);
    for (const input of [undefined, null, 'a', 5, {}]) assert.deepEqual(normalizePermissions(input), []);
  });

  it('matches exactly and case-sensitively', () => {
    const held = ['manage_dealers', 'view_dealers'];
    assert.equal(can(held, 'manage_dealers'), true);
    assert.equal(can(held, 'MANAGE_DEALERS'), false);
    assert.equal(can(held, 'manage_dealer'), false);
    assert.equal(can(null, 'manage_dealers'), false);
    assert.equal(can(undefined, 'manage_dealers'), false);
  });

  it('ignores unknown identifiers instead of failing (C-11)', () => {
    const held = ['view_dealers', 'some_future_permission', '???'];
    assert.equal(can(held, 'view_dealers'), true);
    assert.equal(can(held, 'manage_dealers'), false);
    assert.equal(isVisible(held, { requires: ['view_dealers'] }), true);
  });

  it('canAny and canAll have defined semantics for empty lists', () => {
    const held = ['a', 'b'];
    assert.equal(canAny(held, ['x', 'b']), true);
    assert.equal(canAny(held, ['x', 'y']), false);
    assert.equal(canAny(held, []), false);
    assert.equal(canAll(held, ['a', 'b']), true);
    assert.equal(canAll(held, ['a', 'x']), false);
    assert.equal(canAll(held, []), true);
  });

  it('isVisible: empty requirement is visible; mode defaults to any', () => {
    assert.equal(isVisible([], { requires: [] }), true);
    assert.equal(isVisible(['a'], { requires: ['a', 'b'] }), true);
    assert.equal(isVisible(['a'], { requires: ['a', 'b'], mode: 'all' }), false);
    assert.equal(isVisible(['a', 'b'], { requires: ['a', 'b'], mode: 'all' }), true);
    assert.equal(isVisible(null, { requires: ['a'] }), false);
  });

  it('legacy identifiers never stand in for granular permissions (decision of 2026-11-06)', () => {
    const legacyRole = ['overview', 'sales', 'inventory', 'service', 'finance', 'accounting', 'staff', 'reports', 'settings', 'customer_portal'];
    for (const granular of ['view_inventory', 'manage_inventory', 'view_financial_reports', 'manage_settings', 'manage_roles']) {
      assert.equal(can(legacyRole, granular), false, granular);
      assert.equal(isVisible(legacyRole, { requires: [granular] }), false, granular);
    }
  });
});

describe('concurrency token (contract C-1): updated_at is passed through untouched', () => {
  const source = readFileSync(new URL('../app/dashboard/staff/StaffOperationalViews.tsx', import.meta.url), 'utf8');

  it('never converts updated_at through a Date or any other parser', () => {
    for (const line of source.split('\n')) {
      if (/updated_?at/i.test(line)) {
        assert.ok(!/new Date\(|Date\.parse|toISOString|parseISO|moment|dayjs/.test(line), `converts the token: ${line.slice(0, 120)}`);
      }
    }
  });

  it('submits the token under the agreed field name, as the exact string', () => {
    assert.match(source, /name="expected_updated_at" value=\{updatedAt\}/);
  });

  it('uses one form per record with a plain id, and no longer has the dropdown adjust forms', () => {
    assert.match(source, /<input type="hidden" name="id" value=\{v\.id\} \/>/);
    assert.match(source, /<input type="hidden" name="id" value=\{p\.id\} \/>/);
    assert.ok(!source.includes('Adjust vehicle stock'));
    assert.ok(!source.includes('Adjust spare part stock'));
    assert.ok(!source.includes("'::'"), 'ids must be plain UUIDs');
  });
});
