import Link from 'next/link';
import { redirect } from 'next/navigation';
import styles from './page.module.css';
import LoginForm from './LoginForm';
import { getAuthenticatedProfile, dashboardPathForRole } from '@/lib/auth/authorization';
import { isSupabaseConfigured } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Secure Sign-In | Yamaha Showroom',
  description: 'Sign in to your customer account or invitation-only showroom staff portal.',
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ portal?: string; email?: string; name?: string; demo?: string }> }) {
  const params = await searchParams;
  const profile = params.demo === '1' ? null : isSupabaseConfigured() ? await getAuthenticatedProfile() : null;
  if (profile) redirect(dashboardPathForRole(profile.role));
  const initialPortal = params.portal === 'customer' ? 'customer' : 'staff';
  return (
    <main className={styles.loginMain}>
      <div className={styles.loginCard}>
        <p className={styles.eyebrow}>Yamaha Showroom Access</p>
        <h1 className={styles.title}>Sign in securely</h1>
        <p className={styles.subtitle}>Your access is determined by your verified account role, not by the portal you select.</p>
        {!isSupabaseConfigured() && <div className={styles.noticeBox} role="status"><strong className={styles.noticeTitle}>Authentication configuration required</strong> Set the Supabase project URL and publishable key in the server environment before sign-in can be used. Dashboard routes remain protected.</div>}
        <LoginForm initialPortal={initialPortal} initialDemoEmail={params.email} initialDemoName={params.name} />
        <p className={styles.publicLink}><Link href="/">Return to public showroom</Link></p>
      </div>
    </main>
  );
}
