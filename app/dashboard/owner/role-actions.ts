'use server';

import { revalidatePath } from 'next/cache';
import { requireOwnerAdminClient } from '@/lib/owner/admin';
import { isPermissionId, PERMISSION_CATALOGUE, canEditRolePermissions, mergeRolePermissions } from '@/lib/auth/permissions';
import { isBuiltInStaffRole } from '@/lib/auth/authorization';
import { createReferenceId, unexpectedActionResult, type ActionResult } from '@/lib/actions/action-result';

export interface RoleActionState extends ActionResult {}
const PROTECTED_ROLES = new Set(['owner', 'customer']);
const ROLE_KEY_PATTERN = /^[a-z][a-z0-9_]{1,63}$/;
const OWNER_ONLY_IDS = new Set(PERMISSION_CATALOGUE.filter((item) => item.ownerOnly).map((item) => item.id));

function value(formData: FormData, key: string, maxLength = 200): string {
  return String(formData.get(key) ?? '').trim().slice(0, maxLength);
}

function readSubmittedPermissions(formData: FormData): string[] | null {
  const submitted = formData.getAll('permissions');
  if (submitted.some((item) => typeof item !== 'string' || !isPermissionId(item) || OWNER_ONLY_IDS.has(item))) return null;
  return [...new Set(submitted as string[])].sort();
}

function sensitiveGrantNeedsConfirmation(permissions: readonly string[], formData: FormData): boolean {
  const sensitiveIds = new Set(PERMISSION_CATALOGUE.filter((item) => item.sensitive).map((item) => item.id));
  return permissions.some((id) => sensitiveIds.has(id)) && formData.get('confirm_sensitive') !== 'yes';
}

function roleKeyFromLabel(label: string): string {
  let key = label.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 64);
  if (key && !/^[a-z]/.test(key)) key = `role_${key}`.slice(0, 64);
  return key;
}

async function writeAudit(admin: any, actorId: string, action: string, roleKey: string, details: Record<string, unknown> = {}): Promise<void> {
  try {
    const { error } = await admin.from('owner_audit_events').insert({
      actor_id: actorId, action, entity_type: 'app_role', entity_id: roleKey, details,
    });
    if (error) console.error('AUDIT_WRITE_FAILED', {
      referenceId: createReferenceId('AUD'), action, entityType: 'app_role', actorId,
      dbCode: typeof error.code === 'string' ? error.code : 'UNKNOWN',
    });
  } catch (error) {
    console.error('AUDIT_WRITE_FAILED', {
      referenceId: createReferenceId('AUD'), action, entityType: 'app_role', actorId,
      dbCode: error && typeof error === 'object' && 'code' in error ? String(error.code) : 'UNKNOWN',
    });
  }
}

export async function createRoleAction(_previous: RoleActionState, formData: FormData): Promise<RoleActionState> {
  const label = value(formData, 'label', 80);
  const permissions = readSubmittedPermissions(formData);
  if (label.length < 2 || !permissions) return { error: 'Enter a role name and choose only valid, grantable permissions.' };
  if (sensitiveGrantNeedsConfirmation(permissions, formData)) return { error: 'Confirm the sensitive permissions before creating this role.' };
  const roleKey = roleKeyFromLabel(label);
  if (!ROLE_KEY_PATTERN.test(roleKey) || PROTECTED_ROLES.has(roleKey) || isBuiltInStaffRole(roleKey)) {
    return { error: 'Choose a role name that produces a valid, non-reserved role key.' };
  }

  try {
    const { admin, profile } = await requireOwnerAdminClient();
    const { error } = await admin.from('app_roles').insert({ role_key: roleKey, label, permissions, is_system: false });
    if (error) {
      if (error.code === '23505') return { error: 'A role with that name already exists.' };
      return unexpectedActionResult({ action: 'role.create', error });
    }
    await writeAudit(admin, profile.id, 'role.created', roleKey, { permissions });
    revalidatePath('/dashboard/owner');
    return { message: 'Custom role created.' };
  } catch (error) {
    return unexpectedActionResult({ action: 'role.create', error });
  }
}

export async function updateRolePermissionsAction(_previous: RoleActionState, formData: FormData): Promise<RoleActionState> {
  const roleKey = value(formData, 'role_key', 64);
  const submitted = readSubmittedPermissions(formData);
  if (!ROLE_KEY_PATTERN.test(roleKey) || !submitted) return { error: 'Choose a valid role and valid permissions.' };
  if (PROTECTED_ROLES.has(roleKey)) return { error: 'Owner and customer role permissions are protected.' };
  if (sensitiveGrantNeedsConfirmation(submitted, formData)) return { error: 'Confirm the sensitive permissions before saving this role.' };

  try {
    const { admin, profile } = await requireOwnerAdminClient();
    const { data: existing, error: readError } = await admin.from('app_roles')
      .select('role_key,permissions,is_system').eq('role_key', roleKey).maybeSingle();
    if (readError) return unexpectedActionResult({ action: 'role.permissions.read', error: readError });
    if (!existing || !canEditRolePermissions(roleKey, existing.is_system)) {
      return { error: 'Only existing custom roles and editable built-in staff roles can be updated.' };
    }

    const permissions = mergeRolePermissions(existing.permissions, submitted);
    const { data, error } = await admin.from('app_roles')
      .update({ permissions, updated_at: new Date().toISOString() })
      .eq('role_key', roleKey)
      .eq('is_system', existing.is_system)
      .select('role_key').maybeSingle();
    if (error) return unexpectedActionResult({ action: 'role.permissions.update', error });
    if (!data) return { error: 'The role changed while you were editing it. Refresh and try again.', code: 'conflict' };
    await writeAudit(admin, profile.id, 'role.permissions_updated', roleKey, { permissions });
    revalidatePath('/dashboard/owner');
    return { message: 'Role permissions saved.' };
  } catch (error) {
    return unexpectedActionResult({ action: 'role.permissions.update', error });
  }
}

export async function deleteRoleAction(_previous: RoleActionState, formData: FormData): Promise<RoleActionState> {
  const roleKey = value(formData, 'role_key', 64);
  if (!ROLE_KEY_PATTERN.test(roleKey) || PROTECTED_ROLES.has(roleKey) || isBuiltInStaffRole(roleKey)) {
    return { error: 'This role cannot be deleted.' };
  }
  try {
    const { admin, profile } = await requireOwnerAdminClient();
    const { data: role, error: roleError } = await admin.from('app_roles')
      .select('role_key,is_system').eq('role_key', roleKey).maybeSingle();
    if (roleError) return unexpectedActionResult({ action: 'role.delete.read', error: roleError });
    if (!role || role.is_system) return { error: 'Only existing custom roles can be deleted.' };
    const { count, error: usageError } = await admin.from('user_profiles')
      .select('id', { count: 'exact', head: true }).eq('role', roleKey);
    if (usageError) return unexpectedActionResult({ action: 'role.delete.usage_check', error: usageError });
    if ((count ?? 0) > 0) return { error: 'Reassign staff using this role before deleting it.' };
    const { data, error } = await admin.from('app_roles').delete()
      .eq('role_key', roleKey).eq('is_system', false).select('role_key').maybeSingle();
    if (error) return unexpectedActionResult({ action: 'role.delete', error });
    if (!data) return { error: 'The custom role changed while you were deleting it. Refresh and try again.', code: 'conflict' };
    await writeAudit(admin, profile.id, 'role.deleted', roleKey);
    revalidatePath('/dashboard/owner');
    return { message: 'Custom role deleted.' };
  } catch (error) {
    return unexpectedActionResult({ action: 'role.delete', error });
  }
}
