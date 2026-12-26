'use client';

import { useEffect, useId, useMemo, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { signOutAction } from '@/app/login/actions';
import StaffActionForm from './StaffActionForm';
import { updateSalesLeadAction, claimSalesLeadAction } from './actions';
import styles from './StaffDashboard.module.css';
import { statusLabel } from '../statusLabels';

interface Lead {
  id: string;
  customer_name: string;
  email: string | null;
  phone: string;
  interest: string;
  source: string;
  status: string;
  notes: string | null;
  assigned_to: string | null;
  created_at: string;
}

interface InventoryItem {
  id: string;
  model: string;
  variant: string;
  color: string;
  stock_code: string;
  quantity: number;
  indicative_price: number | null;
  status: string;
}

interface Props {
  profile: {
    id: string;
    email: string;
    full_name: string | null;
    role: string;
  };
  configured: boolean;
  leads: Lead[] | null;
  inventory: InventoryItem[] | null;
}

type Tab = 'assigned' | 'unassigned' | 'inventory';

const money = (n: number | null | undefined) =>
  n == null
    ? '—'
    : new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

const fmtDate = (v: string) => {
  const d = new Date(v);
  return Number.isNaN(d.getTime())
    ? v
    : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

export default function SalesConsultantView({ profile, configured, leads: leadRows, inventory: inventoryRows }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>('assigned');
  const [query, setQuery] = useState('');
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);

  const searchId = useId();
  const searchRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const term = query.trim().toLowerCase();
  const leadsReady = configured && leadRows !== null;
  const stockReady = configured && inventoryRows !== null;
  const complete = leadsReady && stockReady;
  const leads = useMemo(() => leadRows ?? [], [leadRows]);
  const inventory = useMemo(() => inventoryRows ?? [], [inventoryRows]);
  const retryButton = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const retryTab = useRef<Tab | null>(null);
  const [retryResult, setRetryResult] = useState('');

  useEffect(() => {
    if (refreshing || retryTab.current === null) return;
    const sameTab = retryTab.current === activeTab;
    retryTab.current = null;
    if (!sameTab) return;
    setRetryResult(complete ? 'Sales records refreshed.' : 'Unable to refresh sales records.');
    // Disabling the button can move focus to the body. Respect navigation during the read.
    if (document.activeElement === document.body) {
      (complete ? heading : retryButton).current?.focus();
    }
  }, [refreshing, activeTab, complete]);


  const myLeads = useMemo(
    () => leads.filter((x) => x.assigned_to === profile.id),
    [leads, profile.id]
  );

  const unassignedLeads = useMemo(
    () => leads.filter((x) => !x.assigned_to),
    [leads]
  );

  const activeLeadsCount = myLeads.filter((x) => ['new', 'contacted', 'qualified'].includes(x.status)).length;
  const convertedLeadsCount = myLeads.filter((x) => x.status === 'converted').length;

  const filteredMyLeads = useMemo(
    () =>
      myLeads.filter((x) =>
        [x.customer_name, x.email, x.phone, x.interest, x.status].some((v) =>
          (v ?? '').toLowerCase().includes(term)
        )
      ),
    [myLeads, term]
  );

  const filteredUnassigned = useMemo(
    () =>
      unassignedLeads.filter((x) =>
        [x.customer_name, x.email, x.phone, x.interest].some((v) =>
          (v ?? '').toLowerCase().includes(term)
        )
      ),
    [unassignedLeads, term]
  );

  const filteredInventory = useMemo(
    () =>
      inventory.filter((x) =>
        [x.model, x.variant, x.color, x.stock_code].some((v) =>
          (v ?? '').toLowerCase().includes(term)
        )
      ),
    [inventory, term]
  );

  const selectedLead = myLeads.find((x) => x.id === selectedLeadId) ?? null;

  const rows = activeTab === 'assigned' ? myLeads : activeTab === 'unassigned' ? unassignedLeads : inventory;
  const canShowTab = activeTab === 'inventory' ? stockReady : leadsReady;
  function emptyState(icon: string, title: string, hint: string) {
    if (!rows.length) {
      return (
        <div className={styles.emptyState}>
          <span aria-hidden="true">{icon}</span>
          <h3>{title}</h3>
          <p>{hint}</p>
        </div>
      );
    }
    return (
      <div className={styles.emptyState}>
        <h3 role="status">No matching records</h3>
        <button
          type="button"
          className={styles.secondaryButton}
          onClick={() => {
            setQuery('');
            searchRef.current?.focus();
          }}
        >
          Clear search
        </button>
      </div>
    );
  }

  return (
    <main className={styles.staffMain}>
      <a className={styles.skipLink} href="#staff-main-content">
        Skip to consultant workspace
      </a>

      <div className={styles.appShell}>
        {/* Sidebar */}
        <aside className={styles.sidebar} aria-label="Sales Consultant Navigation">
          <a className={styles.brand} href="/">
            <span className={styles.brandMark} aria-hidden="true">
              Y
            </span>
            <span>
              <strong>YAMAHA DMS</strong>
              <small>Sales Consultant Portal</small>
            </span>
          </a>

          <nav className={styles.sideNav} aria-label="Sales sections">
            <p className={styles.navCaption}>CONSULTATION WORKSPACE</p>

            <button
              type="button"
              className={activeTab === 'assigned' ? styles.navActive : styles.navButton}
              onClick={() => {
                setActiveTab('assigned');
                setQuery('');
              }}
              aria-current={activeTab === 'assigned' ? 'page' : undefined}
            >
              <span className={styles.navGlyph} aria-hidden="true">
                ◎
              </span>
              My Assigned Leads{leadsReady && ` (${myLeads.length})`}
            </button>

            <button
              type="button"
              className={activeTab === 'unassigned' ? styles.navActive : styles.navButton}
              onClick={() => {
                setActiveTab('unassigned');
                setQuery('');
              }}
              aria-current={activeTab === 'unassigned' ? 'page' : undefined}
            >
              <span className={styles.navGlyph} aria-hidden="true">
                ◇
              </span>
              Unassigned Pool{leadsReady && ` (${unassignedLeads.length})`}
            </button>

            <button
              type="button"
              className={activeTab === 'inventory' ? styles.navActive : styles.navButton}
              onClick={() => {
                setActiveTab('inventory');
                setQuery('');
              }}
              aria-current={activeTab === 'inventory' ? 'page' : undefined}
            >
              <span className={styles.navGlyph} aria-hidden="true">
                ▦
              </span>
              Vehicle Stock Reference
            </button>
          </nav>

          <div className={styles.sidebarBottom}>
            <div>
              <span className={styles.secureDot} />
              Server Verified Staff
            </div>
            <form action={signOutAction}>
              <button type="submit" className={styles.signOutButton}>
                Sign out
              </button>
            </form>
            <a href="/" className={styles.publicLink}>
              ← Public showroom
            </a>
          </div>
        </aside>

        {/* Workspace */}
        <div className={styles.workspace}>
          <header className={styles.topbar}>
            <div>
              <span className={styles.breadcrumb}>YAMAHA DMS / SALES CONSULTANT</span>
              <p>Lead qualification & client follow-up</p>
            </div>

            <div className={styles.identity}>
              <span className={styles.avatar} aria-hidden="true">
                {(profile.full_name || profile.email).slice(0, 1).toUpperCase()}
              </span>
              <div>
                <strong>{profile.full_name || 'Sales Consultant'}</strong>
                <small>{profile.email}</small>
              </div>
              <span className={styles.rolePill}>SALES CONSULTANT</span>
            </div>
          </header>

          <div className={styles.mainContent} id="staff-main-content" tabIndex={-1}>
            <div className={styles.pageHeading}>
              <div>
                <p className={styles.eyebrow}>SALES CONSULTANT DESK</p>
                <h1 ref={heading} tabIndex={-1}>
                  {activeTab === 'assigned'
                    ? 'My Sales Leads'
                    : activeTab === 'unassigned'
                    ? 'Unassigned Customer Enquiries'
                    : 'Showroom Stock Reference'}
                </h1>
                <p>
                  Manage active client communications and record contact attempts. Role is verified server-side.
                </p>
              </div>
            </div>

            <span className="sr-only" role="status">{refreshing ? 'Refreshing sales records…' : retryResult}</span>
            {!configured && (
              <div className={styles.warning} role="status">
                <strong>Staff data services require configuration</strong>
                <p>
                  Connecting to live sales leads requires server-side Supabase credentials. Demo records are never
                  substituted.
                </p>
              </div>
            )}

            {configured && !complete && (
              <div className={styles.warning}>
                <div role="alert">
                  <strong>{leadsReady ? 'Inventory unavailable' : stockReady ? 'Sales leads unavailable' : 'Sales records unavailable'}</strong>
                  <p>{leadsReady ? 'Stock levels could not be confirmed.' : stockReady
                    ? 'Leads in this view could not be confirmed.'
                    : 'Unable to load leads and inventory. Please try again.'}</p>
                </div>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  ref={retryButton}
                  disabled={refreshing}
                  onClick={() => {
                    if (retryTab.current !== null) return;
                    retryTab.current = activeTab;
                    startRefresh(() => router.refresh());
                  }}
                >
                  {refreshing ? 'Refreshing…' : 'Retry sales records'}
                </button>
              </div>
            )}

            <div className={styles.boundaryNotice} role="note">
              <strong>Role Boundaries & Permissions:</strong>
              You have access to sales leads assigned to your account and unassigned showroom leads. Access to
              workshop job cards, vehicle inventory modification, showroom settings, and staff user management is
              restricted to authorized roles.
            </div>

            {/* Metrics */}
            {(leadsReady || stockReady) && <div className={styles.metricsGrid}>
              {leadsReady && <>
                <article className={styles.metricCard}>
                  <div className={styles.metricTop}>
                    <span>Active Leads</span>
                    <span className={styles.metricGlyph} aria-hidden="true">
                      ◎
                    </span>
                  </div>
                  <strong className={styles.metricValue}>{activeLeadsCount}</strong>
                  <small>Requires contact / qualification</small>
                </article>

                <article className={styles.metricCard}>
                  <div className={styles.metricTop}>
                    <span>Converted Clients</span>
                    <span className={styles.metricGlyph} aria-hidden="true">
                      ✓
                    </span>
                  </div>
                  <strong className={styles.metricValue}>{convertedLeadsCount}</strong>
                  <small>Successfully closed purchases</small>
                </article>

                <article className={styles.metricCard}>
                  <div className={styles.metricTop}>
                    <span>Unassigned Pool</span>
                    <span className={styles.metricGlyph} aria-hidden="true">
                      ◇
                    </span>
                  </div>
                  <strong className={styles.metricValue}>{unassignedLeads.length}</strong>
                  <small>Available to claim and follow up</small>
                </article>
              </>}
              {stockReady && <article className={styles.metricCard}>
                <div className={styles.metricTop}>
                  <span>Available Inventory</span>
                  <span className={styles.metricGlyph} aria-hidden="true">
                    ▦
                  </span>
                </div>
                <strong className={styles.metricValue}>
                  {inventory.filter((x) => x.status === 'available').reduce((acc, x) => acc + x.quantity, 0)}
                </strong>
                <small>Units in stock across models</small>
              </article>}
            </div>}

            {/* Search Box */}
            {canShowTab && rows.length > 0 && <div className={styles.searchBox}>
              <label htmlFor={searchId}>Filter current view</label>
              <input
                ref={searchRef}
                id={searchId}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={activeTab === 'inventory' ? 'Search by model, variant, colour or stock code…' : 'Search by customer, bike or phone…'}
              />
            </div>}

            {/* Tab 1: My Assigned Leads */}
            {canShowTab && activeTab === 'assigned' && (
              <div className={selectedLead ? styles.twoColumns : undefined}>
                <section className={styles.panel}>
                  <div className={styles.panelHeader}>
                    <div>
                      <h2>My Assigned Leads{leadsReady && ` (${filteredMyLeads.length})`}</h2>
                      <p>Customer enquiries assigned to your consultant profile</p>
                    </div>
                  </div>

                  {filteredMyLeads.length === 0 ? (
                    emptyState('◎', 'No assigned leads found', 'Check the Unassigned Pool to claim new customer enquiries.')
                  ) : (
                    <div className={styles.tableWrap} role="region" aria-label="Assigned leads" tabIndex={0}>
                      <table className={styles.dataTable}>
                        <caption>Assigned sales leads list</caption>
                        <thead>
                          <tr>
                            <th>Customer</th>
                            <th>Vehicle Interest</th>
                            <th>Contact</th>
                            <th>Status</th>
                            <th>Created</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredMyLeads.map((x) => (
                            <tr key={x.id}>
                              <td>
                                <strong>{x.customer_name}</strong>
                                <small>{x.email || 'No email provided'}</small>
                              </td>
                              <td>{x.interest}</td>
                              <td>
                                <a href={`tel:${x.phone}`} className={styles.publicLink}>
                                  {x.phone}
                                </a>
                              </td>
                              <td>
                                <span className={styles.statusPill} data-status={x.status}>
                                  {statusLabel(x.status)}
                                </span>
                              </td>
                              <td>{fmtDate(x.created_at)}</td>
                              <td>
                                <button
                                  type="button"
                                  className={styles.secondaryButton}
                                  onClick={() => setSelectedLeadId(x.id === selectedLeadId ? null : x.id)}
                                >
                                  {x.id === selectedLeadId ? 'Close' : 'Update Lead →'}
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                {/* Lead Detail & Update Panel */}
                {selectedLead && selectedLead.assigned_to === profile.id && (
                  <section className={styles.panel}>
                    <div className={styles.panelHeader}>
                      <div>
                        <h2>Update: {selectedLead.customer_name}</h2>
                        <p>Record notes, log contact attempts, and advance lead status</p>
                      </div>
                      <button
                        type="button"
                        className={styles.secondaryButton}
                        onClick={() => setSelectedLeadId(null)}
                      >
                        ✕
                      </button>
                    </div>

                    <a href={`/dashboard/staff/follow-ups?lead=${selectedLead.id}`}>Manage customer follow-ups →</a>
                    <StaffActionForm action={updateSalesLeadAction} submitLabel="Save Lead Updates">
                      <input type="hidden" name="id" value={selectedLead.id} />

                      <div className={styles.field}>
                        <label htmlFor="lead-status-select">Lead Stage *</label>
                        <select id="lead-status-select" name="status" defaultValue={selectedLead.status} required>
                          <option value="new">New — Uncontacted</option>
                          <option value="contacted">Contacted — Initial call/message made</option>
                          <option value="qualified">Qualified — Interested in booking/financing</option>
                          <option value="converted">Converted — Booking order confirmed</option>
                          <option value="closed">Closed — Dropped or purchased elsewhere</option>
                        </select>
                      </div>

                      <div className={styles.field}>
                        <label htmlFor="lead-contact-attempt">Record Contact Attempt</label>
                        <input
                          id="lead-contact-attempt"
                          name="contact_attempt"
                          type="text"
                          placeholder="e.g. Called customer; scheduled showroom test ride for Saturday"
                          maxLength={300}
                        />
                        <small>Appends a timestamped contact attempt note to history.</small>
                      </div>

                      <div className={styles.field}>
                        <label htmlFor="lead-notes">All Notes & History</label>
                        <textarea
                          id="lead-notes"
                          name="notes"
                          rows={6}
                          defaultValue={selectedLead.notes ?? ''}
                          placeholder="Customer preferences, financing interest, test-ride requirements…"
                          maxLength={2000}
                        />
                      </div>
                    </StaffActionForm>
                  </section>
                )}
              </div>
            )}

            {/* Tab 2: Unassigned Leads Pool */}
            {canShowTab && activeTab === 'unassigned' && (
              <section className={styles.panel}>
                <div className={styles.panelHeader}>
                  <div>
                    <h2>Unassigned Customer Leads Pool{leadsReady && ` (${filteredUnassigned.length})`}</h2>
                    <p>New inquiries submitted through the showroom website awaiting consultant pickup</p>
                  </div>
                </div>

                {filteredUnassigned.length === 0 ? (
                  emptyState('✓', 'No unassigned leads in queue', 'New unassigned enquiries will appear here.')
                ) : (
                  <div className={styles.tableWrap} role="region" aria-label="Unassigned leads" tabIndex={0}>
                    <table className={styles.dataTable}>
                      <caption>Unassigned enquiries awaiting claim</caption>
                      <thead>
                        <tr>
                          <th>Customer</th>
                          <th>Interest</th>
                          <th>Contact</th>
                          <th>Source</th>
                          <th>Received</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredUnassigned.map((x) => (
                          <tr key={x.id}>
                            <td>
                              <strong>{x.customer_name}</strong>
                              <small>{x.email || 'No email provided'}</small>
                            </td>
                            <td>{x.interest}</td>
                            <td>
                              <a href={`tel:${x.phone}`} className={styles.publicLink}>
                                {x.phone}
                              </a>
                            </td>
                            <td>{x.source}</td>
                            <td>{fmtDate(x.created_at)}</td>
                            <td>
                              <StaffActionForm action={claimSalesLeadAction} submitLabel="Claim Lead" className={styles.inlineForm}>
                                <input type="hidden" name="id" value={x.id} />
                              </StaffActionForm>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {/* Tab 3: Inventory Reference (Read-only) */}
            {canShowTab && activeTab === 'inventory' && (
              <section className={styles.panel}>
                <div className={styles.panelHeader}>
                  <div>
                    <h2>Showroom Vehicle Stock Reference</h2>
                    <p>
                      Read-only stock guide for consultation. Stock creation and quantity adjustments are restricted to
                      Showroom Owners.
                    </p>
                  </div>
                </div>

                {filteredInventory.length === 0 ? (
                  emptyState('▦', 'No stock records found', 'No inventory records were returned.')
                ) : (
                  <div className={styles.tableWrap} role="region" aria-label="Vehicle inventory" tabIndex={0}>
                    <table className={styles.dataTable}>
                      <caption>Available vehicle inventory reference</caption>
                      <thead>
                        <tr>
                          <th>Model & Variant</th>
                          <th>Colourway</th>
                          <th>Stock Code</th>
                          <th>Available Qty</th>
                          <th>Indicative Ex-Showroom</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredInventory.map((item) => (
                          <tr key={item.id}>
                            <td>
                              <strong>{item.model}</strong>
                              <small>{item.variant || 'Standard Trim'}</small>
                            </td>
                            <td>{item.color || 'Standard'}</td>
                            <td>
                              <code>{item.stock_code}</code>
                            </td>
                            <td>
                              <strong>{item.quantity}</strong>
                            </td>
                            <td>{item.indicative_price == null ? 'Price on enquiry' : money(item.indicative_price)}</td>
                            <td>
                              <span className={styles.statusPill} data-status={item.status}>
                                {statusLabel(item.status)}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}
          </div>

          <footer className={styles.footer}>
            <span>Yamaha DMS · Sales Consultant Workspace</span>
            <span>Server-verified session · Least-privilege role boundaries</span>
          </footer>
        </div>
      </div>
    </main>
  );
}
