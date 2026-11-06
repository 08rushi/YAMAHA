import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { getAuthenticatedProfile } from '@/lib/auth/authorization';
import { ConfigurationError, ForbiddenError } from '@/lib/actions/action-result';

export async function requireOwnerAdminClient() {
  const profile = await getAuthenticatedProfile();
  if (!profile || profile.role !== 'owner' || !profile.is_active) throw new ForbiddenError('Owner authorization required.');
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !secret) throw new ConfigurationError('Owner data services are not configured. Add SUPABASE_SERVICE_ROLE_KEY to the server environment.');
  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } });
  return { admin, profile };
}
export function ownerAdminConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}
