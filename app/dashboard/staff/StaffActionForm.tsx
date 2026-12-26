'use client';

import { startTransition, useActionState, useEffect, useRef, type FormEvent, type ReactNode } from 'react';
import { FormFeedback } from '../ActionFeedback';
import type { ActionResultView } from '../actionResult';
import styles from './StaffDashboard.module.css';

interface Props {
  action: (state: ActionResultView, formData: FormData) => Promise<ActionResultView>;
  submitLabel: string;
  children: ReactNode;
  className?: string;
  paymentRequest?: boolean;
  invoiceRequest?: boolean;
  operationRequest?: boolean;
}

/**
 * Accepts any action whose result fits `ActionResultView`: every existing `{ message?, error? }` action
 * still fits, and so does the shared result type (adds `code`, `referenceId`).
 *
 * The form is submitted through `onSubmit` instead of the `action` prop on purpose. React resets every
 * uncontrolled field of a `<form action>` once the action finishes, even when it returned an error, which
 * wiped what the user had typed. Here the fields are cleared only after a successful result, so a
 * validation error or a stock conflict (C-4) leaves the user's input in place to correct or re-apply.
 */
export default function StaffActionForm({ action, submitLabel, children, className, paymentRequest = false, invoiceRequest = false, operationRequest = false }: Props) {
  const [state, formAction, pending] = useActionState(action, {} as ActionResultView);
  const formRef = useRef<HTMLFormElement>(null);
  const requestKey = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (state.message && !state.error) {
      requestKey.current = undefined;
      formRef.current?.reset();
    }
  }, [state]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    if (paymentRequest || invoiceRequest || operationRequest) {
      requestKey.current ??= crypto.randomUUID();
      data.set(operationRequest ? 'operation_key' : invoiceRequest ? 'invoice_request_key' : 'payment_request_key', requestKey.current);
    }
    startTransition(() => {
      formAction(data);
    });
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className={className ?? styles.actionForm}>
      {children}
      <div className={styles.formFooter}>
        <button type="submit" className={styles.primaryButton} disabled={pending}>
          {pending ? 'Saving…' : submitLabel}
        </button>
      </div>
      <div className={styles.formFeedback}>
        <FormFeedback
          state={state}
          pending={pending}
          submitLabel={submitLabel}
          classNames={{ error: styles.errorText, success: styles.successText }}
        />
      </div>
    </form>
  );
}
