'use client';

import React from 'react';
import styles from './PageHeroHeader.module.css';

interface PageHeroHeaderProps {
  badgeText: string;
  title: string;
  subtitle: string;
  badgeColor?: string;
}

export const PageHeroHeader: React.FC<PageHeroHeaderProps> = ({
  badgeText,
  title,
  subtitle
}) => {
  return (
    <section className={styles.headerSection}>
      <div className={styles.innerContainer}>
        <span className={styles.badge}>
          {badgeText}
        </span>
        <h1 className={styles.title}>
          {title}
        </h1>
        <p className={styles.subtitle}>
          {subtitle}
        </p>
      </div>
    </section>
  );
};
