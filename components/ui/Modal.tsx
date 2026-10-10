'use client';

import React, { useState } from 'react';
import styles from './Modal.module.css';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from './Button';
import { BIKES, Bike } from '@/utils/bikeData';
import { SHOWROOM_DETAILS } from '@/utils/showroomData';
import { FiX, FiInfo, FiCheckCircle } from 'react-icons/fi';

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
  const [submitted, setSubmitted] = useState(false);

  const selectedBike = BIKES.find((b) => b.id === selectedBikeId) || BIKES[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  const handleReset = () => {
    setSubmitted(false);
    setFullName('');
    setPhone('');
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
          onClick={handleReset}
        >
          <motion.div
            className={styles.modal}
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            onClick={(e) => e.stopPropagation()}
          >
            <button className={styles.closeBtn} onClick={handleReset} aria-label="Close modal">
              <FiX size={18} />
            </button>

            {!submitted ? (
              <>
                <h3 className={styles.title}>Request a Test Ride</h3>
                <p className={styles.subtitle}>
                  Experience Yamaha motorcycles at our authorized showroom.
                </p>

                <form className={styles.form} onSubmit={handleSubmit}>
                  <div className={styles.fieldGroup}>
                    <label className={styles.label}>Select Motorcycle</label>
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
                      placeholder="Enter 10-digit mobile number"
                      pattern="[6-9][0-9]{9}"
                      title="Please enter a valid 10-digit Indian mobile number"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>

                  <div className={styles.fieldGroup}>
                    <label className={styles.label}>Test Ride Location</label>
                    <input
                      type="text"
                      className={styles.input}
                      value={`${SHOWROOM_DETAILS.name} (On-Site)`}
                      disabled
                      style={{ backgroundColor: 'var(--color-light-gray)', color: 'var(--color-gray-600)' }}
                    />
                  </div>

                  <Button variant="primary" style={{ marginTop: '0.5rem' }}>
                    Preview Test Ride Request
                  </Button>
                </form>
              </>
            ) : (
              <div className={styles.successState}>
                <div className={styles.successIcon}>
                  <FiCheckCircle size={36} />
                </div>
                <h3 className={styles.title}>Test Ride Preview</h3>
                <p className={styles.subtitle}>
                  Form validation preview completed.
                </p>

                <div className={styles.demoNotice}>
                  <strong>Front-End Demonstration</strong>
                  [Demonstration Mode: This is a front-end preview. No real request was transmitted or saved.]
                </div>

                <div className={styles.summaryCard}>
                  <div className={styles.summaryRow}>
                    <span>Motorcycle:</span>
                    <span>{selectedBike.name}</span>
                  </div>
                  <div className={styles.summaryRow}>
                    <span>Customer Name:</span>
                    <span>{fullName}</span>
                  </div>
                  <div className={styles.summaryRow}>
                    <span>Contact Number:</span>
                    <span>{phone}</span>
                  </div>
                  <div className={styles.summaryRow}>
                    <span>Location:</span>
                    <span>{SHOWROOM_DETAILS.name}</span>
                  </div>
                </div>

                <Button variant="primary" onClick={handleReset}>
                  Close Preview
                </Button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
