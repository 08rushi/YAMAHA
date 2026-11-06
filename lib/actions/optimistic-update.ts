export type OptimisticUpdateFailure =
  | { error: 'conflict'; message: string }
  | { error: 'not_found'; message: string }
  | { error: 'unavailable'; message: string };

/** Pure decision function shared by version-checked update actions and unit tests. */
export function classifyOptimisticUpdate(params: {
  updateError: unknown;
  updatedRow: unknown;
  lookupError: unknown;
  currentRow: unknown;
}): OptimisticUpdateFailure | null {
  if (params.updateError) {
    return { error: 'unavailable', message: 'The record could not be updated. Try again.' };
  }
  if (params.updatedRow) return null;
  if (params.lookupError) {
    return { error: 'unavailable', message: 'The record could not be verified. Refresh and try again.' };
  }
  return params.currentRow
    ? { error: 'conflict', message: 'This record was changed by someone else. Refresh to see the latest values.' }
    : { error: 'not_found', message: 'This record no longer exists. Refresh the inventory.' };
}
