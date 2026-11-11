import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { isMissingSchemaObject, loadMessage } from '../app/dashboard/featureAvailability.ts';

describe('isMissingSchemaObject: only "does not exist" counts as not-enabled', () => {
  it('recognises a missing table or column from Postgres and from the API', () => {
    for (const code of ['42P01', '42703', 'PGRST205', 'PGRST204']) {
      assert.equal(isMissingSchemaObject({ code, message: 'x' }), true, code);
    }
  });

  it('does not hide real faults', () => {
    for (const code of ['42501', '08006', '57014', '23505', 'PGRST301', 'PGRST116', '', 'UNKNOWN']) {
      assert.equal(isMissingSchemaObject({ code }), false, code);
    }
    for (const value of [null, undefined, 'error', 42, {}, { message: 'no code' }, { code: 42703 }]) {
      assert.equal(isMissingSchemaObject(value), false, String(value));
    }
  });
});

describe('loadMessage', () => {
  const notEnabled = 'This workspace is not enabled yet.';
  const failed = 'Could not be loaded. Please try again.';

  it('shows nothing when nothing failed', () => {
    assert.equal(loadMessage([], notEnabled, failed), undefined);
    assert.equal(loadMessage([null, undefined], notEnabled, failed), undefined);
  });

  it('says "not enabled yet" when every failure is a missing table or column', () => {
    assert.equal(loadMessage([{ code: '42P01' }], notEnabled, failed), notEnabled);
    assert.equal(loadMessage([null, { code: 'PGRST205' }], notEnabled, failed), notEnabled);
    assert.equal(loadMessage([{ code: '42P01' }, { code: '42703' }], notEnabled, failed), notEnabled);
  });

  it('reports a real error as an error, even when a missing table is also present', () => {
    assert.equal(loadMessage([{ code: '42501' }], notEnabled, failed), failed);
    assert.equal(loadMessage([{ code: '42P01' }, { code: '57014' }], notEnabled, failed), failed);
  });
});

describe('the pages use it', () => {
  const staff = readFileSync(new URL('../app/dashboard/staff/page.tsx', import.meta.url), 'utf8');
  const customer = readFileSync(new URL('../app/dashboard/user/page.tsx', import.meta.url), 'utf8');

  it('no staff page message tells a user to apply a migration', () => {
    assert.ok(!/migration is applied|applied staff operational migration/i.test(staff));
    assert.equal((staff.match(/loadMessage\(/g) ?? []).length, 4);
  });

  it('the customer page hides the live-appointment error only for a missing column', () => {
    assert.match(customer, /loadMessage\(/);
    assert.match(customer, /\|\| undefined/);
    // the generic failure message is still there for real faults
    assert.match(customer, /Live workshop appointments could not be retrieved/);
  });
});
