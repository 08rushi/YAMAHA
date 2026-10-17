import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { dashboardPathForRole, type AccountRole } from '@/lib/auth/authorization';

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const loginUrl = new URL('/login', url.origin);
  if (!code) {
    loginUrl.searchParams.set('error', 'callback');
    return NextResponse.redirect(loginUrl);
  }
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    loginUrl.searchParams.set('error', 'callback');
    return NextResponse.redirect(loginUrl);
  }
  if (url.searchParams.get('next') === '/login/reset') return NextResponse.redirect(new URL('/login/reset', url.origin));

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(loginUrl);
  const { data: profile } = await supabase.from('user_profiles').select('role,is_active').eq('id', user.id).maybeSingle();
  const builtInRoles = ['owner', 'sales_consultant', 'service_advisor', 'store_inventory_manager', 'mechanic', 'finance_manager', 'accounting_manager', 'customer'];
  let validRole = Boolean(profile && builtInRoles.includes(profile.role));
  if (profile && !validRole) {
    const { data: roleDefinition, error: roleError } = await supabase.from('app_roles').select('role_key').eq('role_key', profile.role).maybeSingle();
    validRole = Boolean(roleDefinition && !roleError);
  }
  if (!profile || !profile.is_active || !validRole) {
    await supabase.auth.signOut();
    loginUrl.searchParams.set('error', 'account');
    return NextResponse.redirect(loginUrl);
  }
  return NextResponse.redirect(new URL(dashboardPathForRole(profile.role as AccountRole), url.origin));
}
