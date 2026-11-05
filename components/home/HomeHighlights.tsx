import React from 'react';
import Link from 'next/link';
import { FiArrowRight, FiBarChart2, FiCalendar, FiShoppingBag, FiTool } from 'react-icons/fi';
import styles from './HomeHighlights.module.css';

const ITEMS = [
  { icon: <FiBarChart2 size={22} aria-hidden="true" />, title: 'Compare models', text: 'Put two or three Yamaha models side by side on specifications.', href: '/compare', cta: 'Open comparison' },
  { icon: <FiTool size={22} aria-hidden="true" />, title: 'Workshop service', text: 'Periodic maintenance packages and a service slot checker.', href: '/services', cta: 'View services' },
  { icon: <FiShoppingBag size={22} aria-hidden="true" />, title: 'Accessories & gear', text: 'Riding gear and accessories to browse before you visit.', href: '/accessories', cta: 'Browse accessories' },
  { icon: <FiCalendar size={22} aria-hidden="true" />, title: 'EMI planning', text: 'Estimate monthly instalments with the finance calculator.', href: '/#finance', cta: 'Calculate EMI' },
];

export const HomeHighlights: React.FC = () => (
  <section className={styles.section} aria-labelledby="highlights-title">
    <div className={styles.inner}>
      <h2 id="highlights-title" className={styles.title}>Everything for your Yamaha</h2>
      <ul className={styles.grid}>
        {ITEMS.map((i) => (
          <li key={i.title}>
            <Link href={i.href} className={styles.tile}>
              <span className={styles.icon}>{i.icon}</span>
              <h3>{i.title}</h3>
              <p>{i.text}</p>
              <span className={styles.cta}>{i.cta} <FiArrowRight aria-hidden="true" /></span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  </section>
);
