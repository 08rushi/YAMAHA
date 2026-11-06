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

/**
 * Creates a user-safe result and a correlatable, non-sensitive server diagnostic.
 * Never log exception messages, SQL, parameters, row values, credentials or stack traces here.
 */
export function unexpectedActionResult({ action, error }: UnexpectedFailureContext): ActionResult {
  const referenceId = createReferenceId('ERR');
  console.error('ACTION_FAILED', {
    referenceId,
    action: safeActionName(action),
    dbCode: safeDatabaseCode(error),
  });
  return {
    error: 'Something went wrong. Please try again. If it continues, quote the reference.',
    code: 'unavailable',
    referenceId,
  };
}
