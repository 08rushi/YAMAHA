import { randomBytes } from 'node:crypto';

export type ActionResult = {
  message?: string;
  error?: string;
  code?: 'validation' | 'forbidden' | 'conflict' | 'not_found' | 'unavailable';
  referenceId?: string;
};

const REFERENCE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function createReferenceId(prefix: 'ERR' | 'AUD' = 'ERR'): string {
  const bytes = randomBytes(8);
  let suffix = '';
  for (const byte of bytes) suffix += REFERENCE_ALPHABET[byte % REFERENCE_ALPHABET.length];
  return `${prefix}-${suffix}`;
}

/**
 * Thrown by server-side authorization guards when the caller is not allowed to perform an action.
 * Action wrappers map it to a plain `forbidden` result (no reference id: it is an expected outcome).
 */
export class ForbiddenError extends Error {
  constructor(message = 'Permission denied.') {
    super(message);
    this.name = 'ForbiddenError';
  }
}

/**
 * Thrown when a server-side dependency is not configured (for example the service-role key is missing).
 * It is treated as an unexpected failure, but its class name is logged so it is distinguishable from a bug.
 */
export class ConfigurationError extends Error {
  constructor(message = 'Server configuration is incomplete.') {
    super(message);
    this.name = 'ConfigurationError';
  }
}

export type UnexpectedFailureContext = {
  action: string;
  error: unknown;
};

function safeActionName(action: string): string {
  return /^[a-z][a-z0-9_.-]{1,79}$/i.test(action) ? action : 'unknown_action';
}

function safeDatabaseCode(error: unknown): string {
  if (!error || typeof error !== 'object' || !('code' in error)) return 'UNKNOWN';
  const code = (error as { code?: unknown }).code;
  return typeof code === 'string' && /^[A-Z0-9_]{1,32}$/i.test(code) ? code : 'UNKNOWN';
}

/** The class name of a thrown error (never its message), restricted to identifier characters. */
function safeErrorName(error: unknown): string {
  if (!(error instanceof Error)) return 'NonError';
  return /^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(error.name) ? error.name : 'Error';
}

function isForbiddenError(error: unknown): boolean {
  return error instanceof ForbiddenError || (error instanceof Error && error.name === 'ForbiddenError');
}

/**
 * Creates a user-safe result and a correlatable, non-sensitive server diagnostic.
 * Never log exception messages, SQL, parameters, row values, credentials or stack traces here.
 */
export function unexpectedActionResult({ action, error }: UnexpectedFailureContext): ActionResult {
  const referenceId = createReferenceId('ERR');
  console.error('ACTION_FAILED', {
    referenceId,
    action: safeActionName(action),
    errorName: safeErrorName(error),
    dbCode: safeDatabaseCode(error),
  });
  return {
    error: 'Something went wrong. Please try again. If it continues, quote the reference.',
    code: 'unavailable',
    referenceId,
  };
}

/**
 * Single entry point for a failed server action:
 *  - an authorization denial becomes a plain `forbidden` result with no reference id;
 *  - anything else becomes the generic unexpected result with a reference id and a server diagnostic.
 */
export function failureResult(context: UnexpectedFailureContext): ActionResult {
  if (isForbiddenError(context.error)) {
    console.warn('ACTION_FORBIDDEN', { action: safeActionName(context.action) });
    return { error: 'You do not have permission to do that.', code: 'forbidden' };
  }
  return unexpectedActionResult(context);
}
