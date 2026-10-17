'use server';

import { revalidatePath } from 'next/cache';
import { requireStaffAdminClient } from '@/lib/staff/admin';

export interface StaffActionState {
  error?: string;
  message?: string;
}

function val(d: FormData, k: string, n = 500): string {
  return String(d.get(k) ?? '').trim().slice(0, n);
}

function err(e: unknown): StaffActionState {
  return { error: e instanceof Error ? e.message : 'Staff operation failed. Please retry.' };
}

async function audit(
  db: any,
  actor: string,
  action: string,
  type: string,
  id?: string,
  details: Record<string, unknown> = {}
) {
  try {
    await db.from('owner_audit_events').insert({
      actor_id: actor,
      action,
      entity_type: type,
      entity_id: id ?? null,
      details,
    });
  } catch {
    // Non-blocking audit failure
  }
}

/**
 * Sales Consultant: Update lead status, notes, follow-up, and contact history.
 * Enforces server-side that only sales_consultant can execute, and only for assigned/unassigned leads.
 */
export async function updateSalesLeadAction(
  _prevState: StaffActionState,
  formData: FormData
): Promise<StaffActionState> {
  try {
    const { admin, profile } = await requireStaffAdminClient(['sales_consultant']);
    const id = val(formData, 'id', 80);
    const status = val(formData, 'status', 30);
    const notesInput = val(formData, 'notes', 2000);
    const contactAttempt = val(formData, 'contact_attempt', 300);

    if (!id || !['new', 'contacted', 'qualified', 'converted', 'closed'].includes(status)) {
      return { error: 'Choose a valid sales lead status.' };
    }

    // Verify lead ownership / permission
    const { data: lead, error: fetchErr } = await admin
      .from('sales_leads')
      .select('id, assigned_to, notes')
      .eq('id', id)
      .maybeSingle();

    if (fetchErr || !lead) {
      return { error: 'Lead record could not be found.' };
    }

    if (lead.assigned_to && lead.assigned_to !== profile.id) {
      return { error: 'You can only update leads assigned to you.' };
    }

    // Compose updated notes with optional contact attempt entry
    let finalNotes = notesInput;
    if (contactAttempt) {
      const timestamp = new Date().toISOString().replace('T', ' ').slice(0, 16);
      const entry = `[${timestamp}] Contact: ${contactAttempt}`;
      finalNotes = finalNotes ? `${finalNotes}\n${entry}` : entry;
    }

    const updatePayload: Record<string, any> = {
      status,
      notes: finalNotes,
      updated_at: new Date().toISOString(),
    };

    // Auto-assign to current consultant if unassigned
    if (!lead.assigned_to) {
      updatePayload.assigned_to = profile.id;
    }

    const { error: updateErr } = await admin
      .from('sales_leads')
      .update(updatePayload)
      .eq('id', id);

    if (updateErr) throw updateErr;

    await audit(admin, profile.id, 'sales.lead_updated', 'sales_lead', id, {
      status,
      hasContactAttempt: Boolean(contactAttempt),
      autoAssigned: !lead.assigned_to,
    });

    revalidatePath('/dashboard/staff');
    return { message: 'Lead updated successfully.' };
  } catch (e) {
    return err(e);
  }
}

/**
 * Sales Consultant: Claim an unassigned lead.
 */
export async function claimSalesLeadAction(
  _prevState: StaffActionState,
  formData: FormData
): Promise<StaffActionState> {
  try {
    const { admin, profile } = await requireStaffAdminClient(['sales_consultant']);
    const id = val(formData, 'id', 80);

    if (!id) return { error: 'Lead identifier is required.' };

    const { data: lead, error: fetchErr } = await admin
      .from('sales_leads')
      .select('id, assigned_to')
      .eq('id', id)
      .maybeSingle();

    if (fetchErr || !lead) return { error: 'Lead record not found.' };
    if (lead.assigned_to && lead.assigned_to !== profile.id) {
      return { error: 'This lead is already claimed by another consultant.' };
    }

    const { error: updateErr } = await admin
      .from('sales_leads')
      .update({
        assigned_to: profile.id,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (updateErr) throw updateErr;

    await audit(admin, profile.id, 'sales.lead_claimed', 'sales_lead', id, {
      assigned_to: profile.id,
    });

    revalidatePath('/dashboard/staff');
    return { message: 'Lead assigned to you.' };
  } catch (e) {
    return err(e);
  }
}

/**
 * Service Advisor: Update service appointment status and workshop notes.
 */
export async function updateServiceAppointmentStatusAction(
  _prevState: StaffActionState,
  formData: FormData
): Promise<StaffActionState> {
  try {
    const { admin, profile } = await requireStaffAdminClient(['service_advisor']);
    const id = val(formData, 'id', 80);
    const status = val(formData, 'status', 30);
    const notes = val(formData, 'notes', 2000);

    if (!id || !['requested', 'confirmed', 'in_progress', 'completed', 'cancelled'].includes(status)) {
      return { error: 'Choose a valid appointment status.' };
    }

    const { error: updateErr } = await admin
      .from('service_appointments')
      .update({
        status,
        notes: notes || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (updateErr) throw updateErr;

    await audit(admin, profile.id, 'service.appointment_updated', 'service_appointment', id, {
      status,
    });

    revalidatePath('/dashboard/staff');
    return { message: 'Service appointment updated.' };
  } catch (e) {
    return err(e);
  }
}

/**
 * Service Advisor: Create a service appointment for a walk-in or phone customer.
 */
export async function createServiceAppointmentStaffAction(
  _prevState: StaffActionState,
  formData: FormData
): Promise<StaffActionState> {
  try {
    const { admin, profile } = await requireStaffAdminClient(['service_advisor']);
    const customer_name = val(formData, 'customer_name', 120);
    const phone = val(formData, 'phone', 30);
    const model = val(formData, 'model', 100);
    const service_date = val(formData, 'service_date', 10);
    const service_slot = val(formData, 'service_slot', 30);
    const notes = val(formData, 'notes', 1000);

    if (
      !customer_name ||
      !phone ||
      !model ||
      !/^\d{4}-\d{2}-\d{2}$/.test(service_date) ||
      !['10:00-11:00', '11:00-12:00', '12:00-13:00', '13:00-14:00', '14:00-15:00', '15:00-16:00', '16:00-17:00', '17:00-18:00'].includes(service_slot)
    ) {
      return { error: 'Complete all required fields and select a valid service slot.' };
    }

    const { data, error: insertErr } = await admin
      .from('service_appointments')
      .insert({
        customer_name,
        phone,
        model,
        service_date,
        service_slot,
        notes: notes || null,
        status: 'confirmed', // Created by advisor on-site
      })
      .select('id')
      .single();

    if (insertErr) throw insertErr;

    await audit(admin, profile.id, 'service.appointment_created', 'service_appointment', data.id, {
      customer_name,
      model,
      service_date,
    });

    revalidatePath('/dashboard/staff');
    return { message: 'Service appointment confirmed and scheduled.' };
  } catch (e) {
    return err(e);
  }
}
