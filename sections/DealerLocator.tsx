'use client';

import React from 'react';
import styles from './DealerLocator.module.css';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { SHOWROOM_DETAILS } from '@/utils/showroomData';
import { FiMapPin, FiClock, FiPhone, FiInfo, FiCheck } from 'react-icons/fi';
import { FaWhatsapp } from 'react-icons/fa';

export const DealerLocator: React.FC = () => {
  return (
    <section id="dealers" className={styles.section}>
      <div className={styles.container}>
        <SectionHeading
          badge="Showroom Facility"
          title="Visit Our Yamaha Showroom & Service Facility"
          subtitle="Experience the motorcycle lineup, explore financing options, and access Yamaha maintenance servicing."
        />

        <div className={styles.grid}>
          {/* Showroom Details Column */}
          <div className={styles.showroomInfoCol}>
            <div className={styles.showroomCard}>
              <div className={styles.infoItem}>
                <FiMapPin size={22} className={styles.infoIcon} />
                <div>
                  <div className={styles.infoLabel}>Showroom Address</div>
                  <div className={styles.infoValue}>{SHOWROOM_DETAILS.displayAddress}</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--color-gray-500)', marginTop: '2px' }}>
                    {SHOWROOM_DETAILS.displayCity}, {SHOWROOM_DETAILS.displayState}
                  </div>
                </div>
              </div>

              <div className={styles.infoItem}>
                <FiClock size={22} className={styles.infoIcon} />
                <div>
                  <div className={styles.infoLabel}>Visiting & Service Hours</div>
                  <div className={styles.infoValue}>Mon – Sat: {SHOWROOM_DETAILS.displayHoursWeekday}</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--color-gray-500)', marginTop: '2px' }}>
                    Sun: {SHOWROOM_DETAILS.displayHoursSunday}
                  </div>
                </div>
              </div>

              <div className={styles.infoItem}>
                <FiPhone size={22} className={styles.infoIcon} />
                <div>
                  <div className={styles.infoLabel}>Phone Enquiries</div>
                  <div className={styles.infoValue}>{SHOWROOM_DETAILS.displayPhone}</div>
                </div>
              </div>

              <div className={styles.infoItem}>
                <FaWhatsapp size={22} className={styles.infoIcon} />
                <div>
                  <div className={styles.infoLabel}>WhatsApp Support</div>
                  <div className={styles.infoValue}>{SHOWROOM_DETAILS.displayWhatsApp}</div>
                </div>
              </div>
            </div>

            <div className={styles.noticeBox}>
              <FiInfo size={20} style={{ color: 'var(--color-royal-blue)', flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>Showroom Status</strong>
                <div>{SHOWROOM_DETAILS.verificationNotice}</div>
              </div>
            </div>
          </div>

          {/* Map / Facility Visual */}
          <div className={styles.mapCol}>
            <img
              src="https://www.yamaha-motor-india.com/theme/v4/images/header-footer/experience.webp"
              alt="Yamaha Dealership Facility"
              className={styles.mapPlaceholder}
            />

            <div className={styles.mapOverlayCard}>
              <div>
                <h4 style={{ fontSize: '1rem', fontWeight: '700', margin: 0 }}>{SHOWROOM_DETAILS.name}</h4>
                <p style={{ fontSize: '0.8rem', color: 'rgba(255, 255, 255, 0.7)', margin: '4px 0 0 0' }}>
                  {SHOWROOM_DETAILS.brandAffiliation}
                </p>
              </div>
              <span
                style={{
                  fontSize: '0.75rem',
                  padding: '4px 10px',
                  background: 'rgba(255, 255, 255, 0.1)',
                  borderRadius: '100px',
                  color: 'rgba(255, 255, 255, 0.8)',
                  border: '1px solid rgba(255, 255, 255, 0.2)'
                }}
              >
                Maps link pending verification
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
