'use client';

import React, { useEffect, useState } from 'react';
import styles from './ServiceSlotChecker.module.css';
import { BIKES } from '@/utils/bikeData';
import { SHOWROOM_DETAILS } from '@/utils/showroomData';
import { FiCheckCircle, FiInfo, FiArrowRight } from 'react-icons/fi';

interface ServiceSession {
  id: string;
  label: string;
  hours: string;
}

const SERVICE_SESSIONS: ServiceSession[] = [
  { id: 'sess-morning', label: 'Morning Session', hours: '10:00 AM – 12:00 PM' },
  { id: 'sess-afternoon', label: 'Afternoon Session', hours: '01:30 PM – 04:30 PM' },
  { id: 'sess-evening', label: 'Evening Session', hours: '05:00 PM – 06:00 PM' }
];

const getLocalDateInputValue = () => {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 10);
};

export const ServiceSlotChecker: React.FC = () => {
  const [selectedBike, setSelectedBike] = useState(BIKES[0]?.name || 'Yamaha YZF-R15M');
  const [serviceType, setServiceType] = useState('Periodic General Maintenance');
  const [selectedDate, setSelectedDate] = useState('');
  const [today, setToday] = useState('');

  useEffect(() => {
    const localToday = getLocalDateInputValue();
    setToday(localToday);
    setSelectedDate(localToday);
  }, []);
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
        <FiInfo size={18} className={styles.infoIcon} />
        <span>
          Front-End Demonstration Mode: Form submissions are interactive previews. No appointments are transmitted or saved without live dealership backend integration.
        </span>
      </div>

      {previewDone ? (
        <div className={styles.previewBox}>
          <div className={styles.previewHeader}>
            <FiCheckCircle size={24} />
            <span>Service Request Preview Generated</span>
          </div>

          <div className={styles.demoAlert}>
            <strong>Front-End Demonstration Preview</strong>
            [Demonstration Mode: This is a front-end preview. No real service appointment was sent, booked, or confirmed. Workshop scheduling and job cards will be activated when the service desk system is live.]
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
              <span>{SHOWROOM_DETAILS.displayCity}, {SHOWROOM_DETAILS.displayState} (Yamaha affiliation pending verification)</span>
            </div>
          </div>

          <div className={styles.resetBtnContainer}>
            <button type="button" className={styles.resetBtn} onClick={handleReset}>
              Edit / Schedule Another Preview
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handlePreviewSubmit}>
          <div className={styles.grid}>
            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="service-bike">Select Yamaha Model</label>
              <select
                id="service-bike"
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
              <label className={styles.label} htmlFor="service-type">Service Package Type</label>
              <select
                id="service-type"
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
              <label className={styles.label} htmlFor="service-date">Preferred Service Date</label>
              <input
                id="service-date"
                type="date"
                className={styles.input}
                value={selectedDate}
                min={today}
                onChange={(e) => setSelectedDate(e.target.value)}
                required
              />
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="service-customer-name">Customer Name</label>
              <input
                id="service-customer-name"
                type="text"
                className={styles.input}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Rahul Sharma"
                required
              />
            </div>

            <div className={`${styles.formGroup} ${styles.fullWidthCol}`}>
              <label className={styles.label} htmlFor="service-phone">Contact Mobile Number</label>
              <input
                id="service-phone"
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
                <button
                  key={sess.id}
                  type="button"
                  className={`${styles.slotCard} ${selectedSession === sess.id ? styles.selected : ''}`}
                  onClick={() => setSelectedSession(sess.id)}
                  aria-pressed={selectedSession === sess.id}
                >
                  <div className={styles.slotTime}>{sess.label}</div>
                  <div className={styles.slotStatus}>{sess.hours}</div>
                </button>
              ))}
            </div>
          </div>

          <div className={styles.checkboxRow}>
            <input
              type="checkbox"
              id="doorstep"
              checked={doorstepPickup}
              onChange={(e) => setDoorstepPickup(e.target.checked)}
              className={styles.checkboxInput}
            />
            <label htmlFor="doorstep" className={styles.checkboxLabel}>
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
