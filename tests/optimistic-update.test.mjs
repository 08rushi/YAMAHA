import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyOptimisticUpdate } from '../lib/actions/optimistic-update.ts';

test('versioned update succeeds when the conditional update returns a row', () => {
  assert.equal(classifyOptimisticUpdate({ updateError: null, updatedRow: { id: '1' }, lookupError: null, currentRow: null }), null);
});

test('zero updated rows with an existing record is a conflict', () => {
  assert.deepEqual(classifyOptimisticUpdate({ updateError: null, updatedRow: null, lookupError: null, currentRow: { id: '1' } }), {
    error: 'conflict',
    message: 'This record was changed by someone else. Refresh to see the latest values.',
  });
});

test('zero updated rows with no record is not_found', () => {
  assert.deepEqual(classifyOptimisticUpdate({ updateError: null, updatedRow: null, lookupError: null, currentRow: null }), {
    error: 'not_found',
    message: 'This record no longer exists. Refresh the inventory.',
  });
});

test('database update or lookup errors are unavailable, never misreported as conflict', () => {
  assert.equal(classifyOptimisticUpdate({ updateError: { code: '42501' }, updatedRow: null, lookupError: null, currentRow: null }).error, 'unavailable');
  assert.equal(classifyOptimisticUpdate({ updateError: null, updatedRow: null, lookupError: { code: '08006' }, currentRow: null }).error, 'unavailable');
});
