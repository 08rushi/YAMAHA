/**
 * Telling "this workspace is not enabled yet" apart from "something broke".
 *
 * Some workspaces depend on database tables or columns that a given environment may not have yet (the staff
 * operational tables, the appointment-to-customer link). When the database reports that the object does not
 * exist, the page should say plainly that the workspace is not available yet, not show a technical message or a
 * migration instruction to a customer or staff member.
 *
 * Only "the table or column does not exist" counts as unavailable. Permission errors, timeouts, connection
 * failures and everything else remain ordinary load errors, so a real fault is never hidden.
 */
const MISSING_SCHEMA_CODES = new Set([
  '42P01', // undefined_table
  '42703', // undefined_column
  'PGRST205', // table not found in the API schema cache
  'PGRST204', // column not found in the API schema cache
]);

export function isMissingSchemaObject(error: unknown): boolean {
  if (!error || typeof error !== 'object' || !('code' in error)) return false;
  const code = (error as { code?: unknown }).code;
  return typeof code === 'string' && MISSING_SCHEMA_CODES.has(code);
}

/**
 * The message to show for a set of query errors.
 *  - no errors                          -> undefined (nothing to show)
 *  - every error is a missing table/col -> the "not enabled yet" message
 *  - anything else                      -> the ordinary load-error message
 */
export function loadMessage(errors: readonly unknown[], notEnabled: string, loadFailed: string): string | undefined {
  const failed = errors.filter(Boolean);
  if (failed.length === 0) return undefined;
  return failed.every(isMissingSchemaObject) ? notEnabled : loadFailed;
}
