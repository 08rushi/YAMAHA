import { cookies } from 'next/headers';
import type { AccountRole, AuthenticatedProfile } from './authorization';

const COOKIE_NAME = 'yamaha_demo_session';

export function demoModeEnabled(): boolean {
  return process.env.NODE_ENV !== 'production' && process.env.DEMO_MODE !== 'false';
}

export async function getDemoProfile(): Promise<AuthenticatedProfile | null> {
  if (!demoModeEnabled()) return null;
  const jar = await cookies();
  const raw = jar.get(COOKIE_NAME)?.value;
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as { role?: string; name?: string; email?: string };
    const roles: AccountRole[] = ['owner', 'sales_consultant', 'service_advisor', 'customer'];
    if (!value.role || !roles.includes(value.role as AccountRole)) return null;
    const role = value.role as AccountRole;
    const email = typeof value.email === 'string' ? value.email : `demo-${role}@example.test`;
    const full_name = typeof value.name === 'string' && value.name.trim() ? value.name.trim() : role.replaceAll('_', ' ');
    return {
      id: `demo-${role}`,
      email,
      full_name,
      phone: null,
      role,
      is_active: true,
    };
  } catch {
    return null;
  }
}

export async function isDemoSession(): Promise<boolean> {
  return Boolean(await getDemoProfile());
}

export async function setDemoSession(value: { role: AccountRole; name: string; email: string }): Promise<void> {
  if (!demoModeEnabled()) throw new Error('Demo mode is disabled in production.');
  const jar = await cookies();
  jar.set(COOKIE_NAME, JSON.stringify(value), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 12,
  });
}

export async function clearDemoSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
}
