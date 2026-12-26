'use client';

import { useId, useMemo, useRef, useState, useTransition } from 'react';
import { readCustomerEnquiries, type EnquiryReceipt } from './enquiries';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signOutAction } from '@/app/login/actions';
import CustomerActionForm from './CustomerActionForm';
import ServiceDateField, { useTodayInIST } from '../ServiceDateField';
import ServiceNotices, { type ServiceFeed } from './ServiceNotices';
import GaragePanel, { vehicleLabel } from './GaragePanel';
import type { GarageVehicle } from '../garageTypes';
import {
  updateCustomerProfileAction,
  submitServiceRequestCustomerAction,
} from './actions';
import styles from './UserDashboard.module.css';
import { CUSTOMER_SLOT_OPTIONS } from '@/utils/appointmentSlots';
import { FiCheck, FiAlertCircle } from 'react-icons/fi';
import { statusLabel } from '../statusLabels';
import {
  selectMostRelevantAppointment,
  type CustomerAppointment,
} from './appointmentSelection';

export type { CustomerAppointment };

interface CustomerRecord {
  vehicle_id?: string | null;
  id: string;
  record_type: string;
  title: string;
  summary: string | null;
  occurred_at: string | null;
  created_at: string;
}

interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  role: string;
}

interface Props {
  serviceNotices?: ServiceFeed | null;
  releasedInvoices?: {
    invoice_number: string;
    invoice_type: string;
    issue_date: string;
    status: string;
    subtotal: number;
    tax_amount: number;
    total_amount: number;
    credited?: number;
    outstanding?: number;
  }[] | null;
  vehicles?: GarageVehicle[];
  garageError?: string;
  profile: Profile;
  records: CustomerRecord[];
  appointments?: CustomerAppointment[];
  overviewAppointment?: CustomerAppointment;
  loadError?: string;
  appointmentsLoadError?: string;
}

type Tab = 'overview' | 'garage' | 'service_history' | 'invoices' | 'service_requests' | 'enquiries' | 'notices';

const STATUS_LABELS: Record<string, string> = {
  requested: 'Requested',
  confirmed: 'Confirmed',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

function formatAppointmentStatus(status: string): string {
  return STATUS_LABELS[status] || statusLabel(status);
}

const fmtDate = (v: string | null) => {
  if (!v) return '—';
  const d = new Date(v);
  return Number.isNaN(d.getTime())
    ? v
    : d.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric' });
};

const SERVICE_STAGES = [
  {
    key: 'requested',
    label: 'Requested',
    description: 'Booking received',
    stepNumber: 1,
  },
  {
    key: 'confirmed',
    label: 'Confirmed',
    description: 'Slot & bay assigned',
    stepNumber: 2,
  },
  {
    key: 'in_progress',
    label: 'In Workshop',
    description: 'Service active',
    stepNumber: 3,
  },
  {
    key: 'completed',
    label: 'Completed',
    description: 'Ready for pickup',
    stepNumber: 4,
  },
] as const;

function getStageIndex(status: CustomerAppointment['status']): number {
  switch (status) {
    case 'requested':
      return 0;
    case 'confirmed':
      return 1;
    case 'in_progress':
      return 2;
    case 'completed':
      return 3;
    case 'cancelled':
    default:
      return -1;
  }
}

function ServiceProgressTracker({
  appointment,
  compact = false,
}: {
  appointment: CustomerAppointment;
  compact?: boolean;
}) {
  const currentIndex = getStageIndex(appointment.status);
  const isCancelled = appointment.status === 'cancelled';
  const progressPercent =
    isCancelled || currentIndex < 0
      ? 0
      : Math.round((currentIndex / (SERVICE_STAGES.length - 1)) * 100);

  return (
    <div className={compact ? styles.compactTracker : styles.trackerCard}>
      <div className={styles.trackerHeader}>
        <div>
          <span className={styles.trackerEyebrow}>Live Workshop Service Tracker</span>
          <h3 className={styles.trackerHeaderTitle}>{appointment.model}</h3>
          <p className={styles.trackerHeaderSubtitle}>
            Scheduled: {fmtDate(appointment.service_date)} &middot; Slot:{' '}
            {appointment.service_slot.replace('-', ' – ')}
          </p>
        </div>
        <span className={styles.statusPill} data-status={appointment.status}>
          {formatAppointmentStatus(appointment.status)}
        </span>
      </div>

      {isCancelled ? (
        <div className={styles.cancelledBanner} role="status">
          <FiAlertCircle size={20} aria-hidden="true" />
          <div>
            <strong>Appointment Cancelled</strong>
            <p style={{ margin: '2px 0 0 0', fontSize: '0.8rem', opacity: 0.9 }}>
              This workshop booking was cancelled. If you still need service, please submit a new request.
            </p>
          </div>
        </div>
      ) : (
        <div className={styles.stepperContainer} aria-label="Service progress stages">
          <div className={styles.stepperTrack} aria-hidden="true">
            <div
              className={styles.stepperProgress}
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <ol className={styles.stepperNodes}>
            {SERVICE_STAGES.map((stage, idx) => {
              const isCompleted = currentIndex > idx;
              const isActive = currentIndex === idx;

              return (
                <li
                  key={stage.key}
                  className={`${styles.stepNode} ${isActive ? styles.stepActive : ''} ${
                    isCompleted ? styles.stepCompleted : ''
                  }`}
                  aria-current={isActive ? 'step' : undefined}
                >
                  <div className={styles.stepDot} aria-hidden="true">
                    {isCompleted ? <FiCheck size={16} /> : stage.stepNumber}
                  </div>
                  <span className={styles.stepLabel}>{stage.label}</span>
                  {!compact && (
                    <span className={styles.stepDesc}>{stage.description}</span>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {!compact && (
        <div className={styles.trackerMetaGrid}>
          <div className={styles.trackerMetaItem}>
            <span>Vehicle Model</span>
            <strong>{appointment.model}</strong>
          </div>
          <div className={styles.trackerMetaItem}>
            <span>Service Date</span>
            <strong>{fmtDate(appointment.service_date)}</strong>
          </div>
          <div className={styles.trackerMetaItem}>
            <span>Time Window</span>
            <strong>{appointment.service_slot.replace('-', ' – ')}</strong>
          </div>
          <div className={styles.trackerMetaItem}>
            <span>Current State</span>
            <strong>{formatAppointmentStatus(appointment.status)}</strong>
          </div>
        </div>
      )}
    </div>
  );
}

export default function UserDashboardView({
  profile,
  serviceNotices = null,
  releasedInvoices = null,
  vehicles = [],
  garageError,
  records,
  appointments = [],
  overviewAppointment,
  loadError,
  appointmentsLoadError,
}: Props) {
  const router = useRouter();
  const [isRefreshing, startRefreshTransition] = useTransition();
  const [activeTab, selectTab] = useState<Tab>('overview');
  const [enquiries, setEnquiries] = useState<EnquiryReceipt[] | null>();
  const enquiryRead = useRef<symbol | null>(null);
  const loadingEnquiries = activeTab === 'enquiries' && enquiries === undefined;

  function setActiveTab(tab: Tab) {
    // Leaving the panel invalidates any pending response, even if the customer returns.
    enquiryRead.current = null;
    selectTab(tab);
  }

  async function showEnquiries() {
    if (enquiryRead.current !== null) return;
    const request = Symbol();
    enquiryRead.current = request;
    selectTab('enquiries');
    setEnquiries(undefined);
    const result = await readCustomerEnquiries().catch(() => null);
    if (request !== enquiryRead.current) return;
    enquiryRead.current = null;
    setEnquiries(result);
  }

  const [editingProfile, setEditingProfile] = useState(false);
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [bookingVehicle, setBookingVehicle] = useState<GarageVehicle | null>(null);
  const [historyVehicle, setHistoryVehicle] = useState('');
  const approved = garageError ? [] : vehicles.filter(vehicle => vehicle.status === 'approved');
  const selected = approved.find(vehicle =>
    vehicle.id === bookingVehicle?.id && vehicle.revision === bookingVehicle.revision
  );
  const historyFilter = !garageError && vehicles.some(vehicle => vehicle.id === historyVehicle)
    ? historyVehicle : '';

  const fullNameId = useId();
  const phoneId = useId();
  const modelId = useId();
  const savedVehicleId = useId();
  const historyFilterId = useId();
  const slotId = useId();
  const notesId = useId();

  const allHistory = useMemo(
    () => records.filter((r) => r.record_type === 'service_history'),
    [records]
  );
  const serviceHistory = historyFilter
    ? allHistory.filter(item => item.vehicle_id === historyFilter) : allHistory;
  const invoices = useMemo(
    () => records.filter((r) => r.record_type === 'invoice'),
    [records]
  );
  const serviceRequests = useMemo(
    () => records.filter((r) => r.record_type === 'service_request'),
    [records]
  );
  const notices = useMemo(
    () => records.filter((r) => r.record_type === 'account_notice'),
    [records]
  );

  const todayStr = useTodayInIST();
  const relevantAppointment = useMemo(
    () => overviewAppointment ?? selectMostRelevantAppointment(appointments, todayStr),
    [overviewAppointment, appointments, todayStr]
  );

  function handleRefresh() {
    if (isRefreshing) return;
    startRefreshTransition(() => {
      router.refresh();
    });
  }

  const refreshButton = (
    <button
      type="button"
      className={styles.secondaryButton}
      onClick={handleRefresh}
      disabled={isRefreshing}
    >
      {isRefreshing ? 'Refreshing…' : 'Refresh status'}
    </button>
  );

  return (
    <main className={styles.userMain}>
      <a className={styles.skipLink} href="#customer-main-content">
        Skip to customer portal content
      </a>

      <div className={styles.container}>
        {/* Top bar */}
        <header className={styles.topbar}>
          <div className={styles.brandGroup}>
            <Link href="/" className={styles.brandMark} aria-label="Yamaha Showroom Homepage">
              Y
            </Link>
            <div>
              <span className={styles.breadcrumb}>YAMAHA DMS / CUSTOMER PORTAL</span>
              <h1>My Yamaha Account</h1>
            </div>
          </div>

          <div className={styles.actionsGroup}>
            <div className={styles.userProfileBadge}>
              <span className={styles.avatar} aria-hidden="true">
                {(profile.full_name || profile.email).slice(0, 1).toUpperCase()}
              </span>
              <div className={styles.userInfo}>
                <strong>{profile.full_name || 'Customer'}</strong>
                <small>{profile.email}</small>
              </div>
              <span className={styles.rolePill}>CUSTOMER</span>
            </div>

            <form action={signOutAction}>
              <button type="submit" className={styles.signOutButton}>
                Sign out
              </button>
            </form>

            <Link href="/" className={styles.publicLink}>
              Showroom →
            </Link>
          </div>
        </header>

        {loadError && (
          <div className={styles.noticeBox} role="alert">
            <strong>Records temporarily unavailable</strong>
            <p>{loadError}</p>
            {refreshButton}
          </div>
        )}

        <div className={styles.noticeBox} role="note">
          <strong>Account Privacy & Data Boundary:</strong>
          <p>
            Your account view is strictly isolated to your authenticated identity. You only see records
            associated with your account. No other customer&apos;s data or synthetic records are ever displayed.
          </p>
        </div>

        {/* Navigation Tabs */}
        <nav className={styles.tabs} aria-label="Customer portal sections">
          <button
            type="button"
            className={activeTab === 'overview' ? styles.activeTab : styles.tab}
            onClick={() => setActiveTab('overview')}
            aria-current={activeTab === 'overview' ? 'page' : undefined}
          >
            Overview & Profile
          </button>
          <button
            type="button"
            className={activeTab === 'garage' ? styles.activeTab : styles.tab}
            onClick={() => setActiveTab('garage')}
            aria-current={activeTab === 'garage' ? 'page' : undefined}
          >
            My Yamaha Garage
          </button>
          <button
            type="button"
            className={activeTab === 'service_history' ? styles.activeTab : styles.tab}
            onClick={() => setActiveTab('service_history')}
            aria-current={activeTab === 'service_history' ? 'page' : undefined}
          >
            Service History{!loadError && ` (${allHistory.length})`}
          </button>
          <button
            type="button"
            className={activeTab === 'invoices' ? styles.activeTab : styles.tab}
            onClick={() => setActiveTab('invoices')}
            aria-current={activeTab === 'invoices' ? 'page' : undefined}
          >
            Invoices{releasedInvoices && ` (${releasedInvoices.length})`}
          </button>
          <button
            type="button"
            className={activeTab === 'service_requests' ? styles.activeTab : styles.tab}
            onClick={() => setActiveTab('service_requests')}
            aria-current={activeTab === 'service_requests' ? 'page' : undefined}
          >
            Service Requests{!loadError && !appointmentsLoadError && ` (${appointments.length || serviceRequests.length})`}
          </button>
          <button
            type="button"
            className={activeTab === 'enquiries' ? styles.activeTab : styles.tab}
            onClick={showEnquiries}
            aria-disabled={loadingEnquiries}
            aria-current={activeTab === 'enquiries' ? 'page' : undefined}
          >
            My Enquiries
          </button>
          <button
            type="button"
            className={activeTab === 'notices' ? styles.activeTab : styles.tab}
            onClick={() => setActiveTab('notices')}
            aria-current={activeTab === 'notices' ? 'page' : undefined}
          >
            Account Notices{!loadError && serviceNotices && ` (${notices.length + serviceNotices.events.length + serviceNotices.reminders.length} shown)`}
          </button>
        </nav>

        {activeTab === 'enquiries' && (
          <section className={styles.panel} id="customer-main-content" tabIndex={-1}>
            <div className={styles.panelHeader}>
              <div>
                <h2>My Enquiries</h2>
                <p>Website requests made while signed in during the last 90 days. Signing in later does not link earlier guest requests.</p>
                <p>A test ride or service request still needs a separate booking confirmation.</p>
              </div>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={showEnquiries}
                aria-disabled={loadingEnquiries}
              >
                {loadingEnquiries ? 'Refreshing…' : enquiries === null ? 'Try again' : 'Refresh'}
              </button>
            </div>
            <div role="status" aria-atomic="true">
              {enquiries === undefined ? <p>Loading enquiries…</p>
                : enquiries === null ? <p className={styles.errorText}>Unable to load enquiries. Retry here without submitting another request.</p>
                : enquiries.length === 0 ? <div className={styles.emptyState}><h3>No linked enquiries in the last 90 days</h3></div>
                : <p className={styles.mutedSmall}>{enquiries.length} {enquiries.length === 1 ? 'enquiry' : 'enquiries'} loaded</p>}
            </div>
            {enquiries && enquiries.length > 0 && (
              <div className={styles.cardList}>
                {enquiries.map((item, index) => (
                  <article key={index} className={styles.recordCard}>
                    <div>
                      <span className={styles.typeBadge}>{item.status}</span>
                      <strong>{item.category}</strong>
                      <div className={styles.recordMeta}>
                        <span>{item.reference}</span>
                        <time dateTime={item.submitted}>{new Date(item.submitted).toLocaleDateString('en-IN', {
                          day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata',
                        })}</time>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'garage' && (
          <GaragePanel vehicles={vehicles} error={garageError} refresh={refreshButton} />
        )}

        {/* Tab 1: Overview & Profile */}
        {activeTab === 'overview' && (
          <div className={styles.twoColumns} id="customer-main-content" tabIndex={-1}>
            <section className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2>Customer Profile Details</h2>
                  <p>Keep your contact details up to date for service requests.</p>
                </div>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() => setEditingProfile(!editingProfile)}
                >
                  {editingProfile ? 'Cancel' : 'Edit Profile'}
                </button>
              </div>

              {editingProfile ? (
                <CustomerActionForm action={updateCustomerProfileAction} submitLabel="Save Contact Details">
                  <div className={styles.field}>
                    <label htmlFor={fullNameId}>Full Name *</label>
                    <input
                      id={fullNameId}
                      name="full_name"
                      type="text"
                      defaultValue={profile.full_name ?? ''}
                      required
                      maxLength={120}
                    />
                  </div>

                  <div className={styles.field}>
                    <label htmlFor={phoneId}>Contact Phone Number</label>
                    <input
                      id={phoneId}
                      name="phone"
                      type="tel"
                      defaultValue={profile.phone ?? ''}
                      placeholder="10-digit mobile number"
                      maxLength={30}
                    />
                    <small>Saving a phone number does not enable automatic messages or calls.</small>
                  </div>
                </CustomerActionForm>
              ) : (
                <div>
                  <div className={styles.profileDetailsList}>
                    <div className={styles.profileDetailRow}>
                      <span>Full Name:</span>
                      <strong>{profile.full_name || 'Not provided'}</strong>
                    </div>
                    <div className={styles.profileDetailRow}>
                      <span>Email Address:</span>
                      <strong>{profile.email}</strong>
                    </div>
                    <div className={styles.profileDetailRow}>
                      <span>Contact Phone:</span>
                      <strong>{profile.phone || 'Not provided'}</strong>
                    </div>
                    <div className={styles.profileDetailRow}>
                      <span>Account Status:</span>
                      <strong>Active Customer</strong>
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* Quick Service Booking Panel */}
            <section className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2>Book Workshop Service</h2>
                  <p>Request maintenance or repairs for your vehicle</p>
                </div>
                <div className={styles.panelHeaderActions}>
                  {refreshButton}
                  {!showBookingForm && (
                    <button
                      type="button"
                      className={styles.primaryButton}
                      onClick={() => setShowBookingForm(true)}
                    >
                      Request Appointment
                    </button>
                  )}
                </div>
              </div>

              {showBookingForm ? (
                <CustomerActionForm
                  bookingRequest
                  action={submitServiceRequestCustomerAction}
                  submitLabel="Submit Service Request"
                  onReset={() => setBookingVehicle(null)}
                >
                  {garageError && <p role="alert" className={styles.errorText}>{garageError}</p>}
                  {(approved.length > 0 || bookingVehicle) && (
                    <div className={styles.field}>
                      <label htmlFor={savedVehicleId}>Service vehicle</label>
                      <select
                        id={savedVehicleId}
                        required
                        value={bookingVehicle ? selected?.id ?? '' : 'manual'}
                        onChange={e => setBookingVehicle(approved.find(v => v.id === e.target.value) ?? null)}
                      >
                        {bookingVehicle && !selected && <option value="" disabled>Selection changed. Choose again.</option>}
                        <option value="manual">Enter a model manually</option>
                        {approved.map(v => <option key={v.id} value={v.id}>{vehicleLabel(v)}</option>)}
                      </select>
                      {bookingVehicle && !selected && (
                        <span role="alert" className={styles.errorText}>Review your selection before submitting.</span>
                      )}
                    </div>
                  )}
                  {bookingVehicle ? (
                    <>
                      <input type="hidden" name="vehicle_id" value={bookingVehicle.id} />
                      <input type="hidden" name="vehicle_revision" value={bookingVehicle.revision} />
                    </>
                  ) : (
                    <div className={styles.field}>
                      <label htmlFor={modelId}>Yamaha Bike / Scooter Model *</label>
                      <input
                        id={modelId}
                        name="model"
                        type="text"
                        placeholder="e.g. YZF-R15 V4, MT-15, Aerox 155"
                        required
                        maxLength={100}
                      />
                      <small className={styles.mutedSmall}>Manual requests appear in all history only. Saved vehicles need staff approval.</small>
                    </div>
                  )}

                  <div className={styles.field}>
                    <label htmlFor={phoneId + '-book'}>Contact Phone *</label>
                    <input
                      id={phoneId + '-book'}
                      name="phone"
                      type="tel"
                      defaultValue={profile.phone ?? ''}
                      required
                      maxLength={30}
                    />
                  </div>

                  <ServiceDateField
                    today={todayStr}
                    label="Preferred Service Date"
                    className={styles.field}
                    errorClassName={styles.errorText}
                  />

                  <div className={styles.field}>
                    <label htmlFor={slotId}>Preferred Time Slot *</label>
                    <select id={slotId} name="service_slot" defaultValue="10:00-11:00" required>
                      {CUSTOMER_SLOT_OPTIONS.map((slot) => (
                        <option key={slot.value} value={slot.value}>{slot.label}</option>
                      ))}
                    </select>
                  </div>

                  <div className={styles.field}>
                    <label htmlFor={notesId}>Required Service / Complaints</label>
                    <textarea
                      id={notesId}
                      name="notes"
                      rows={3}
                      placeholder="e.g. 1st Periodic Free Service, engine oil change, brake check"
                      maxLength={500}
                    />
                  </div>
                </CustomerActionForm>
              ) : relevantAppointment ? (
                <ServiceProgressTracker appointment={relevantAppointment} />
              ) : appointmentsLoadError ? (
                <div className={styles.apptSummary}>
                  <p className={styles.mutedSmall}>
                    Live appointment status is temporarily unavailable. View your request history in the Service Requests tab.
                  </p>
                </div>
              ) : (
                <div className={styles.emptyState}>
                  <span aria-hidden="true">🔧</span>
                  <h3>Need your bike serviced?</h3>
                  <p>
                    Submit a preferred appointment slot. Our workshop service advisor will verify bay
                    availability and confirm your booking.
                  </p>
                  {serviceRequests.length > 0 && (
                    <div className={styles.emptyAction}>
                      <button
                        type="button"
                        className={styles.secondaryButton}
                        onClick={() => setActiveTab('service_requests')}
                      >
                        View request history ({serviceRequests.length})
                      </button>
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>
        )}

        {/* Tab 2: Service History */}
        {activeTab === 'service_history' && (
          <section className={styles.panel} id="customer-main-content" tabIndex={-1}>
            <div className={styles.panelHeader}>
              <div>
                <h2>Verified Service History{!loadError && ` (${serviceHistory.length})`}</h2>
                <p>Showing visits from the latest 100 account records. Select All vehicles to include older and manually entered visits.</p>
              </div>
            </div>

            {garageError ? (
              <p className={styles.errorText} role="alert">Vehicle filters unavailable. Showing all loaded visits.</p>
            ) : vehicles.length > 0 && (
              <div className={styles.field}>
                <label htmlFor={historyFilterId}>Filter by vehicle</label>
                <select id={historyFilterId} value={historyFilter} onChange={e => setHistoryVehicle(e.target.value)}>
                  <option value="">All vehicles</option>
                  {vehicles.map(v => <option key={v.id} value={v.id}>{vehicleLabel(v)}</option>)}
                </select>
              </div>
            )}
            {!loadError && serviceHistory.length === 0 && (
              <div className={styles.emptyState}>
                <span aria-hidden="true">✓</span>
                <h3>{historyFilter ? 'No loaded visits for this vehicle' : 'No service history on file yet'}</h3>
                <p>
                  Service records shared by the showroom will appear here.
                </p>
              </div>
            )}
            {serviceHistory.length > 0 && (
              <div className={styles.cardList}>
                {serviceHistory.map((item) => (
                  <article key={item.id} className={styles.recordCard}>
                    <div>
                      <span className={styles.typeBadge} data-type={item.record_type}>
                        Service Job
                      </span>
                      <strong>{item.title}</strong>
                      {item.summary && <p>{item.summary}</p>}
                      <div className={styles.recordMeta}>
                        <span>Service Date: {fmtDate(item.occurred_at || item.created_at)}</span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Account records do not establish issuance or payment. */}
        {activeTab === 'invoices' && (
          <section className={styles.panel} id="customer-main-content" tabIndex={-1}>
            <div className={styles.panelHeader}>
              <div>
                <h2>Released invoices</h2>
                <p>Accounting verifies each invoice before sharing it here. For a copy or payment receipt, contact the showroom.</p>
                <p style={{ overflowWrap: 'anywhere' }}>Your account ID for verification: {profile.id}</p>
              </div>
              {refreshButton}
            </div>
            {releasedInvoices === null ? (
              <p role="alert" className={styles.errorText}>Released invoices are unavailable. Refresh to try again.</p>
            ) : releasedInvoices.length === 0 ? (
              <p className={styles.emptyState}>No invoices have been released to this account.</p>
            ) : (
              <div className={styles.cardList}>
                {releasedInvoices.map(invoice => (
                  <article key={invoice.invoice_number} className={styles.recordCard}>
                    <div>
                      <span className={styles.typeBadge}>{invoice.status === 'paid' && Number(invoice.credited) > 0 ? 'Settled with credit' : statusLabel(invoice.status)}</span>
                      <strong>{invoice.invoice_number} · {statusLabel(invoice.invoice_type)}</strong>
                      <div className={styles.recordMeta}>
                        <span>Issue date: {invoice.issue_date}</span>
                        <span>Subtotal ₹{Number(invoice.subtotal).toFixed(2)}</span>
                        <span>Tax ₹{Number(invoice.tax_amount).toFixed(2)}</span>
                        <span>Total ₹{Number(invoice.total_amount).toFixed(2)}</span>
                        {Number(invoice.credited) > 0 && <span>Credits ₹{Number(invoice.credited).toFixed(2)}</span>}
                        {invoice.outstanding != null && <span>Outstanding ₹{Number(invoice.outstanding).toFixed(2)}</span>}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
            <div className={styles.panelHeader}>
              <div>
                <h2>Invoice summaries{!loadError && ` (${invoices.length})`}</h2>
                <p>Separate entries from your latest 100 account records.</p>
              </div>
            </div>

            {!loadError && invoices.length === 0 && (
              <div className={styles.emptyState}>
                <span aria-hidden="true">▥</span>
                <h3>No invoice summaries in your recent records</h3>
              </div>
            )}
            {invoices.length > 0 && (
              <div className={styles.cardList}>
                {invoices.map((item) => (
                  <article key={item.id} className={styles.recordCard}>
                    <div>
                      <span className={styles.typeBadge} data-type={item.record_type}>
                        Invoice summary
                      </span>
                      <strong>{item.title}</strong>
                      {item.summary && <p>{item.summary}</p>}
                      <div className={styles.recordMeta}>
                        <span>Record date: {fmtDate(item.occurred_at || item.created_at)}</span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Tab 4: Service Requests */}
        {activeTab === 'service_requests' && (
          <section className={styles.panel} id="customer-main-content" tabIndex={-1}>
            <div className={styles.panelHeader}>
              <div>
                <h2>Your Service Requests{!loadError && !appointmentsLoadError && ` (${appointments.length || serviceRequests.length})`}</h2>
                <p>Workshop bookings requested by you with live status and history</p>
              </div>
              <div className={styles.panelHeaderActions}>
                {refreshButton}
                <button
                  type="button"
                  className={styles.primaryButton}
                  onClick={() => {
                    setActiveTab('overview');
                    setShowBookingForm(true);
                  }}
                >
                  + New Request
                </button>
              </div>
            </div>

            {appointmentsLoadError && (
              <div className={`${styles.noticeBox} ${styles.noticeSpaced}`} role="alert">
                <strong>Live appointment status temporarily unavailable</strong>
                <p>{appointmentsLoadError}</p>
              </div>
            )}

            {appointments.length > 0 && (
              <div className={styles.subsection}>
                <h3 className={styles.subheading}>
                  Live Workshop Appointments
                </h3>
                <div className={styles.cardList}>
                  {appointments.map((appt) => (
                    <article key={appt.id} className={styles.recordCard}>
                      <ServiceProgressTracker appointment={appt} compact />
                      {appt.status === 'completed' && <p style={{ overflowWrap: 'anywhere' }}>Visit ID: {appt.id}</p>}
                    </article>
                  ))}
                </div>
              </div>
            )}

            {!loadError && !appointmentsLoadError && appointments.length === 0 && serviceRequests.length === 0 ? (
              <div className={styles.emptyState}>
                <span aria-hidden="true">◷</span>
                <h3>No active service requests</h3>
                <p>You have not submitted any workshop appointment requests. Click &quot;New Request&quot; to book.</p>
              </div>
            ) : serviceRequests.length > 0 && (
              <div>
                {appointments.length > 0 && (
                  <h3 className={styles.subheading}>
                    Activity History
                  </h3>
                )}
                <div className={styles.cardList}>
                  {serviceRequests.map((item) => (
                    <article key={item.id} className={styles.recordCard}>
                      <div>
                        <span className={styles.typeBadge} data-type={item.record_type}>
                          Request Log
                        </span>
                        <strong>{item.title}</strong>
                        {item.summary && <p>{item.summary}</p>}
                        <div className={styles.recordMeta}>
                          <span>Submitted: {fmtDate(item.occurred_at || item.created_at)}</span>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Tab 5: Account Notices */}
        {activeTab === 'notices' && (
          <section className={styles.panel} id="customer-main-content" tabIndex={-1}>
            <div className={styles.panelHeader}>
              <div>
                <h2>Account Notices</h2>
                <p>The count includes all updates and reminders shown here.</p>
              </div>
              {!loadError && refreshButton}
            </div>

            <a href="/dashboard/user/notifications">Sales follow-ups and email preferences →</a>
            <ServiceNotices feed={serviceNotices} />
            <h3 className={styles.subheading}>Other notices from your latest 100 account records</h3>
            {!loadError && notices.length === 0 && (
              <div className={styles.emptyState}>
                <span aria-hidden="true">✉</span>
                <h3>No notices in your recent account records</h3>
              </div>
            )}
            {notices.length > 0 && (
              <div className={styles.cardList}>
                {notices.map((item) => (
                  <article key={item.id} className={styles.recordCard}>
                    <div>
                      <span className={styles.typeBadge} data-type={item.record_type}>
                        Notice
                      </span>
                      <strong>{item.title}</strong>
                      {item.summary && <p>{item.summary}</p>}
                      <div className={styles.recordMeta}>
                        <time dateTime={item.occurred_at || item.created_at}>
                          {new Date(item.occurred_at || item.created_at).toLocaleString('en-IN', {
                            day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
                            timeZone: 'Asia/Kolkata',
                          })} IST
                        </time>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
