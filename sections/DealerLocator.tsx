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
                  <div className={styles.infoSubValue}>
                    {SHOWROOM_DETAILS.displayCity}, {SHOWROOM_DETAILS.displayState}
                  </div>
                </div>
              </div>

              <div className={styles.infoItem}>
                <FiClock size={22} className={styles.infoIcon} />
                <div>
                  <div className={styles.infoLabel}>Visiting & Service Hours</div>
                  <div className={styles.infoValue}>Mon – Sat: {SHOWROOM_DETAILS.displayHoursWeekday}</div>
                  <div className={styles.infoSubValue}>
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
              <FiInfo size={20} className={styles.noticeIcon} />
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
                <h4 className={styles.overlayTitle}>{SHOWROOM_DETAILS.name}</h4>
                <p className={styles.overlayBrand}>
                  {SHOWROOM_DETAILS.brandAffiliation}
                </p>
              </div>
              <span className={styles.mapPendingBadge}>
                https://maps.app.goo.gl/mdEiFabXy4sjeSsY8
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
