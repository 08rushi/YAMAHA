'use client';

import React, { useState } from 'react';
import styles from './ServiceSlotChecker.module.css';
import { BIKES } from '@/utils/bikeData';
import { SHOWROOM_DETAILS } from '@/utils/showroomData';
import { FiCalendar, FiClock, FiCheckCircle, FiInfo, FiArrowRight } from 'react-icons/fi';

interface ServiceSession {
  id: string;
  label: string;
  hours: string;
}

const SERVICE_SESSIONS: ServiceSession[] = [
  { id: 'sess-morning', label: 'Morning Session', hours: '09:00 AM – 12:00 PM' },
  { id: 'sess-afternoon', label: 'Afternoon Session', hours: '01:30 PM – 04:30 PM' },
  { id: 'sess-evening', label: 'Evening Session', hours: '05:00 PM – 07:00 PM' }
];

export const ServiceSlotChecker: React.FC = () => {
  const [selectedBike, setSelectedBike] = useState(BIKES[0]?.name || 'Yamaha YZF-R15M');
  const [serviceType, setServiceType] = useState('Periodic General Maintenance');
  const [selectedDate, setSelectedDate] = useState('2026-10-15');
  const [selectedSession, setSelectedSession] = useState<string>('sess-morning');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [doorstepPickup, setDoorstepPickup] = useState(false);
  const [previewDone, setPreviewDone] = useState(false);

  const handlePreviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPreviewDone(true);
  };

  const handleReset = () => {
    setPreviewDone(false);
    setCustomerName('');
    setPhone('');
    setDoorstepPickup(false);
  };

  const currentSession = SERVICE_SESSIONS.find((s) => s.id === selectedSession) || SERVICE_SESSIONS[0];

  return (
    <div className={styles.container} id="slot-checker">
      <div className={styles.header}>
        <span className={styles.badge}>Service Booking Preview</span>
        <h3 className={styles.title}>Schedule Workshop Appointment Preview</h3>
        <p className={styles.subtitle}>
          Select your model, required service type, and preferred time window.
        </p>
      </div>

      <div className={styles.demoBanner}>
        <FiInfo size={18} style={{ color: '#5865f2', flexShrink: 0 }} />
        <span>
          Front-End Demonstration Mode: Form submissions are interactive previews. No appointments are transmitted or saved without live dealership backend integration. Dealership authorization and facility credentials are pending verification.
        </span>
      </div>

      {previewDone ? (
        <div className={styles.previewBox}>
          <div className={styles.previewHeader}>
            <FiCheckCircle size={28} />
            <span>Service Request Preview Generated</span>
          </div>

          <div className={styles.demoAlert}>
            <strong>Front-End Demonstration Preview</strong>
            [Demonstration Mode: This is a front-end preview. No real service appointment was sent, booked, or confirmed. Dealership authorization and physical workshop operations are pending verification. Workshop scheduling, SMS confirmations, and job cards will be activated when the service desk system is live.]
          </div>

          <div className={styles.summaryList}>
            <div className={styles.summaryRow}>
              <span>Motorcycle / Scooter:</span>
              <span>{selectedBike}</span>
            </div>
            <div className={styles.summaryRow}>
              <span>Service Category:</span>
              <span>{serviceType}</span>
            </div>
            <div className={styles.summaryRow}>
              <span>Preferred Date:</span>
              <span>{selectedDate}</span>
            </div>
            <div className={styles.summaryRow}>
              <span>Preferred Window:</span>
              <span>{currentSession.label} ({currentSession.hours})</span>
            </div>
            {customerName && (
              <div className={styles.summaryRow}>
                <span>Customer Name:</span>
                <span>{customerName}</span>
              </div>
            )}
            <div className={styles.summaryRow}>
              <span>Contact Number:</span>
              <span>{phone}</span>
            </div>
            <div className={styles.summaryRow}>
              <span>Doorstep Pickup:</span>
              <span>{doorstepPickup ? 'Requested (Subject to operational zone)' : 'Visiting Workshop Directly'}</span>
            </div>
            <div className={styles.summaryRow}>
              <span>Workshop Location:</span>
              <span>{SHOWROOM_DETAILS.name} (Verification pending)</span>
            </div>
          </div>

          <div style={{ textAlign: 'center' }}>
            <button type="button" className={styles.resetBtn} onClick={handleReset}>
              Edit / Schedule Another Preview
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handlePreviewSubmit}>
          <div className={styles.grid}>
            <div className={styles.formGroup}>
              <label className={styles.label}>Select Yamaha Model</label>
              <select
                className={styles.select}
                value={selectedBike}
                onChange={(e) => setSelectedBike(e.target.value)}
              >
                {BIKES.map((bike) => (
                  <option key={bike.id} value={bike.name}>
                    {bike.name} ({bike.category})
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>Service Package Type</label>
              <select
                className={styles.select}
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
              >
                <option value="Periodic General Maintenance">Periodic General Maintenance & Fluids</option>
                <option value="Free Periodic Service">Free Service Inspection (Coupon Verification)</option>
                <option value="Brake & Drivetrain Inspection">Brake & Drivetrain Inspection</option>
                <option value="Electrical & Diagnostics Check">Electrical & Diagnostics Check</option>
                <option value="General Mechanical Inspection">General Mechanical Inspection</option>
              </select>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>Preferred Service Date</label>
              <input
                type="date"
                className={styles.input}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                required
              />
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>Customer Name</label>
              <input
                type="text"
                className={styles.input}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Rahul Sharma"
                required
              />
            </div>

            <div className={styles.formGroup} style={{ gridColumn: 'span 2' }}>
              <label className={styles.label}>Contact Mobile Number</label>
              <input
                type="tel"
                className={styles.input}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter 10-digit mobile number"
                pattern="[6-9][0-9]{9}"
                title="Please enter a valid 10-digit Indian mobile number"
                required
              />
            </div>
          </div>

          {/* Time Session Selection */}
          <div className={styles.slotSection}>
            <p className={styles.slotTitle}>Select Preferred Workshop Time Window:</p>
            <div className={styles.slotsGrid}>
              {SERVICE_SESSIONS.map((sess) => (
                <div
                  key={sess.id}
                  className={`
                    ${styles.slotCard}
                    ${selectedSession === sess.id ? styles.selected : ''}
                  `}
                  onClick={() => setSelectedSession(sess.id)}
                >
                  <div className={styles.slotTime}>{sess.label}</div>
                  <div className={styles.slotStatus}>{sess.hours}</div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ margin: '1.25rem 0', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <input
              type="checkbox"
              id="doorstep"
              checked={doorstepPickup}
              onChange={(e) => setDoorstepPickup(e.target.checked)}
              style={{ width: '18px', height: '18px', accentColor: '#233BFF', cursor: 'pointer' }}
            />
            <label htmlFor="doorstep" style={{ fontSize: '0.88rem', color: '#cbd5e0', cursor: 'pointer' }}>
              Request Doorstep Vehicle Pickup (Available in selected operational zones, to be confirmed on enquiry)
            </label>
          </div>

          <button type="submit" className={styles.bookBtn}>
            <span>Preview Service Appointment Request</span>
            <FiArrowRight size={18} />
          </button>
        </form>
      )}
    </div>
  );
};
