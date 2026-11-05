'use server';

import { revalidatePath } from 'next/cache';
import { requireOwnerAdminClient } from '@/lib/owner/admin';

export interface RoleActionState {
  error?: string;
  message?: string;
}

const ALLOWED_PERMISSIONS = new Set([
  'overview', 'sales', 'inventory', 'service', 'finance',
  'accounting', 'staff', 'reports', 'settings',
]);
const PROTECTED_ROLES = new Set(['owner', 'customer']);
const ROLE_KEY_PATTERN = /^[a-z][a-z0-9_]{1,63}$/;

function value(formData: FormData, key: string, maxLength = 200): string {
  return String(formData.get(key) ?? '').trim().slice(0, maxLength);
}

function readPermissions(formData: FormData): string[] | null {
  const submitted = formData.getAll('permissions');
  if (submitted.some((item) => typeof item !== 'string' || !ALLOWED_PERMISSIONS.has(item))) {
    return null;
  }
  return [...new Set(submitted as string[])];
}

function roleKeyFromLabel(label: string): string {
  let key = label
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
  if (key && !/^[a-z]/.test(key)) key = `role_${key}`.slice(0, 64);
  return key;
}

async function writeAudit(
  admin: any,
  actorId: string,
  action: string,
  roleKey: string,
  details: Record<string, unknown> = {},
): Promise<void> {
  try {
    await admin.from('owner_audit_events').insert({
      actor_id: actorId,
      action,
      entity_type: 'app_role',
      entity_id: roleKey,
      details,
    });
  } catch {
    // The role mutation result should not be misreported if audit storage is unavailable.
  }
}

export async function createRoleAction(
  _previous: RoleActionState,
  formData: FormData,
): Promise<RoleActionState> {
  const label = value(formData, 'label', 80);
  const permissions = readPermissions(formData);
  if (label.length < 2 || !permissions) {
    return { error: 'Enter a role name and choose only valid permissions.' };
  }

  const roleKey = roleKeyFromLabel(label);
  if (!ROLE_KEY_PATTERN.test(roleKey) || PROTECTED_ROLES.has(roleKey)) {
    return { error: 'Choose a role name that produces a valid, non-reserved role key.' };
  }

  try {
    const { admin, profile } = await requireOwnerAdminClient();
    const { error } = await admin.from('app_roles').insert({
      role_key: roleKey,
      label,
      permissions,
      is_system: false,
    });
    if (error) {
      if (error.code === '23505') return { error: 'A role with that name already exists.' };
      return { error: 'The role could not be created. Verify the role catalogue migration and database configuration.' };
    }

    await writeAudit(admin, profile.id, 'role.created', roleKey, { permissions });
    revalidatePath('/dashboard/owner');
    return { message: 'Custom role created.' };
  } catch {
    return { error: 'Owner authorization or role storage is unavailable.' };
  }
}

export async function updateRolePermissionsAction(
  _previous: RoleActionState,
  formData: FormData,
): Promise<RoleActionState> {
  const roleKey = value(formData, 'role_key', 64);
  const permissions = readPermissions(formData);
  if (!ROLE_KEY_PATTERN.test(roleKey) || !permissions) {
    return { error: 'Choose a valid role and valid permissions.' };
  }
  if (PROTECTED_ROLES.has(roleKey)) {
    return { error: 'Owner and customer role permissions are protected.' };
  }

  try {
    const { admin, profile } = await requireOwnerAdminClient();
    const { data, error } = await admin
      .from('app_roles')
      .update({ permissions, updated_at: new Date().toISOString() })
      .eq('role_key', roleKey)
      .select('role_key')
      .maybeSingle();
    if (error || !data) return { error: 'The role could not be updated. Confirm that it exists.' };

    await writeAudit(admin, profile.id, 'role.permissions_updated', roleKey, { permissions });
    revalidatePath('/dashboard/owner');
    return { message: 'Role permissions saved.' };
  } catch {
    return { error: 'Owner authorization or role storage is unavailable.' };
  }
}

export async function deleteRoleAction(
  _previous: RoleActionState,
  formData: FormData,
): Promise<RoleActionState> {
  const roleKey = value(formData, 'role_key', 64);
  if (!ROLE_KEY_PATTERN.test(roleKey) || PROTECTED_ROLES.has(roleKey)) {
    return { error: 'This role cannot be deleted.' };
  }

  try {
    const { admin, profile } = await requireOwnerAdminClient();
    const { data: role, error: roleError } = await admin
      .from('app_roles')
      .select('role_key,is_system')
      .eq('role_key', roleKey)
      .maybeSingle();
    if (roleError || !role || role.is_system) {
      return { error: 'Only existing custom roles can be deleted.' };
    }

    const { count, error: usageError } = await admin
      .from('user_profiles')
      .select('id', { count: 'exact', head: true })
      .eq('role', roleKey);
    if (usageError) return { error: 'Could not verify whether staff members use this role. Try again.' };
    if ((count ?? 0) > 0) {
      return { error: 'Reassign staff using this role before deleting it.' };
    }

    const { data, error } = await admin
      .from('app_roles')
      .delete()
      .eq('role_key', roleKey)
      .eq('is_system', false)
      .select('role_key')
      .maybeSingle();
    if (error || !data) return { error: 'The custom role could not be deleted. Refresh and try again.' };

    await writeAudit(admin, profile.id, 'role.deleted', roleKey);
    revalidatePath('/dashboard/owner');
    return { message: 'Custom role deleted.' };
  } catch {
    return { error: 'Owner authorization or role storage is unavailable.' };
  }
}
