'use server';

import { createClient } from '@supabase/supabase-js';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createReferenceId } from '@/lib/actions/action-result';
import { createSupabaseServerClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { dashboardPathForRole, getAuthenticatedProfile, type AccountRole } from '@/lib/auth/authorization';

export interface AuthActionState { error?: string; message?: string; referenceId?: string; }
const genericSignInError = 'Unable to sign in with those details. Check your email and password, and ensure your account is active.';

const authUnavailableError = 'Sign-in is temporarily unavailable because the authentication service cannot be reached. Please try again later or contact the showroom.';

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
  if (error) {
    // A network/DNS failure (for example a paused or unreachable Supabase project) is not a credentials problem.
    if (error.name === 'AuthRetryableFetchError' || error.status === 0 || (error.status !== undefined && error.status >= 500)) {
      console.error('[signInAction] Supabase Auth is unreachable:', { name: error.name, status: error.status });
      return { error: authUnavailableError };
    }
    return { error: genericSignInError };
  }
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
    // Sanitized diagnostics only: never log the email, password, name or any token.
    console.error(`[signUpCustomerAction] Supabase signUp failed: ${JSON.stringify({ name: error?.name, status: error?.status, code: error?.code })}`);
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

export async function signOutAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  redirect('/');
}

export async function inviteStaffAction(_previous: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const caller = await getAuthenticatedProfile();
  if (!caller || caller.role !== 'owner' || !caller.is_active) return { error: 'Only an active showroom owner can invite staff.' };
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  const fullName = String(formData.get('full_name') ?? '').trim();
  const roleValue = String(formData.get('role') ?? '');
  if (!email || !fullName || !roleValue || roleValue === 'owner' || roleValue === 'customer') {
    return { error: 'Enter a name, valid email, and an assignable staff role.' };
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !secret) return { error: 'Staff invitations are disabled until SUPABASE_SERVICE_ROLE_KEY is configured server-side. Never expose this key to the browser.' };

  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } });
  const { data: roleDefinition, error: roleLookupError } = await admin.from('app_roles').select('role_key,label').eq('role_key', roleValue).maybeSingle();
  if (roleLookupError || !roleDefinition || ['owner','customer'].includes(roleValue)) return { error: 'Choose a valid role from the role catalogue. Apply the role-catalog migration if it is not available.' };
  const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo: `${siteUrl()}/auth/callback`, data: { full_name: fullName },
  });
if (error || !data.user) {
    console.error(`[inviteStaffAction] Invitation failed: ${JSON.stringify({ name: error?.name, status: error?.status, code: error?.code })}`);

    return {
      error: 'The invitation could not be sent. Check the server logs for details.',
    };
}

  const role = roleValue as AccountRole;
  const { error: profileError } = await admin.from('user_profiles').upsert({
    id: data.user.id, email: data.user.email ?? email, full_name: fullName, role, is_active: true,
  }, { onConflict: 'id' });
  if (profileError) {
    const referenceId = createReferenceId();
    console.error('ACTION_FAILED', { action: 'auth.staff_invitation.profile_setup', referenceId });
    return {
      error: 'The invitation was created, but staff access setup did not complete. Ask the system administrator to review this account before sending another invitation.',
      referenceId,
    };
  }
  revalidatePath('/dashboard/owner');
  return { message: `Invitation sent to ${email} with the ${roleDefinition.label} role.` };
}
