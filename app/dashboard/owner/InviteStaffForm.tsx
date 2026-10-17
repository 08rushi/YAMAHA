'use client';

import { useActionState } from 'react';
import { inviteStaffAction, type AuthActionState } from '@/app/login/actions';
import styles from '@/app/login/page.module.css';

export default function InviteStaffForm() {
  const [state, action, pending] = useActionState(inviteStaffAction, {} as AuthActionState);
  return <form action={action}>
    <div className={styles.formField}><label htmlFor="staff-full-name">Staff full name</label><input id="staff-full-name" name="full_name" type="text" maxLength={120} required /></div>
    <div className={styles.formField}><label htmlFor="staff-email">Staff email</label><input id="staff-email" name="email" type="email" autoComplete="email" maxLength={254} required /></div>
    <div className={styles.formField}><label htmlFor="staff-role">Role</label><select id="staff-role" name="role" defaultValue="sales_consultant" required><option value="sales_consultant">Sales Consultant</option><option value="service_advisor">Service Advisor</option></select></div>
    <button type="submit" className={styles.returnBtn} disabled={pending}>{pending ? 'Sending invitation…' : 'Invite staff member'}</button>
    <div className={styles.feedback} role="status" aria-live="polite">{state.error && <p className={styles.error}>{state.error}</p>}{state.message && <p className={styles.success}>{state.message}</p>}</div>
  </form>;
}
