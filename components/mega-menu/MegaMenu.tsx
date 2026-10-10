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
    image: 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=800&q=80',
    title: 'Yamaha YZF-R1M Flagship',
    tagline: 'Track Supremacy & 200 PS Crossplane Inline-4',
    link: '/motorcycles'
  },
  'MT-Series': {
    image: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=800&q=80',
    title: 'Yamaha MT-09 SP Hyper Naked',
    tagline: 'The Dark Side of Japan with CP3 Engine',
    link: '/motorcycles'
  },
  'FZ': {
    image: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=800&q=80',
    title: 'Yamaha FZ-X Scrambler',
    tagline: 'Neo-Retro Scrambler with Bluetooth Y-Connect',
    link: '/motorcycles'
  },
  'Touring': {
    image: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=800&q=80',
    title: 'Tracer 9 GT Performance',
    tagline: 'Ultimate Cross-Continent Sport Touring',
    link: '/motorcycles'
  },
  'Adventure': {
    image: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=800&q=80',
    title: 'Yamaha Ténéré 700 Rally',
    tagline: 'Conquer Sand, Dirt & Mountain Passes',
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
                  { name: 'Book Yamaha Service', link: '/services' },
                  { name: 'Vehicle Financing Enquiry', link: '/#finance' },
                  { name: 'Official GYTR Accessories', link: '/accessories' },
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
              <a href="#" className={styles.socialIcon} aria-label="Instagram"><FaInstagram size={18} /></a>
              <a href="#" className={styles.socialIcon} aria-label="YouTube"><FaYoutube size={18} /></a>
              <a href="#" className={styles.socialIcon} aria-label="Facebook"><FaFacebookF size={16} /></a>
              <a href="#" className={styles.socialIcon} aria-label="Twitter"><FaTwitter size={16} /></a>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
