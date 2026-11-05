'use client';

import { useActionState, type ReactNode } from 'react';
import type { StaffActionState } from './actions';
import styles from './StaffDashboard.module.css';

interface Props {
  action: (state: StaffActionState, formData: FormData) => Promise<StaffActionState>;
  submitLabel: string;
  children: ReactNode;
  className?: string;
}

const initialState: StaffActionState = {};

export default function StaffActionForm({ action, submitLabel, children, className }: Props) {
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form action={formAction} className={className ?? styles.actionForm}>
      {children}
      <div className={styles.formFooter}>
        <button type="submit" className={styles.primaryButton} disabled={pending}>
          {pending ? 'Saving…' : submitLabel}
        </button>
      </div>
      <div className={styles.formFeedback} role="status" aria-live="polite">
        {state.error && <p className={styles.errorText}>{state.error}</p>}{state.referenceId && <small>Reference: {state.referenceId}</small>}
        {state.message && <p className={styles.successText}>{state.message}</p>}
      </div>
    </form>
  );
}
