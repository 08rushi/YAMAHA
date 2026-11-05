import { redirect } from 'next/navigation';
import { createSupabaseServerClient, isSupabaseConfigured } from '@/lib/supabase/server';
import {
  ALL_PERMISSION_IDS,
  hasPermission,
  normalizeCustomRolePermissions,
  normalizePermissions,
} from '@/lib/auth/permissions';

export type AccountRole = 'owner' | 'sales_consultant' | 'service_advisor' | 'store_inventory_manager' | 'mechanic' | 'finance_manager' | 'accounting_manager' | 'customer' | (string & {});

const BUILT_IN_ROLES = new Set<AccountRole>([
  'owner', 'sales_consultant', 'service_advisor', 'store_inventory_manager',
  'mechanic', 'finance_manager', 'accounting_manager', 'customer',
]);
const STAFF_ROLES = new Set<AccountRole>([
  'sales_consultant', 'service_advisor', 'store_inventory_manager',
  'mechanic', 'finance_manager', 'accounting_manager',
]);

export interface AuthenticatedProfile {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  role: AccountRole;
  is_active: boolean;
  isCustomRole: boolean;
  roleLabel: string | null;
  permissions: readonly string[];
}

export function dashboardPathForRole(role: AccountRole): string {
  if (role === 'owner') return '/dashboard/owner';
  if (role === 'customer') return '/dashboard/user';
  return '/dashboard/staff';
}

export async function getAuthenticatedProfile(): Promise<AuthenticatedProfile | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) return null;

  const { data: profile, error } = await supabase
    .from('user_profiles')
    .select('id,email,full_name,phone,role,is_active')
    .eq('id', user.id)
    .maybeSingle();
  if (error || !profile || !profile.is_active) return null;

  const role = profile.role as AccountRole;
  if (BUILT_IN_ROLES.has(role)) {
    return {
      ...profile,
      email: profile.email ?? user.email ?? '',
      role,
      isCustomRole: false,
      roleLabel: null,
      // Owner receives the complete current catalogue; built-in staff retain explicit legacy guards.
      permissions: role === 'owner' ? ALL_PERMISSION_IDS : [],
    };
  }

  const { data: roleDefinition, error: roleError } = await supabase
    .from('app_roles')
    .select('role_key,label,permissions,is_system')
    .eq('role_key', role)
    .maybeSingle();
  if (roleError || !roleDefinition || roleDefinition.is_system) return null;

  return {
    ...profile,
    email: profile.email ?? user.email ?? '',
    role,
    isCustomRole: true,
    roleLabel: roleDefinition.label,
    permissions: normalizeCustomRolePermissions(roleDefinition.permissions),
  };
}

export async function requireStaffDashboardProfile(): Promise<AuthenticatedProfile> {
  const profile = await getAuthenticatedProfile();
  if (!profile) redirect('/login?reason=sign-in');
  if (profile.isCustomRole) return profile;
  if (!STAFF_ROLES.has(profile.role)) redirect(dashboardPathForRole(profile.role));
  return profile;
}

export async function requireRole(allowedRoles: AccountRole[]): Promise<AuthenticatedProfile> {
  const profile = await getAuthenticatedProfile();
  if (!profile) redirect('/login?reason=sign-in');
  if (!allowedRoles.includes(profile.role)) redirect(dashboardPathForRole(profile.role));
  return profile;
}

export function profileHasPermission(profile: AuthenticatedProfile, permission: string): boolean {
  if (profile.role === 'owner') return true;
  if (profile.role === 'customer') return false;
  return hasPermission(profile.permissions, permission);
}
