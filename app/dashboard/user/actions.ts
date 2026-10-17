'use server';

import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth/authorization';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createClient } from '@supabase/supabase-js';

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

    if (!model || !phone || !/^\d{4}-\d{2}-\d{2}$/.test(preferred_date) || !preferred_slot) {
      return { error: 'Please enter your model, contact phone, and preferred date/slot.' };
    }

    const admin = getServiceAdmin();
    if (admin) {
      // 1. Create a customer_records entry of type 'service_request'
      await admin.from('customer_records').insert({
        customer_id: profile.id,
        record_type: 'service_request',
        title: `Service Request: ${model}`,
        summary: `Requested for ${preferred_date} (${preferred_slot}). Notes: ${notes || 'Standard maintenance'}`,
        occurred_at: new Date().toISOString(),
      });

      // 2. Insert into service_appointments with status 'requested'
      await admin.from('service_appointments').insert({
        customer_name: profile.full_name || profile.email,
        phone,
        model,
        service_date: preferred_date,
        service_slot: preferred_slot,
        status: 'requested',
        notes: notes ? `[Customer Portal Request] ${notes}` : '[Customer Portal Request]',
      });
    } else {
      const supabase = await createSupabaseServerClient();
      await supabase.from('customer_records').insert({
        customer_id: profile.id,
        record_type: 'service_request',
        title: `Service Request: ${model}`,
        summary: `Requested for ${preferred_date} (${preferred_slot}). Notes: ${notes || 'Standard maintenance'}`,
        occurred_at: new Date().toISOString(),
      });
    }

    revalidatePath('/dashboard/user');
    return {
      message: 'Your service request has been submitted. The service team will verify availability.',
    };
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Unable to submit service request. Please try again.' };
  }
}
