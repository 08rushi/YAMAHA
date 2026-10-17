'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { signOutAction } from '@/app/login/actions';
import { createPublicRequestAction } from '@/app/request/actions';
import { getDashboardRequestsAction, updateDashboardRequestStatusAction, type DashboardRequest } from './request-actions';
import type { AccountRole } from '@/lib/auth/authorization';
import styles from './demo-dashboard.module.css';

type RequestType = 'Test Ride' | 'Service Booking' | 'Finance Consultation' | 'Spare Parts' | 'Accessories';
type Profile = { full_name: string | null; email: string; role: AccountRole };
const roleLabels: Record<AccountRole, string> = { owner: 'Showroom Owner', sales_consultant: 'Sales Consultant', service_advisor: 'Service Advisor', customer: 'Customer' };
const requestTypes: RequestType[] = ['Test Ride', 'Service Booking', 'Finance Consultation', 'Spare Parts', 'Accessories'];

export default function DemoDashboard({ profile }: { profile: Profile }) {
  const [requests, setRequests] = useState<DashboardRequest[]>([]);
  const [notice, setNotice] = useState('');
  const [loadError, setLoadError] = useState('');
  const [type, setType] = useState<RequestType>('Test Ride');
  const [model, setModel] = useState('Yamaha YZF-R15M');
  const [phone, setPhone] = useState('');
  const [date, setDate] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  async function refresh() {
    const result = await getDashboardRequestsAction();
    setRequests(result.requests);
    setLoadError(result.error || '');
  }
  useEffect(() => { void refresh(); }, []);

  const visibleRequests = useMemo(() => {
    if (profile.role === 'customer') return requests.filter(r => r.email.toLowerCase() === profile.email.toLowerCase());
    if (profile.role === 'sales_consultant') return requests.filter(r => ['Test Ride', 'Finance Consultation', 'Accessories'].includes(r.type));
    if (profile.role === 'service_advisor') return requests.filter(r => ['Service Booking', 'Spare Parts'].includes(r.type));
    return requests;
  }, [profile.email, profile.role, requests]);

  async function submitRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setNotice(''); setLoadError('');
    const result = await createPublicRequestAction({ type, name: profile.full_name || 'Demo Customer', email: profile.email, phone, model, date, notes });
    setBusy(false);
    if (result.error) { setLoadError(result.error); return; }
    setNotice('Request saved to the shared showroom database. Reference: ' + (result.reference || 'submitted'));
    setPhone(''); setDate(''); setNotes('');
    await refresh();
  }

  async function updateStatus(id: string, status: DashboardRequest['status']) {
    const result = await updateDashboardRequestStatusAction(id, status);
    if (result.error) { setLoadError(result.error); return; }
    setNotice('Request status updated in the shared database.');
    await refresh();
  }

  const isCustomer = profile.role === 'customer';
  const canCreate = isCustomer || profile.role === 'owner';
  const title = profile.role === 'owner' ? 'Showroom overview' : isCustomer ? 'My requests' : 'Request work queue';

  return <main className={styles.page}>
    <header className={styles.topbar}><Link href="/" className={styles.brand}>YAMAHA <span>SHOWROOM PORTAL</span></Link>
      <div className={styles.userArea}><div><strong>{profile.full_name || 'Demo User'}</strong><small>{roleLabels[profile.role]} · {profile.email}</small></div><form action={signOutAction}><button className={styles.secondaryButton}>Exit demo</button></form></div>
    </header>
    <div className={styles.banner}><strong>Shared request queue</strong><span>Requests are saved in the Supabase database and can appear across browsers and staff dashboards. Demo sign-in is for local testing only; it is not production authentication.</span></div>
    <section className={styles.heading}><p>YAMAHA SHOWROOM · WORKSPACE</p><h1>{title}</h1><span>Shared request queue for customer enquiries and staff follow-up.</span></section>
    <section className={styles.metrics}>
      <article><small>Visible requests</small><strong>{visibleRequests.length}</strong></article>
      <article><small>New</small><strong>{visibleRequests.filter(r => r.status === 'New').length}</strong></article>
      <article><small>In progress</small><strong>{visibleRequests.filter(r => r.status === 'In Progress').length}</strong></article>
      <article><small>Completed</small><strong>{visibleRequests.filter(r => r.status === 'Completed').length}</strong></article>
    </section>
    {loadError && <div className={styles.banner} role="alert"><strong>Action needed</strong><span>{loadError}</span></div>}
    <div className={styles.columns}>
      {canCreate && <section className={styles.panel}>
        <div className={styles.panelHeading}><div><p>REQUEST INTAKE</p><h2>Create a request</h2></div><span>Shared database</span></div>
        <form className={styles.form} onSubmit={submitRequest}>
          <label>Request type<select value={type} onChange={e => setType(e.target.value as RequestType)}>{requestTypes.map(item => <option key={item}>{item}</option>)}</select></label>
          <label>Motorcycle / scooter<select value={model} onChange={e => setModel(e.target.value)}><option>Yamaha YZF-R15M</option><option>Yamaha R15 V4</option><option>Yamaha MT-15 V2</option><option>Yamaha Aerox 155</option><option>Yamaha RayZR 125</option><option>Yamaha Fascino 125</option><option>Other / not sure</option></select></label>
          <label>Contact mobile<input value={phone} onChange={e => setPhone(e.target.value)} type="tel" pattern="[6-9][0-9]{9}" placeholder="10-digit mobile number" required /></label>
          <label>Preferred date<input value={date} onChange={e => setDate(e.target.value)} type="date" min={new Date().toISOString().slice(0, 10)} required={type === 'Service Booking'} /></label>
          <label className={styles.fullWidth}>Notes / preferences<textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3} maxLength={1000} placeholder="Preferred time, model variant, symptoms, or questions…" /></label>
          <button className={styles.primaryButton} type="submit" disabled={busy}>{busy ? 'Saving…' : 'Submit request'} <span>→</span></button>
          <p className={styles.helper}>This creates a real request record for the showroom team. It does not confirm a booking.</p>
        </form>
      </section>}
      <section className={styles.panel + (!canCreate ? ' ' + styles.widePanel : '')}>
        <div className={styles.panelHeading}><div><p>REQUEST TRACKER</p><h2>{isCustomer ? 'Your submitted requests' : 'Requests to process'}</h2></div><span>{visibleRequests.length} records</span></div>
        {visibleRequests.length === 0 ? <div className={styles.empty}><span>◇</span><h3>No requests yet</h3><p>{isCustomer ? 'Submit a request to see it here after saving.' : 'Customer website requests will appear here as they arrive.'}</p></div> :
        <div className={styles.requestList}>{visibleRequests.map(request => <article key={request.id} className={styles.requestCard}>
          <div className={styles.requestTop}><span className={styles.type}>{request.type}</span><span className={styles.status} data-status={request.status}>{request.status}</span></div>
          <h3>{request.model}</h3><p className={styles.requestMeta}>{request.id.slice(0, 8).toUpperCase()} · {new Date(request.createdAt).toLocaleString('en-IN')}</p>
          <dl><div><dt>Customer</dt><dd>{request.name}</dd></div><div><dt>Email</dt><dd>{request.email}</dd></div><div><dt>Phone</dt><dd>{request.phone}</dd></div>{request.date && <div><dt>Preferred date</dt><dd>{request.date}</dd></div>}{request.notes && <div className={styles.notes}><dt>Notes</dt><dd>{request.notes}</dd></div>}</dl>
          {!isCustomer && <label className={styles.statusControl}>Update status<select value={request.status} onChange={e => void updateStatus(request.id, e.target.value as DashboardRequest['status'])}><option>New</option><option>In Progress</option><option>Contacted</option><option>Completed</option></select></label>}
        </article>)}</div>}
        <button type="button" className={styles.clearButton} onClick={() => void refresh()}>Refresh requests</button>
      </section>
    </div>
    <footer className={styles.footer}><div><Link href="/request">Open public request form</Link><span> · </span><Link href="/">Return to public showroom</Link></div><span>Shared showroom database · development demo login</span></footer>
    {notice && <div className={styles.toast} role="status">{notice}</div>}
  </main>;
}
