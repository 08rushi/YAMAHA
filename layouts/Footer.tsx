'use client';

import React from 'react';
import Link from 'next/link';
import styles from './Footer.module.css';
import { Button } from '@/components/ui/Button';
import { SHOWROOM_DETAILS } from '@/utils/showroomData';
import { FiArrowUp, FiSend } from 'react-icons/fi';

export const Footer: React.FC = () => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer id="footer" className={styles.footer}>
      <div className={styles.container}>
        <div className={styles.topRow}>
          {/* Brand & Dealership Summary */}
          <div className={styles.brandCol}>
            <div className={styles.logo}>
              {SHOWROOM_DETAILS.name.toUpperCase()}
            </div>
            <p className={styles.brandTag}>
              {SHOWROOM_DETAILS.tagline}
            </p>

            <h4 className={styles.newsletterTitle}>Showroom Newsletter</h4>
            <form className={styles.newsletterForm} onSubmit={(e) => e.preventDefault()}>
              <input
                type="email"
                placeholder="Subscriptions currently offline"
                className={styles.emailInput}
                aria-label="Email for updates"
                disabled
              />
              <Button variant="primary" icon={<FiSend size={16} />} disabled>
                Offline
              </Button>
            </form>
            <span style={{ fontSize: '0.72rem', color: 'rgba(255, 255, 255, 0.4)', display: 'block', marginTop: '0.4rem' }}>
              Newsletter subscription preview only. Submissions are offline.
            </span>
          </div>

          {/* Lineup */}
          <div>
            <h4 className={styles.colHeading}>Lineup</h4>
            <ul className={styles.linkList}>
              <li className={styles.linkItem}><a href="/motorcycles">YZF-R15 V4 & R15M</a></li>
              <li className={styles.linkItem}><a href="/motorcycles">MT-15 V2 Series</a></li>
              <li className={styles.linkItem}><a href="/motorcycles">FZ-S & FZ-X Series</a></li>
              <li className={styles.linkItem}><a href="/scooters">Aerox 155 Maxi Scooter</a></li>
              <li className={styles.linkItem}><a href="/scooters">RayZR 125 Fi Hybrid</a></li>
            </ul>
          </div>

          {/* Showroom & Services */}
          <div>
            <h4 className={styles.colHeading}>Services</h4>
            <ul className={styles.linkList}>
              <li className={styles.linkItem}><a href="/#services">Workshop Maintenance</a></li>
              <li className={styles.linkItem}><a href="/#services">Genuine Yamaha Spares</a></li>
              <li className={styles.linkItem}><a href="/#finance">Financing Enquiry</a></li>
              <li className={styles.linkItem}><a href="/#dealers">Visiting Hours</a></li>
              <li className={styles.linkItem}><Link href="/login">Staff Portal</Link></li>
            </ul>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className={styles.colHeading}>Information</h4>
            <ul className={styles.linkList}>
              <li className={styles.linkItem}><Link href="/about">About Showroom</Link></li>
              <li className={styles.linkItem}><Link href="/compare">Compare Models</Link></li>
              <li className={styles.linkItem}><Link href="/blogs">Articles & Updates</Link></li>
              <li className={styles.linkItem}><a href="/#dealers">Location Map</a></li>
            </ul>
          </div>

          {/* Contact Details */}
          <div>
            <h4 className={styles.colHeading}>Contact</h4>
            <ul className={styles.linkList}>
              <li className={styles.linkItem}>Showroom: {SHOWROOM_DETAILS.displayAddress}</li>
              <li className={styles.linkItem}>Location: {SHOWROOM_DETAILS.displayCity}, {SHOWROOM_DETAILS.displayState}</li>
              <li className={styles.linkItem}>Phone: {SHOWROOM_DETAILS.displayPhone}</li>
              <li className={styles.linkItem}>Hours: {SHOWROOM_DETAILS.displayHoursWeekday}</li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className={styles.bottomBar}>
          <div>
            © {new Date().getFullYear()} {SHOWROOM_DETAILS.name}. {SHOWROOM_DETAILS.brandAffiliation}. All Rights Reserved.
          </div>

          <div className={styles.legalLinks}>
            <Link href="/about">Dealership Info</Link>
            <span title="Privacy policy documentation pending showroom owner verification" style={{ cursor: 'default', color: 'rgba(255, 255, 255, 0.4)' }}>
              Privacy Policy (Pending)
            </span>
            <span title="Terms of service documentation pending showroom owner verification" style={{ cursor: 'default', color: 'rgba(255, 255, 255, 0.4)' }}>
              Terms of Service (Pending)
            </span>
          </div>

          <button className={styles.backToTopBtn} onClick={scrollToTop} aria-label="Back to top">
            <span>Back to top</span>
            <FiArrowUp size={18} />
          </button>
        </div>
      </div>
    </footer>
  );
};
