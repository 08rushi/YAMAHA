'use server';

import { createClient } from '@supabase/supabase-js';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { checkRateLimit, getClientIpFromHeaders, maskIdentifier } from '@/lib/security/rateLimiter';
import { isValidServiceDate } from '@/utils/appointmentSlots';
import { getAuthenticatedProfile } from '@/lib/auth/authorization';
import { unexpectedActionResult } from '@/lib/actions/action-result';

export type PublicRequestInput = {
  type: 'Test Ride' | 'Service Booking' | 'Finance Consultation' | 'Spare Parts' | 'Accessories';
  name: string;
  email: string;
  phone: string;
  model: string;
  date?: string;
  notes?: string;
  website?: string;
};

const allowedTypes = new Set<PublicRequestInput['type']>([
  'Test Ride',
  'Service Booking',
  'Finance Consultation',
  'Spare Parts',
  'Accessories',
]);

const allowedModels = new Set([
  'Yamaha YZF-R15M',
  'Yamaha R15 V4',
  'Yamaha MT-15 V2',
  'Yamaha Aerox 155',
  'Yamaha RayZR 125',
  'Yamaha Fascino 125',
  'Other / not sure',
]);

export async function createPublicRequestAction(input: PublicRequestInput) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !secret) {
    return { error: 'The request service is temporarily unavailable. Please try again later.' };
  }

  // 1. Honeypot check (zero resource usage for bots)
  if (input.website?.trim()) {
    return { success: true, reference: 'REQUEST-RECEIVED' };
  }

  // 2. Server-side Rate Limiting & Abuse Protection (Task BE-12)
  let clientIp = '127.0.0.1';
  try {
    const headerList = await headers();
    clientIp = getClientIpFromHeaders(headerList);
  } catch {
    // In environments where headers are unavailable (e.g. standalone test runs), fallback safely
  }

  const phone = String(input.phone ?? '').trim();

  // Multi-dimensional sliding window rate limit: by IP (5/10m) and by phone (5/10m)
  const ipLimit = checkRateLimit(`ip:${clientIp}`, { windowMs: 10 * 60 * 1000, max: 5 });
  const phoneLimit = phone
    ? checkRateLimit(`phone:${phone}`, { windowMs: 10 * 60 * 1000, max: 5 })
    : { allowed: true, retryAfterSeconds: 0 };

  if (!ipLimit.allowed || !phoneLimit.allowed) {
    const retrySec = Math.max(ipLimit.retryAfterSeconds, phoneLimit.retryAfterSeconds || 0);
    console.warn(
      `[RATE_LIMIT_EXCEEDED] Public enquiry rejected. IP: ${maskIdentifier(clientIp)}, Phone: ${maskIdentifier(phone)}, RetryAfter: ${retrySec}s`
    );
    return {
      error: 'Too many requests. Please wait a few minutes before submitting another enquiry.',
    };
  }

  // 3. Strict Input Validation & Normalization
  const type = String(input.type ?? '') as PublicRequestInput['type'];
  const name = String(input.name ?? '').trim().slice(0, 120);
  const email = String(input.email ?? '').trim().toLowerCase().slice(0, 254);
  const model = String(input.model ?? '').trim().slice(0, 100);
  const date = String(input.date ?? '').trim().slice(0, 10);
  const notes = String(input.notes ?? '').trim().slice(0, 1000);

  if (
    !allowedTypes.has(type) ||
    name.length < 2 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !/^[6-9]\d{9}$/.test(phone) ||
    !allowedModels.has(model) ||
    (type === 'Service Booking' && !date) ||
    (date && !isValidServiceDate(date))
  ) {
    return {
      error: 'Please check your name, email, 10-digit mobile number, vehicle, and preferred date.',
    };
  }

  const admin = createClient(url, secret, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });

  // An authenticated submitter is the only proof of account ownership here.
  // An unavailable session lookup must not break anonymous enquiries.
  let customerId: string | null = null;
  try {
    const profile = await getAuthenticatedProfile();
    if (profile?.role === 'customer' && profile.is_active) customerId = profile.id;
  } catch {
    // Keep the lead unlinked; never infer identity from submitted contact details.
  }

  const details = [
    'Request type: ' + type,
    'Vehicle: ' + model,
    date ? 'Preferred date: ' + date : '',
    notes ? 'Customer notes: ' + notes : '',
  ].filter(Boolean).join('\n');

  const { data, error } = await admin
    .from('sales_leads')
    .insert({
      customer_name: name,
      email,
      phone,
      interest: type + ' — ' + model,
      source: 'website_request_form',
      status: 'new',
      notes: details,
      ...(customerId ? { customer_id: customerId, customer_link_provenance: 'authenticated_submission' } : {}),
    })
    .select('id,created_at')
    .single();

  if (error) {
    return unexpectedActionResult({ action: 'public_request.save', error });
  }
  if (typeof data?.id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(data.id)) {
    const failure = unexpectedActionResult({ action: 'public_request.confirm', error: new Error('Invalid enquiry identifier') });
    return { ...failure, error: 'We could not confirm the save. Check with the showroom before submitting again.' };
  }

  revalidatePath('/dashboard/owner');
  revalidatePath('/dashboard/staff');
  revalidatePath('/dashboard/user');

  return {
    success: true,
    reference: 'YMH-' + data.id.slice(0, 8).toUpperCase(),
    createdAt: data.created_at,
  };
}
