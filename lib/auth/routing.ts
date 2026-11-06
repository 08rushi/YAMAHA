export type DashboardRole = 'owner' | 'customer' | (string & {});

export function dashboardPathForRole(role: DashboardRole): string {
  if (role === 'owner') return '/dashboard/owner';
  if (role === 'customer') return '/dashboard/user';
  return '/dashboard/staff';
}

export function isStaffDashboardRole(role: DashboardRole): boolean {
  return role !== 'owner' && role !== 'customer';
}
