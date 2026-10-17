'use client';

import { useActionState } from 'react';
import { updatePasswordAction, type AuthActionState } from '../actions';
import styles from '../page.module.css';

export default function PasswordResetForm() {
  const [state, action, pending] = useActionState(updatePasswordAction, {} as AuthActionState);
  return <form action={action}><div className={styles.formField}><label htmlFor="new-password">New password</label><input id="new-password" name="password" type="password" autoComplete="new-password" minLength={10} required /></div><button className={styles.returnBtn} type="submit" disabled={pending}>{pending ? 'Updating…' : 'Update password'}</button><div role="status" aria-live="polite" className={styles.feedback}>{state.error && <p className={styles.error}>{state.error}</p>}</div></form>;
}
