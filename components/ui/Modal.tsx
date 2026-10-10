'use client';

import React, { useState } from 'react';
import styles from './Modal.module.css';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from './Button';
import { BIKES, Bike } from '@/utils/bikeData';
import { FiX, FiCheckCircle } from 'react-icons/fi';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialBike?: Bike | null;
}

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, initialBike }) => {
  const [selectedBikeId, setSelectedBikeId] = useState<string>(
    initialBike ? initialBike.id : BIKES[0].id
  );
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Mumbai');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  const handleReset = () => {
    setSubmitted(false);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className={styles.overlay}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className={styles.modal}
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            onClick={(e) => e.stopPropagation()}
          >
            <button className={styles.closeBtn} onClick={onClose}>
              <FiX size={18} />
            </button>

            {!submitted ? (
              <>
                <h3 className={styles.title}>Book VIP Test Ride</h3>
                <p className={styles.subtitle}>
                  Experience white-glove doorstep delivery or flagship showroom track testing.
                </p>

                <form className={styles.form} onSubmit={handleSubmit}>
                  <div className={styles.fieldGroup}>
                    <label className={styles.label}>Select Machine Model</label>
                    <select
                      className={styles.select}
                      value={selectedBikeId}
                      onChange={(e) => setSelectedBikeId(e.target.value)}
                    >
                      {BIKES.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} ({b.formattedPrice})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className={styles.fieldGroup}>
                    <label className={styles.label}>Full Name</label>
                    <input
                      type="text"
                      className={styles.input}
                      placeholder="e.g. Rahul Sharma"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                    />
                  </div>

                  <div className={styles.fieldGroup}>
                    <label className={styles.label}>Mobile Number</label>
                    <input
                      type="tel"
                      className={styles.input}
                      placeholder="+91 98765 43210"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>

                  <div className={styles.fieldGroup}>
                    <label className={styles.label}>City Location</label>
                    <select
                      className={styles.select}
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                    >
                      <option value="Mumbai">Mumbai</option>
                      <option value="Delhi">Delhi NCR</option>
                      <option value="Bengaluru">Bengaluru</option>
                      <option value="Pune">Pune</option>
                      <option value="Chennai">Chennai</option>
                      <option value="Hyderabad">Hyderabad</option>
                    </select>
                  </div>

                  <Button variant="primary" style={{ marginTop: '1rem' }}>
                    Confirm VIP Reservation
                  </Button>
                </form>
              </>
            ) : (
              <div className={styles.successState}>
                <div className={styles.successIcon}>
                  <FiCheckCircle size={36} />
                </div>
                <h3 className={styles.title}>Reservation Confirmed!</h3>
                <p className={styles.subtitle}>
                  Thank you {fullName}. Your Yamaha Concierge from {city} Blue Square will call you at {phone} within 15 minutes to confirm date and track slot.
                </p>
                <Button variant="primary" onClick={handleReset}>
                  Done
                </Button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
