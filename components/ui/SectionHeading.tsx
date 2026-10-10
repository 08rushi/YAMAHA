'use client';

import React from 'react';
import styles from './SectionHeading.module.css';
import { motion } from 'framer-motion';

interface SectionHeadingProps {
  badge?: string;
  title: string;
  subtitle?: string;
  light?: boolean;
}

export const SectionHeading: React.FC<SectionHeadingProps> = ({
  badge,
  title,
  subtitle,
  light = false,
}) => {
  return (
    <motion.div
      className={styles.wrapper}
      initial={{ opacity: 0, y: 25 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-50px' }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
    >
      {badge && <span className={styles.badge}>{badge}</span>}
      <h2
        className={styles.title}
        style={{ color: light ? 'var(--color-white)' : 'var(--color-black)' }}
      >
        {title}
      </h2>
      {subtitle && (
        <p
          className={styles.subtitle}
          style={{ color: light ? 'rgba(255, 255, 255, 0.7)' : 'var(--color-gray-500)' }}
        >
          {subtitle}
        </p>
      )}
    </motion.div>
  );
};
