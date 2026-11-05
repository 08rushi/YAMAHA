/**
 * Presentation logic for server-action results (contract C-5 to C-8, C-13).
 *
 * `ActionResultView` mirrors the shared `ActionResult` type decided on 2026-11-06. Group A (ChatGPT) will
 * export the shared type; when it exists, replace this alias with an import. Every field is optional, so
 * today's actions, which return only `{ message?, error? }`, are assignable to it and keep working.
 *
 * Rules enforced here:
 *  - Only the safe `error` text and the `referenceId` are ever shown (C-7). Nothing else from a result is rendered.
 *  - A reference id is shown only together with an error.
 *  - `code` only changes behavior (reload offer, permission refresh); it never produces text of its own.
 *  - Unknown `code` values are ignored.
 */
export type ActionResultCode = 'validation' | 'forbidden' | 'conflict' | 'not_found' | 'unavailable';

export type ActionResultView = {
  message?: string;
  error?: string;
  code?: ActionResultCode;
  referenceId?: string;
};

export interface ActionFeedbackModel {
  errorText?: string;
  referenceId?: string;
  successText?: string;
  /** Offer a "Reload latest" control (stock conflict, C-4). */
  offerReload: boolean;
  /** Re-fetch server data so controls for a revoked permission disappear (C-13). */
  refreshAfterShow: boolean;
}

const MAX_REFERENCE_LENGTH = 40;

function cleanText(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
}

export function describeActionResult(state: ActionResultView | null | undefined): ActionFeedbackModel {
  const errorText = cleanText(state?.error);
  if (errorText) {
    const referenceId = cleanText(state?.referenceId)?.slice(0, MAX_REFERENCE_LENGTH);
    return {
      errorText,
      referenceId,
      offerReload: state?.code === 'conflict',
      refreshAfterShow: state?.code === 'forbidden',
    };
  }
  return {
    successText: cleanText(state?.message),
    offerReload: false,
    refreshAfterShow: false,
  };
}
