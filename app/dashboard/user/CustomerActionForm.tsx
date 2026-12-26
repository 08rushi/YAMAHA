'use client';

import { startTransition, useActionState, useEffect, useRef, type FormEvent, type ReactNode } from 'react';
import { FormFeedback } from '../ActionFeedback';
import type { ActionResultView } from '../actionResult';
import styles from './UserDashboard.module.css';

interface Props {
  action: (state: ActionResultView, formData: FormData) => Promise<ActionResultView>;
  submitLabel: string;
  children: ReactNode;
  className?: string;
  bookingRequest?: boolean;
  onReset?: () => void;
}

/**
 * Accepts the same action shapes as StaffActionForm. Submitted through `onSubmit` so that a
 * failed request keeps what the customer typed; fields are cleared only after a successful result.
 */
export default function CustomerActionForm({ action, submitLabel, children, className, onReset, bookingRequest = false }: Props) {
  const [state, formAction, pending] = useActionState(action, {} as ActionResultView);
  const formRef = useRef<HTMLFormElement>(null);
  const bookingInFlight = useRef(false);
  const bookingKey = useRef<string | undefined>(undefined);

  useEffect(() => {
    bookingInFlight.current = false;
    if (state.message && !state.error) {
      bookingKey.current = undefined;
      formRef.current?.reset();
    }
  }, [state]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Two submit events can arrive before React renders the disabled button.
    if (pending || bookingInFlight.current) return;
    const data = new FormData(event.currentTarget);
    if (bookingRequest) {
      bookingKey.current ??= crypto.randomUUID();
      data.set('booking_request_key', bookingKey.current);
      bookingInFlight.current = true;
    }
    startTransition(() => {
      formAction(data);
    });
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} onReset={onReset} className={className}>
      {children}
      <button type="submit" className={styles.primaryButton} disabled={pending}>
        {pending ? 'Saving…' : submitLabel}
      </button>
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
