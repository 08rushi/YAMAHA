import { redirect } from 'next/navigation';
import { createSupabaseServerClient, isSupabaseConfigured } from '@/lib/supabase/server';
import {
  ALL_PERMISSION_IDS, isPermissionId, BUILT_IN_STAFF_ROLES, isBuiltInStaffRole, resolveRolePermissions, roleHasPermission,
} from '@/lib/auth/permissions';
import { dashboardPathForRole, forbiddenRedirectPath, isStaffDashboardRole, signInPathForRoles } from '@/lib/auth/routing';
import { ForbiddenError } from '@/lib/actions/action-result';
export { dashboardPathForRole } from '@/lib/auth/routing';
export { isBuiltInStaffRole } from '@/lib/auth/permissions';

export type AccountRole = 'owner' | 'sales_consultant' | 'service_advisor' | 'store_inventory_manager' | 'mechanic' | 'finance_manager' | 'accounting_manager' | 'customer' | (string & {});
const BUILT_IN_ROLES = new Set<AccountRole>(['owner', ...BUILT_IN_STAFF_ROLES, 'customer']);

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

export async function getAuthenticatedProfile(): Promise<AuthenticatedProfile | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) return null;

  const { data: profile, error } = await supabase.from('user_profiles')
    .select('id,email,full_name,phone,role,is_active').eq('id', user.id).maybeSingle();
  if (error || !profile || !profile.is_active) return null;

  const role = profile.role as AccountRole;
  if (role === 'owner') return {
    ...profile, email: profile.email ?? user.email ?? '', role,
    isCustomRole: false, roleLabel: null, permissions: ALL_PERMISSION_IDS,
  };
  if (role === 'customer') return {
    ...profile, email: profile.email ?? user.email ?? '', role,
    isCustomRole: false, roleLabel: null, permissions: [],
  };

  const { data: definition, error: roleError } = await supabase.from('app_roles')
    .select('role_key,label,permissions,is_system').eq('role_key', role).maybeSingle();
  if (roleError || !definition) return null;

  const builtInStaff = isBuiltInStaffRole(role);
  if (builtInStaff !== definition.is_system || (BUILT_IN_ROLES.has(role) && !builtInStaff)) return null;

  return {
    ...profile,
    email: profile.email ?? user.email ?? '',
    role,
    isCustomRole: !builtInStaff,
    roleLabel: definition.label,
    permissions: resolveRolePermissions(role, definition.permissions),
  };
}

export async function requireStaffDashboardProfile(): Promise<AuthenticatedProfile> {
  const profile = await getAuthenticatedProfile();
  if (!profile) redirect('/login?reason=sign-in');
  if (!isStaffDashboardRole(profile.role)) redirect(dashboardPathForRole(profile.role));
  return profile;
}

export async function requireRole(allowedRoles: AccountRole[]): Promise<AuthenticatedProfile> {
  const profile = await getAuthenticatedProfile();
  if (!profile) redirect(signInPathForRoles(allowedRoles));
  if (!allowedRoles.includes(profile.role)) redirect(dashboardPathForRole(profile.role));
  return profile;
}

/**
 * Server-side authorization for permission-gated SERVER ACTIONS; UI visibility is never the security boundary.
 * Throws ForbiddenError for a missing session and for a missing permission. It never redirects: `redirect()`
 * works by throwing, and an action's catch-all would swallow it. Action wrappers map ForbiddenError to a
 * plain `forbidden` result through `failureResult`.
 */
export async function requirePermission(permission: string): Promise<AuthenticatedProfile> {
  if (!isPermissionId(permission)) throw new Error('Unknown permission identifier.');
  const profile = await getAuthenticatedProfile();
  if (!profile || !profileHasPermission(profile, permission)) throw new ForbiddenError();
  return profile;
}

/**
 * Server-side authorization for permission-gated PAGES. No session goes to sign-in; a signed-in user without the
 * permission goes to their own dashboard with `?notice=forbidden`, never back to the same URL (contract C-12).
 * Call it only from pages that are NOT the dashboard root itself, or the redirect would loop.
 */
export async function requirePagePermission(permission: string): Promise<AuthenticatedProfile> {
  if (!isPermissionId(permission)) throw new Error('Unknown permission identifier.');
  const profile = await getAuthenticatedProfile();
  if (!profile) redirect('/login?reason=sign-in');
  if (!profileHasPermission(profile, permission)) redirect(forbiddenRedirectPath(profile.role));
  return profile;
}

export function profileHasPermission(profile: AuthenticatedProfile, permission: string): boolean {
  return roleHasPermission(profile.role, profile.permissions, permission);
}
