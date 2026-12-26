import Link from 'next/link';
import { requireRole } from '@/lib/auth/authorization';
import { requireStaffAdminClient } from '@/lib/staff/admin';
import { todayInIST } from '../../istDate';
import StaffActionForm from '../StaffActionForm';
import { adjustAccountAction } from '../operational-actions';
import styles from '../StaffOperationalViews.module.css';
import InvoiceLines, { type Charge } from './InvoiceLines';

const currency = new Intl.NumberFormat('en-IN', { style:'currency', currency:'INR' });
const money = (value: number) => currency.format(value);
type Line = Charge & { tax_rate: number; line_total: number };
type Bill = {
  id: string; invoice_number: string; customer_name: string; total_amount: number; credited: number;
  status: string; issue_date: string; tax_amount: number; invoice_items: Line[];
  invoice_credits: { credit_number: number; amount: number; reason: string; posted_at: string; actor: string }[];
  payments: { id: string; status: string; payment_date: string; amount: number; method: string; reference: string | null;
    receipt_matches: { reference: string; actor: string } | null }[];
};
function Adjustment({ id, credit }: { id: string; credit: boolean }) {
  return <StaffActionForm operationRequest action={adjustAccountAction} className={styles.form}
    submitLabel={credit ? 'Post credit note' : 'Match payment'}>
    <input type="hidden" name="target_id" value={id} />
    <input type="hidden" name="operation" value={credit ? 'credit' : 'match'} />
    <label className={styles.field}>{credit ? 'Credit amount (₹)' : 'Statement amount (₹)'}
      <input name="amount" required min="0.01" step="0.01" type="number" /></label>
    <label className={styles.field}>{credit ? 'Reason for credit' : 'Unique statement reference'}
      <input name="detail" required maxLength={credit ? 200 : 120} /></label>
  </StaffActionForm>;
}
function Entry({ bill }: {bill: Bill}) {
  const receipts = bill.payments.filter(p=>p.status==='recorded');
  const paid = receipts.reduce((n,p)=>n+Math.round(p.amount*100),0);
  const balance = (Math.round(bill.total_amount*100)-Math.round(bill.credited*100)-paid)/100;
  const open = ['issued','partially_paid','overdue'].includes(bill.status);
  return <article className={styles.jobCard}>
    <h3>{bill.invoice_number} · {bill.customer_name}</h3>
    <p>{bill.issue_date} · {bill.credited && bill.status==='paid' ? 'Settled with credit' : bill.status}</p>
    {bill.invoice_items.map(item=><p key={item.id}>{item.description} · {item.quantity} × {money(item.unit_price)} · {item.tax_rate}% tax · {money(item.line_total)}</p>)}
    <div className={styles.financialLine}><span>Gross {money(bill.total_amount)}</span><span>Tax {money(bill.tax_amount)}</span>
      <span>Credits {money(bill.credited)}</span><span>Received {money(paid/100)}</span><strong>Due {money(open ? balance : 0)}</strong></div>
    {bill.invoice_credits.map(c=><details key={c.credit_number}><summary>Credit #{c.credit_number} · {money(c.amount)}</summary>
      <p>{c.reason} · {c.posted_at} · {c.actor}</p></details>)}
    {open && balance>0 && <details><summary>Credit unpaid balance</summary>
      <p>Reduces the amount due. The original invoice and its tax remain unchanged.</p>
      <Adjustment id={bill.id} credit /></details>}
    {receipts.map(p=><details key={p.id}><summary>{p.payment_date} · {p.method} · {money(p.amount)} · {p.receipt_matches ? 'Matched' : 'Awaiting reconciliation'}</summary>
      <p>Payment reference {p.reference || '—'}</p>
      {p.receipt_matches ? <p>Matched to {p.receipt_matches.reference} by {p.receipt_matches.actor}</p> :
        <Adjustment id={p.id} credit={false} />}</details>)}
  </article>;
}

export default async function Billing({searchParams}: {searchParams: Promise<{ page?: string; jobs?: string }>}) {
  await requireRole(['accounting_manager']);
  const { admin } = await requireStaffAdminClient(['accounting_manager']);
  const params = await searchParams;
  const offset = (n?: string) => Math.min(1000000,Math.max(0,(Math.trunc(Number(n)) || 1)-1))*20;
  const start = offset(params.page), jobStart = offset(params.jobs);
  const [report, jobs, bills] = await Promise.all([
    admin.from('billing_overview').select('*').single(),
    admin.from('workshop_job_cards').select('id,customer_name,vehicle_model,completed_at,appointment_id,invoices!left(id)')
      .eq('status','completed').is('invoices',null).order('completed_at',{ascending:false}).order('id').range(jobStart,jobStart+20),
    admin.from('invoices').select('id,invoice_number,customer_name,total_amount,credited,status,issue_date,tax_amount,invoice_items(id,description,quantity,unit_price,tax_rate,line_total),invoice_credits(credit_number,amount,reason,posted_at,actor),payments(id,status,payment_date,amount,method,reference,receipt_matches(reference,actor))')
      .order('created_at',{ascending:false}).order('id').range(start,start+20),
  ]);
  const queue = jobs.data?.slice(0,20) ?? [];
  const charges = queue.length ? await admin.from('job_charges').select('*').in('job_id',queue.map(j=>j.id)).order('id') : null;
  const today = todayInIST();
  return <main className={styles.page}>
    <header className={styles.header}><div><Link href="/dashboard/staff">← Billing and payment collection</Link>
      <h1>Accounts register</h1><p>All issued invoices · original tax before credits · recorded payments only</p></div></header>
    {report.error || !report.data ? <p role="alert">Report unavailable.</p> : <div className={styles.metrics}>
      {Object.entries({billed:'Gross billed',tax:'Invoice tax',credits:'Credits',received:'Payments received',reconciled:'Reconciled',
        unmatched:'Unmatched',outstanding:'Outstanding',overdue:'Past due'}).map(([k,title])=>
        <article className={styles.metric} key={k}><span>{title}</span><strong>{money(report.data[k])}</strong></article>)}
    </div>}
    <details className={styles.section}><summary>Create a manual itemized invoice</summary><InvoiceLines today={today} /></details>
    <section className={styles.section}><h2>Completed jobs awaiting billing</h2>
      {jobs.error || charges?.error || (charges?.data?.length ?? 0)>=1000 ? <p role="alert">Job charges unavailable or incomplete.</p> :
        queue.length ? queue.map(job=>{
          const lines = charges?.data?.filter(l=>l.job_id===job.id) ?? [];
          return <details key={job.id}><summary>{job.customer_name} · {job.vehicle_model} · {lines.length} items</summary>
            <p>Job {job.id} · Visit {job.appointment_id ?? 'Walk-in'}</p>
            {lines.length ? <InvoiceLines today={today} job={job.id} charges={lines} /> : <p>No recorded labour or issued parts.</p>}
          </details>;
        }) : <p>No unbilled completed jobs.</p>}
      {jobStart>0 && <Link href={'?jobs='+jobStart/20}>← Newer jobs </Link>}
      {(jobs.data?.length ?? 0)>20 && <Link href={'?jobs='+(jobStart/20+2)}>Older jobs →</Link>}
    </section>
    <section className={styles.section}><h2>Invoice lines and payment matching</h2>
      {bills.error || !bills.data ? <p role="alert">Register unavailable.</p> :
        <div className={styles.cardList}>{(bills.data.slice(0,20) as unknown as Bill[]).map(bill=><Entry key={bill.id} bill={bill} />)}</div>}
      {start>0 && <Link href={'?page='+start/20}>← Newer invoices </Link>}
      {(bills.data?.length ?? 0)>20 && <Link href={'?page='+(start/20+2)}>Older invoices →</Link>}
    </section>
  </main>;
}
