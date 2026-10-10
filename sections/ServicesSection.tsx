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
    description: 'Scheduled multi-point safety inspections, Yamalube fluid replacement, and electronic diagnostics with factory technicians.',
    action: 'Visiting Hours'
  },
  {
    icon: <FiTruck size={24} />,
    title: 'Roadside Assistance',
    description: 'Emergency assistance guidance and roadside towing support through Yamaha authorized assistance networks.',
    action: 'Showroom Details'
  },
  {
    icon: <FiShield size={24} />,
    title: 'Insurance Renewal',
    description: 'Insurance renewal assistance with leading vehicle insurance partners and authorized claims support.',
    action: 'Consult Desk'
  },
  {
    icon: <FiCheckSquare size={24} />,
    title: 'Warranty Support',
    description: 'Authorized manufacturer warranty claim processing, technical inspections, and genuine component replacements.',
    action: 'Warranty Info'
  },
  {
    icon: <FiTool size={24} />,
    title: 'Genuine Spare Parts',
    description: '100% Genuine Yamaha OEM components, replacement filters, brake pads, spark plugs, and official consumables.',
    action: 'Parts Counter'
  },
  {
    icon: <FiClock size={24} />,
    title: 'Express Bay Service',
    description: 'Priority bay scheduling for routine oil service, chain lubrication, and quick consumable replacements.',
    action: 'Showroom Bay'
  }
];

export const ServicesSection: React.FC = () => {
  return (
    <section id="services" className={styles.section}>
      <div className={styles.container}>
        <SectionHeading
          badge="Workshop Care"
          title="Authorized Yamaha Service & Maintenance"
          subtitle="Comprehensive servicing, genuine Yamaha spare parts, and factory-trained service technicians."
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
