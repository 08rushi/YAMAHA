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

            <h4 className={styles.newsletterTitle}>Showroom Updates</h4>
            <form className={styles.newsletterForm} onSubmit={(e) => e.preventDefault()}>
              <input
                type="email"
                placeholder="Subscriptions currently offline"
                className={styles.emailInput}
                aria-label="Email for updates"
                disabled
              />
              <Button variant="primary" icon={<FiSend size={15} />} disabled>
                Offline
              </Button>
            </form>
            <span className={styles.newsletterNotice}>
              Newsletter subscription preview only. Submissions are offline.
            </span>
          </div>

          {/* Lineup */}
          <div>
            <h4 className={styles.colHeading}>Lineup</h4>
            <ul className={styles.linkList}>
              <li className={styles.linkItem}><Link href="/motorcycles">YZF-R15 V4 & R15M</Link></li>
              <li className={styles.linkItem}><Link href="/motorcycles">MT-15 V2 Series</Link></li>
              <li className={styles.linkItem}><Link href="/motorcycles">FZ-S & FZ-X Series</Link></li>
              <li className={styles.linkItem}><Link href="/scooters">Aerox 155 Maxi Scooter</Link></li>
              <li className={styles.linkItem}><Link href="/scooters">RayZR 125 Fi Hybrid</Link></li>
              <li className={styles.linkItem}><Link href="/electric">EC-06 Electric Mobility</Link></li>
            </ul>
          </div>

          {/* Showroom & Services */}
          <div>
            <h4 className={styles.colHeading}>Services</h4>
            <ul className={styles.linkList}>
              <li className={styles.linkItem}><Link href="/services">Workshop Maintenance</Link></li>
              <li className={styles.linkItem}><Link href="/services">Genuine Yamaha Spares</Link></li>
              <li className={styles.linkItem}><Link href="/accessories">Apparel & Accessories</Link></li>
              <li className={styles.linkItem}><Link href="/#finance">Financing Enquiry</Link></li>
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
              <li className={styles.linkItem}><Link href="/#dealers">Location Map</Link></li>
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
          <div className={styles.copyright}>
            © {new Date().getFullYear()} {SHOWROOM_DETAILS.name}. Demo preview — prices and offers subject to showroom confirmation. All Rights Reserved.
          </div>

          <div className={styles.legalLinks}>
            <Link href="/about">Dealership Info</Link>
            <span title="Privacy policy documentation pending showroom owner verification" className={styles.pendingLink}>
              Privacy Policy (Pending)
            </span>
            <span title="Terms of service documentation pending showroom owner verification" className={styles.pendingLink}>
              Terms of Service (Pending)
            </span>
          </div>

          <button className={styles.backToTopBtn} onClick={scrollToTop} aria-label="Back to top">
            <span>Back to top</span>
            <FiArrowUp size={16} />
          </button>
        </div>
      </div>
    </footer>
  );
};
