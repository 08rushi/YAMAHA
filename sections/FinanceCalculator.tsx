'use client';

import React, { useState } from 'react';
import styles from './FinanceCalculator.module.css';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { calculateEMI } from '@/utils/emiCalculator';
import { Button } from '@/components/ui/Button';
import { motion } from 'framer-motion';
import { FiDollarSign, FiCheckCircle } from 'react-icons/fi';

export const FinanceCalculator: React.FC = () => {
  const [loanAmount, setLoanAmount] = useState(250000);
  const [interestRate, setInterestRate] = useState(8.5);
  const [tenureMonths, setTenureMonths] = useState(36);

  const emiData = calculateEMI(loanAmount, interestRate, tenureMonths);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  return (
    <section id="finance" className={styles.section}>
      <div className={styles.container}>
        <SectionHeading
          badge="Yamaha Financial Services"
          title="Instant EMI Calculator & Loan Concierge"
          subtitle="Customize your down payment, interest rates, and loan tenure with instant approval eligibility."
        />

        <motion.div
          className={styles.calcCard}
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          {/* Sliders Column */}
          <div className={styles.slidersCol}>
            {/* Loan Amount Slider */}
            <div className={styles.inputGroup}>
              <div className={styles.labelRow}>
                <span className={styles.inputLabel}>Loan Amount</span>
                <span className={styles.inputValue}>{formatCurrency(loanAmount)}</span>
              </div>
              <input
                type="range"
                min={50000}
                max={2500000}
                step={25000}
                value={loanAmount}
                onChange={(e) => setLoanAmount(Number(e.target.value))}
                className={styles.slider}
              />
            </div>

            {/* Interest Rate Slider */}
            <div className={styles.inputGroup}>
              <div className={styles.labelRow}>
                <span className={styles.inputLabel}>Annual Interest Rate</span>
                <span className={styles.inputValue}>{interestRate}% p.a.</span>
              </div>
              <input
                type="range"
                min={5.5}
                max={15.0}
                step={0.25}
                value={interestRate}
                onChange={(e) => setInterestRate(Number(e.target.value))}
                className={styles.slider}
              />
            </div>

            {/* Tenure Slider */}
            <div className={styles.inputGroup}>
              <div className={styles.labelRow}>
                <span className={styles.inputLabel}>Tenure Period</span>
                <span className={styles.inputValue}>{tenureMonths} Months ({Math.round(tenureMonths / 12 * 10) / 10} Yrs)</span>
              </div>
              <input
                type="range"
                min={12}
                max={60}
                step={6}
                value={tenureMonths}
                onChange={(e) => setTenureMonths(Number(e.target.value))}
                className={styles.slider}
              />
            </div>
          </div>

          {/* EMI Summary Column */}
          <div className={styles.summaryCol}>
            <div>
              <span className={styles.emiHeader}>Estimated Monthly Payment</span>
              <div className={styles.emiValue}>{emiData.formattedMonthlyEMI}</div>

              <div className={styles.breakdownList}>
                <div className={styles.breakdownRow}>
                  <span className={styles.breakdownLabel}>Principal Amount:</span>
                  <span className={styles.breakdownVal}>{formatCurrency(loanAmount)}</span>
                </div>
                <div className={styles.breakdownRow}>
                  <span className={styles.breakdownLabel}>Total Interest Payable:</span>
                  <span className={styles.breakdownVal}>{emiData.formattedTotalInterest}</span>
                </div>
                <div className={styles.breakdownRow}>
                  <span className={styles.breakdownLabel}>Total Payable Amount:</span>
                  <span className={styles.breakdownVal}>{emiData.formattedTotalPayment}</span>
                </div>
              </div>
            </div>

            <Button variant="primary" icon={<FiCheckCircle size={18} />}>
              Apply Instant Pre-Approval
            </Button>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
