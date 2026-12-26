import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { reportFor, labels, metrics, type Metric, type Filters } from './report';
import { periods } from './period';
import s from './report.module.css';

const rupees = new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'});
const money = (n:number) => rupees.format(n);
const show = (key:Metric,n:number) => ['billed','receipts','credits'].includes(key) ? money(n) : n.toLocaleString('en-IN');

export default async function Analytics({searchParams}:{searchParams:Promise<Filters>}) {
  const params = await searchParams;
  const {data,range,page,error} = await reportFor(params);
  const delivery = data ? await (await createSupabaseServerClient()).rpc("notice_delivery_summary") : null;
  const query = range ? new URLSearchParams({period:'custom',from:range.begin,to:range.end}).toString() : '';
  const high = Math.max(1,...(data?.days.map(d=>Math.max(d.amounts.receipts??0,d.amounts.billed??0))??[]));
  return <main className={s.page}>
    <Link href="/dashboard/owner">← Owner dashboard</Link>
    <header><div><small>SHOWROOM / OWNER</small><h1>Business analytics</h1></div>
      {range && <a href={'/dashboard/owner/analytics/export?'+query}>Download daily CSV ↓</a>}</header>
    <nav>{periods.slice(0,-1).map(period=><Link key={period} href={'?period='+period}
      aria-current={(params.period??'month')===period?'page':undefined}>{period==='day'?'Today':period+' to date'}</Link>)}</nav>
    <form key={query}><input type="hidden" name="period" value="custom"/>
      <label>From<input type="date" required name="from" defaultValue={range?.begin}/></label>
      <label>Through<input type="date" required name="to" defaultValue={range?.end}/></label>
      <button>Apply dates</button></form>
    {!data ? <p role="alert">{error}</p> : <>
      <p>{range.begin} – {range.end} IST · Compared with {range.previous} – {range.previousEnd}</p>
      <div className={s.grid}>{metrics.map(k=><article key={k}>{labels[k]}
        <strong>{show(k,data.current[k]??0)}</strong><small>Previous {show(k,data.prior[k]??0)}</small></article>)}</div>
      <p>Lead conversion counts current outcomes of leads created in the period. Visits use scheduled dates, including cancellations.
        Invoices use issue dates, receipts use payment dates and credits use posting dates. These figures measure activity and cash collection. Profit requires verified costs.</p>
      <section><h2>Email activity · all time</h2>
        <p>Accepted means the relay received the email. Inbox delivery is unconfirmed.</p>
        {delivery?.error ? <p>Delivery totals unavailable.</p> : !delivery?.data?.length ? <p>No email attempts yet.</p> :
          delivery.data.map((row:{category:string;state:string;total:number})=><p key={row.category+row.state}>{row.category} · {row.state} · {row.total}</p>)}
      </section>
      <section><h2>Daily activity</h2><p>Blue bars show invoices. Teal bars show payments. Both use the same scale.</p>
        <div className={s.scroll} tabIndex={0} role="region" aria-label="Daily showroom activity"><table>
          <thead><tr><th>Date</th>{metrics.map(k=><th key={k}>{labels[k]}</th>)}</tr></thead>
          <tbody>{data.days.slice().reverse().map(d=><tr key={d.day}><th>{d.day}</th>{metrics.map(k=>
            <td key={k}>{show(k,d.amounts[k]??0)}{(k==='billed'||k==='receipts')&&<i style={{width:(d.amounts[k]??0)*100/high+'%',background:k==='billed'?'#74acff':'#39d6bb'}}/>}</td>)}</tr>)}</tbody>
        </table></div>
      </section>
      <div className={s.split}>
        <section><h2>Lead sources</h2><p>Top ten by lead volume</p>
          {!data.sources.length && <p>No leads during this period.</p>}
          {data.sources.map(row=><article key={row.source}>{row.source}
            <strong>{row.converted} of {row.leads} converted</strong><small>{(row.converted*100/row.leads).toFixed(1)}% conversion</small></article>)}
        </section>
        <section><h2>Live alerts</h2><p>Current workload across all dates</p>
          <p>{data.alerts.unassigned} unassigned leads · {data.alerts.pending} pending visits · {data.alerts.waiting} jobs waiting for parts</p>
          <p>{money(data.accounts.outstanding)} outstanding · {money(data.accounts.overdue)} overdue · {money(data.accounts.unmatched)} awaiting reconciliation</p>
          <h2>Current inventory</h2><p>{data.inventory.vehicles} available vehicles · {data.inventory.units} parts on hand · {data.inventory.reserved} reserved</p>
          <p>{data.inventory.low} items at or below reorder level. Up to ten largest shortages shown.</p>
          {data.alerts.low.map(p=><article key={p.part_code}>{p.name} · {p.part_code}<br/>{p.available} free · reorder at {p.reorder_level}</article>)}
        </section>
      </div>
      <section><h2>Staff activity</h2><p>Current assignees for leads, assigned mechanics for completed work, and the staff who recorded invoices and payments.</p>
        <div className={s.scroll} tabIndex={0} role="region" aria-label="Staff activity"><table><thead><tr><th>Staff</th><th>Role</th>
          <th>Leads</th><th>Converted</th><th>Jobs completed</th><th>Parts issued</th><th>Invoiced</th><th>Receipts</th></tr></thead>
          <tbody>{data.team.map((row,i)=><tr key={i}><th>{row.name}{!row.is_active && ' (inactive)'}</th><td>{row.role.replaceAll('_',' ')}</td>
            <td>{row.amounts.leads??0}</td><td>{row.amounts.converted??0}</td><td>{row.amounts.completed??0}</td><td>{row.amounts.issued??0}</td>
            <td>{money(row.amounts.billed??0)}</td><td>{money(row.amounts.receipts??0)}</td></tr>)}</tbody></table></div>
        <nav>{page>1 && <Link href={'?'+query+'&page='+(page-1)}>← Previous</Link>}Page {page}
          {page*20<(data.team[0]?.team_size??0) && <Link href={'?'+query+'&page='+(page+1)}>Next →</Link>}</nav>
      </section>
    </>}
  </main>;
}
