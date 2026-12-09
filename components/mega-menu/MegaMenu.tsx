'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import styles from './MegaMenu.module.css';
import { motion, AnimatePresence } from 'framer-motion';
import { FaWhatsapp, FaEnvelope, FaPhoneAlt, FaInstagram, FaYoutube, FaFacebookF, FaTwitter } from 'react-icons/fa';
import { FiChevronRight, FiMapPin } from 'react-icons/fi';
import { SHOWROOM_DETAILS, getWhatsAppLink, getPhoneLink } from '@/utils/showroomData';

interface MegaMenuProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab?: string;
}

const CATEGORY_IMAGES: Record<string, { image: string; title: string; tagline: string; link: string }> = {
  'R-Series': {
    image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/R_Series/Thumbnail/r15m-carbon.webp',
    title: 'Yamaha YZF-R15M',
    tagline: 'Track Heritage, Quickshifter & Color TFT Display',
    link: '/motorcycles'
  },
  'MT-Series': {
    image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/MT_Series/Thumbnail/MT15.webp',
    title: 'Yamaha MT-15 Ver 2.0',
    tagline: 'Hyper Naked Streetfighter with USD Forks',
    link: '/motorcycles'
  },
  'FZ': {
    image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/FZ_Series/Thumbnail/Fzs-fi-v4-dlx-vermillion.webp',
    title: 'Yamaha FZ-S Fi Ver 4.0 DLX',
    tagline: 'Urban Commuter with Traction Control & Bluetooth',
    link: '/motorcycles'
  },
  'Touring': {
    image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/X_Series/Thumbnail/xsr.webp',
    title: 'Yamaha XSR 155',
    tagline: 'Modern Classic Sport Heritage Roadster',
    link: '/motorcycles'
  },
  'Adventure': {
    image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/FZ_Series/Thumbnail/FZ-X.webp',
    title: 'Yamaha FZ-X',
    tagline: 'Rugged Neo-Retro Crossover Scrambler',
    link: '/motorcycles'
  }
};

export const MegaMenu: React.FC<MegaMenuProps> = ({ isOpen, onClose }) => {
  const [hoveredCategory, setHoveredCategory] = useState<string>('R-Series');

  const currentPreview = CATEGORY_IMAGES[hoveredCategory] || CATEGORY_IMAGES['R-Series'];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className={styles.overlay}
          initial={{ opacity: 0, y: -15 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -15 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          onMouseLeave={onClose}
        >
          <div className={styles.contentContainer}>
            {/* Left Col - Featured Bike */}
            <div className={styles.leftCol}>
              <motion.img
                key={hoveredCategory}
                src={currentPreview.image}
                alt={currentPreview.title}
                className={styles.featuredImage}
                initial={{ opacity: 0.6, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4 }}
              />
              <h3 className={styles.bikeTitle}>{currentPreview.title}</h3>
              <p className={styles.bikeTagline}>{currentPreview.tagline}</p>
            </div>

            {/* Center Col - Motorcycles Subcategories */}
            <div className={styles.centerCol}>
              <span className={styles.colHeading}>Motorcycle Lineup</span>
              <ul className={styles.menuList}>
                {[
                  { name: 'R-Series (Supersport)', link: '/motorcycles' },
                  { name: 'MT-Series (Hyper Naked)', link: '/motorcycles' },
                  { name: 'FZ Series (Urban)', link: '/motorcycles' },
                  { name: 'Touring & Sport', link: '/motorcycles' },
                  { name: 'Adventure Rally', link: '/motorcycles' }
                ].map((item) => (
                  <li
                    key={item.name}
                    className={styles.menuItem}
                    onMouseEnter={() => setHoveredCategory(item.name.split(' ')[0])}
                    onClick={onClose}
                  >
                    <Link href={item.link}>{item.name}</Link>
                    {item.name.includes('R-Series') && <span className={styles.badge}>Flagship</span>}
                    <FiChevronRight size={18} />
                  </li>
                ))}
              </ul>
            </div>

            {/* Right Col - Services & Quick Links */}
            <div className={styles.rightCol}>
              <span className={styles.colHeading}>Services & Ownership</span>
              <ul className={styles.menuList}>
                {[
                  { name: 'Showroom Request', link: '/request' },
                  { name: 'Book Yamaha Service', link: '/services' },
                  { name: 'Vehicle Financing Enquiry', link: '/#finance' },
                  { name: 'Accessories & Riding Gear', link: '/accessories' },
                  { name: 'Electric Mobility (EV)', link: '/electric' },
                  { name: 'Showroom Location & Hours', link: '/#dealers' }
                ].map((sec) => (
                  <li key={sec.name} className={styles.menuItem} onClick={onClose}>
                    <Link href={sec.link}>{sec.name}</Link>
                    <FiChevronRight size={16} />
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Footer inside mega menu */}
          <div className={styles.footerBar}>
            <div className={styles.contactGroup}>
              {getWhatsAppLink() ? (
                <a href={getWhatsAppLink()!} target="_blank" rel="noopener noreferrer" className={styles.contactItem}>
                  <FaWhatsapp color="#25D366" size={18} />
                  <span>WhatsApp Chat</span>
                </a>
              ) : (
                <Link href="/#dealers" className={styles.contactItem} onClick={onClose}>
                  <FaWhatsapp color="#25D366" size={18} />
                  <span>{SHOWROOM_DETAILS.displayWhatsApp}</span>
                </Link>
              )}
              {getPhoneLink() ? (
                <a href={getPhoneLink()!} className={styles.contactItem}>
                  <FaPhoneAlt size={14} />
                  <span>{SHOWROOM_DETAILS.phone}</span>
                </a>
              ) : (
                <Link href="/#dealers" className={styles.contactItem} onClick={onClose}>
                  <FaPhoneAlt size={14} />
                  <span>{SHOWROOM_DETAILS.displayPhone}</span>
                </Link>
              )}
              <Link href="/#dealers" className={styles.contactItem} onClick={onClose}>
                <FiMapPin size={16} />
                <span>Showroom Location</span>
              </Link>
            </div>

            <div className={styles.socialGroup}>
              <span className={styles.socialIcon} title="Instagram channel pending verification" aria-label="Instagram (Pending)"><FaInstagram size={18} /></span>
              <span className={styles.socialIcon} title="YouTube channel pending verification" aria-label="YouTube (Pending)"><FaYoutube size={18} /></span>
              <span className={styles.socialIcon} title="Facebook page pending verification" aria-label="Facebook (Pending)"><FaFacebookF size={16} /></span>
              <span className={styles.socialIcon} title="Twitter/X channel pending verification" aria-label="Twitter (Pending)"><FaTwitter size={16} /></span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
