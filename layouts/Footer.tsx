'use client';

import React from 'react';
import styles from './Footer.module.css';
import { Button } from '@/components/ui/Button';
import { FiArrowUp, FiSend } from 'react-icons/fi';

export const Footer: React.FC = () => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer id="footer" className={styles.footer}>
      <div className={styles.container}>
        <div className={styles.topRow}>
          {/* Brand & Newsletter */}
          <div className={styles.brandCol}>
            <div className={styles.logo}>
              YAMAHA MOTORRAD
            </div>
            <p className={styles.brandTag}>
              World-class supersport engineering, hyper naked performance, and luxury motorcycle ownership inspired by track victory.
            </p>

            <h4 className={styles.newsletterTitle}>Subscribe To R-World Gazette</h4>
            <form className={styles.newsletterForm} onSubmit={(e) => e.preventDefault()}>
              <input
                type="email"
                placeholder="Enter your email address..."
                className={styles.emailInput}
                required
              />
              <Button variant="primary" icon={<FiSend size={16} />}>
                Join
              </Button>
            </form>
          </div>

          {/* Products */}
          <div>
            <h4 className={styles.colHeading}>Products</h4>
            <ul className={styles.linkList}>
              <li className={styles.linkItem}><a href="#categories">Superbikes (R1M)</a></li>
              <li className={styles.linkItem}><a href="#categories">Hyper Nakeds (MT-09)</a></li>
              <li className={styles.linkItem}><a href="#categories">Adventure Rally (Ténéré)</a></li>
              <li className={styles.linkItem}><a href="#categories">Maxi Scooters (Aerox)</a></li>
              <li className={styles.linkItem}><a href="#categories">Electric Lineup (E-01)</a></li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className={styles.colHeading}>Company</h4>
            <ul className={styles.linkList}>
              <li className={styles.linkItem}><a href="#">Brand Story</a></li>
              <li className={styles.linkItem}><a href="#">MotoGP Heritage</a></li>
              <li className={styles.linkItem}><a href="#">Careers</a></li>
              <li className={styles.linkItem}><a href="#">Sustainability</a></li>
              <li className={styles.linkItem}><a href="#">Press & Media</a></li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h4 className={styles.colHeading}>Support</h4>
            <ul className={styles.linkList}>
              <li className={styles.linkItem}><a href="#services">Book Service</a></li>
              <li className={styles.linkItem}><a href="#services">Roadside Assistance</a></li>
              <li className={styles.linkItem}><a href="#dealers">Blue Square Showrooms</a></li>
              <li className={styles.linkItem}><a href="#finance">EMI Calculator</a></li>
              <li className={styles.linkItem}><a href="#">Owner Manuals</a></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className={styles.colHeading}>Contact</h4>
            <ul className={styles.linkList}>
              <li className={styles.linkItem}>Toll Free: 1800 208 YAMAHA</li>
              <li className={styles.linkItem}>Email: vip@yamaha-motorrad.in</li>
              <li className={styles.linkItem}>Corporate H.Q.: Cyber City, Gurugram</li>
              <li className={styles.linkItem}>WhatsApp: +91 98200 12345</li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className={styles.bottomBar}>
          <div>
            © {new Date().getFullYear()} Yamaha Motorrad India. All Rights Reserved. Designed with Apple & Yamaha aesthetics.
          </div>

          <div className={styles.legalLinks}>
            <a href="#">Privacy Policy</a>
            <a href="#">Terms of Service</a>
            <a href="#">Cookie Preferences</a>
          </div>

          <button className={styles.backToTopBtn} onClick={scrollToTop}>
            <span>Back to top</span>
            <FiArrowUp size={18} />
          </button>
        </div>
      </div>
    </footer>
  );
};
