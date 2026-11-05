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

export function unexpectedActionResult(): ActionResult {
  return {
    error: 'Something went wrong. Please try again. If it continues, quote the reference.',
    code: 'unavailable',
    referenceId: createReferenceId('ERR'),
  };
}
