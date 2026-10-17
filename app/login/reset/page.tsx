import { redirect } from 'next/navigation';
import styles from '../page.module.css';
import PasswordResetForm from './PasswordResetForm';
import { getAuthenticatedProfile } from '@/lib/auth/authorization';
import { isSupabaseConfigured } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export default async function ResetPasswordPage() {
  if (!isSupabaseConfigured()) redirect('/login');
  const profile = await getAuthenticatedProfile();
  if (!profile) redirect('/login?portal=customer');
  return <main className={styles.loginMain}><section className={styles.loginCard}><h1 className={styles.title}>Choose a new password</h1><p className={styles.subtitle}>Use at least 10 characters. Supabase Auth securely processes your new password.</p><PasswordResetForm /></section></main>;
}
