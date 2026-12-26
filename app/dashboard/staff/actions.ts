'use server';

import { revalidatePath } from 'next/cache';
import { requireStaffAdminClient } from '@/lib/staff/admin';
import { recordAuditEvent } from '@/lib/audit/auditLogger';
import { isStaffServiceSlot, isValidServiceDate, isAppointmentStatus, isValidStatusTransition, type AppointmentStatus } from '@/utils/appointmentSlots';
import { failureResult, createReferenceId, type ActionResult } from '@/lib/actions/action-result';

export interface StaffActionState extends ActionResult {}

function val(d: FormData, k: string, n = 500): string {
  return String(d.get(k) ?? '').trim().slice(0, n);
}

function err(error: unknown, action: string): StaffActionState {
  return failureResult({ action, error });
}

async function audit(db:any,actor:string,action:string,type:string,id?:string,details:Record<string,unknown>={}){await recordAuditEvent(db,{actorId:actor,action,entityType:type,entityId:id,details});}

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

    const { data: updatedLead, error: updateErr } = await admin
      .from('sales_leads')
      .update(updatePayload)
      .eq('id', id)
      .or(`assigned_to.is.null,assigned_to.eq.${profile.id}`)
      .select('id')
      .maybeSingle();

    if (updateErr) throw updateErr;
    if (!updatedLead) {
      return { error: 'This lead was assigned to another consultant before your update completed. Refresh and try again.' };
    }

    await audit(admin, profile.id, 'sales.lead_updated', 'sales_lead', id, {
      status,
      hasContactAttempt: Boolean(contactAttempt),
      autoAssigned: !lead.assigned_to,
    });

    revalidatePath('/dashboard/staff');
    return { message: 'Lead updated successfully.' };
  } catch (e) {
    return err(e, 'staff.sales_lead.update');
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

    const { data: claimedLead, error: updateErr } = await admin
      .from('sales_leads')
      .update({
        assigned_to: profile.id,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .or(`assigned_to.is.null,assigned_to.eq.${profile.id}`)
      .select('id')
      .maybeSingle();

    if (updateErr) throw updateErr;
    if (!claimedLead) {
      return { error: 'This lead was claimed by another consultant. Refresh the list and try again.' };
    }

    await audit(admin, profile.id, 'sales.lead_claimed', 'sales_lead', id, {
      assigned_to: profile.id,
    });

    revalidatePath('/dashboard/staff');
    return { message: 'Lead assigned to you.' };
  } catch (e) {
    return err(e, 'staff.sales_lead.claim');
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

    if (!id || !isAppointmentStatus(status)) return { error: 'Choose a valid appointment status.' };
    const expectedUpdatedAt = formData.get('expected_updated_at');
    if (typeof expectedUpdatedAt !== 'string' || !expectedUpdatedAt.trim() || expectedUpdatedAt.length > 80) {
      return { error: 'Refresh the appointment and try again.', code: 'validation' };
    }
    const conflict: StaffActionState = { error: 'Appointment details changed elsewhere. Refresh and try again.', code: 'conflict' };
    const { data: appointment, error: fetchErr } = await admin.from('service_appointments').select('id, status, updated_at').eq('id', id).maybeSingle();
    if (fetchErr) throw fetchErr;
    if (!appointment) return { error: 'Service appointment not found.' };
    if (appointment.updated_at !== expectedUpdatedAt) return conflict;
    const currentStatus = appointment.status as AppointmentStatus;
    if (!isValidStatusTransition(currentStatus, status)) return { error: 'This appointment status transition is not permitted.' };

    const { data: updated, error: updateErr } = await admin
      .from('service_appointments')
      .update({
        status,
        notes: notes || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .eq('status', currentStatus)
      .eq('updated_at', expectedUpdatedAt)
      .select('id')
      .maybeSingle();

    if (updateErr?.code === 'P1702') return { error: 'Ask the assigned mechanic to complete the job card first.' };
    if (updateErr?.code === 'P0812') return { error: 'This workshop slot is full. Choose another date or time.' };
    if (updateErr) throw updateErr;
    if (!updated) return conflict;

    await audit(admin, profile.id, 'service.appointment_updated', 'service_appointment', id, {
      previous_status: currentStatus,
      status,
    });

    revalidatePath('/dashboard/staff');
    return { message: 'Service appointment updated.' };
  } catch (e) {
    return err(e, 'staff.service_appointment.update');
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
      !/^([6-9][0-9]{9})$/.test(phone) ||
      !model ||
      !isValidServiceDate(service_date) ||
      !isStaffServiceSlot(service_slot)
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

    if (insertErr?.code === 'P0812') return { error: 'This workshop slot is full. Choose another date or time.' };
    if (insertErr) throw insertErr;

    await audit(admin, profile.id, 'service.appointment_created', 'service_appointment', data.id, {
      customer_name,
      model,
      service_date,
    });

    revalidatePath('/dashboard/staff');
    return { message: 'Service appointment confirmed and scheduled.' };
  } catch (e) {
    return err(e, 'staff.service_appointment.create');
  }
}
