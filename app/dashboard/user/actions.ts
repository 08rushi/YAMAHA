'use server';

import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth/authorization';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isCustomerServiceSlot, isValidServiceDate } from '@/utils/appointmentSlots';

export interface CustomerActionState {
  error?: string;
  message?: string;
}

function val(d: FormData, k: string, n = 500): string {
  return String(d.get(k) ?? '').trim().slice(0, n);
}

export async function setServiceRemindersAction(
  _previous: CustomerActionState, form: FormData
): Promise<CustomerActionState> {
  try {
    await requireRole(['customer']);
    const choice = form.get('reminders');
    if (choice !== 'on' && choice !== 'off') return { error: 'Choose a reminder preference.' };
    const client = await createSupabaseServerClient();
    const enabled = choice === 'on';
    const { data, error } = await client.rpc('set_service_reminders', { p_enabled: enabled });
    if (error || data !== enabled) return { error: 'Could not confirm the change. Refresh to check your preference.' };
    revalidatePath('/dashboard/user');
    return { message: enabled ? 'Dashboard reminders enabled.' : 'Dashboard reminders disabled.' };
  } catch {
    return { error: 'Could not update reminders. Please try again.' };
  }
}

/**
 * Customer: Update own profile contact fields (full_name and phone).
 * Strictly enforces that customer can only update their own row.
 */
export async function updateCustomerProfileAction(
  _prevState: CustomerActionState,
  formData: FormData
): Promise<CustomerActionState> {
  try {
    const profile = await requireRole(['customer']);
    const full_name = val(formData, 'full_name', 120);
    const phone = val(formData, 'phone', 30);

    if (!full_name) {
      return { error: 'Full name is required.' };
    }
    if (phone && !/^[6-9][0-9]{9}$/.test(phone)) {
      return { error: 'Enter a valid 10-digit Indian mobile number.' };
    }

    // Always use the cookie-authenticated client. The database RLS policy is
    // the second authorization boundary and restricts this update to the caller's row.
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('user_profiles')
      .update({
        full_name,
        phone: phone || null,
      })
      .eq('id', profile.id)
      .select('id')
      .maybeSingle();

    if (error) throw error;
    if (!data) return { error: 'Your profile could not be updated. Refresh and try again.' };

    revalidatePath('/dashboard/user');
    return { message: 'Your profile details have been saved.' };
  } catch {
    // Never expose database, PostgREST, or infrastructure exception text to the browser.
    return { error: 'Unable to update your profile. Please try again.' };
  }
}

/**
 * Customer: Submit a service request from the customer portal.
 */
export async function submitServiceRequestCustomerAction(
  _prevState: CustomerActionState,
  formData: FormData
): Promise<CustomerActionState> {
  try {
    const profile = await requireRole(['customer']);
    const model = val(formData, 'model', 100);
    const vehicleId = String(formData.get('vehicle_id') ?? '').trim();
    const revision = Number(formData.get('vehicle_revision'));
    if (vehicleId && (!/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(vehicleId)
      || !Number.isSafeInteger(revision) || revision < 1)) {
      return { error: 'Refresh and select an approved vehicle again.' };
    }
    const phone = val(formData, 'phone', 30) || profile.phone || '';
    const preferred_date = val(formData, 'service_date', 10);
    const preferred_slot = val(formData, 'service_slot', 30);
    const notes = val(formData, 'notes', 1000);

    if (
      (!vehicleId && !model) ||
      !/^[6-9][0-9]{9}$/.test(phone) ||
      !isValidServiceDate(preferred_date) ||
      !isCustomerServiceSlot(preferred_slot)
    ) {
      return { error: 'Enter a valid model and phone, choose today or a future date, and select an available service slot.' };
    }

    // The RPC performs both restricted inserts in one database transaction.
    // Use the cookie-authenticated client so the function can verify auth.uid();
    // no service-role key is needed for this customer-owned operation.
    const supabase = await createSupabaseServerClient();
    const key = String(formData.get('booking_request_key') ?? '');
    if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(key)) {
      return { error: 'Refresh the booking form before submitting a service request.' };
    }
    const request = {
      p_request_key: key,
      p_phone: phone,
      p_service_date: preferred_date,
      p_service_slot: preferred_slot,
      p_notes: notes || null,
    };
    const { data: receipt, error: requestError } = vehicleId
      ? await supabase.rpc('submit_garage_service_request', { ...request, p_vehicle_id: vehicleId, p_revision: revision })
      : await supabase.rpc('submit_customer_service_request', { ...request, p_model: model });
    if (requestError?.code === 'P0810') {
      return { error: 'This vehicle has changed or is unavailable. Refresh and select an approved vehicle.' };
    }
    if (requestError?.code === 'P0811') {
      return { error: 'This request was already saved with different details. Check your appointments before starting a new booking.' };
    }
    if (requestError || receipt?.success !== true || !receipt.appointment_id || !receipt.record_id) {
      return { error: 'Booking could not be confirmed. Retry the same request or check your appointments.' };
    }

    revalidatePath('/dashboard/user');
    return {
      message: 'Your service request has been submitted. The service team will verify availability.',
    };
  } catch {
    // RPC errors can contain internal schema and constraint details; keep the client response generic.
    return { error: 'Unable to submit your service request. Please try again.' };
  }
}
