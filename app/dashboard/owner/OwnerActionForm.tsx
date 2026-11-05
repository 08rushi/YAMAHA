'use client';
import { useActionState } from 'react';
import type { ReactNode } from 'react';
import type { OwnerActionState } from './actions';
import styles from './OwnerDashboard.module.css';
export default function OwnerActionForm({ action, children, submitLabel, className }: { action: (state: OwnerActionState, data: FormData) => Promise<OwnerActionState>; children: ReactNode; submitLabel: string; className?: string }) {
 const [state, formAction, pending] = useActionState(action, {});
 return <form action={formAction} className={className ?? styles.formStack}>{children}<button type="submit" className={styles.primaryButton} disabled={pending}>{pending ? 'Saving…' : submitLabel}</button><div className={styles.formFeedback} role="status" aria-live="polite">{state.error && <p className={styles.errorText}>{state.error}</p>}{state.referenceId && <small>Reference: {state.referenceId}</small>}{state.message && <p className={styles.successText}>{state.message}</p>}</div></form>;
}
