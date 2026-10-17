'use client';

import { useId, useMemo, useState } from 'react';
import { signOutAction } from '@/app/login/actions';
import StaffActionForm from './StaffActionForm';
import {
  updateServiceAppointmentStatusAction,
  createServiceAppointmentStaffAction,
} from './actions';
import styles from './StaffDashboard.module.css';

interface Appointment {
  id: string;
  customer_name: string;
  phone: string;
  model: string;
  service_date: string;
  service_slot: string;
  status: string;
  notes: string | null;
  created_at?: string;
}

interface Props {
  profile: {
    id: string;
    email: string;
    full_name: string | null;
    role: string;
  };
  configured: boolean;
  appointments: Appointment[];
  loadError?: string;
}

type Tab = 'today' | 'all' | 'create';

const fmtDate = (v: string) => {
  const d = new Date(v);
  return Number.isNaN(d.getTime())
    ? v
    : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

export default function ServiceAdvisorView({ profile, configured, appointments, loadError }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>('today');
  const [query, setQuery] = useState('');
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<string | null>(null);

  const searchId = useId();
  const todayStr = new Date().toISOString().slice(0, 10);

  const todayAppointments = useMemo(
    () => appointments.filter((x) => x.service_date === todayStr),
    [appointments, todayStr]
  );

  const inProgressCount = appointments.filter((x) => x.status === 'in_progress').length;
  const requestedCount = appointments.filter((x) => x.status === 'requested').length;
  const completedTodayCount = todayAppointments.filter((x) => x.status === 'completed').length;

  const filteredAppointments = useMemo(
    () =>
      appointments.filter((x) =>
        [x.customer_name, x.phone, x.model, x.status, x.service_slot].some((v) =>
          (v ?? '').toLowerCase().includes(query.toLowerCase())
        )
      ),
    [appointments, query]
  );

  const filteredToday = useMemo(
    () =>
      todayAppointments.filter((x) =>
        [x.customer_name, x.phone, x.model, x.status, x.service_slot].some((v) =>
          (v ?? '').toLowerCase().includes(query.toLowerCase())
        )
      ),
    [todayAppointments, query]
  );

  const selectedAppointment = appointments.find((x) => x.id === selectedAppointmentId) ?? null;

  return (
    <main className={styles.staffMain}>
      <a className={styles.skipLink} href="#advisor-main-content">
        Skip to advisor workspace
      </a>

      <div className={styles.appShell}>
        {/* Sidebar */}
        <aside className={styles.sidebar} aria-label="Service Advisor Navigation">
          <a className={styles.brand} href="/">
            <span className={styles.brandMark} aria-hidden="true">
              Y
            </span>
            <span>
              <strong>YAMAHA DMS</strong>
              <small>Service Advisor Portal</small>
            </span>
          </a>

          <nav className={styles.sideNav} aria-label="Service sections">
            <p className={styles.navCaption}>WORKSHOP WORKSPACE</p>

            <button
              type="button"
              className={activeTab === 'today' ? styles.navActive : styles.navButton}
              onClick={() => {
                setActiveTab('today');
                setQuery('');
              }}
              aria-current={activeTab === 'today' ? 'page' : undefined}
            >
              <span className={styles.navGlyph} aria-hidden="true">
                ◷
              </span>
              Today&apos;s Appointments ({todayAppointments.length})
            </button>

            <button
              type="button"
              className={activeTab === 'all' ? styles.navActive : styles.navButton}
              onClick={() => {
                setActiveTab('all');
                setQuery('');
              }}
              aria-current={activeTab === 'all' ? 'page' : undefined}
            >
              <span className={styles.navGlyph} aria-hidden="true">
                ▦
              </span>
              All Scheduled Jobs ({appointments.length})
            </button>

            <button
              type="button"
              className={activeTab === 'create' ? styles.navActive : styles.navButton}
              onClick={() => {
                setActiveTab('create');
                setQuery('');
              }}
              aria-current={activeTab === 'create' ? 'page' : undefined}
            >
              <span className={styles.navGlyph} aria-hidden="true">
                +
              </span>
              Book New Appointment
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
              <span className={styles.breadcrumb}>YAMAHA DMS / SERVICE ADVISOR</span>
              <p>Workshop scheduling, job cards & service workflow</p>
            </div>

            <div className={styles.identity}>
              <span className={styles.avatar} aria-hidden="true">
                {(profile.full_name || profile.email).slice(0, 1).toUpperCase()}
              </span>
              <div>
                <strong>{profile.full_name || 'Service Advisor'}</strong>
                <small>{profile.email}</small>
              </div>
              <span className={styles.rolePillAdvisor}>SERVICE ADVISOR</span>
            </div>
          </header>

          <div className={styles.mainContent} id="advisor-main-content" tabIndex={-1}>
            <div className={styles.pageHeading}>
              <div>
                <p className={styles.eyebrow}>WORKSHOP SERVICE DESK</p>
                <h1>
                  {activeTab === 'today'
                    ? "Today's Workshop Schedule"
                    : activeTab === 'all'
                    ? 'All Service Appointments'
                    : 'Schedule New Appointment'}
                </h1>
                <p>
                  Manage vehicle service requests, update bay progress, and communicate job card status.
                </p>
              </div>
            </div>

            {!configured && (
              <div className={styles.warning} role="status">
                <strong>Staff data services require configuration</strong>
                <p>
                  Connecting to live service records requires server-side Supabase credentials. Demo records are never
                  substituted.
                </p>
              </div>
            )}

            {loadError && (
              <div className={styles.warning} role="alert">
                <strong>Records unavailable</strong>
                <p>{loadError}</p>
              </div>
            )}

            <div className={styles.boundaryNotice} role="note">
              <strong>Role Boundaries & Permissions:</strong>
              You have access to workshop appointment records, bay status, and service notes. Access to sales leads,
              vehicle inventory pricing, showroom owner settings, and staff access management is restricted to
              authorized roles.
            </div>

            {/* Metrics */}
            <div className={styles.metricsGrid}>
              <article className={styles.metricCard}>
                <div className={styles.metricTop}>
                  <span>Today&apos;s Appointments</span>
                  <span className={styles.metricGlyph} aria-hidden="true">
                    ◷
                  </span>
                </div>
                <strong className={styles.metricValue}>{todayAppointments.length}</strong>
                <small>Bikes booked for today</small>
              </article>

              <article className={styles.metricCard}>
                <div className={styles.metricTop}>
                  <span>In-Bay Progress</span>
                  <span className={styles.metricGlyph} aria-hidden="true">
                    ⚙
                  </span>
                </div>
                <strong className={styles.metricValue}>{inProgressCount}</strong>
                <small>Currently on technician lifts</small>
              </article>

              <article className={styles.metricCard}>
                <div className={styles.metricTop}>
                  <span>Pending Confirmation</span>
                  <span className={styles.metricGlyph} aria-hidden="true">
                    ◇
                  </span>
                </div>
                <strong className={styles.metricValue}>{requestedCount}</strong>
                <small>Awaiting advisor slot confirmation</small>
              </article>

              <article className={styles.metricCard}>
                <div className={styles.metricTop}>
                  <span>Completed Today</span>
                  <span className={styles.metricGlyph} aria-hidden="true">
                    ✓
                  </span>
                </div>
                <strong className={styles.metricValue}>{completedTodayCount}</strong>
                <small>Ready for customer handover</small>
              </article>
            </div>

            {activeTab !== 'create' && (
              <div className={styles.searchBox}>
                <label htmlFor={searchId}>Filter appointments</label>
                <input
                  id={searchId}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by customer, phone, model, status…"
                />
              </div>
            )}

            {/* Tab 1: Today's Appointments & Tab 2: All Appointments */}
            {(activeTab === 'today' || activeTab === 'all') && (
              <div className={selectedAppointment ? styles.twoColumns : undefined}>
                <section className={styles.panel}>
                  <div className={styles.panelHeader}>
                    <div>
                      <h2>
                        {activeTab === 'today'
                          ? `Today's Appointments (${filteredToday.length})`
                          : `All Scheduled Appointments (${filteredAppointments.length})`}
                      </h2>
                      <p>Track job status through requested → confirmed → in-progress → completed</p>
                    </div>
                  </div>

                  {(activeTab === 'today' ? filteredToday : filteredAppointments).length === 0 ? (
                    <div className={styles.emptyState}>
                      <span aria-hidden="true">◷</span>
                      <h3>No service appointments found</h3>
                      <p>
                        {activeTab === 'today'
                          ? 'No bikes booked for service today. Use "Book New Appointment" for walk-ins.'
                          : 'No service appointments match the current search.'}
                      </p>
                    </div>
                  ) : (
                    <div className={styles.tableWrap}>
                      <table className={styles.dataTable}>
                        <caption>Service appointments and job card status</caption>
                        <thead>
                          <tr>
                            <th>Customer / Contact</th>
                            <th>Vehicle Model</th>
                            <th>Date / Slot</th>
                            <th>Status</th>
                            <th>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(activeTab === 'today' ? filteredToday : filteredAppointments).map((x) => (
                            <tr key={x.id}>
                              <td>
                                <strong>{x.customer_name}</strong>
                                <small>
                                  <a href={`tel:${x.phone}`} className={styles.publicLink}>
                                    {x.phone}
                                  </a>
                                </small>
                              </td>
                              <td>{x.model}</td>
                              <td>
                                <strong>{fmtDate(x.service_date)}</strong>
                                <small>{x.service_slot.replace('-', ' – ')}</small>
                              </td>
                              <td>
                                <span className={styles.statusPill} data-status={x.status}>
                                  {x.status.replace('_', ' ')}
                                </span>
                              </td>
                              <td>
                                <button
                                  type="button"
                                  className={styles.secondaryButton}
                                  onClick={() => setSelectedAppointmentId(x.id === selectedAppointmentId ? null : x.id)}
                                >
                                  {x.id === selectedAppointmentId ? 'Close' : 'Update Job →'}
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                {/* Appointment Update Panel */}
                {selectedAppointment && (
                  <section className={styles.panel}>
                    <div className={styles.panelHeader}>
                      <div>
                        <h2>Update Job: {selectedAppointment.customer_name}</h2>
                        <p>{selectedAppointment.model} · Slot: {selectedAppointment.service_slot}</p>
                      </div>
                      <button
                        type="button"
                        className={styles.secondaryButton}
                        onClick={() => setSelectedAppointmentId(null)}
                      >
                        ✕
                      </button>
                    </div>

                    <StaffActionForm action={updateServiceAppointmentStatusAction} submitLabel="Save Status & Notes">
                      <input type="hidden" name="id" value={selectedAppointment.id} />

                      <div className={styles.field}>
                        <label htmlFor="service-status-select">Service Progress Status *</label>
                        <select
                          id="service-status-select"
                          name="status"
                          defaultValue={selectedAppointment.status}
                          required
                        >
                          <option value="requested">Requested — Customer requested slot</option>
                          <option value="confirmed">Confirmed — Bay & advisor slot reserved</option>
                          <option value="in_progress">In Progress — Work ongoing on technician lift</option>
                          <option value="completed">Completed — Service finished, ready for delivery</option>
                          <option value="cancelled">Cancelled — Customer or showroom cancelled</option>
                        </select>
                      </div>

                      <div className={styles.field}>
                        <label htmlFor="service-notes-input">Technician & Advisor Notes</label>
                        <textarea
                          id="service-notes-input"
                          name="notes"
                          rows={6}
                          defaultValue={selectedAppointment.notes ?? ''}
                          placeholder="Oil change type, brake pad condition, spare parts requested, technician remarks…"
                          maxLength={2000}
                        />
                      </div>
                    </StaffActionForm>
                  </section>
                )}
              </div>
            )}

            {/* Tab 3: Create Service Appointment */}
            {activeTab === 'create' && (
              <section className={styles.panel}>
                <div className={styles.panelHeader}>
                  <div>
                    <h2>Schedule Workshop Appointment</h2>
                    <p>Register a phone or walk-in service booking into the showroom schedule</p>
                  </div>
                </div>

                <StaffActionForm action={createServiceAppointmentStaffAction} submitLabel="Schedule & Confirm Appointment">
                  <div className={styles.twoColumns}>
                    <div>
                      <div className={styles.field}>
                        <label htmlFor="new-customer-name">Customer Full Name *</label>
                        <input
                          id="new-customer-name"
                          name="customer_name"
                          type="text"
                          required
                          placeholder="e.g. Rahul Sharma"
                          maxLength={120}
                        />
                      </div>

                      <div className={styles.field}>
                        <label htmlFor="new-customer-phone">Contact Phone Number *</label>
                        <input
                          id="new-customer-phone"
                          name="phone"
                          type="tel"
                          required
                          placeholder="10-digit mobile number"
                          maxLength={30}
                        />
                      </div>

                      <div className={styles.field}>
                        <label htmlFor="new-vehicle-model">Yamaha Motorcycle / Scooter Model *</label>
                        <input
                          id="new-vehicle-model"
                          name="model"
                          type="text"
                          required
                          placeholder="e.g. YZF-R15 V4, Aerox 155, MT-15"
                          maxLength={100}
                        />
                      </div>
                    </div>

                    <div>
                      <div className={styles.field}>
                        <label htmlFor="new-service-date">Service Date *</label>
                        <input
                          id="new-service-date"
                          name="service_date"
                          type="date"
                          required
                          defaultValue={todayStr}
                        />
                      </div>

                      <div className={styles.field}>
                        <label htmlFor="new-service-slot">Service Time Bay Slot *</label>
                        <select id="new-service-slot" name="service_slot" defaultValue="10:00-11:00" required>
                          <option value="10:00-11:00">10:00 AM – 11:00 AM (Morning Session)</option>
                          <option value="11:00-12:00">11:00 AM – 12:00 PM</option>
                          <option value="12:00-13:00">12:00 PM – 01:00 PM</option>
                          <option value="13:00-14:00">01:00 PM – 02:00 PM (Afternoon Session)</option>
                          <option value="14:00-15:00">02:00 PM – 03:00 PM</option>
                          <option value="15:00-16:00">03:00 PM – 04:00 PM</option>
                          <option value="16:00-17:00">04:00 PM – 05:00 PM (Evening Session)</option>
                          <option value="17:00-18:00">05:00 PM – 06:00 PM</option>
                        </select>
                      </div>

                      <div className={styles.field}>
                        <label htmlFor="new-service-notes">Customer Complaints / Service Scope</label>
                        <textarea
                          id="new-service-notes"
                          name="notes"
                          rows={3}
                          placeholder="Periodic maintenance, chain lubrication, brake noise check…"
                          maxLength={1000}
                        />
                      </div>
                    </div>
                  </div>
                </StaffActionForm>
              </section>
            )}
          </div>

          <footer className={styles.footer}>
            <span>Yamaha DMS · Service Advisor Workspace</span>
            <span>Server-verified session · Least-privilege role boundaries</span>
          </footer>
        </div>
      </div>
    </main>
  );
}
