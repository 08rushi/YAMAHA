'use client';

import React from 'react';
import Link from 'next/link';
import styles from './ServicesSection.module.css';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { motion } from 'framer-motion';
import { FiCalendar, FiTruck, FiShield, FiCheckSquare, FiTool, FiClock, FiArrowRight } from 'react-icons/fi';

const SERVICES = [
  {
    icon: <FiCalendar size={24} />,
    title: 'Periodic Maintenance',
    description: 'Scheduled multi-point safety inspections, fluid replacement, and electronic diagnostic checks.',
    action: 'Visiting Hours'
  },
  {
    icon: <FiTruck size={24} />,
    title: 'Roadside Assistance',
    description: 'Emergency assistance guidance and roadside towing support where service networks are active.',
    action: 'Showroom Details'
  },
  {
    icon: <FiShield size={24} />,
    title: 'Insurance Renewal',
    description: 'Insurance renewal assistance with leading vehicle insurance partners and claims guidance.',
    action: 'Consult Desk'
  },
  {
    icon: <FiCheckSquare size={24} />,
    title: 'Warranty Support',
    description: 'Manufacturer warranty guidance, technical inspections, and replacement component support.',
    action: 'Warranty Info'
  },
  {
    icon: <FiTool size={24} />,
    title: 'Spare Parts Reference',
    description: 'OEM and replacement components reference, including filters, brake pads, spark plugs, and consumables.',
    action: 'Parts Counter'
  },
  {
    icon: <FiClock size={24} />,
    title: 'Express Bay Service',
    description: 'Routine oil servicing, chain lubrication, and consumable replacement guidance.',
    action: 'Showroom Bay'
  }
];

export const ServicesSection: React.FC = () => {
  return (
    <section id="services" className={styles.section}>
      <div className={styles.container}>
        <SectionHeading
          badge="Workshop Care"
          title="Yamaha Service & Maintenance Support"
          subtitle="Servicing overview, spare parts reference, and technician maintenance support."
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

              <a href="/#dealers" className={styles.actionLink}>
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
