'use server';

import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth/authorization';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { ActionResult } from '@/lib/actions/action-result';

function field(form: FormData, name: string) {
  return String(form.get(name) ?? '').trim();
}

function validSelection(id: string, revision: number) {
  return /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(id) &&
    Number.isSafeInteger(revision) && revision > 0;
}

function saved(message: string) {
  revalidatePath('/dashboard/user');
  revalidatePath('/dashboard/staff');
  return { message };
}

const conflict = { error: 'This vehicle is no longer available or has changed. Refresh and try again.' };
const failed = { error: 'Could not confirm the change. Refresh the Garage before trying again.' };

export async function saveVehicleAction(_: ActionResult, form: FormData): Promise<ActionResult> {
  await requireRole(['customer']);
  const operation = field(form, 'operation');
  const id = field(form, 'vehicle_id');
  const revision = Number(field(form, 'revision'));
  const model = field(form, 'model');
  const nickname = field(form, 'nickname');
  if (!['add', 'edit', 'archive'].includes(operation)) return { error: 'Choose a Garage action.' };
  if (operation !== 'add' && !validSelection(id, revision)) return conflict;
  if (operation === 'archive') {
    if (field(form, 'archive_checked') !== 'yes') return { error: 'Confirm that you want to archive this vehicle.' };
  } else if (!model || model.length > 100 || !nickname || nickname.length > 48) {
    return { error: 'Enter a model (up to 100 characters) and nickname (up to 48 characters).' };
  }
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client.rpc('save_garage_vehicle', {
      p_operation: operation, p_vehicle_id: operation === 'add' ? null : id,
      p_revision: operation === 'add' ? null : revision,
      p_model: model, p_nickname: nickname,
    });
    if (error?.code === 'P0810') return conflict;
    if (error || !data) return failed;
  } catch { return failed; }
  return saved(operation === 'archive' ? 'Vehicle archived. Previous visits remain in your history.'
    : operation === 'add' ? 'Vehicle added for staff review.' : 'Vehicle updated.');
}

export async function reviewVehicleAction(_: ActionResult, form: FormData): Promise<ActionResult> {
  await requireRole(['service_advisor']);
  const operation = field(form, 'operation');
  const id = field(form, 'vehicle_id');
  const revision = Number(field(form, 'revision'));
  const transfer = operation === 'transfer';
  const source = field(form, 'source_id');
  const sourceRevision = Number(field(form, 'source_revision'));
  if (!['approve', 'reject', 'transfer'].includes(operation) || !validSelection(id, revision)) return conflict;
  if (transfer && (field(form, 'transfer_checked') !== 'yes' || !validSelection(source, sourceRevision) || source === id)) {
    return { error: 'Select the existing vehicle and confirm the transfer.' };
  }
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client.rpc('review_garage_vehicle', {
      p_operation: operation, p_vehicle_id: id, p_revision: revision,
      p_duplicate_checked: field(form, 'duplicate_checked') === 'yes',
      p_source_id: transfer ? source : null, p_source_revision: transfer ? sourceRevision : null,
    });
    if (error?.code === 'P0810') return conflict;
    if (error?.code === 'P0811') return { error: 'Refresh and review the possible duplicate before approving.' };
    if (error || data !== id) return failed;
  } catch { return failed; }
  return saved(transfer ? 'Transfer completed.' : operation === 'approve' ? 'Vehicle approved.' : 'Request archived.');
}
