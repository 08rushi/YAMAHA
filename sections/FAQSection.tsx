'use client';

import React, { useState } from 'react';
import styles from './FAQSection.module.css';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { motion, AnimatePresence } from 'framer-motion';
import { FiChevronDown } from 'react-icons/fi';
import clsx from 'clsx';

const FAQS = [
  {
    question: 'How do I schedule a doorstep test ride for the YZF-R1M or MT-09 SP?',
    answer: 'Simply click "Book Test Ride" anywhere on the portal. Select your preferred date, nearest Yamaha Blue Square Flagship, or request white-glove doorstep delivery right to your home or track venue.'
  },
  {
    question: 'What is the Yamaha Blue Square Flagship experience?',
    answer: 'Blue Square is Yamaha’s flagship premium showroom network featuring 3D motorcycle customizers, MotoGP track simulators, official GYTR racing gear, and exclusive VIP lounge concierges.'
  },
  {
    question: 'What are the loan interest rates available through Yamaha Financial Services?',
    answer: 'Yamaha Financial Services provides competitive interest rates starting from 6.5% p.a. with up to 100% on-road funding, zero foreclosure charges, and 10-minute digital approval.'
  },
  {
    question: 'Are Yamaha E-01 and E-Vino electric vehicles eligible for FAME subsidies?',
    answer: 'Yes, all Yamaha electric concept and production vehicles comply with state EV policies and federal subsidies, offering additional cashback benefits and home fast-charger installation.'
  },
  {
    question: 'What is included in the Yamaha 5-Year Factory Warranty?',
    answer: 'Our comprehensive warranty covers major engine assemblies, fuel injection systems, digital telemetry displays, and electrical components with 24/7 nationwide roadside assistance included.'
  }
];

export const FAQSection: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className={styles.section}>
      <div className={styles.container}>
        <SectionHeading
          badge="Clarifications & Insights"
          title="Frequently Asked Questions"
          subtitle="Everything you need to know about test rides, financing, and ownership."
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
                >
                  <span>{faq.question}</span>
                  <motion.div
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    transition={{ duration: 0.3 }}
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
