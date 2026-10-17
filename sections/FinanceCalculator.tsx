'use client';

import React, { useState, useEffect } from 'react';
import styles from './FinanceCalculator.module.css';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Button } from '@/components/ui/Button';
import { BIKES } from '@/utils/bikeData';
import { FiSend, FiFileText, FiShield, FiHelpCircle, FiCheckCircle } from 'react-icons/fi';

interface FinanceCalculatorProps {
  initialBikeId?: string;
}

export const FinanceCalculator: React.FC<FinanceCalculatorProps> = ({ initialBikeId }) => {
  const [selectedBikeId, setSelectedBikeId] = useState(initialBikeId || BIKES[0].id);

  useEffect(() => {
    if (initialBikeId) {
      setSelectedBikeId(initialBikeId);
    }
  }, [initialBikeId]);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [employmentType, setEmploymentType] = useState('Salaried');
  const [tenure, setTenure] = useState('36 Months');
  const [downPayment, setDownPayment] = useState('20% - 30% Down Payment');
  const [notes, setNotes] = useState('');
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
    setNotes('');
  };

  return (
    <section id="finance" className={styles.section}>
      <div className={styles.bgGlow} />

      <div className={styles.container}>
        <SectionHeading
          badge="Finance Assistance"
          title="Two-Wheeler Financing Enquiry"
          subtitle="Submit your financing requirements to receive indicative loan options and documentation guidance from showroom finance advisors."
          light
          align="center"
        />

        <div className={styles.card}>
          {/* Form Column */}
          <div className={styles.formCol}>
            {!submitted ? (
              <>
                <div className={styles.demoBox} role="note">
                  <strong>Front-End Demonstration Mode</strong>
                  This financing preview does not transmit or store your personal details, submit a loan application, or confirm eligibility, interest rates, or loan approval.
                </div>
                <h3 className={styles.formTitle}>Financing Consultation Request</h3>
                <p className={styles.formSubtitle}>
                  Fill in your vehicle model and contact details. Our showroom finance representative will guide you through documentation and available retail lender options.
                </p>

                <form className={styles.enquiryForm} onSubmit={handleSubmit}>
                  <div className={styles.fieldGroup}>
                    <label className={styles.label}>Select Motorcycle</label>
                    <select
                      className={styles.select}
                      value={selectedBikeId}
                      onChange={(e) => setSelectedBikeId(e.target.value)}
                    >
                      {BIKES.map((bike) => (
                        <option key={bike.id} value={bike.id}>
                          {bike.name} ({bike.formattedPrice})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className={styles.formRow}>
                    <div className={styles.fieldGroup}>
                      <label className={styles.label}>Full Name</label>
                      <input
                        type="text"
                        required
                        className={styles.input}
                        placeholder="e.g. Rahul Sharma"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                      />
                    </div>

                    <div className={styles.fieldGroup}>
                      <label className={styles.label}>Mobile Number</label>
                      <input
                        type="tel"
                        required
                        className={styles.input}
                        placeholder="10-digit mobile number"
                        pattern="[6-9][0-9]{9}"
                        title="Please enter a valid 10-digit Indian mobile number"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className={styles.formRow}>
                    <div className={styles.fieldGroup}>
                      <label className={styles.label}>Employment Profile</label>
                      <select
                        className={styles.select}
                        value={employmentType}
                        onChange={(e) => setEmploymentType(e.target.value)}
                      >
                        <option value="Salaried">Salaried Professional</option>
                        <option value="Self-Employed">Self-Employed / Business</option>
                        <option value="Professional">Doctor / Consultant / CA</option>
                        <option value="Student">Student / Other</option>
                      </select>
                    </div>

                    <div className={styles.fieldGroup}>
                      <label className={styles.label}>Preferred Loan Tenure</label>
                      <select
                        className={styles.select}
                        value={tenure}
                        onChange={(e) => setTenure(e.target.value)}
                      >
                        <option value="12 Months">12 Months (1 Year)</option>
                        <option value="24 Months">24 Months (2 Years)</option>
                        <option value="36 Months">36 Months (3 Years)</option>
                        <option value="48 Months">48 Months (4 Years)</option>
                        <option value="60 Months">60 Months (5 Years)</option>
                      </select>
                    </div>
                  </div>

                  <div className={styles.fieldGroup}>
                    <label className={styles.label}>Down Payment Preference</label>
                    <select
                      className={styles.select}
                      value={downPayment}
                      onChange={(e) => setDownPayment(e.target.value)}
                    >
                      <option value="Minimum (15% - 20%)">Minimum Down Payment (15% - 20%)</option>
                      <option value="Moderate (25% - 35%)">Moderate Down Payment (25% - 35%)</option>
                      <option value="High (40% - 50%)">High Down Payment (40% - 50%)</option>
                      <option value="Discuss at Showroom">Discuss Options at Showroom</option>
                    </select>
                  </div>

                  <div className={styles.fieldGroup}>
                    <label className={styles.label}>Additional Requirements / Questions (Optional)</label>
                    <textarea
                      className={styles.textarea}
                      placeholder="e.g. Inquiring about vehicle exchange, bank tie-ups, or festival finance schemes."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </div>

                  <Button variant="primary" icon={<FiSend size={16} />} className={styles.submitBtn}>
                    Preview Financing Enquiry
                  </Button>
                </form>
              </>
            ) : (
              <div>
                <div className={styles.submittedHeader}>
                  <FiCheckCircle size={40} className={styles.checkIcon} />
                  <h3 className={styles.formTitle}>Enquiry Form Preview</h3>
                  <p className={styles.formSubtitle}>Form validation preview completed.</p>
                </div>

                <div className={styles.demoBox}>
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
                    <span>Employment:</span>
                    <span>{employmentType}</span>
                  </div>
                  <div className={styles.summaryRow}>
                    <span>Preferred Tenure:</span>
                    <span>{tenure}</span>
                  </div>
                  <div className={styles.summaryRow}>
                    <span>Down Payment:</span>
                    <span>{downPayment}</span>
                  </div>
                </div>

                <Button variant="primary" onClick={handleReset} className={styles.resetBtn}>
                  Submit Another Enquiry / Reset
                </Button>
              </div>
            )}
          </div>

          {/* Information Column */}
          <div className={styles.sideCol}>
            <div className={styles.infoCard}>
              <h4 className={styles.infoTitle}>Financing Information</h4>

              <div className={styles.infoList}>
                <div className={styles.infoItem}>
                  <FiFileText size={18} className={styles.infoIcon} />
                  <div>
                    <strong>Required Documentation</strong>
                    Identity proof (Aadhaar / PAN), address proof, and recent bank statements or salary slips for salaried applicants.
                  </div>
                </div>

                <div className={styles.infoItem}>
                  <FiShield size={18} className={styles.infoIcon} />
                  <div>
                    <strong>Retail Finance Partners</strong>
                    Showroom finance desk works with leading retail two-wheeler financing institutions and retail banks.
                  </div>
                </div>

                <div className={styles.infoItem}>
                  <FiHelpCircle size={18} className={styles.infoIcon} />
                  <div>
                    <strong>Showroom Consultation</strong>
                    Detailed EMI schedules, down payment structures, and scheme terms are discussed on-site with finance representatives.
                  </div>
                </div>
              </div>
            </div>

            <div className={styles.disclaimerNotice}>
              <strong>Notice:</strong> Indicative terms, interest rates, and loan approvals are determined solely by lending institutions in accordance with applicant credit eligibility and regulatory guidelines.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
