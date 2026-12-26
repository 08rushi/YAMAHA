import Link from 'next/link';
import { requireRole } from '@/lib/auth/authorization';
import { requireStaffAdminClient } from '@/lib/staff/admin';
import styles from '../StaffOperationalViews.module.css';

export default async function Records({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireRole(['store_inventory_manager']);
  const { admin } = await requireStaffAdminClient(['store_inventory_manager']);
  const page = Math.max(1, Math.min(1000000, Math.trunc(Number((await searchParams).page)) || 1));
  const offset = (page - 1) * 50;
  const [totals, history] = await Promise.all([
    admin.from('inventory_overview').select('*').single(),
    admin.from('stock_movements').select('*').order('id', { ascending: false }).range(offset, offset + 50),
  ]);
  return <main className={styles.page}>
    <header className={styles.header}><div><Link href="/dashboard/staff">← Inventory control</Link>
      <h1>Stock history</h1><p>Live balances across the showroom and workshop. All times are in India.</p></div></header>
    {totals.error || !totals.data ? <p role="alert">Inventory totals unavailable.</p> :
      <div className={styles.metrics}>{Object.entries({
        'Available vehicles': totals.data.vehicles, 'Parts on hand': totals.data.units,
        'Reserved units': totals.data.reserved, 'Parts requiring reorder': totals.data.low,
      }).map(([label, count]) => <article className={styles.metric} key={label}><span>{label}</span><strong>{String(count)}</strong></article>)}</div>}
    <section className={styles.section}>
      {history.error || !history.data ? <p role="alert">Stock history unavailable.</p> :
        <div className={styles.tableWrap}><table className={styles.table}>
          <caption>Movements · page {page}</caption>
          <thead><tr>{['Time','Item','Event','On hand','Reserved','Job','Actor'].map(h => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{history.data.slice(0,50).map(row => <tr key={row.id}>
            <td>{new Date(row.recorded_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})}</td>
            <td>{row.code}<small>{row.kind}</small></td><td>{row.event}</td>
            <td>{row.from_units} → {row.to_units}</td><td>{row.from_reserved} → {row.to_reserved}</td>
            <td>{row.job_id ?? '—'}</td><td>{row.actor ?? '—'}</td>
          </tr>)}</tbody>
        </table></div>}
      <nav>{page > 1 && <Link href={'?page='+(page-1)}>← Newer movements </Link>}
        {(history.data?.length ?? 0)>50 && <Link href={'?page='+(page+1)}>Older movements →</Link>}</nav>
    </section>
  </main>;
}
