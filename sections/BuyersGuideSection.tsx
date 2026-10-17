'use client';

import React from 'react';
import Link from 'next/link';
import styles from './BuyersGuideSection.module.css';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { FiShield, FiTool, FiPhoneCall, FiPackage, FiCheck, FiArrowRight } from 'react-icons/fi';

const OWNERSHIP_ADVANTAGES = [
  {
    id: 'amc',
    icon: <FiTool size={22} />,
    tag: 'Factory Program',
    title: 'Yamaha AMC Care',
    desc: 'Annual Maintenance Contracts covering scheduled lube changes, periodic health diagnostics, and priority service line allocation.',
    features: [
      'Complimentary labor discount',
      'Free periodic wash & polish',
      'Genuine Yamalube engine oil'
    ],
    ctaText: 'View AMC Packages',
    ctaHref: '/services#amc-packages'
  },
  {
    id: 'warranty',
    icon: <FiShield size={22} />,
    tag: 'Extended Protection',
    title: 'Yamaha Protection Plus',
    desc: 'Up to 5 years / 70,000 km manufacturer-backed extended warranty coverage protecting against unexpected mechanical repairs.',
    features: [
      'Zero-depreciation component support',
      'Valid at any Yamaha India dealership',
      'Transferrable upon resale'
    ],
    ctaText: 'Warranty Policy',
    ctaHref: '/services#warranty'
  },
  {
    id: 'rsa',
    icon: <FiPhoneCall size={22} />,
    tag: '24x7 Assistance',
    title: 'Roadside Assistance',
    desc: 'Nationwide emergency breakdown coverage, minor on-the-spot repair, emergency fuel replenishment, and towing.',
    features: [
      '24/7 dedicated helpline',
      'Free towing up to 50 km',
      'Puncture assistance'
    ],
    ctaText: 'Service Details',
    ctaHref: '/services#appointment'
  },
  {
    id: 'spares',
    icon: <FiPackage size={22} />,
    tag: 'Authentic Spares',
    title: 'Genuine Yamalube & Parts',
    desc: '100% factory original spare parts tested for Japanese precision standards, with verifiable QR authentication tags.',
    features: [
      'Factory warranty compliance',
      'Optimal engine longevity',
      'Yamalube Blue Core lubricants'
    ],
    ctaText: 'Browse Spares',
    ctaHref: '/services#spare-parts'
  }
];

const BUYER_STEPS = [
  {
    num: '01',
    title: 'Choose Machine',
    desc: 'Compare supersports, hyper nakeds, or maxi scooters suited for your daily riding.'
  },
  {
    num: '02',
    title: 'Showroom Test Ride',
    desc: 'Experience throttle response, ergonomics, and braking at our official facility.'
  },
  {
    num: '03',
    title: 'Finance Consultation',
    desc: 'Review competitive loan tenure and down payment options with retail finance desks.'
  },
  {
    num: '04',
    title: 'Showroom Delivery',
    desc: 'Complete RTO formalities and receive full vehicle briefing with digital handover.'
  }
];

export const BuyersGuideSection: React.FC = () => {
  return (
    <section id="ownership-guide" className={styles.section}>
      <div className={styles.bgGlow} />

      <div className={styles.container}>
        {/* Section Heading */}
        <SectionHeading
          badge="Yamaha Ownership Advantage"
          title="Buyer's Guide & Ownership Advantage"
          subtitle="From your first test ride to scheduled maintenance and warranty protection, experience comprehensive factory support."
          light
          align="center"
        />

        {/* 4 Cards Grid */}
        <div className={styles.cardsGrid}>
          {OWNERSHIP_ADVANTAGES.map((adv) => (
            <div key={adv.id} className={styles.card}>
              <div className={styles.iconWrapper}>{adv.icon}</div>
              <span className={styles.cardTag}>{adv.tag}</span>
              <h3 className={styles.cardTitle}>{adv.title}</h3>
              <p className={styles.cardDesc}>{adv.desc}</p>

              <ul className={styles.cardFeatureList}>
                {adv.features.map((feat, i) => (
                  <li key={i} className={styles.cardFeatureItem}>
                    <FiCheck size={14} className={styles.featureCheck} />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <Link href={adv.ctaHref} className={styles.cardCtaLink}>
                <span>{adv.ctaText}</span>
                <FiArrowRight size={14} />
              </Link>
            </div>
          ))}
        </div>

        {/* 4-Step Buyer Journey Banner */}
        <div className={styles.guideBanner}>
          <div className={styles.bannerInfo}>
            <span className={styles.bannerBadge}>Transparent Delivery</span>
            <h3 className={styles.bannerTitle}>4-Step Showroom Buying Journey</h3>
            <p className={styles.bannerDesc}>
              Our dealership provides a smooth, transparent acquisition process with zero hidden dealer fees and structured delivery schedules.
            </p>
          </div>

          <div className={styles.stepsRow}>
            {BUYER_STEPS.map((step) => (
              <div key={step.num} className={styles.stepCard}>
                <span className={styles.stepNumber}>{step.num}</span>
                <h4 className={styles.stepTitle}>{step.title}</h4>
                <p className={styles.stepText}>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
