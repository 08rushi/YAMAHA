'use client';

import React, { useId, useState } from 'react';
import styles from './FAQSection.module.css';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { FiChevronDown } from 'react-icons/fi';
import clsx from 'clsx';
import { CatalogueAssistant } from './CatalogueAssistant';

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
  const accordionId = useId();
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
            const panelId = accordionId + '-' + index;
            return (
              <div
                key={faq.question}
                className={clsx(styles.item, isOpen && styles.activeItem)}
              >
                <h3>
                  <button
                    type="button"
                    className={styles.header}
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                  >
                    <span>{faq.question}</span>
                    <FiChevronDown size={20} className={styles.chevronIcon} aria-hidden="true" />
                  </button>
                </h3>
                <div id={panelId} className={styles.content} hidden={!isOpen}>
                  <p>{faq.answer}</p>
                </div>
              </div>
            );
          })}
        </div>
        <CatalogueAssistant />
      </div>
    </section>
  );
};
