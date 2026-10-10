'use client';

import React, { useState } from 'react';
import styles from './ServiceSlotChecker.module.css';
import { useApp } from '@/context/AppContext';
import { FiCalendar, FiClock, FiCheck, FiArrowRight, FiCheckCircle } from 'react-icons/fi';

interface TimeSlot {
  id: string;
  time: string;
  available: boolean;
  slotsLeft: number;
}

const TIME_SLOTS: TimeSlot[] = [
  { id: 's1', time: '09:00 AM - 10:30 AM', available: true, slotsLeft: 4 },
  { id: 's2', time: '11:00 AM - 12:30 PM', available: true, slotsLeft: 2 },
  { id: 's3', time: '01:30 PM - 03:00 PM', available: false, slotsLeft: 0 },
  { id: 's4', time: '03:30 PM - 05:00 PM', available: true, slotsLeft: 5 },
  { id: 's5', time: '05:30 PM - 07:00 PM', available: true, slotsLeft: 1 }
];

export const ServiceSlotChecker: React.FC = () => {
  const { addInquiry, currentUser } = useApp();
  const [selectedDate, setSelectedDate] = useState('2026-08-14');
  const [selectedSlot, setSelectedSlot] = useState<string>('s1');
  const [selectedBike, setSelectedBike] = useState('Yamaha YZF-R15M');
  const [serviceType, setServiceType] = useState('Periodic General Maintenance');
  const [doorstepPickup, setDoorstepPickup] = useState(true);
  const [phone, setPhone] = useState(currentUser?.phone || '+91 98765 43210');
  const [bookingDone, setBookingDone] = useState(false);

  const handleBook = (e: React.FormEvent) => {
    e.preventDefault();
    const slot = TIME_SLOTS.find(s => s.id === selectedSlot);
    
    addInquiry({
      customerName: currentUser ? currentUser.name : 'Registered Rider',
      customerPhone: phone,
      type: 'Test Drive', // using in inquiries
      itemRequested: `Service Slot: ${selectedBike} (${serviceType}) - ${selectedDate} at ${slot?.time}`,
      notes: `Doorstep Pickup: ${doorstepPickup ? 'Yes' : 'No'}. Confirmed slot.`
    });

    setBookingDone(true);
  };

  return (
    <div className={styles.container} id="slot-checker">
      <div className={styles.header}>
        <span className={styles.badge}>Live Availability Tracker</span>
        <h3 className={styles.title}>Book Real-Time Service Slot</h3>
        <p className={styles.subtitle}>
          Select your preferred master technician slot at Yamaha Blue Square Flagship Showroom
        </p>
      </div>

      {bookingDone ? (
        <div className={styles.successBox}>
          <FiCheckCircle size={48} color="#00E676" style={{ marginBottom: '1rem' }} />
          <h4 style={{ fontSize: '1.4rem', fontWeight: 800, margin: '0 0 0.5rem 0' }}>
            Service Slot Reserved Successfully!
          </h4>
          <p style={{ color: '#cbd5e0', fontSize: '0.95rem', margin: 0 }}>
            Ticket Confirmation sent to {phone}. Check your Customer Portal for live job status tracking.
          </p>
          <button
            className={styles.bookBtn}
            style={{ marginTop: '1.5rem', width: 'auto', padding: '0.75rem 2rem', margin: '1.5rem auto 0 auto' }}
            onClick={() => setBookingDone(false)}
          >
            Book Another Service
          </button>
        </div>
      ) : (
        <form onSubmit={handleBook}>
          <div className={styles.grid}>
            <div className={styles.formGroup}>
              <label className={styles.label}>Select Yamaha Model</label>
              <select
                className={styles.select}
                value={selectedBike}
                onChange={(e) => setSelectedBike(e.target.value)}
              >
                <option value="Yamaha YZF-R15M">Yamaha YZF-R15M Carbon Edition</option>
                <option value="Yamaha YZF-R15 V4">Yamaha YZF-R15 V4 Racing Blue</option>
                <option value="Yamaha MT-15 V2">Yamaha MT-15 V2 Cyber City</option>
                <option value="Yamaha Aerox 155">Yamaha Aerox 155 Maxi Scooter</option>
                <option value="Yamaha FZ-S V4">Yamaha FZ-S V4 Deluxe</option>
                <option value="Yamaha YZF-R3">Yamaha YZF-R3 Supersport</option>
              </select>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>Service Package Type</label>
              <select
                className={styles.select}
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
              >
                <option value="Periodic General Maintenance">Periodic General Maintenance & Oil Flush</option>
                <option value="Free Periodic Service">Free Service Inspection (Coupon Redeem)</option>
                <option value="Ceramic Coating & Detailing">Ceramic Coating & White-Glove Detailing</option>
                <option value="ECU Diagnostics & Tuning">ECU Diagnostics & VVA Calibration</option>
              </select>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>Service Date</label>
              <input
                type="date"
                className={styles.input}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>Contact Phone Number</label>
              <input
                type="text"
                className={styles.input}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                required
              />
            </div>
          </div>

          {/* Time Slot Selection Grid */}
          <div className={styles.slotSection}>
            <p className={styles.slotTitle}>Select Live Available Time Slot for {selectedDate}:</p>
            <div className={styles.slotsGrid}>
              {TIME_SLOTS.map((slot) => (
                <div
                  key={slot.id}
                  className={`
                    ${styles.slotCard}
                    ${slot.available ? styles.available : styles.full}
                    ${selectedSlot === slot.id ? styles.selected : ''}
                  `}
                  onClick={() => slot.available && setSelectedSlot(slot.id)}
                >
                  <div className={styles.slotTime}>{slot.time}</div>
                  <div className={styles.slotStatus}>
                    {slot.available ? (
                      <span className={styles.statusAvailable}>
                        🟢 {slot.slotsLeft} {slot.slotsLeft === 1 ? 'slot left' : 'slots open'}
                      </span>
                    ) : (
                      <span className={styles.statusFull}>🔴 Fully Booked</span>
                    )}
                  </div>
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
            <label htmlFor="doorstep" style={{ fontSize: '0.9rem', color: '#cbd5e0', cursor: 'pointer' }}>
              Request Doorstep Enclosed Pickup & Drop (+₹250 complimentary for Blue Square members)
            </label>
          </div>

          <button type="submit" className={styles.bookBtn}>
            <span>Confirm & Book Service Slot</span>
            <FiArrowRight size={18} />
          </button>
        </form>
      )}
    </div>
  );
};
