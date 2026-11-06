'use client';

import { useActionState } from 'react';
import { useRouter } from 'next/navigation';
import { createRoleAction, updateRolePermissionsAction, deleteRoleAction } from './role-actions';
import { isBuiltInStaffRole, type PermissionCatalogueItem } from '@/lib/auth/permissions';
import styles from './OwnerDashboard.module.css';

export type RoleDefinition = { role_key: string; label: string; permissions: string[]; is_system: boolean; updated_at: string };
type Props = { roles: RoleDefinition[]; permissionCatalogue: readonly PermissionCatalogueItem[] };

function Checks({ selected = [], catalogue }: { selected?: string[]; catalogue: readonly PermissionCatalogueItem[] }) {
  const selectable = catalogue.filter((item) => !item.ownerOnly);
  // Stored values that match no catalogue entry (legacy navigation ids, removed ids). They authorize nothing;
  // they are shown so the owner can see them and remove them explicitly. Owner-only ids are never listed.
  const known = new Set(catalogue.map((item) => item.id));
  const unrecognised = [...new Set(selected.filter((id) => !known.has(id)))].sort();
  return <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 10, margin: '12px 0' }}>
    {selectable.map((item) => <label key={item.id} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
      <input type="checkbox" name="permissions" value={item.id} defaultChecked={selected.includes(item.id)} />
      <span><strong>{item.label}</strong><small style={{ display: 'block' }}>{item.description}{item.sensitive ? ' · Sensitive' : ''}</small></span>
    </label>)}
    {unrecognised.length > 0 && <fieldset style={{ gridColumn: '1 / -1', border: '1px dashed #bbb', borderRadius: 8, padding: 10 }}>
      <legend>Legacy or unrecognised permissions</legend>
      <p className={styles.mutedNote}>These stored values do not match the current permission list and grant nothing. They are kept unless you untick them.</p>
      <input type="hidden" name="stored_reviewed" value="yes" />
      {unrecognised.map((id) => <label key={id} style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input type="checkbox" name="keep_stored" value={id} defaultChecked /><code>{id}</code></label>)}
    </fieldset>}
    <label style={{ gridColumn: '1 / -1', display: 'flex', gap: 8 }}><input type="checkbox" name="confirm_sensitive" value="yes" />I confirm any sensitive permissions selected in this form.</label>
  </div>;
}
function Feedback({ state }: { state: { error?: string; message?: string; referenceId?: string; code?: string } }) {
  const router = useRouter();
  return <div role="status" aria-live="polite">{state.error && <p className={styles.errorText} role="alert">{state.error}</p>}{state.referenceId && <small>Reference: {state.referenceId}</small>}{state.code === 'conflict' && <button type="button" className={styles.subtleButton} onClick={() => router.refresh()}>Reload latest</button>}{state.message && <p className={styles.successText}>{state.message}</p>}</div>;
}
export default function RoleManager({ roles, permissionCatalogue }: Props) {
  const [state, action, pending] = useActionState(createRoleAction, {});
  return <div style={{ display: 'grid', gap: 20 }}>
    <section><h3>Create custom role</h3><p className={styles.mutedNote}>Choose permissions for this role. Owner-only permissions and built-in owner/customer roles are protected.</p>
      <form action={action}><div className={styles.field}><label htmlFor="role-label">Role name</label><input id="role-label" name="label" maxLength={80} required placeholder="e.g. Warranty Coordinator" /></div>
        <Checks catalogue={permissionCatalogue} /><button className={styles.primaryButton} disabled={pending}>{pending ? 'Creating…' : 'Create role'}</button><Feedback state={state} />
      </form>
    </section>
    <section><h3>Roles and permissions</h3>{roles.map((role) => <RoleRow key={`${role.role_key}:${role.updated_at}`} role={role} permissionCatalogue={permissionCatalogue} />)}</section>
  </div>;
}
function RoleRow({ role, permissionCatalogue }: { role: RoleDefinition; permissionCatalogue: readonly PermissionCatalogueItem[] }) {
  const [state, action, pending] = useActionState(updateRolePermissionsAction, {});
  const [deleteState, deleteAction, deleting] = useActionState(deleteRoleAction, {});
  const protectedRole = ['owner', 'customer'].includes(role.role_key) || (role.is_system && !isBuiltInStaffRole(role.role_key));
  return <article style={{ border: '1px solid #ddd', borderRadius: 10, padding: 14, marginTop: 12 }}>
    <strong>{role.label}</strong><small style={{ marginLeft: 10 }}>{role.is_system ? 'Built-in' : 'Custom'} · {role.role_key}</small>
    {protectedRole ? <p className={styles.mutedNote}>This protected system role is read-only.</p> : <form action={action}>
      <input type="hidden" name="role_key" value={role.role_key} /><input type="hidden" name="expected_updated_at" value={role.updated_at} /><Checks selected={role.permissions} catalogue={permissionCatalogue} />
      <button className={styles.subtleButton} disabled={pending}>{pending ? 'Saving…' : 'Save permissions'}</button><Feedback state={state} />
    </form>}
    {!role.is_system && <form action={deleteAction} style={{ marginTop: 8 }}><input type="hidden" name="role_key" value={role.role_key} /><button className={styles.subtleButton} disabled={deleting}>{deleting ? 'Deleting…' : 'Delete role'}</button><Feedback state={deleteState} /></form>}
  </article>;
}
