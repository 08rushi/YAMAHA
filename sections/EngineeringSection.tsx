'use client';

import React from 'react';
import styles from './EngineeringSection.module.css';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { motion } from 'framer-motion';
import { FiActivity, FiShield, FiCrosshair, FiLayers, FiCheck } from 'react-icons/fi';

const ENGINEERING_PILLARS = [
  {
    icon: <FiActivity size={26} />,
    title: 'Variable Valve Actuation (VVA)',
    category: 'Powertrain Engineering',
    tag: '>7,400 RPM Cam Switch',
    description:
      'Seamless dual-intake camshaft profiles. Automatically transitions to high-lift cam lobe above 7,400 RPM, delivering linear low-to-mid torque with explosive top-end track acceleration.',
    specs: ['Dual-intake cam profiles', 'Eliminates torque flat-spots', 'High-rpm breathing efficiency']
  },
  {
    icon: <FiShield size={26} />,
    title: 'Assist & Slipper Clutch',
    category: 'Drivetrain Precision',
    tag: 'Deceleration Stability',
    description:
      'Engineered to mitigate rear-wheel hop and instability during aggressive downshifts under hard deceleration, while noticeably lightening clutch lever resistance in urban traffic.',
    specs: ['Prevents rear-tire hop', 'Lighter lever pull engagement', 'Smooth corner-entry deceleration']
  },
  {
    icon: <FiCrosshair size={26} />,
    title: 'Traction Control System (TCS)',
    category: 'Active Rider Assist',
    tag: 'Wheel Slip Regulation',
    description:
      'Dedicated wheel-speed sensors continuously monitor rotational variance. Instantly adjusts ignition timing and fuel delivery to maintain lateral grip on slippery and unpredictable road surfaces.',
    specs: ['Real-time sensor monitoring', 'Instantaneous ECU mitigation', 'Enhanced low-traction confidence']
  },
  {
    icon: <FiLayers size={26} />,
    title: 'Deltabox Frame & USD Forks',
    category: 'Chassis & Dynamics',
    tag: 'High-Rigidity Architecture',
    description:
      'Signature box-section chassis architecture engineered from Yamaha MotoGP racing pedigree, paired with 37mm inverted front telescopic forks for unyielding line precision and rider feedback.',
    specs: ['High torsional rigidity', '37mm inverted front forks', 'Optimal mass centralization']
  }
];

export const EngineeringSection: React.FC = () => {
  return (
    <section className={styles.section}>
      <div className={styles.container}>
        <SectionHeading
          badge="Yamaha MotoGP Heritage"
          title="Engineering Precision & Circuit DNA"
          subtitle="Advanced powertrain, chassis geometry, and rider-assist technologies developed on the Grand Prix circuit and adapted for daily road performance."
          light={false}
        />

        <div className={styles.grid}>
          {ENGINEERING_PILLARS.map((pillar, idx) => (
            <motion.div
              key={pillar.title}
              className={styles.pillarCard}
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: idx * 0.1, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className={styles.cardHeader}>
                <div className={styles.iconWrapper}>{pillar.icon}</div>
                <div className={styles.tagBadge}>{pillar.tag}</div>
              </div>

              <span className={styles.categoryLabel}>{pillar.category}</span>
              <h3 className={styles.pillarTitle}>{pillar.title}</h3>
              <p className={styles.description}>{pillar.description}</p>

              <ul className={styles.specList}>
                {pillar.specs.map((spec) => (
                  <li key={spec} className={styles.specItem}>
                    <FiCheck className={styles.checkIcon} size={15} />
                    <span>{spec}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
