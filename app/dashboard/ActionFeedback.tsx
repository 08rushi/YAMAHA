'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from './ActionFeedback.module.css';
import { describeActionResult, type ActionResultView } from './actionResult';

interface Props {
  state: ActionResultView;
  /** Class names from the host form's own stylesheet, so the text keeps each dashboard's look. */
  classNames: { error?: string; success?: string };
}

/**
 * Renders the outcome of a server action. It shows only the safe error text and the reference id (C-7).
 * Visibility only: it never decides what a user may do. The server enforces authorization.
 */
export default function ActionFeedback({ state, classNames }: Props) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const model = describeActionResult(state);

  // A permission denial (C-13): re-fetch server data so controls the user can no longer use disappear.
  // Runs once per new result object, so it cannot loop.
  useEffect(() => {
    if (model.refreshAfterShow) router.refresh();
  }, [state, model.refreshAfterShow, router]);

  async function copyReference() {
    if (!model.referenceId) return;
    try {
      await navigator.clipboard.writeText(model.referenceId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access can be blocked; the id stays selectable on screen.
    }
  }

  return (
    <>
      {model.errorText && (
        <p className={classNames.error} role="alert">
          {model.errorText}
        </p>
      )}
      {model.errorText && model.referenceId && (
        <p className={styles.reference}>
          <span>Reference:</span>
          <code>{model.referenceId}</code>
          <button type="button" className={styles.smallButton} onClick={copyReference}>
            {copied ? 'Copied' : 'Copy'}
          </button>
        </p>
      )}
      {model.offerReload && (
        <button type="button" className={`${styles.smallButton} ${styles.reload}`} onClick={() => router.refresh()}>
          Reload latest
        </button>
      )}
      {model.successText && <p className={classNames.success}>{model.successText}</p>}
    </>
  );
}

/** Keep the polite region mounted across retries, separate from urgent errors. */
export function FormFeedback({ state, classNames, pending, submitLabel }: Props & {
  pending: boolean;
  submitLabel: string;
}) {
  const model = describeActionResult(pending ? undefined : state);
  return (
    <>
      <div role="status" aria-atomic="true">
        {pending && <span className="sr-only">{submitLabel}: Saving…</span>}
        {model.successText && <p className={classNames.success}>{model.successText}</p>}
      </div>
      {model.errorText && <ActionFeedback state={state} classNames={classNames} />}
    </>
  );
}
