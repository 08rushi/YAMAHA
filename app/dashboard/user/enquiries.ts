'use server';

import { createClient } from '@supabase/supabase-js';
import { getAuthenticatedProfile } from '@/lib/auth/authorization';

const categories = ['Test Ride', 'Service Booking', 'Finance Consultation', 'Spare Parts', 'Accessories'];
const labels = new Map([
  ['new', 'Received'],
  ['contacted', 'Follow-up in progress'],
  ['qualified', 'Follow-up in progress'],
  ['converted', 'Closed'],
  ['closed', 'Closed'],
]);

export interface EnquiryReceipt {
  category: string;
  reference: string;
  submitted: string;
  status: string;
}

export async function readCustomerEnquiries(): Promise<EnquiryReceipt[] | null> {
  try {
    const profile = await getAuthenticatedProfile();
    if (!profile?.is_active || profile.role !== 'customer') return null;
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) return null;
    const client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const now = Date.now();
    const receipts: EnquiryReceipt[] = [];
    const seen = new Set<string>();
    const pageSize = 100;
    for (let offset = 0; ; offset += pageSize) {
      // Privileged reads must always bind all three identity and source filters.
      const { data, error } = await client.from('sales_leads')
        .select('id,interest,status,created_at')
        .eq('customer_id', profile.id)
        .eq('customer_link_provenance', 'authenticated_submission')
        .eq('source', 'website_request_form')
        .gte('created_at', new Date(now - 90 * 86400000).toISOString())
        .lte('created_at', new Date(now).toISOString())
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range(offset, offset + pageSize - 1);
      if (error || !data) return null;
      for (const row of data) {
        const type = categories.find(name => row.interest?.startsWith(name + ' — '));
        if (!type || seen.has(row.id)) continue;
        seen.add(row.id);
        receipts.push({
          category: type === 'Service Booking' ? 'Service enquiry' : type,
          reference: 'YMH-' + row.id.slice(0, 8).toUpperCase(),
          submitted: row.created_at,
          status: labels.get(row.status) ?? 'Status unavailable',
        });
      }
      if (data.length < pageSize) return receipts;
    }
  } catch {
    return null;
  }
}
