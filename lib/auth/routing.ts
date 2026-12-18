export type DashboardRole = 'owner' | 'customer' | (string & {});

export function signInPathForRoles(allowedRoles: readonly DashboardRole[]): string {
  return allowedRoles.length === 1 && allowedRoles[0] === 'customer'
    ? '/login?reason=sign-in&portal=customer'
    : '/login?reason=sign-in';
}

export function dashboardPathForRole(role: DashboardRole): string {
  if (role === 'owner') return '/dashboard/owner';
  if (role === 'customer') return '/dashboard/user';
  return '/dashboard/staff';
}

/** Where a signed-in user without a required permission is sent: their own dashboard, with a notice. */
export function forbiddenRedirectPath(role: DashboardRole): string {
  return `${dashboardPathForRole(role)}?notice=forbidden`;
}

export function isStaffDashboardRole(role: DashboardRole): boolean {
  return role !== 'owner' && role !== 'customer';
}
