'use client';

import { useId, useMemo, useState } from 'react';
import Link from 'next/link';
import { signOutAction } from '@/app/login/actions';
import CustomerActionForm from './CustomerActionForm';
import {
  updateCustomerProfileAction,
  submitServiceRequestCustomerAction,
} from './actions';
import styles from './UserDashboard.module.css';

interface CustomerRecord {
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
  profile: Profile;
  records: CustomerRecord[];
  loadError?: string;
}

type Tab = 'overview' | 'service_history' | 'invoices' | 'service_requests' | 'notices';

const fmtDate = (v: string | null) => {
  if (!v) return '—';
  const d = new Date(v);
  return Number.isNaN(d.getTime())
    ? v
    : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

export default function UserDashboardView({ profile, records, loadError }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [editingProfile, setEditingProfile] = useState(false);
  const [showBookingForm, setShowBookingForm] = useState(false);

  const fullNameId = useId();
  const phoneId = useId();
  const modelId = useId();
  const dateId = useId();
  const slotId = useId();
  const notesId = useId();

  const serviceHistory = useMemo(
    () => records.filter((r) => r.record_type === 'service_history'),
    [records]
  );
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

  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <main className={styles.userMain}>
      <Navbar />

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
        {/* Festival Alert Banner */}
        {activeOffer && (
          <div className={styles.festivalAlert}>
            <div>
              <span className={styles.festivalAlertTag}>
                🎉 FESTIVAL ALERT FOR YOU
              </span>
              <h3 className={styles.festivalAlertTitle}>{activeOffer.title}</h3>
              <p className={styles.festivalAlertDesc}>{activeOffer.tagline}</p>
            </div>
            <Link
              href="/services#slot-checker"
              className={styles.festivalAlertBtn}
            >
              Book Service & Claim
            </Link>
          </div>
        )}

        <div className={styles.grid}>
          {/* Main Left: Servicing Status Tracker */}
          <div>
            {/* Live Servicing Progress Block */}
            <div className={styles.cardBlock}>
              <div className={styles.blockTitle}>
                <span>🏍️ Live Job Card: {activeJob?.ticketNo || 'YAM-2026-8891'}</span>
                <span className={styles.estReadyBadge}>
                  Est. Ready: {activeJob?.estimatedCompletion}
                </span>
              </div>

              {/* 5-Stage Stepper */}
              <div className={styles.timeline}>
                <div className={styles.timelineLine}>
                  <div
                    className={`${styles.timelineProgress} ${styles[`progress${Math.max(0, Math.min(4, currentStageIndex))}`]}`}
                  ></div>
                </div>

        {loadError && (
          <div className={styles.noticeBox} role="alert">
            <strong>Records temporarily unavailable</strong>
            <p>{loadError}</p>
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
            className={activeTab === 'service_history' ? styles.activeTab : styles.tab}
            onClick={() => setActiveTab('service_history')}
            aria-current={activeTab === 'service_history' ? 'page' : undefined}
          >
            Service History ({serviceHistory.length})
          </button>
          <button
            type="button"
            className={activeTab === 'invoices' ? styles.activeTab : styles.tab}
            onClick={() => setActiveTab('invoices')}
            aria-current={activeTab === 'invoices' ? 'page' : undefined}
          >
            Invoices & Receipts ({invoices.length})
          </button>
          <button
            type="button"
            className={activeTab === 'service_requests' ? styles.activeTab : styles.tab}
            onClick={() => setActiveTab('service_requests')}
            aria-current={activeTab === 'service_requests' ? 'page' : undefined}
          >
            Service Requests ({serviceRequests.length})
          </button>
          <button
            type="button"
            className={activeTab === 'notices' ? styles.activeTab : styles.tab}
            onClick={() => setActiveTab('notices')}
            aria-current={activeTab === 'notices' ? 'page' : undefined}
          >
            Account Notices ({notices.length})
          </button>
        </nav>

        {/* Tab 1: Overview & Profile */}
        {activeTab === 'overview' && (
          <div className={styles.twoColumns} id="customer-main-content">
            <section className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2>Customer Profile Details</h2>
                  <p>Keep your contact details up to date for service notifications</p>
                </div>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() => setEditingProfile(!editingProfile)}
            {/* Next Service Due Reminder */}
            <div className={styles.cardBlock}>
              <div className={styles.blockTitle}>
                <span>📅 Next Periodic Servicing Schedule</span>
              </div>
              <div className={styles.scheduleRow}>
                <div>
                  <h4 className={styles.scheduleTitle}>Recommended Due Date</h4>
                  <p className={styles.scheduleDate}>
                    {activeJob?.nextServiceDueDate || '15 Dec 2026'} ({activeJob?.nextServiceKilometers || '10,000 km'})
                  </p>
                  <p className={styles.scheduleNote}>
                    Includes complimentary VVA throttle recalibration & synthetic engine oil change.
                  </p>
                </div>
                <Link
                  href="/services#slot-checker"
                  className={styles.scheduleBtn}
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
                    <small>Used for SMS/Call service reminders and job updates.</small>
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
              {reviewSuccess && (
                <div className={styles.successAlert}>
                  <FiCheckCircle size={16} className={styles.alertIcon} /> Review saved & posted!
                </div>
              )}
            </section>

            {/* Quick Service Booking Panel */}
            <section className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2>Book Workshop Service</h2>
                  <p>Schedule scheduled maintenance or repairs for your vehicle</p>
              <form onSubmit={handleReviewSubmit} className={styles.reviewForm}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Select Rating (1 to 5 Stars)</label>
                  <select
                    className={styles.select}
                    value={reviewRating}
                    onChange={(e) => setReviewRating(Number(e.target.value))}
                  >
                    <option value={5}>⭐⭐⭐⭐⭐ 5 Stars - Exceptional World-Class</option>
                    <option value={4}>⭐⭐⭐⭐ 4 Stars - Very Good</option>
                    <option value={3}>⭐⭐⭐ 3 Stars - Average</option>
                    <option value={2}>⭐⭐ 2 Stars - Needs Improvement</option>
                    <option value={1}>⭐ 1 Star - Poor</option>
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>Review For</label>
                  <input
                    type="text"
                    className={styles.input}
                    value={reviewModel}
                    onChange={(e) => setReviewModel(e.target.value)}
                    placeholder="e.g. Yamaha R15M or Showroom Servicing"
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>Your Review & Detailed Feedback</label>
                  <textarea
                    className={styles.textarea}
                    placeholder="Share your ownership experience, track performance, or aftersales feedback..."
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    required
                  />
                </div>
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

              {showBookingForm ? (
                <CustomerActionForm
                  action={submitServiceRequestCustomerAction}
                  submitLabel="Submit Service Request"
                >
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
                  </div>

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
                <button type="submit" className={styles.submitBtn}>
                  Post Showroom & Bike Review
                </button>
              </form>

              {/* Share Rider Story Blog */}
              <div className={styles.storySection}>
                <h4 className={styles.storyHeader}>
                  ✍️ Write Community Rider Story / Tour Blog
                </h4>

                {storySuccess && (
                  <div className={styles.successAlert}>
                    <FiCheckCircle size={16} className={styles.alertIcon} /> Rider story published to Yamaha Community Blogs!
                  </div>

                  <div className={styles.field}>
                    <label htmlFor={dateId}>Preferred Service Date *</label>
                    <input
                      id={dateId}
                      name="service_date"
                      type="date"
                      defaultValue={todayStr}
                      required
                    />
                  </div>

                  <div className={styles.field}>
                    <label htmlFor={slotId}>Preferred Time Slot *</label>
                    <select id={slotId} name="service_slot" defaultValue="10:00-11:00" required>
                      <option value="10:00-11:00">10:00 AM – 11:00 AM</option>
                      <option value="11:00-12:00">11:00 AM – 12:00 PM</option>
                      <option value="12:00-13:00">12:00 PM – 01:00 PM</option>
                      <option value="14:00-15:00">02:00 PM – 03:00 PM</option>
                      <option value="15:00-16:00">03:00 PM – 04:00 PM</option>
                      <option value="16:00-17:00">04:00 PM – 05:00 PM</option>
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
              ) : (
                <div className={styles.emptyState}>
                  <span aria-hidden="true">🔧</span>
                  <h3>Need your bike serviced?</h3>
                  <p>
                    Submit a preferred appointment slot. Our workshop service advisor will verify bay
                    availability and confirm your booking.
                  </p>
                </div>
              )}
            </section>
          </div>
        )}

        {/* Tab 2: Service History */}
        {activeTab === 'service_history' && (
          <section className={styles.panel} id="customer-main-content">
            <div className={styles.panelHeader}>
              <div>
                <h2>Verified Service History ({serviceHistory.length})</h2>
                <p>Past workshop services, periodic maintenance, and job card logs</p>
                  <button type="submit" className={styles.storySubmitBtn}>
                    Publish Story to Community Blogs
                  </button>
                </form>
              </div>
            </div>

            {serviceHistory.length === 0 ? (
              <div className={styles.emptyState}>
                <span aria-hidden="true">✓</span>
                <h3>No service history on file yet</h3>
                <p>
                  Completed service job cards will appear here after your vehicle is serviced at the showroom
                  workshop.
                </p>
              </div>
            ) : (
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

        {/* Tab 3: Invoices & Receipts */}
        {activeTab === 'invoices' && (
          <section className={styles.panel} id="customer-main-content">
            <div className={styles.panelHeader}>
              <div>
                <h2>Invoices & Receipts ({invoices.length})</h2>
                <p>Tax invoices for vehicle purchases, workshop services, and genuine spare parts</p>
              </div>
            </div>
              <div className={styles.invoiceCard}>
                <div className={styles.invoiceIdText}>
                  INVOICE #: {activeJob?.invoiceId || 'INV-YAM-9921'}
                </div>

                <div className={styles.invoiceRow}>
                  <span>Service Labor Charges</span>
                  <span>₹{activeJob?.costBreakdown.serviceCharge || 1200}</span>
                </div>
                <div className={styles.invoiceRow}>
                  <span>Genuine OEM Parts & Oil</span>
                  <span>₹{activeJob?.costBreakdown.partsCost || 3450}</span>
                </div>
                <div className={styles.invoiceRow}>
                  <span>GST Tax (18%)</span>
                  <span>₹{activeJob?.costBreakdown.tax || 837}</span>
                </div>

            {invoices.length === 0 ? (
              <div className={styles.emptyState}>
                <span aria-hidden="true">▥</span>
                <h3>No invoices generated yet</h3>
                <p>Official dealership tax invoices and payment receipts will appear here once issued.</p>
              </div>
            ) : (
              <div className={styles.cardList}>
                {invoices.map((item) => (
                  <article key={item.id} className={styles.recordCard}>
                    <div>
                      <span className={styles.typeBadge} data-type={item.record_type}>
                        Tax Invoice
                      </span>
                      <strong>{item.title}</strong>
                      {item.summary && <p>{item.summary}</p>}
                      <div className={styles.recordMeta}>
                        <span>Issued: {fmtDate(item.occurred_at || item.created_at)}</span>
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
          <section className={styles.panel} id="customer-main-content">
            <div className={styles.panelHeader}>
              <div>
                <h2>Your Service Requests ({serviceRequests.length})</h2>
                <p>Workshop bookings requested by you awaiting confirmation or completion</p>
              </div>
              <button
                type="button"
                className={styles.primaryButton}
                onClick={() => {
                  setActiveTab('overview');
                  setShowBookingForm(true);
                }}
              >
                + New Request
                <FiPrinter size={16} className={styles.printIcon} /> Print / Save Tax Invoice PDF
              </button>
            </div>

            {serviceRequests.length === 0 ? (
              <div className={styles.emptyState}>
                <span aria-hidden="true">◷</span>
                <h3>No active service requests</h3>
                <p>You have not submitted any workshop appointment requests. Click &quot;New Request&quot; to book.</p>
              </div>
            ) : (
              <div className={styles.cardList}>
                {serviceRequests.map((item) => (
                  <article key={item.id} className={styles.recordCard}>
                    <div>
                      <span className={styles.typeBadge} data-type={item.record_type}>
                        Request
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
            )}
          </section>
        )}

        {/* Tab 5: Account Notices */}
        {activeTab === 'notices' && (
          <section className={styles.panel} id="customer-main-content">
            <div className={styles.panelHeader}>
              <div>
                <h2>Official Account Notices ({notices.length})</h2>
                <p>Direct updates, warranty notifications, and showroom communications</p>
              </div>
            </div>

            {notices.length === 0 ? (
              <div className={styles.emptyState}>
                <span aria-hidden="true">✉</span>
                <h3>No new notices</h3>
                <p>You have no pending showroom notices or service reminders at this time.</p>
              </div>
            ) : (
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
                        <span>Date: {fmtDate(item.occurred_at || item.created_at)}</span>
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
