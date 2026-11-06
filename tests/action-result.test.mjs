import test from 'node:test';
import assert from 'node:assert/strict';
import { unexpectedActionResult } from '../lib/actions/action-result.ts';

test('unexpectedActionResult returns a user-safe reference and logs correlatable diagnostics', () => {
  const original = console.error;
  const logs = [];
  console.error = (...args) => logs.push(args);
  try {
    const result = unexpectedActionResult({
      action: 'inventory.stock.update',
      error: { code: '23505', message: 'secret SQL and row payload must not be logged' },
    });
    assert.match(result.referenceId, /^ERR-[A-HJ-NP-Z2-9]{8}$/);
    assert.equal(result.code, 'unavailable');
    assert.equal(result.error, 'Something went wrong. Please try again. If it continues, quote the reference.');
    assert.equal(logs.length, 1);
    assert.equal(logs[0][0], 'ACTION_FAILED');
    assert.deepEqual(logs[0][1], {
      referenceId: result.referenceId,
      action: 'inventory.stock.update',
      dbCode: '23505',
    });
    assert.doesNotMatch(JSON.stringify(logs), /secret SQL|row payload/);
  } finally {
    console.error = original;
  }
});

test('diagnostic logger sanitizes invalid action names and database codes', () => {
  const original = console.error;
  const logs = [];
  console.error = (...args) => logs.push(args);
  try {
    unexpectedActionResult({ action: 'bad action\nwith data', error: { code: 'secret value' } });
    assert.deepEqual(logs[0][1], {
      referenceId: logs[0][1].referenceId,
      action: 'unknown_action',
      dbCode: 'UNKNOWN',
    });
  } finally {
    console.error = original;
  }
});
