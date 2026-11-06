import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { getAuthenticatedProfile, requirePermission } from '@/lib/auth/authorization';
import { ConfigurationError, ForbiddenError } from '@/lib/actions/action-result';

export type StaffRole =
  | 'sales_consultant'
  | 'service_advisor'
  | 'store_inventory_manager'
  | 'mechanic'
  | 'finance_manager'
  | 'accounting_manager';

export async function requireStaffAdminClient(allowedRoles: StaffRole[]) {
  const profile = await getAuthenticatedProfile();
  if (!profile || !profile.is_active || !allowedRoles.includes(profile.role as StaffRole)) {
    throw new ForbiddenError('Staff authorization required for this operation.');
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !secret) {
    throw new ConfigurationError('Staff data services are not configured. Add SUPABASE_SERVICE_ROLE_KEY to the server environment.');
  }
  const admin = createClient(url, secret, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
  return { admin, profile };
}

/**
 * Permission-based server client for new delegated features.
 * Example: requireStaffPermissionAdminClient('manage_dealers') allows the owner or a staff role
 * whose owner-assigned app_roles.permissions contains that exact permission.
 * Keep legacy role-specific actions on requireStaffAdminClient until each is deliberately migrated.
 */
export async function requireStaffPermissionAdminClient(permission: string) {
  const profile = await requirePermission(permission);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !secret) throw new ConfigurationError('Staff data services are not configured.');
  const admin = createClient(url, secret, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
  return { admin, profile };
}

export function staffAdminConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}
