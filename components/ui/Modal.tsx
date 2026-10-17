'use client';

import React, { useState } from 'react';
import styles from './Modal.module.css';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from './Button';
import { BIKES, Bike } from '@/utils/bikeData';
import { SHOWROOM_DETAILS } from '@/utils/showroomData';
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
  const [submitted, setSubmitted] = useState(false);

  const modalRef = React.useRef<HTMLDivElement>(null);
  const previousFocusRef = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    if (initialBike) {
      setSelectedBikeId(initialBike.id);
    }
  }, [initialBike, isOpen]);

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

  // Keyboard accessibility: Escape to close and Tab focus trapping
  React.useEffect(() => {
    if (isOpen) {
      previousFocusRef.current = document.activeElement as HTMLElement;
      const timer = setTimeout(() => {
        const focusableElements = modalRef.current?.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusableElements && focusableElements.length > 0) {
          focusableElements[0].focus();
        }
      }, 50);
      return () => clearTimeout(timer);
    } else if (previousFocusRef.current) {
      previousFocusRef.current.focus();
    }
  }, [isOpen]);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'Escape') {
        handleReset();
        return;
      }
      if (e.key === 'Tab') {
        if (!modalRef.current) return;
        const focusableElements = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (!focusableElements || focusableElements.length === 0) return;
        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === firstElement) {
            e.preventDefault();
            lastElement.focus();
          }
        } else {
          if (document.activeElement === lastElement) {
            e.preventDefault();
            firstElement.focus();
          }
        }
      }
    };

    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className={styles.overlay}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleReset}
          role="presentation"
        >
          <motion.div
            ref={modalRef}
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            aria-label="Request a Test Ride"
            initial={{ scale: 0.94, opacity: 0, y: 15 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.94, opacity: 0, y: 15 }}
            onClick={(e) => e.stopPropagation()}
          >
            <button className={styles.closeBtn} onClick={handleReset} aria-label="Close modal">
              <FiX size={16} />
            </button>

            {!submitted ? (
              <>
                <h3 id="modal-title" className={styles.title}>Request a Test Ride</h3>
                <p className={styles.subtitle}>
                  Experience Yamaha motorcycles at our showroom facility.
                </p>

                <div className={styles.demoNotice}>
                  <strong>Front-End Demonstration Mode</strong>
                  Showroom preview mode. Submissions display an on-screen confirmation only; no data is transmitted or stored.
                </div>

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
                      placeholder="10-digit mobile number"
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
                      className={`${styles.input} ${styles.disabledInput}`}
                      value={`${SHOWROOM_DETAILS.name} (On-Site)`}
                      disabled
                    />
                  </div>

                  <Button variant="primary" className={styles.submitBtn}>
                    Preview Test Ride Request
                  </Button>
                </form>
              </>
            ) : (
              <div className={styles.successState}>
                <div className={styles.successIcon}>
                  <FiCheckCircle size={32} />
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

                <Button variant="primary" onClick={handleReset} className={styles.submitBtn}>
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
