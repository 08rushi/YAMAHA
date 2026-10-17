import { redirect } from 'next/navigation';
import { createSupabaseServerClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { getDemoProfile } from '@/lib/auth/demo-session';

export type AccountRole = 'owner' | 'sales_consultant' | 'service_advisor' | 'customer';
export interface AuthenticatedProfile {
  id: string; email: string; full_name: string | null; phone: string | null;
  role: AccountRole; is_active: boolean;
}

export function dashboardPathForRole(role: AccountRole): string {
  if (role === 'owner') return '/dashboard/owner';
  if (role === 'customer') return '/dashboard/user';
  return '/dashboard/staff';
}

export async function getAuthenticatedProfile(): Promise<AuthenticatedProfile | null> {
  const demoProfile = await getDemoProfile();
  if (demoProfile) return demoProfile;
  if (!isSupabaseConfigured()) return null;
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) return null;
  const { data: profile, error } = await supabase.from('user_profiles')
    .select('id,email,full_name,phone,role,is_active').eq('id', user.id).maybeSingle();
  if (error || !profile || !profile.is_active) return null;
  if (!['owner', 'sales_consultant', 'service_advisor', 'customer'].includes(profile.role)) return null;
  return { ...profile, email: profile.email ?? user.email ?? '', role: profile.role as AccountRole };
}

export async function requireRole(allowedRoles: AccountRole[]): Promise<AuthenticatedProfile> {
  const profile = await getAuthenticatedProfile();
  if (!profile) redirect('/login?reason=sign-in');
  if (!allowedRoles.includes(profile.role)) redirect(dashboardPathForRole(profile.role));
  return profile;
}