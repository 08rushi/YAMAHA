'use client';

import React from 'react';
import styles from './Testimonials.module.css';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { FiCheckCircle, FiTool, FiSmile, FiInfo } from 'react-icons/fi';

export const Testimonials: React.FC = () => {
  return (
    <section className={styles.section}>
      <div className={styles.container}>
        <SectionHeading
          badge="Customer Feedback"
          title="Customer Reviews & Delivery Moments"
          subtitle="Verified buyer reviews and service feedback will be collected and published following showroom customer handovers."
          light
        />

        <div className={styles.previewGrid}>
          <div className={styles.previewCard}>
            <div className={styles.iconBox}>
              <FiCheckCircle size={22} />
            </div>
            <h4 className={styles.cardTitle}>Verified Buyer Reviews</h4>
            <p className={styles.cardText}>
              Authentic feedback and delivery ratings submitted directly by customers upon motorcycle registration and handover.
            </p>
          </div>

          <div className={styles.previewCard}>
            <div className={styles.iconBox}>
              <FiTool size={22} />
            </div>
            <h4 className={styles.cardTitle}>Workshop Service Ratings</h4>
            <p className={styles.cardText}>
              Post-service ratings covering periodic maintenance, technician guidance, and genuine Yamaha spare parts satisfaction.
            </p>
          </div>

          <div className={styles.previewCard}>
            <div className={styles.iconBox}>
              <FiSmile size={22} />
            </div>
            <h4 className={styles.cardTitle}>Delivery Experiences</h4>
            <p className={styles.cardText}>
              Showroom vehicle handovers, new rider walk-throughs, and owner delivery moments from the showroom floor.
            </p>
          </div>
        </div>

        <div className={styles.noticeBanner}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <FiInfo size={20} style={{ flexShrink: 0 }} />
            <span>
              <strong>Review Publishing Notice:</strong> [Notice: Verified customer reviews will be published following showroom deliveries.]
            </span>
          </div>
          <span style={{ fontSize: '0.8rem', opacity: 0.8 }}>
            Zero unverified reviews or synthetic ratings displayed.
          </span>
        </div>
      </div>
    </section>
  );
};
