'use client';
import { useActionState } from 'react';
import { inviteStaffAction, type AuthActionState } from '@/app/login/actions';
import styles from '@/app/login/page.module.css';
import type { RoleDefinition } from './RoleManager';
export default function InviteStaffForm({roles=[],onAddRole}:{roles?:RoleDefinition[];onAddRole?:()=>void}) {
 const [state,action,pending]=useActionState(inviteStaffAction,{} as AuthActionState);
 const assignable=roles.filter(r=>!['owner','customer'].includes(r.role_key));
 return <form action={action}>
  <div className={styles.formField}><label htmlFor="staff-full-name">Staff full name</label><input id="staff-full-name" name="full_name" type="text" maxLength={120} required /></div>
  <div className={styles.formField}><label htmlFor="staff-email">Staff email</label><input id="staff-email" name="email" type="email" autoComplete="email" maxLength={254} required /></div>
  <div className={styles.formField}><label htmlFor="staff-role">Role</label><select id="staff-role" name="role" defaultValue="sales_consultant" required onChange={e=>{if(e.target.value==='__add_new_role__'){e.target.value='sales_consultant';onAddRole?.();}}}><option value="__add_new_role__">＋ Add new role…</option>{assignable.map(r=><option key={r.role_key} value={r.role_key}>{r.label}</option>)}</select><small>Select an existing role, or choose “Add new role…” to create one and define its permissions.</small></div>
  <button type="submit" className={styles.returnBtn} disabled={pending||assignable.length===0}>{pending?'Sending invitation…':'Invite staff member'}</button>
  <div className={styles.feedback} role="status" aria-live="polite">
   {state.error && <p className={styles.error}>{state.error}</p>}
   {state.error && state.referenceId && <p className={styles.error}>Reference: {state.referenceId}</p>}
   {state.message && <p className={styles.success}>{state.message}</p>}
  </div>
 </form>;
}
