'use server';

import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth/authorization';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createClient } from '@supabase/supabase-js';
import { isCustomerServiceSlot } from '@/utils/appointmentSlots';

export interface CustomerActionState {
  error?: string;
  message?: string;
}

function val(d: FormData, k: string, n = 500): string {
  return String(d.get(k) ?? '').trim().slice(0, n);
}

function getServiceAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !secret) return null;
  return createClient(url, secret, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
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

    const admin = getServiceAdmin();
    if (admin) {
      const { error } = await admin
        .from('user_profiles')
        .update({
          full_name,
          phone: phone || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', profile.id);

      if (error) throw error;
    } else {
      // Fall back to authenticated Supabase client using RLS
      const supabase = await createSupabaseServerClient();
      const { error } = await supabase
        .from('user_profiles')
        .update({
          full_name,
          phone: phone || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', profile.id);

      if (error) throw error;
    }

    revalidatePath('/dashboard/user');
    return { message: 'Your profile details have been saved.' };
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Unable to update profile. Please try again.' };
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
    const phone = val(formData, 'phone', 30) || profile.phone || '';
    const preferred_date = val(formData, 'service_date', 10);
    const preferred_slot = val(formData, 'service_slot', 30);
    const notes = val(formData, 'notes', 1000);

    const parsedDate = new Date(`${preferred_date}T00:00:00.000Z`);
    const isRealDate = Boolean(
      parsedDate &&
      !Number.isNaN(parsedDate.getTime()) &&
      parsedDate.toISOString().slice(0, 10) === preferred_date
    );
    const todayInIndia = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());

    if (
      !model ||
      !/^[6-9][0-9]{9}$/.test(phone) ||
      !isRealDate ||
      preferred_date < todayInIndia ||
      !isCustomerServiceSlot(preferred_slot)
    ) {
      return { error: 'Enter a valid model and phone, choose today or a future date, and select an available service slot.' };
    }

    // The RPC performs both restricted inserts in one database transaction.
    // Use the cookie-authenticated client so the function can verify auth.uid();
    // no service-role key is needed for this customer-owned operation.
    const supabase = await createSupabaseServerClient();
    const { error: requestError } = await supabase.rpc('submit_customer_service_request', {
      p_phone: phone,
      p_model: model,
      p_service_date: preferred_date,
      p_service_slot: preferred_slot,
      p_notes: notes || null,
    });
    if (requestError) throw requestError;

    revalidatePath('/dashboard/user');
    return {
      message: 'Your service request has been submitted. The service team will verify availability.',
    };
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Unable to submit service request. Please try again.' };
  }
}
