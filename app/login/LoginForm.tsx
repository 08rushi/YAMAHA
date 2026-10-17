'use client';

import { useActionState, useState } from 'react';
import styles from './page.module.css';
import { signInAction, signUpCustomerAction, requestPasswordResetAction, startDemoSessionAction, type AuthActionState } from './actions';

const initialState: AuthActionState = {};

export default function LoginForm({ initialPortal = 'staff', initialDemoEmail, initialDemoName }: { initialPortal?: 'staff' | 'customer'; initialDemoEmail?: string; initialDemoName?: string }) {
  const [portal, setPortal] = useState<'staff' | 'customer'>(initialPortal);
  const [mode, setMode] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [signInState, signInFormAction, signInPending] = useActionState(signInAction, initialState);
  const [signUpState, signUpFormAction, signUpPending] = useActionState(signUpCustomerAction, initialState);
  const [resetState, resetFormAction, resetPending] = useActionState(requestPasswordResetAction, initialState);
  const state = mode === 'signup' ? signUpState : mode === 'reset' ? resetState : signInState;
  const pending = mode === 'signup' ? signUpPending : mode === 'reset' ? resetPending : signInPending;

  return (
    <div>
      <div className={styles.tabs} role="group" aria-label="Choose portal">
        <button type="button" className={portal === 'staff' ? styles.activeTab : styles.tab} aria-pressed={portal === 'staff'} onClick={() => { setPortal('staff'); setMode('signin'); }}>Owner / Staff</button>
        <button type="button" className={portal === 'customer' ? styles.activeTab : styles.tab} aria-pressed={portal === 'customer'} onClick={() => { setPortal('customer'); setMode('signin'); }}>Customer</button>
      </div>
      <h2 className={styles.formTitle}>{mode === 'signup' ? 'Create customer account' : mode === 'reset' ? 'Reset password' : portal === 'staff' ? 'Owner & staff sign-in' : 'Customer sign-in'}</h2>
      {portal === 'staff' && mode !== 'reset' && <p className={styles.formHint}>Owner and staff accounts are invitation-only. Public registration never creates staff privileges.</p>}
      {portal === 'customer' && mode === 'signup' && <p className={styles.formHint}>Customer accounts can view only records associated with their own account.</p>}
      <form action={mode === 'signup' ? signUpFormAction : mode === 'reset' ? resetFormAction : signInFormAction}>
        {mode === 'signup' && <div className={styles.formField}><label htmlFor="full_name">Full name</label><input id="full_name" name="full_name" type="text" autoComplete="name" required maxLength={120} /></div>}
        <div className={styles.formField}>
          <label htmlFor={`auth-email-${portal}-${mode}`}>Email address</label>
          <input id={`auth-email-${portal}-${mode}`} name="email" type="email" autoComplete="email" required maxLength={254} />
        </div>
        {mode !== 'reset' && <div className={styles.formField}>
          <label htmlFor={`auth-password-${mode}`}>Password</label>
          <input id={`auth-password-${mode}`} name="password" type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} required minLength={mode === 'signup' ? 10 : 1} />
          {mode === 'signup' && <small>Use at least 10 characters.</small>}
        </div>}
        <button type="submit" className={styles.returnBtn} disabled={pending}>{pending ? 'Please wait…' : mode === 'signup' ? 'Create customer account' : mode === 'reset' ? 'Send recovery email' : 'Sign in securely'}</button>
      </form>
      <div className={styles.feedback} role="status" aria-live="polite">
        {state.error && <p className={styles.error}>{state.error}</p>}
        {state.message && <p className={styles.success}>{state.message}</p>}
      </div>
      <div className={styles.formLinks}>
        {mode === 'signin' && portal === 'customer' && <button type="button" className={styles.textButton} onClick={() => setMode('signup')}>Create customer account</button>}
        {mode === 'signin' && <button type="button" className={styles.textButton} onClick={() => setMode('reset')}>Forgot password?</button>}
        {mode !== 'signin' && <button type="button" className={styles.textButton} onClick={() => setMode('signin')}>Back to sign-in</button>}
      </div>
      {process.env.NODE_ENV !== 'production' && <section className={styles.demoAccess}>
        <p className={styles.demoEyebrow}>LOCAL UI TESTING</p>
        <h3>Continue without Supabase Auth</h3>
        <p>Use a temporary demo session to test role-specific screens and customer request handling. Nothing is sent to Supabase.</p>
        <form action={startDemoSessionAction} className={styles.demoForm}>
          <label>Test as<select name="demo_role" defaultValue={portal === 'customer' ? 'customer' : 'owner'}><option value="customer">Customer</option><option value="owner">Showroom Owner</option><option value="sales_consultant">Sales Consultant</option><option value="service_advisor">Service Advisor</option></select></label>
          <label>Display name<input name="demo_name" defaultValue={initialDemoName || (portal === 'customer' ? 'Demo Customer' : 'Demo Owner')} maxLength={120} /></label>
          <label>Email<input name="demo_email" type="email" defaultValue={initialDemoEmail || (portal === 'customer' ? 'customer@example.test' : 'owner@example.test')} required maxLength={254} /></label>
          <button type="submit" className={styles.returnBtn}>Open demo dashboard</button>
        </form>
      </section>}
    </div>
  );
}
