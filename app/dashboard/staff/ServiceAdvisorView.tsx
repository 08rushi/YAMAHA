'use client';

import { Fragment, useEffect, useId, useMemo, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { signOutAction } from '@/app/login/actions';
import StaffActionForm from './StaffActionForm';
import GarageReviewPanel from './GarageReviewPanel';
import type { GarageReview } from '../garageTypes';
import {
  updateServiceAppointmentStatusAction,
  createServiceAppointmentStaffAction,
} from './actions';
import styles from './StaffDashboard.module.css';
import ServiceDateField, { useTodayInIST } from '../ServiceDateField';
import { statusLabel } from '../statusLabels';
import { versionedKey } from '../versionKey';
import { STAFF_SLOT_OPTIONS, getAllowedTargetStatuses, APPOINTMENT_STATUS_LABELS, type AppointmentStatus } from '@/utils/appointmentSlots';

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
  updated_at: string;
}

interface Props {
  vehicles?: GarageReview[];
  garageError?: string;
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

type Tab = 'today' | 'all' | 'create' | 'garage';

const fmtDate = (v: string) => {
  const d = new Date(v);
  return Number.isNaN(d.getTime())
    ? v
    : d.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric' });
};

export default function ServiceAdvisorView({ profile, configured, appointments, loadError, vehicles, garageError }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>('today');
  const [query, setQuery] = useState('');
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<string | null>(null);

  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const searchInput = useRef<HTMLInputElement>(null);
  const searchId = useId();
  const appointmentsAvailable = configured && !loadError;
  const retryButton = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const retryTab = useRef<Tab | null>(null);
  const [retryResult, setRetryResult] = useState('');

  useEffect(() => {
    if (refreshing || retryTab.current === null) return;
    const sameTab = retryTab.current === activeTab;
    retryTab.current = null;
    if (!sameTab) return;
    setRetryResult(appointmentsAvailable ? 'Appointments refreshed.' : 'Unable to refresh appointments.');
    // Disabling the button can move focus to the body. Respect navigation during the read.
    if (document.activeElement === document.body) {
      (appointmentsAvailable ? heading : retryButton).current?.focus();
    }
  }, [refreshing, activeTab, appointmentsAvailable]);

  const showSchedule = appointmentsAvailable && (activeTab === 'today' || activeTab === 'all');
  // A failed page read omits vehicles. An independently loaded empty queue is [].
  const reviewError = garageError || (!configured || !vehicles ? 'Garage review is unavailable.' : undefined);

  const todayStr = useTodayInIST();

  const todayAppointments = useMemo(
    () => appointments.filter((x) => x.service_date === todayStr),
    [appointments, todayStr]
  );

  const inProgressCount = appointments.filter((x) => x.status === 'in_progress').length;
  const requestedCount = appointments.filter((x) => x.status === 'requested').length;
  const completedTodayCount = todayAppointments.filter((x) => x.status === 'completed').length;

  const schedule = activeTab === 'today' ? todayAppointments : appointments;
  const search = query.trim().toLowerCase();
  const visibleAppointments = useMemo(
    () => search ? schedule.filter((appointment) =>
      [appointment.customer_name, appointment.phone, appointment.model, appointment.status, appointment.service_slot]
        .some(value => (value ?? '').toLowerCase().includes(search))
    ) : schedule,
    [schedule, search]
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
              Today&apos;s Appointments{appointmentsAvailable && ` (${todayAppointments.length})`}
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
              All Scheduled Jobs{appointmentsAvailable && ` (${appointments.length})`}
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
            <button
              type="button"
              className={activeTab === 'garage' ? styles.navActive : styles.navButton}
              onClick={() => setActiveTab('garage')}
              aria-current={activeTab === 'garage' ? 'page' : undefined}
            >
              <span className={styles.navGlyph} aria-hidden="true">✓</span>
              Garage reviews{!reviewError && vehicles && ` (${vehicles.filter(v => v.status === 'pending').length})`}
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
                <h1 ref={heading} tabIndex={-1}>
                  {activeTab === 'today'
                    ? "Today's Workshop Schedule"
                    : activeTab === 'all'
                    ? 'All Service Appointments'
                    : activeTab === 'garage'
                    ? 'Garage reviews'
                    : 'Schedule New Appointment'}
                </h1>
                <p>
                  {activeTab === 'garage'
                    ? 'Review saved vehicles before customers use them for bookings.'
                    : 'Manage vehicle service requests, update bay progress, and communicate job card status.'}
                </p>
              </div>
            </div>

            <span role="status" className="sr-only">{refreshing ? 'Refreshing appointments…' : retryResult}</span>
            {!configured && (
              <div className={styles.warning} role="status">
                <strong>Staff data services require configuration</strong>
                <p>
                  Connecting to live service records requires server-side Supabase credentials. Demo records are never
                  substituted.
                </p>
              </div>
            )}

            {configured && loadError && activeTab !== 'garage' && (
              <div className={styles.warning}>
                <div role="alert">
                  <strong>Service appointments unavailable</strong>
                  <p>{loadError}</p>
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
                  {refreshing ? 'Refreshing…' : 'Retry appointments'}
                </button>
              </div>
            )}

            {activeTab === 'garage' ? (
              <GarageReviewPanel vehicles={vehicles ?? []} error={reviewError} />
            ) : appointmentsAvailable && (
            <>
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
                <small>{fmtDate(todayStr)} (IST)</small>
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
                  <span>Completed on today’s schedule</span>
                  <span className={styles.metricGlyph} aria-hidden="true">
                    ✓
                  </span>
                </div>
                <strong className={styles.metricValue}>{completedTodayCount}</strong>
                <small>Scheduled today and marked complete</small>
              </article>
            </div>

            </>
            )}
            {showSchedule && (
              <div className={styles.searchBox}>
                <label htmlFor={searchId}>Filter appointments</label>
                <input
                  ref={searchInput}
                  id={searchId}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by customer, phone, model, status…"
                />
              </div>
            )}

            {/* Tab 1: Today's Appointments & Tab 2: All Appointments */}
            {showSchedule && (
              <div className={selectedAppointment ? styles.twoColumns : undefined}>
                <section className={styles.panel}>
                  <div className={styles.panelHeader}>
                    <div>
                      <h2>
                        {activeTab === 'today'
                          ? `Today's Appointments (${visibleAppointments.length})`
                          : `All Scheduled Appointments (${visibleAppointments.length})`}
                      </h2>
                      <p>Track job status through requested → confirmed → in-progress → completed</p>
                    </div>
                  </div>

                  {visibleAppointments.length === 0 ? (
                    <div className={styles.emptyState}>
                      <span aria-hidden="true">◷</span>
                      <div role="status">
                        <h3>
                          {schedule.length > 0
                            ? 'No appointments match your search'
                            : activeTab === 'today'
                            ? 'No appointments scheduled for today'
                            : 'No service appointments scheduled'}
                        </h3>
                      </div>
                      {schedule.length > 0 && (
                        <button
                          type="button"
                          className={styles.secondaryButton}
                          onClick={() => {
                            setQuery('');
                            searchInput.current?.focus();
                          }}
                        >
                          Clear search
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className={styles.tableWrap} role="region" aria-label="Service appointments" tabIndex={0}>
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
                          {visibleAppointments.map((x) => (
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
                                  {statusLabel(x.status)}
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
                        <p>{selectedAppointment.model} · {fmtDate(selectedAppointment.service_date)} (IST) · {selectedAppointment.service_slot}</p>
                        {activeTab === 'today' && selectedAppointment.service_date !== todayStr && (
                          <p role="status">This job is outside today’s schedule. Your edits are still open.</p>
                        )}
                      </div>
                      <button
                        type="button"
                        className={styles.secondaryButton}
                        onClick={() => setSelectedAppointmentId(null)}
                      >
                        ✕
                      </button>
                    </div>

                    <StaffActionForm key={selectedAppointment.id} action={updateServiceAppointmentStatusAction} submitLabel="Save Status & Notes">
                      <Fragment key={versionedKey(selectedAppointment.id, selectedAppointment.updated_at)}>
                        <input type="hidden" name="id" value={selectedAppointment.id} />
                        <input type="hidden" name="expected_updated_at" value={selectedAppointment.updated_at} />

                        <div className={styles.field}>
                          <label htmlFor="service-status-select">Service Progress Status *</label>
                          <select
                            id="service-status-select"
                            name="status"
                            defaultValue={selectedAppointment.status}
                            required
                          >
                            {getAllowedTargetStatuses(selectedAppointment.status as AppointmentStatus).map((st) => (
                              <option key={st} value={st}>
                                {APPOINTMENT_STATUS_LABELS[st]}
                              </option>
                            ))}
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
                      </Fragment>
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
                      <ServiceDateField
                        today={todayStr}
                        label="Service Date"
                        className={styles.field}
                        errorClassName={styles.errorText}
                      />

                      <div className={styles.field}>
                        <label htmlFor="new-service-slot">Service Time Bay Slot *</label>
                        <select id="new-service-slot" name="service_slot" defaultValue="10:00-11:00" required>
                          {STAFF_SLOT_OPTIONS.map((slot) => (
                            <option key={slot.value} value={slot.value}>{slot.label}</option>
                          ))}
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
