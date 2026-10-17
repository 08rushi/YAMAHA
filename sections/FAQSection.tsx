'use client';

import React, { useState } from 'react';
import styles from './FAQSection.module.css';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { motion, AnimatePresence } from 'framer-motion';
import { FiChevronDown } from 'react-icons/fi';
import clsx from 'clsx';

const FAQS = [
  {
    question: 'How do I schedule a test ride at the showroom?',
    answer: 'Test ride requests can be initiated through our website preview form or directly at the showroom desk. Please ensure you bring a valid two-wheeler driving licence and a helmet for on-road test rides.'
  },
  {
    question: 'What documents are required for motorcycle purchase and registration?',
    answer: 'You will need a government-issued photo identity proof (Aadhaar Card or PAN Card), address proof, and passport-size photographs. If applying for two-wheeler financing, recent bank statements or income proof may also be requested by lenders.'
  },
  {
    question: 'Are financing and loan options available on-site?',
    answer: 'Yes, our showroom assists customers with on-site financing consultations through partnerships with leading two-wheeler finance institutions and retail banks. Our finance desk can provide indicative EMI calculations and documentation guidance.'
  },
  {
    question: 'What services are offered at the showroom workshop?',
    answer: 'Our service workshop handles periodic scheduled maintenance, motorcycle oil and fluid changes, warranty inquiry guidance, and technical diagnostics performed by trained service staff. Showroom credentials and facility authorization are pending final confirmation.'
  },
  {
    question: 'Can I purchase motorcycle accessories and spare parts?',
    answer: 'Our parts desk assists with replacement consumables, compatible spares, and riding gear. Physical parts availability, OEM component lines, and verified pricing are confirmed directly at the dealership counter.'
  }
];

export const FAQSection: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className={styles.section}>
      <div className={styles.bgGlow} />

      <div className={styles.container}>
        <SectionHeading
          badge="Customer Help & Insights"
          title="Frequently Asked Questions"
          subtitle="Everything you need to know about test rides, financing, vehicle delivery, and maintenance."
          light
          align="center"
        />

        <div className={styles.accordionList}>
          {FAQS.map((faq, index) => {
            const isOpen = openIndex === index;
            return (
              <div
                key={faq.question}
                className={clsx(styles.item, isOpen && styles.activeItem)}
              >
                <div
                  className={styles.header}
                  onClick={() => setOpenIndex(isOpen ? null : index)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      setOpenIndex(isOpen ? null : index);
                    }
                  }}
                  aria-expanded={isOpen}
                >
                  <span>{faq.question}</span>
                  <motion.div
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    transition={{ duration: 0.3 }}
                    className={styles.chevronIcon}
                  >
                    <FiChevronDown size={20} />
                  </motion.div>
                </div>

                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      className={styles.content}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <p>{faq.answer}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
