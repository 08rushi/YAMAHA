import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { getAuthenticatedProfile, type AccountRole } from '@/lib/auth/authorization';

export async function requireStaffAdminClient(allowedRoles: ('sales_consultant' | 'service_advisor')[]) {
  const profile = await getAuthenticatedProfile();
  if (!profile || !profile.is_active || !allowedRoles.includes(profile.role as 'sales_consultant' | 'service_advisor')) {
    throw new Error('Staff authorization required for this operation.');
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !secret) {
    throw new Error('Staff data services are not configured. Add SUPABASE_SERVICE_ROLE_KEY to the server environment.');
  }
  const admin = createClient(url, secret, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
  return { admin, profile };
}

export function staffAdminConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}
