'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import styles from './Modal.module.css';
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

  const dialogRef = useRef<HTMLDialogElement>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const fieldId = useId();
  const titleId = fieldId + '-title';

  useEffect(() => {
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

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!isOpen || !dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [isOpen]);

  useEffect(() => {
    if (submitted) resultHeading.current?.focus();
  }, [submitted]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.modal}
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); handleReset(); }}
      onClick={(event) => { if (event.target === event.currentTarget) handleReset(); }}
    >
      <div className={styles.content}>
        <button
          type="button"
          className={styles.closeBtn}
          onClick={handleReset}
          aria-label="Close modal"
          autoFocus
        >
          <FiX size={16} aria-hidden="true" />
        </button>
        {!submitted ? (
          <>
            <h2 id={titleId} className={styles.title}>Request a Test Ride</h2>
            <p className={styles.subtitle}>
              Experience Yamaha motorcycles at our showroom facility.
            </p>

            <div className={styles.demoNotice}>
              <strong>Front-End Demonstration Mode</strong>
              Showroom preview mode. Submissions display an on-screen confirmation only; no data is transmitted or stored.
            </div>

            <form className={styles.form} onSubmit={handleSubmit}>
              <div className={styles.fieldGroup}>
                <label className={styles.label} htmlFor={fieldId + '-model'}>Select Motorcycle</label>
                <select
                  id={fieldId + '-model'}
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
                <label className={styles.label} htmlFor={fieldId + '-name'}>Full Name</label>
                <input
                  id={fieldId + '-name'}
                  type="text"
                  className={styles.input}
                  placeholder="e.g. Rahul Sharma"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.label} htmlFor={fieldId + '-phone'}>Mobile Number</label>
                <input
                  id={fieldId + '-phone'}
                  type="tel"
                  inputMode="tel"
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
                <label className={styles.label} htmlFor={fieldId + '-location'}>Test Ride Location</label>
                <input
                  id={fieldId + '-location'}
                  type="text"
                  className={`${styles.input} ${styles.disabledInput}`}
                  value={`${SHOWROOM_DETAILS.name} (On-Site)`}
                  disabled
                />
              </div>

              <Button type="submit" variant="primary" className={styles.submitBtn}>
                Preview Test Ride Request
              </Button>
            </form>
          </>
        ) : (
          <div className={styles.successState}>
            <div className={styles.successIcon}>
              <FiCheckCircle size={32} />
            </div>
            <h2 id={titleId} ref={resultHeading} tabIndex={-1} className={styles.title}>Test Ride Preview</h2>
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

            <Button type="button" variant="primary" onClick={handleReset} className={styles.submitBtn}>
              Close Preview
            </Button>
          </div>
        )}
      </div>
    </dialog>
  );
};
