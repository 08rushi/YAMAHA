import { Fragment, type ReactNode } from 'react';
import Link from 'next/link';
import StaffActionForm from './StaffActionForm';
import { signOutAction } from '@/app/login/actions';
import styles from './StaffOperationalViews.module.css';
import { todayInIST } from '../istDate';
import { statusLabel } from '../statusLabels';
import { versionedKey } from '../versionKey';
import { formatPaise, summarizeInvoices } from './invoiceAmounts';
import {
  claimWorkshopJobCardAction,
  consumeJobCardPartAction,
  createFinanceApplicationAction,
  createInvoiceAction,
  reviewInvoiceAction,
  recordLabourAction,
  createSparePartAction,
  createVehicleStockAction,
  recordInvoicePaymentAction,
  updateFinanceApplicationAction,
  updateSparePartStockAction,
  updateVehicleStockAction,
  updateMechanicJobCardAction,
} from './operational-actions';
type Profile = { id: string; email: string; full_name: string | null; role: string };
type Vehicle = { id: string; model: string; variant: string; color: string; stock_code: string; quantity: number; indicative_price: number | null; status: string; updated_at: string };
type Part = { id: string; part_code: string; name: string; category: string; unit_price: number; stock_quantity: number; reserved_quantity?: number; reorder_level: number; updated_at: string };
type Job = {
  job_reservations?: { part_id: string; units: number }[];
  job_labour?: { id: string; description: string; units: number; rate: number }[];
  job_card_parts?: { id: string; spare_part_id: string; quantity: number; unit_price: number }[];
 id: string; customer_name: string; phone: string; vehicle_model: string; registration_number: string | null; complaint: string; diagnosis: string | null; status: string; priority: string; scheduled_for: string | null; mechanic_notes: string | null; assigned_mechanic: string | null; updated_at: string };
type Finance = { id: string; customer_name: string; phone: string; vehicle_model: string; lender_name: string | null; requested_amount: number; down_payment: number; tenure_months: number; status: string; notes: string | null; created_at: string; updated_at: string };
type Payment = { id: string; amount: number; payment_date: string; method: string; status: string };
type Invoice = { credited?: number; review_version: number; verified_account: string | null; verified_visit: string | null; released_at: string | null; id: string; invoice_number: string; customer_name: string; phone: string | null; invoice_type: string; status: string; issue_date: string; due_date: string | null; subtotal: number; tax_amount: number; total_amount: number; payments: Payment[] };

function money(value: number | null | undefined) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value || 0));
}
function date(value: string | null) {
  return value ? new Date(value + (value.length === 10 ? 'T00:00:00' : '')).toLocaleDateString('en-IN') : '—';
}
function Header({ profile, eyebrow, title, description }: { profile: Profile; eyebrow: string; title: string; description: string }) {
  return <><a className={styles.skipLink} href="#operations-main">Skip to dashboard content</a><nav className={styles.topbar} aria-label="Account"><Link href="/">UNIQUE YAMAHA - DMS</Link><span>{profile.full_name || profile.email}</span><form action={signOutAction}><button type="submit">Sign out</button></form></nav><header className={styles.header}><div><span className={styles.eyebrow}>{eyebrow}</span><h1>{title}</h1><p>{description}</p></div><div className={styles.identity}><span>{profile.full_name || profile.email}</span><small>{statusLabel(profile.role)}</small></div></header></>;
}
function Metric({ label, value, note }: { label: string; value: string | number; note: string }) {
  return <article className={styles.metric}><span>{label}</span><strong>{value}</strong><small>{note}</small></article>;
}
function Section({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return <section className={styles.section}><div className={styles.sectionHead}><div><h2>{title}</h2><p>{description}</p></div></div>{children}</section>;
}
function Empty({ children }: { children: ReactNode }) {
  return <div className={styles.empty}>{children}</div>;
}
function Table({ caption, children }: { caption: string; children: ReactNode }) {
  return <div className={styles.tableWrap}><table className={styles.table}><caption className={styles.srOnly}>{caption}</caption>{children}</table></div>;
}
function Field({ label, name, type = 'text', required = false, defaultValue, min, max, step }: { label: string; name: string; type?: string; required?: boolean; defaultValue?: string | number; min?: string; max?: string; step?: string }) {
  return <label className={styles.field}><span>{label}</span><input name={name} type={type} required={required} defaultValue={defaultValue} min={min} max={max} step={step} /></label>;
}
type SelectOption = string | { value: string; label: string };
function SelectField({ label, name, options, defaultValue }: { label: string; name: string; options: SelectOption[]; defaultValue?: string }) {
  const items = options.map(option => typeof option === 'string' ? { value: option, label: statusLabel(option) } : option);
  return <label className={styles.field}><span>{label}</span><select name={name} defaultValue={defaultValue || items[0]?.value}>{items.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>;
}
/** Compact inputs for per-record (inline) forms. The visible label is short; the screen-reader label names the record. */
function RowField({ label, context, name, defaultValue }: { label: string; context: string; name: string; defaultValue: number }) {
  return <label className={styles.rowField}><span>{label}<span className={styles.srOnly}> for {context}</span></span><input name={name} type="number" min="0" step="1" required defaultValue={defaultValue} /></label>;
}
function RowSelect({ label, context, name, options, defaultValue }: { label: string; context: string; name: string; options: string[]; defaultValue: string }) {
  const items = options.includes(defaultValue) ? options : [defaultValue, ...options];
  return <label className={styles.rowField}><span>{label}<span className={styles.srOnly}> for {context}</span></span><select name={name} defaultValue={defaultValue}>{items.map(option => <option key={option} value={option}>{statusLabel(option)}</option>)}</select></label>;
}
/**
 * The concurrency token (contract C-1 / C-2). It is the exact `updated_at` string the server sent, passed through
 * untouched: converting it with `new Date()` would drop PostgreSQL's microseconds and make every save look like a
 * conflict. Rendered only when the page supplies it; the server decides whether to enforce it.
 */
function ConcurrencyToken({ updatedAt }: { updatedAt?: string }) {
  return updatedAt ? <input type="hidden" name="expected_updated_at" value={updatedAt} /> : null;
}

function TextArea({ label, name, required = false, defaultValue }: { label: string; name: string; required?: boolean; defaultValue?: string }) {
  return <label className={styles.field}><span>{label}</span><textarea name={name} rows={3} required={required} defaultValue={defaultValue} /></label>;
}

export function InventoryManagerDashboard({ profile, vehicles, parts, loadError }: { profile: Profile; vehicles: Vehicle[] | null; parts: Part[] | null; loadError?: string }) {
  return <main className={styles.page} id="operations-main" tabIndex={-1}>
    <Header profile={profile} eyebrow="Dealer operations / Inventory" title="Inventory Control" description="Manage showroom vehicle stock, spare parts availability and replenishment." />
    {loadError && <div className={styles.alert} role="alert">{loadError}</div>}
    <p className={styles.section}><Link href="/dashboard/staff/records">Inventory report and stock history →</Link></p>
    {(vehicles?.length === 500 || parts?.length === 500) && (
      <p className={styles.alert} role="note">Totals cover the records shown. Each list displays up to 500 records.</p>
    )}
    {(vehicles || parts) && (
      <div className={styles.metrics}>
        {vehicles && <>
          <Metric label="Vehicle stock units" value={vehicles.reduce((sum, item) => sum + item.quantity, 0)} note={vehicles.length + ' stock records'} />
          <Metric label="Available vehicles" value={vehicles.filter(v => v.status === 'available').reduce((sum, item) => sum + item.quantity, 0)} note="Units ready for sale" />
        </>}
        {parts && <>
          <Metric label="Spare part SKUs" value={parts.length} note="Active catalogue" />
          <Metric label="Low stock alerts" value={parts.filter(p => p.stock_quantity - (p.reserved_quantity ?? 0) <= p.reorder_level).length} note="At or below reorder level" />
        </>}
      </div>
    )}
    {vehicles && <Section title="Vehicle stock" description="Current showroom units and indicative ex-showroom prices."><Table caption="Showroom vehicle stock"><thead><tr><th scope="col">Model / variant</th><th scope="col">Stock code</th><th scope="col">Colour</th><th scope="col">Units</th><th scope="col">Indicative price</th><th scope="col">Status</th><th scope="col">Adjust stock</th></tr></thead><tbody>{vehicles.map(v => <tr key={v.id}><td><strong>{v.model}</strong><small>{v.variant}</small></td><td>{v.stock_code}</td><td>{v.color || '—'}</td><td>{v.quantity}</td><td>{v.indicative_price ? money(v.indicative_price) : 'Price on enquiry'}</td><td><span className={styles.status}>{statusLabel(v.status)}</span></td><td><StaffActionForm key={versionedKey(v.id, v.updated_at)} action={updateVehicleStockAction} submitLabel="Save" className={styles.rowForm}><input type="hidden" name="id" value={v.id} /><ConcurrencyToken updatedAt={v.updated_at} /><RowField label="Quantity" context={[v.model, v.variant, v.stock_code].filter(Boolean).join(' / ')} name="quantity" defaultValue={v.quantity} /><RowSelect label="Status" context={[v.model, v.variant, v.stock_code].filter(Boolean).join(' / ')} name="status" options={['available','reserved','sold','inactive']} defaultValue={v.status} /></StaffActionForm></td></tr>)}</tbody></Table>{!vehicles.length && <Empty>No vehicle stock records yet. Add showroom stock to begin.</Empty>}</Section>}
    {(vehicles || parts) && <div className={vehicles && parts ? styles.twoColumns : undefined}>
      {vehicles && <Section title="Add vehicle stock" description="Create a stock record for a model and variant."><StaffActionForm action={createVehicleStockAction} submitLabel="Add vehicle stock" className={styles.form}><Field label="Model" name="model" required /><Field label="Variant" name="variant" /><Field label="Colour" name="color" /><Field label="Stock code" name="stock_code" required /><Field label="Quantity" name="quantity" type="number" min="0" defaultValue={1} /><Field label="Indicative price (₹)" name="indicative_price" type="number" min="0" step="100" required /></StaffActionForm></Section>}
      {parts && <Section title="Add spare part" description="Register a part and its opening stock."><StaffActionForm action={createSparePartAction} submitLabel="Add spare part" className={styles.form}><Field label="Part code" name="part_code" required /><Field label="Part name" name="name" required /><Field label="Category" name="category" /><Field label="Unit price (₹)" name="unit_price" type="number" min="0" step="0.01" required /><Field label="Opening quantity" name="stock_quantity" type="number" min="0" defaultValue={0} /><Field label="Reorder level" name="reorder_level" type="number" min="0" defaultValue={2} /></StaffActionForm></Section>}
    </div>}
    {parts && <Section title="Spare parts inventory" description="Low-stock parts are highlighted for replenishment."><Table caption="Spare parts inventory"><thead><tr><th scope="col">Part</th><th scope="col">Category</th><th scope="col">Unit price</th><th scope="col">Available</th><th scope="col">Reorder at</th><th scope="col">Adjust stock</th></tr></thead><tbody>{parts.map(p => <tr key={p.id}><td><strong>{p.name}</strong><small>{p.part_code}</small></td><td>{p.category}</td><td>{money(p.unit_price)}</td><td><span className={p.stock_quantity - (p.reserved_quantity ?? 0) <= p.reorder_level ? styles.warningStatus : styles.status}>{p.stock_quantity - (p.reserved_quantity ?? 0)}</span><small>{p.reserved_quantity ?? 0} reserved</small></td><td>{p.reorder_level}</td><td><StaffActionForm key={versionedKey(p.id, p.updated_at)} action={updateSparePartStockAction} submitLabel="Save" className={styles.rowForm}><input type="hidden" name="id" value={p.id} /><ConcurrencyToken updatedAt={p.updated_at} /><RowField label="Stock" context={p.name + ' (' + p.part_code + ')'} name="stock_quantity" defaultValue={p.stock_quantity} /><RowField label="Reorder at" context={p.name + ' (' + p.part_code + ')'} name="reorder_level" defaultValue={p.reorder_level} /></StaffActionForm></td></tr>)}</tbody></Table>{!parts.length && <Empty>No spare parts have been registered yet.</Empty>}</Section>}
  </main>;
}

export function MechanicDashboard({ profile, jobs, parts, loadError }: { profile: Profile; jobs: Job[] | null; parts: Part[] | null; loadError?: string }) {
  return <main className={styles.page} id="operations-main" tabIndex={-1}>
    <Header profile={profile} eyebrow="Workshop / Technician" title="My Workshop" description="Review assigned job cards, record diagnosis and track repair progress." />
    {loadError && <div className={styles.alert} role="alert">{loadError}</div>}
    {jobs && <WorkshopQueue profile={profile} jobs={jobs} parts={parts} />}
  </main>;
}

function WorkshopQueue({ profile, jobs, parts }: { profile: Profile; jobs: Job[]; parts: Part[] | null }) {
  const myJobs = jobs.filter(j => j.assigned_mechanic === profile.id);
  const activeMyJobs = myJobs.filter(j => !['completed','cancelled'].includes(j.status));
  const issuableParts = parts?.filter(p => p.stock_quantity > 0);
  const unassigned = jobs.filter(j => !j.assigned_mechanic && !['completed','cancelled'].includes(j.status));
  return <>
    {jobs.length === 200 && <p className={styles.alert} role="note">Counts cover the first 200 job cards loaded, including closed jobs.</p>}
    <div className={styles.metrics}><Metric label="Assigned job cards" value={myJobs.length} note="Loaded cards, including closed jobs" /><Metric label="Active jobs" value={activeMyJobs.length} note="Not yet completed or cancelled" /><Metric label="Awaiting parts" value={activeMyJobs.filter(j => j.status === 'waiting_for_parts').length} note="Parts required" /><Metric label="Completed" value={myJobs.filter(j => j.status === 'completed').length} note="Work completed" /></div>
    <Section title="Available job cards" description="Claim an unassigned job to add it to your work queue.">{unassigned.length ? <div className={styles.cardList}>{unassigned.map(job => <article className={styles.jobCard} key={job.id}><div><strong>{job.vehicle_model}</strong><span>{job.customer_name} · {job.phone}</span><p>{job.complaint}</p></div><StaffActionForm action={claimWorkshopJobCardAction} submitLabel="Claim job" className={styles.inlineForm}><input type="hidden" name="id" value={job.id} /></StaffActionForm></article>)}</div> : <Empty>No unassigned job cards are available.</Empty>}</Section>
    <Section title="My job cards" description="Update progress and record service diagnosis.">
      {activeMyJobs.length ? (
        <div className={styles.cardList}>
          {activeMyJobs.map(job => (
            <article className={styles.jobCard} key={job.id}>
              <div className={styles.jobTop}>
                <div>
                  <span className={styles.eyebrow}>{job.priority} priority · {date(job.scheduled_for)}</span>
                  <h3>{job.vehicle_model}</h3>
                  <p>{job.customer_name} · {job.phone}</p>
                </div>
                <span className={styles.status}>{statusLabel(job.status)}</span>
              </div>
              <p><strong>Customer complaint:</strong> {job.complaint}</p>
              <StaffActionForm action={updateMechanicJobCardAction} submitLabel="Save job progress" className={styles.form}>
                <Fragment key={versionedKey(job.id, job.updated_at)}>
                  <input type="hidden" name="id" value={job.id} />
                  <ConcurrencyToken updatedAt={job.updated_at} />
                  <SelectField label="Job status" name="status"
                    options={['diagnosing','waiting_for_parts','in_progress','quality_check','completed']}
                    defaultValue={job.status === 'queued' ? 'diagnosing' : job.status} />
                  <TextArea label="Diagnosis" name="diagnosis" defaultValue={job.diagnosis ?? ''} />
                  <TextArea label="Mechanic notes" name="mechanic_notes" defaultValue={job.mechanic_notes ?? ''} />
                </Fragment>
              </StaffActionForm>
              <div className={styles.partIssue}>
                <h4>Performed work</h4>
                {job.job_labour?.map(line => <p key={line.id}>{line.description} · {line.units} × {formatPaise(Math.round(line.rate * 100))}</p>)}
                <StaffActionForm operationRequest action={recordLabourAction} submitLabel="Record labour" className={styles.form}>
                  <input type="hidden" name="job_card_id" value={job.id} />
                  <Field label="Work performed" name="description" required />
                  <Field label="Labour units" name="units" type="number" min="0.01" step="0.01" defaultValue={1} required />
                  <Field label="Rate per unit (₹)" name="rate" type="number" min="0" step="0.01" required />
                </StaffActionForm>
                {job.job_card_parts?.map(line => <p key={line.id}>Issued · {parts?.find(p => p.id === line.spare_part_id)?.name ?? line.spare_part_id} × {line.quantity}</p>)}
                {job.job_reservations?.map(line => <p key={line.part_id}>Reserved · {parts?.find(p => p.id === line.part_id)?.name ?? line.part_id} × {line.units}</p>)}
              </div>
              {issuableParts && (
                <div className={styles.partIssue}>
                  <h4>Issue a spare part</h4>
                  {issuableParts.length ? (
                    <>
                    <StaffActionForm operationRequest action={consumeJobCardPartAction} submitLabel="Update reservation" className={styles.inlineForm}>
                      <input type="hidden" name="job_card_id" value={job.id} />
                      <SelectField label="Reservation" name="operation" options={['reserve','release']} />
                      <SelectField label="Stock item" name="spare_part_id" options={issuableParts.map(p => ({
                        value: p.id, label: p.name + ' · ' + (p.stock_quantity - (p.reserved_quantity ?? 0)) + ' free',
                      }))} />
                      <Field label="Units" name="quantity" type="number" min="1" max="100" defaultValue={1} required />
                    </StaffActionForm>
                    <StaffActionForm operationRequest action={consumeJobCardPartAction} submitLabel="Issue part" className={styles.inlineForm}>
                      <input type="hidden" name="job_card_id" value={job.id} />
                      <SelectField label="Part" name="spare_part_id" options={issuableParts.map(p => ({
                        value: p.id, label: p.name + ' (' + p.stock_quantity + ' in stock)',
                      }))} />
                      <Field label="Quantity" name="quantity" type="number" min="1" defaultValue={1} required />
                    </StaffActionForm>
                    </>
                  ) : <small>No spare parts are currently in stock to issue.</small>}
                </div>
              )}
            </article>
          ))}
        </div>
      ) : <Empty>No active job cards are assigned to you.</Empty>}
    </Section>
  </>;
}

const financeStatuses = ['new','documents_pending','submitted','under_review','approved','rejected','disbursed','cancelled'];

export function FinanceManagerDashboard({ profile, applications, loadError }: { profile: Profile; applications: Finance[]; loadError?: string }) {
  return <main className={styles.page} id="operations-main" tabIndex={-1}>
    <Header profile={profile} eyebrow="Retail finance / Applications" title="Finance Desk" description="Track customer finance enquiries, loan applications and lender decisions." />
    {loadError ? (
      <div className={styles.alert} role="alert">{loadError}</div>
    ) : <FinanceApplications applications={applications} />}
  </main>;
}

function FinanceApplications({ applications }: { applications: Finance[] }) {
  return <>
    {applications.length === 500 && (
      <p className={styles.alert} role="note">Counts and totals cover the latest 500 applications.</p>
    )}
    <div className={styles.metrics}>
      <Metric label="Applications" value={applications.length} note="Applications shown" />
      <Metric label="Under review" value={applications.filter(a => ['submitted','under_review','documents_pending'].includes(a.status)).length} note="Awaiting lender action" />
      <Metric label="Approved" value={applications.filter(a => ['approved','disbursed'].includes(a.status)).length} note="Approved or disbursed" />
      <Metric label="Requested finance" value={money(applications.reduce((sum, a) => sum + Number(a.requested_amount), 0))} note="All shown statuses, including cancelled" />
    </div>
    <div className={styles.twoColumns}>
      <Section title="New finance application" description="Record a customer finance requirement."><StaffActionForm action={createFinanceApplicationAction} submitLabel="Create application" className={styles.form}><Field label="Customer name" name="customer_name" required /><Field label="Phone" name="phone" required /><Field label="Email" name="email" type="email" /><Field label="Vehicle model" name="vehicle_model" required /><Field label="Finance partner / lender" name="lender_name" /><Field label="Requested amount (₹)" name="requested_amount" type="number" min="0.01" step="0.01" required /><Field label="Down payment (₹)" name="down_payment" type="number" min="0" step="0.01" defaultValue={0} /><Field label="Tenure (months)" name="tenure_months" type="number" min="1" defaultValue={36} /></StaffActionForm></Section>
      <Section title="Application pipeline" description="Current application status distribution."><div className={styles.pipeline}>{financeStatuses.map(status => <div key={status}><span>{statusLabel(status)}</span><strong>{applications.filter(a=>a.status===status).length}</strong></div>)}</div></Section>
    </div>
    <Section title="Finance applications" description="Update lender progress and internal follow-up notes.">{applications.length ? <div className={styles.cardList}>{applications.map(a => <article className={styles.jobCard} key={a.id}><div className={styles.jobTop}><div><h3>{a.customer_name} · {a.vehicle_model}</h3><p>{a.phone} · {a.lender_name || 'Lender not selected'}</p></div><span className={styles.status}>{statusLabel(a.status)}</span></div><div className={styles.financialLine}><span>Requested <strong>{money(a.requested_amount)}</strong></span><span>Down payment <strong>{money(a.down_payment)}</strong></span><span>Tenure <strong>{a.tenure_months} months</strong></span></div><StaffActionForm action={updateFinanceApplicationAction} submitLabel="Update application" className={styles.form}><Fragment key={versionedKey(a.id, a.updated_at)}><input type="hidden" name="id" value={a.id} /><ConcurrencyToken updatedAt={a.updated_at} /><SelectField label="Application status" name="status" options={financeStatuses} defaultValue={a.status} /><TextArea label="Notes" name="notes" defaultValue={a.notes ?? ''} /></Fragment></StaffActionForm></article>)}</div> : <Empty>No finance applications yet. Add a customer application to start the pipeline.</Empty>}</Section>
  </>;
}

export function AccountingManagerDashboard({ profile, invoices, loadError }: { profile: Profile; invoices: Invoice[]; loadError?: string }) {
  return <main className={styles.page} id="operations-main" tabIndex={-1}>
    <Header profile={profile} eyebrow="Accounts / Receivables" title="Accounts & Billing" description="Issue invoices, record showroom receipts and monitor outstanding balances." />
    <p className={styles.section}><Link href="/dashboard/staff/billing">Itemized invoices, credit notes and reconciliation →</Link></p>
    {loadError ? (
      <div className={styles.alert} role="alert">{loadError}</div>
    ) : <InvoiceRegister invoices={invoices} />}
  </main>;
}

function InvoiceRegister({ invoices }: { invoices: Invoice[] }) {
  const { rows, billed, received, outstanding } = summarizeInvoices(invoices);
  return <>
    {rows.length === 500 && (
      <p className={styles.alert} role="note">Counts and totals cover only the 500 invoices shown.</p>
    )}
    <div className={styles.metrics}>
      <Metric label="Invoice records" value={rows.length} note="Invoices in the register" />
      <Metric label="Total billed" value={formatPaise(billed)} note="Excluding drafts and cancelled invoices" />
      <Metric label="Payments received" value={formatPaise(received)} note="Recorded receipts for invoices shown" />
      <Metric label="Outstanding" value={formatPaise(outstanding)} note="Unpaid balances on issued invoices" />
    </div>
    <Section title="Create invoice" description="Issue a showroom invoice with one initial line item."><StaffActionForm invoiceRequest action={createInvoiceAction} submitLabel="Create and issue invoice" className={styles.form}><div className={styles.formGrid}><Field label="Customer name" name="customer_name" required /><Field label="Phone" name="phone" /><SelectField label="Invoice type" name="invoice_type" options={['vehicle','service','parts','other']} /><Field label="Issue date" name="issue_date" type="date" required defaultValue={todayInIST()} /><Field label="Due date" name="due_date" type="date" /><Field label="Description" name="description" required /><Field label="Quantity" name="quantity" type="number" min="0.01" step="0.01" defaultValue={1} required /><Field label="Unit price (₹)" name="unit_price" type="number" min="0" step="0.01" required /><Field label="Tax rate (%)" name="tax_rate" type="number" min="0" max="100" step="0.01" defaultValue={0} /></div><TextArea label="Notes" name="notes" /></StaffActionForm></Section>
    <Section title="Invoice register" description="Record payments against issued invoices and review balances.">
      {rows.length ? (
        <div className={styles.cardList}>
          {rows.map(({ invoice, total, received, balance, credits }) => (
            <article className={styles.jobCard} key={invoice.id}>
              <div className={styles.jobTop}>
                <div>
                  <span className={styles.eyebrow}>{invoice.invoice_number} · {invoice.invoice_type}</span>
                  <h3>{invoice.customer_name}</h3>
                  <p>{invoice.phone || 'No phone'} · Issued {date(invoice.issue_date)} · Due {date(invoice.due_date)}</p>
                </div>
                <span className={styles.status}>{invoice.status === 'paid' && credits ? 'Settled with credit' : statusLabel(invoice.status)}</span>
              </div>
              <div className={styles.financialLine}>
                <span>Total <strong>{formatPaise(total)}</strong></span>
                {credits > 0 && <span>Credits <strong>{formatPaise(credits)}</strong></span>}
                <span>Received <strong>{formatPaise(received)}</strong></span>
                <span>Balance <strong>{formatPaise(balance)}</strong></span>
              </div>
              {invoice.review_version != null && (
                <details key={invoice.review_version}>
                  <summary>Customer access · {invoice.released_at ? 'Released' : invoice.verified_account ? 'Verified, private' : 'Private'}</summary>
                  {invoice.verified_account && <p style={{ overflowWrap: 'anywhere' }}>Account {invoice.verified_account}
                    {invoice.verified_visit && <> · Visit {invoice.verified_visit}</>}</p>}
                  {(['verify', 'release', 'withdraw'] as const).map(action => {
                    const verified = Boolean(invoice.verified_account);
                    if (action === 'withdraw' ? !verified && !invoice.released_at :
                      invoice.released_at || ['cancelled', 'draft'].includes(invoice.status) || (action === 'release') !== verified) return null;
                    const label = action === 'verify' ? 'Verify account' : action === 'release' ? 'Release to customer' : 'Withdraw access and clear verification';
                    return (
                      <StaffActionForm key={action} action={reviewInvoiceAction} submitLabel={label} className={styles.form}>
                        <input type="hidden" name="invoice_id" value={invoice.id} />
                        <input type="hidden" name="review_action" value={action} />
                        <input type="hidden" name="revision" value={invoice.review_version} />
                        {action === 'verify' && <>
                          <Field label="Customer account ID" name="account" required />
                          {invoice.invoice_type === 'service' && <Field label="Completed visit ID" name="visit" required />}
                          <Field label="Verification reference (no personal details)" name="evidence" required />
                        </>}
                        <label><input type="checkbox" required name="confirmed" value="yes" /> {action === 'verify'
                          ? 'I verified the account against the sale or service record.' : 'I confirm this decision.'}</label>
                      </StaffActionForm>
                    );
                  })}
                </details>
              )}
              {balance > 0 && (
                <StaffActionForm paymentRequest action={recordInvoicePaymentAction} submitLabel="Record payment" className={styles.inlineForm}>
                  <input type="hidden" name="invoice_id" value={invoice.id} />
                  <Field label="Amount (₹)" name="amount" type="number" min="0.01" max={(balance / 100).toFixed(2)} step="0.01" required />
                  <Field label="Payment date" name="payment_date" type="date" defaultValue={todayInIST()} required />
                  <SelectField label="Method" name="method" options={['upi','cash','card','bank_transfer','cheque','other']} />
                  <Field label="Reference" name="reference" />
                </StaffActionForm>
              )}
            </article>
          ))}
        </div>
      ) : <Empty>No invoices yet. Create an invoice to begin tracking receivables.</Empty>}
    </Section>
  </>;
}
