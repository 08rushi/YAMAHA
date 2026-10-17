'use client';

import React from 'react';
import styles from './SectionHeading.module.css';
import { motion } from 'framer-motion';
import clsx from 'clsx';

interface SectionHeadingProps {
  badge?: string;
  title: string;
  subtitle?: string;
  light?: boolean;
  align?: 'center' | 'left' | 'split';
  action?: React.ReactNode;
  className?: string;
}

export const SectionHeading: React.FC<SectionHeadingProps> = ({
  badge,
  title,
  subtitle,
  light = false,
  align = 'center',
  action,
  className,
}) => {
  return (
    <motion.div
      className={clsx(
        styles.wrapper,
        align === 'left' && styles.alignLeft,
        align === 'split' && styles.alignSplit,
        className
      )}
      initial={{ opacity: 0, y: 25 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-50px' }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className={styles.textGroup}>
        {badge && (
          <span className={clsx(styles.badge, light && styles.badgeLight)}>
            {badge}
          </span>
        )}
        <h2 className={clsx(styles.title, light && styles.titleLight)}>
          {title}
        </h2>
        {subtitle && (
          <p className={clsx(styles.subtitle, light && styles.subtitleLight)}>
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className={styles.actionGroup}>{action}</div>}
    </motion.div>
  );
};
