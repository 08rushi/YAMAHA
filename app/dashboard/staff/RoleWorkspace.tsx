import 'server-only';

import { signOutAction } from '@/app/login/actions';
import type { PermissionCatalogueItem } from '@/lib/auth/permissions';
import styles from './StaffDashboard.module.css';

type RoleWorkspaceProps = {
  displayName: string;
  email: string;
  roleLabel: string;
  permissions: readonly string[];
  permissionCatalogue: readonly PermissionCatalogueItem[];
};

export default function RoleWorkspace({
  displayName,
  email,
  roleLabel,
  permissions,
  permissionCatalogue,
}: RoleWorkspaceProps) {
  const labels = new Map(permissionCatalogue.map((item) => [item.id, item]));
  return (
    <main className={styles.page}>
      <header className={styles.topbar}>
        <a href="/">YAMAHA SHOWROOM PORTAL</a>
        <div>
          <strong>{displayName || email}</strong>
          <span> · {roleLabel}</span>
          <form action={signOutAction}><button type="submit">Sign out</button></form>
        </div>
      </header>
      <section className={styles.heading}>
        <p>ROLE WORKSPACE</p>
        <h1>{roleLabel}</h1>
        <p>Your access is determined by the permissions assigned by the showroom owner.</p>
      </section>
      <section className={styles.panel}>
        <h2>Assigned permissions</h2>
        {permissions.length ? (
          <ul>
            {permissions.map((id) => {
              const item = labels.get(id);
              if (!item) return null;
              return <li key={id}><strong>{item.label}</strong><span>{item.description}</span>{item.sensitive && <small> Sensitive</small>}</li>;
            })}
          </ul>
        ) : (
          <p>No recognized permissions are assigned to this role. Ask the showroom owner to review its access.</p>
        )}
        <p className={styles.helper}>
          Custom-role operational screens are not enabled yet. Permissions are resolved server-side, but no business
          operations are granted until their corresponding server actions enforce these permissions.
        </p>
      </section>
    </main>
  );
}
