'use server';

import { createClient } from '@supabase/supabase-js';
import { revalidatePath } from 'next/cache';

export type PublicRequestInput = {
  type: 'Test Ride' | 'Service Booking' | 'Finance Consultation' | 'Spare Parts' | 'Accessories';
  name: string; email: string; phone: string; model: string; date?: string; notes?: string;
  website?: string;
};

const allowedTypes = new Set<PublicRequestInput['type']>([
  'Test Ride', 'Service Booking', 'Finance Consultation', 'Spare Parts', 'Accessories',
]);
const allowedModels = new Set([
  'Yamaha YZF-R15M', 'Yamaha R15 V4', 'Yamaha MT-15 V2',
  'Yamaha Aerox 155', 'Yamaha RayZR 125', 'Yamaha Fascino 125', 'Other / not sure',
]);

function isRealDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function getTodayInIndia(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date());
}

export async function createPublicRequestAction(input: PublicRequestInput) {
  if (process.env.NODE_ENV === 'production' && !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { error: 'The request service is temporarily unavailable. Please try again later.' };
  }
  if (input.website?.trim()) return { success: true, reference: 'REQUEST-RECEIVED' };
  const type = String(input.type ?? '') as PublicRequestInput['type'];
  const name = String(input.name ?? '').trim().slice(0, 120);
  const email = String(input.email ?? '').trim().toLowerCase().slice(0, 254);
  const phone = String(input.phone ?? '').trim();
  const model = String(input.model ?? '');
  const date = String(input.date ?? '').trim();
  const notes = String(input.notes ?? '').trim().slice(0, 1000);
  if (!allowedTypes.has(type) || name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || !/^[6-9]\d{9}$/.test(phone) || !allowedModels.has(model)
    || (type === 'Service Booking' && !date)
    || (date && (!isRealDateOnly(date) || date < getTodayInIndia()))) {
    return { error: 'Please check your name, email, 10-digit mobile number, vehicle, and preferred date.' };
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !secret) return { error: 'Request storage is not configured. Set SUPABASE_SERVICE_ROLE_KEY on the server.' };
  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } });
  const details = [
    'Request type: ' + type,
    'Vehicle: ' + model,
    date ? 'Preferred date: ' + date : '',
    notes ? 'Customer notes: ' + notes : '',
  ].filter(Boolean).join('\n');
  const { data, error } = await admin.from('sales_leads').insert({
    customer_name: name,
    email,
    phone,
    interest: type + ' — ' + model,
    source: 'website_request_form',
    status: 'new',
    notes: details,
  }).select('id,created_at').single();
  if (error || !data) {
    console.error('[createPublicRequestAction] Could not persist request:', error?.message ?? 'No row returned');
    return { error: 'We could not save your request. Please try again.' };
  }
  revalidatePath('/dashboard/owner');
  revalidatePath('/dashboard/staff');
  revalidatePath('/dashboard/user');
  return { success: true, reference: 'YMH-' + data.id.slice(0, 8).toUpperCase(), createdAt: data.created_at };
}
