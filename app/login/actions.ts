'use server';

import { createClient } from '@supabase/supabase-js';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { dashboardPathForRole, getAuthenticatedProfile, type AccountRole } from '@/lib/auth/authorization';
import { clearDemoSession, demoModeEnabled, setDemoSession } from '@/lib/auth/demo-session';

export interface AuthActionState { error?: string; message?: string; }
const genericSignInError = 'Unable to sign in with those details. Check your email and password, and ensure your account is active.';

function siteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/$/, '');
  if (process.env.NODE_ENV !== 'production') return 'http://localhost:3000';
  throw new Error('NEXT_PUBLIC_SITE_URL must be configured for production authentication redirects.');
}

export async function signInAction(_previous: AuthActionState, formData: FormData): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) return { error: 'Sign-in is unavailable because Supabase Auth is not configured.' };
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  const password = String(formData.get('password') ?? '');
  if (!email || !password) return { error: genericSignInError };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: genericSignInError };
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    await supabase.auth.signOut();
    return { error: genericSignInError };
  }
  redirect(dashboardPathForRole(profile.role));
}

export async function signUpCustomerAction(_previous: AuthActionState, formData: FormData): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) return { error: 'Account creation is unavailable because Supabase Auth is not configured.' };
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  const password = String(formData.get('password') ?? '');
  const fullName = String(formData.get('full_name') ?? '').trim();
  if (!email || !password || password.length < 10 || !fullName) {
    return { error: 'Enter your name and email, and choose a password with at least 10 characters.' };
  }
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({
    email, password,
    options: { emailRedirectTo: `${siteUrl()}/auth/callback`, data: { full_name: fullName } },
  });
  if (error || !data.user) {
    return { error: 'We could not create the account with those details. If you already registered, try signing in or resetting your password.' };
  }
  if (!data.session) {
    return { message: 'If the address can be registered, a confirmation email will be sent. Confirm your email before signing in.' };
  }
  const profile = await getAuthenticatedProfile();
  if (!profile || profile.role !== 'customer') {
    await supabase.auth.signOut();
    return { error: 'Account setup could not be completed. Please contact the showroom.' };
  }
  redirect('/dashboard/user');
}

export async function requestPasswordResetAction(_previous: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  if (!email) return { error: 'Enter the email address for your account.' };
  if (!isSupabaseConfigured()) return { error: 'Password recovery is unavailable because Supabase Auth is not configured.' };
  const supabase = await createSupabaseServerClient();
  try {
    await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${siteUrl()}/auth/callback?next=/login/reset` });
  } catch {
    // Do not reveal whether an account exists.
  }
  return { message: 'If an account matches that address, password recovery instructions will be sent.' };
}

export async function updatePasswordAction(_previous: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const password = String(formData.get('password') ?? '');
  if (password.length < 10) return { error: 'Choose a password with at least 10 characters.' };
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Your recovery session is invalid or expired. Request a new password reset link.' };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: 'Password could not be updated. Request a new recovery link and try again.' };
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    await supabase.auth.signOut();
    return { error: 'Your account could not be verified. Contact the showroom.' };
  }
  redirect(dashboardPathForRole(profile.role));
}

export async function startDemoSessionAction(formData: FormData): Promise<void> {
  if (!demoModeEnabled()) redirect('/login');
  const role = String(formData.get('demo_role') ?? 'customer') as AccountRole;
  const allowed: AccountRole[] = ['owner', 'sales_consultant', 'service_advisor', 'customer'];
  const name = String(formData.get('demo_name') ?? '').trim().slice(0, 120) || 'Demo User';
  const email = String(formData.get('demo_email') ?? '').trim().toLowerCase().slice(0, 254) || `demo-${role}@example.test`;
  if (!allowed.includes(role) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) redirect('/login?demoError=details');
  await setDemoSession({ role, name, email });
  redirect(dashboardPathForRole(role));
}

export async function signOutAction(): Promise<void> {
  await clearDemoSession();
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  redirect('/');
}

export async function inviteStaffAction(_previous: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const caller = await getAuthenticatedProfile();
  if (!caller || caller.role !== 'owner' || !caller.is_active || caller.id.startsWith('demo-')) return { error: 'Only a live, authenticated showroom owner can invite staff. Demo sessions cannot access staff administration.' };
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  const fullName = String(formData.get('full_name') ?? '').trim();
  const roleValue = String(formData.get('role') ?? '');
  if (!email || !fullName || !['sales_consultant', 'service_advisor'].includes(roleValue)) {
    return { error: 'Enter a name, valid email, and supported staff role.' };
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !secret) return { error: 'Staff invitations are disabled until SUPABASE_SERVICE_ROLE_KEY is configured server-side. Never expose this key to the browser.' };

  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } });
  const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo: `${siteUrl()}/auth/callback`, data: { full_name: fullName },
  });
if (error || !data.user) {
    console.error('[inviteStaffAction] Invitation failed:', {
      message: error?.message ?? 'Supabase returned no user',
      status: error?.status,
      code: error?.code,
    });

    return {
      error: 'The invitation could not be sent. Check the server logs for details.',
    };
}

  const role = roleValue as Extract<AccountRole, 'sales_consultant' | 'service_advisor'>;
  const { error: profileError } = await admin.from('user_profiles').upsert({
    id: data.user.id, email: data.user.email ?? email, full_name: fullName, role, is_active: true,
  }, { onConflict: 'id' });
  if (profileError) return { error: 'The invite was created, but staff role provisioning did not complete. Keep access closed and reconcile this account before use.' };
  return { message: `Invitation sent to ${email} with the ${role === 'sales_consultant' ? 'Sales Consultant' : 'Service Advisor'} role.` };
}
