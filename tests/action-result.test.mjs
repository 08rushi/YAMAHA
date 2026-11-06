import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ConfigurationError,
  ForbiddenError,
  failureResult,
  unexpectedActionResult,
} from '../lib/actions/action-result.ts';

/** Run `fn` with console.error / console.warn captured, then restore them. */
function capture(fn) {
  const originalError = console.error;
  const originalWarn = console.warn;
  const errors = [];
  const warnings = [];
  console.error = (...args) => errors.push(args);
  console.warn = (...args) => warnings.push(args);
  try {
    const result = fn();
    return { result, errors, warnings };
  } finally {
    console.error = originalError;
    console.warn = originalWarn;
  }
}

test('unexpectedActionResult returns a user-safe reference and logs correlatable diagnostics', () => {
  const { result, errors } = capture(() => unexpectedActionResult({
    action: 'inventory.stock.update',
    error: { code: '23505', message: 'secret SQL and row payload must not be logged' },
  }));
  assert.match(result.referenceId, /^ERR-[A-HJ-NP-Z2-9]{8}$/);
  assert.equal(result.code, 'unavailable');
  assert.equal(result.error, 'Something went wrong. Please try again. If it continues, quote the reference.');
  assert.equal(errors.length, 1);
  assert.equal(errors[0][0], 'ACTION_FAILED');
  assert.deepEqual(errors[0][1], {
    referenceId: result.referenceId,
    action: 'inventory.stock.update',
    errorName: 'NonError',
    dbCode: '23505',
  });
  assert.doesNotMatch(JSON.stringify(errors), /secret SQL|row payload/);
});

test('diagnostic logger sanitizes invalid action names and database codes', () => {
  const { errors } = capture(() => unexpectedActionResult({ action: 'bad action\nwith data', error: { code: 'secret value' } }));
  assert.deepEqual(errors[0][1], {
    referenceId: errors[0][1].referenceId,
    action: 'unknown_action',
    errorName: 'NonError',
    dbCode: 'UNKNOWN',
  });
});

test('the log records the error class name but never its message', () => {
  const { errors } = capture(() => unexpectedActionResult({
    action: 'staff.invoice.create',
    error: new TypeError('password=hunter2 in the message'),
  }));
  assert.equal(errors[0][1].errorName, 'TypeError');
  assert.doesNotMatch(JSON.stringify(errors), /hunter2|password/);
});

test('a configuration problem is distinguishable in the log from a database error', () => {
  const { result, errors } = capture(() => failureResult({
    action: 'staff.invoice.create',
    error: new ConfigurationError('SUPABASE_SERVICE_ROLE_KEY is missing'),
  }));
  assert.equal(result.code, 'unavailable');
  assert.match(result.referenceId, /^ERR-/);
  assert.equal(errors[0][1].errorName, 'ConfigurationError');
  assert.doesNotMatch(JSON.stringify(errors), /SUPABASE_SERVICE_ROLE_KEY/);
});

test('an unsafe error class name is replaced, not logged', () => {
  const weird = new Error('x');
  weird.name = 'Bad Name\nwith newline';
  const { errors } = capture(() => unexpectedActionResult({ action: 'staff.x.y', error: weird }));
  assert.equal(errors[0][1].errorName, 'Error');
});

test('an authorization denial becomes a plain forbidden result with no reference id', () => {
  const { result, errors, warnings } = capture(() => failureResult({
    action: 'staff.invoice.create',
    error: new ForbiddenError('Staff authorization required for this operation.'),
  }));
  assert.deepEqual(result, { error: 'You do not have permission to do that.', code: 'forbidden' });
  assert.equal(result.referenceId, undefined);
  assert.equal(errors.length, 0, 'an expected denial is not an ACTION_FAILED error');
  assert.equal(warnings.length, 1);
  assert.deepEqual(warnings[0], ['ACTION_FORBIDDEN', { action: 'staff.invoice.create' }]);
});

test('a forbidden error is recognised by name too, not only by class identity', () => {
  const lookalike = new Error('Permission denied.');
  lookalike.name = 'ForbiddenError';
  const { result } = capture(() => failureResult({ action: 'staff.x.y', error: lookalike }));
  assert.equal(result.code, 'forbidden');
});

test('any other error still gets the generic result with a reference id', () => {
  const { result, errors } = capture(() => failureResult({ action: 'staff.x.y', error: new Error('boom') }));
  assert.equal(result.code, 'unavailable');
  assert.match(result.referenceId, /^ERR-[A-HJ-NP-Z2-9]{8}$/);
  assert.equal(errors.length, 1);
});
