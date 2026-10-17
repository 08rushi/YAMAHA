'use server';

import { createClient } from '@supabase/supabase-js';
import { revalidatePath } from 'next/cache';
import { getAuthenticatedProfile } from '@/lib/auth/authorization';

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Request database service is not configured.');
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } });
}

export type DashboardRequest = {
  id: string; type: string; name: string; email: string; phone: string; model: string;
  date: string; notes: string; status: 'New' | 'In Progress' | 'Contacted' | 'Completed';
  createdAt: string;
};

function mapLead(row: any): DashboardRequest {
  const lines = String(row.notes || '').split('\n');
  const type = lines.find((x: string) => x.startsWith('Request type: '))?.slice(14) || String(row.interest || 'General enquiry').split(' — ')[0];
  const model = lines.find((x: string) => x.startsWith('Vehicle: '))?.slice(9) || String(row.interest || '').split(' — ').slice(1).join(' — ');
  const date = lines.find((x: string) => x.startsWith('Preferred date: '))?.slice(16) || '';
  const notes = lines.find((x: string) => x.startsWith('Customer notes: '))?.slice(16) || '';
  const statusMap: Record<string, DashboardRequest['status']> = { new: 'New', contacted: 'Contacted', qualified: 'In Progress', converted: 'Completed', closed: 'Completed' };
  return { id: row.id, type, name: row.customer_name, email: row.email || '', phone: row.phone, model, date, notes, status: statusMap[row.status] || 'New', createdAt: row.created_at };
}

export async function getDashboardRequestsAction(): Promise<{ requests: DashboardRequest[]; error?: string }> {
  const profile = await getAuthenticatedProfile();
  if (!profile || !profile.is_active) return { requests: [], error: 'Sign in to view requests.' };
  if (profile.id.startsWith('demo-') && process.env.NODE_ENV === 'production') return { requests: [], error: 'Demo mode is disabled.' };
  try {
    const admin = getAdminClient();
    let query = admin.from('sales_leads').select('id,customer_name,email,phone,interest,status,notes,created_at').eq('source', 'website_request_form').order('created_at', { ascending: false }).limit(500);
    if (profile.role === 'customer') query = query.eq('email', profile.email.toLowerCase());
    const { data, error } = await query;
    if (error) throw error;
    let requests = (data || []).map(mapLead);
    if (profile.role === 'sales_consultant') requests = requests.filter(r => ['Test Ride', 'Finance Consultation', 'Accessories'].includes(r.type));
    if (profile.role === 'service_advisor') requests = requests.filter(r => ['Service Booking', 'Spare Parts'].includes(r.type));
    return { requests };
  } catch (error) {
    console.error('[getDashboardRequestsAction]', error instanceof Error ? error.message : 'Unknown error');
    return { requests: [], error: 'Requests could not be loaded from the showroom database.' };
  }
}

export async function updateDashboardRequestStatusAction(id: string, status: DashboardRequest['status']) {
  const profile = await getAuthenticatedProfile();
  if (!profile || !profile.is_active || profile.role === 'customer') return { error: 'Staff access is required to update requests.' };
  if (profile.id.startsWith('demo-') && process.env.NODE_ENV === 'production') return { error: 'Demo mode is disabled.' };
  const statuses: Record<DashboardRequest['status'], string> = { 'New': 'new', 'In Progress': 'qualified', 'Contacted': 'contacted', 'Completed': 'converted' };
  if (!id || !statuses[status]) return { error: 'Choose a valid request status.' };
  try {
    const admin = getAdminClient();
    const { data: lead, error: lookupError } = await admin.from('sales_leads').select('id,interest,source').eq('id', id).maybeSingle();
    if (lookupError || !lead || lead.source !== 'website_request_form') throw new Error('Request not found.');
    const type = String(lead.interest || '').split(' — ')[0];
    if (profile.role === 'sales_consultant' && !['Test Ride', 'Finance Consultation', 'Accessories'].includes(type)) throw new Error('This request is outside your queue.');
    if (profile.role === 'service_advisor' && !['Service Booking', 'Spare Parts'].includes(type)) throw new Error('This request is outside your queue.');
    const { error } = await admin.from('sales_leads').update({ status: statuses[status], updated_at: new Date().toISOString() }).eq('id', id).eq('source', 'website_request_form');
    if (error) throw error;
    revalidatePath('/dashboard/owner');
    revalidatePath('/dashboard/staff');
    return { success: true };
  } catch (error) {
    console.error('[updateDashboardRequestStatusAction]', error instanceof Error ? error.message : 'Unknown error');
    return { error: 'The request status could not be updated.' };
  }
}
