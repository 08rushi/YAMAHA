import Link from 'next/link';
import { requireRole } from '@/lib/auth/authorization';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { signOutAction } from '@/app/login/actions';
import styles from '@/app/login/page.module.css';
import DemoDashboard from '../DemoDashboard';

export const dynamic = 'force-dynamic';
interface CustomerRecord { id: string; record_type: string; title: string; summary: string | null; occurred_at: string | null; created_at: string; }

export default async function CustomerDashboardPage() {
  const profile = await requireRole(['customer']);
  if (profile.id.startsWith('demo-')) return <DemoDashboard profile={profile} />;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from('customer_records')
    .select('id,record_type,title,summary,occurred_at,created_at')
    .eq('customer_id', profile.id).order('created_at', { ascending: false }).limit(100);
  const records = (data ?? []) as CustomerRecord[];
  return <main className={styles.loginMain}><section className={styles.loginCard}>
    <p className={styles.eyebrow}>Customer Portal · Account scoped</p><h1 className={styles.title}>My Yamaha account</h1>
    <p className={styles.subtitle}>Welcome {profile.full_name || profile.email}. Only records associated with your authenticated account are requested.</p>
    {error ? <div className={styles.noticeBox}><strong className={styles.noticeTitle}>Records temporarily unavailable</strong> Your sign-in remains valid, but account records could not be loaded. Please try again later.</div> : records.length === 0 ? <div className={styles.noticeBox}><strong className={styles.noticeTitle}>No account records yet</strong> Service history, invoices, and requests will appear here after operational data workflows are connected.</div> : <ul>{records.map(record => <li key={record.id}><strong>{record.title}</strong><p>{record.record_type.replaceAll('_', ' ')}{record.occurred_at ? ` · ${new Date(record.occurred_at).toLocaleDateString('en-IN')}` : ''}</p>{record.summary && <p>{record.summary}</p>}</li>)}</ul>}
    <p className={styles.publicLink}><Link href="/">Public showroom</Link></p><form action={signOutAction}><button type="submit" className={styles.textButton}>Sign out</button></form>
  </section></main>;
}
