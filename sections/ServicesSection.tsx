'use client';

import React from 'react';
import styles from './ServicesSection.module.css';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { motion } from 'framer-motion';
import { FiCalendar, FiTruck, FiShield, FiCheckSquare, FiTool, FiNavigation, FiArrowRight } from 'react-icons/fi';

const SERVICES = [
  {
    icon: <FiCalendar size={24} />,
    title: 'Book Service',
    description: 'Schedule contactless periodic maintenance, fluid flushes, and ECU diagnostics with certified master technicians.',
    action: 'Schedule Slot'
  },
  {
    icon: <FiTruck size={24} />,
    title: 'Roadside Assistance',
    description: '24/7 emergency flatbed towing, battery jumpstarts, fuel delivery, and roadside repair across all highway corridors.',
    action: 'Request RSA 24/7'
  },
  {
    icon: <FiShield size={24} />,
    title: 'Insurance Renewal',
    description: 'Zero-depreciation bumper-to-bumper insurance renewals with instant cashless claim settlement at all Blue Square centers.',
    action: 'Renew Plan'
  },
  {
    icon: <FiCheckSquare size={24} />,
    title: 'Extended Warranty',
    description: 'Up to 5 years / 75,000 km comprehensive engine and electrical coverage with nationwide warranty portability.',
    action: 'Explore Warranty'
  },
  {
    icon: <FiTool size={24} />,
    title: 'Genuine Spare Parts',
    description: '100% Factory OEM Yamaha & GYTR performance components, forged pistons, high-flow air filters, and track fluids.',
    action: 'Order Parts'
  },
  {
    icon: <FiNavigation size={24} />,
    title: 'Doorstep Pickup & Drop',
    description: 'Complimentary enclosed trailer pickup and white-glove doorstep delivery for routine services and detailing.',
    action: 'Book Pickup'
  }
];

export const ServicesSection: React.FC = () => {
  return (
    <section id="services" className={styles.section}>
      <div className={styles.container}>
        <SectionHeading
          badge="White-Glove Care"
          title="Yamaha Premium Ownership Services"
          subtitle="World-class aftersales, telemetry diagnostics, and round-the-clock roadside protection."
        />

        <div className={styles.grid}>
          {SERVICES.map((srv, index) => (
            <motion.div
              key={srv.title}
              className={styles.serviceCard}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
            >
              <div>
                <div className={styles.iconBox}>{srv.icon}</div>
                <h3 className={styles.title}>{srv.title}</h3>
                <p className={styles.desc}>{srv.description}</p>
              </div>

              <a href="#contact" className={styles.actionLink}>
                <span>{srv.action}</span>
                <FiArrowRight size={16} />
              </a>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
