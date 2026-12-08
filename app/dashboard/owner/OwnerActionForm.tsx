'use client';

import { startTransition, useActionState, useEffect, useRef, type FormEvent, type ReactNode } from 'react';
import ActionFeedback from '../ActionFeedback';
import type { ActionResultView } from '../actionResult';
import styles from './OwnerDashboard.module.css';

interface Props {
  action: (state: ActionResultView, formData: FormData) => Promise<ActionResultView>;
  submitLabel: string;
  children: ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
}

/**
 * Submitted via `onSubmit` so validation or server failures never wipe entered fields.
 * Create forms opt into `resetOnSuccess` to clear inputs only after confirmed success.
 */
export default function OwnerActionForm({
  action,
  submitLabel,
  children,
  className,
  resetOnSuccess = false,
}: Props) {
  const [state, formAction, pending] = useActionState(action, {} as ActionResultView);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (resetOnSuccess && state.message && !state.error) formRef.current?.reset();
  }, [resetOnSuccess, state]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    startTransition(() => {
      formAction(data);
    });
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className={className ?? styles.formStack}>
      {children}
      <button type="submit" className={styles.primaryButton} disabled={pending}>
        {pending ? 'Saving…' : submitLabel}
      </button>
      <div className={styles.formFeedback} role="status" aria-live="polite">
        <ActionFeedback state={state} classNames={{ error: styles.errorText, success: styles.successText }} />
      </div>
    </form>
  );
}
