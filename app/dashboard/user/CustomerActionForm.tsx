'use client';

import { useActionState, type ReactNode } from 'react';
import type { CustomerActionState } from './actions';
import styles from './UserDashboard.module.css';

interface Props {
  action: (state: CustomerActionState, formData: FormData) => Promise<CustomerActionState>;
  submitLabel: string;
  children: ReactNode;
  className?: string;
}

const initialState: CustomerActionState = {};

export default function CustomerActionForm({ action, submitLabel, children, className }: Props) {
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form action={formAction} className={className}>
      {children}
      <button type="submit" className={styles.primaryButton} disabled={pending}>
        {pending ? 'Saving…' : submitLabel}
      </button>
      <div className={styles.formFeedback} role="status" aria-live="polite">
        {state.error && <p className={styles.errorText}>{state.error}</p>}
        {state.message && <p className={styles.successText}>{state.message}</p>}
      </div>
    </form>
  );
}
