'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import styles from './WhatsAppSticky.module.css';
import { FaWhatsapp } from 'react-icons/fa';
import { FiX, FiChevronRight, FiInfo } from 'react-icons/fi';
import { SHOWROOM_DETAILS, getWhatsAppLink } from '@/utils/showroomData';

export const WhatsAppSticky: React.FC = () => {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  // Hide on /login while showroom contact details remain unverified
  if (!SHOWROOM_DETAILS.isVerified && pathname === '/login') {
    return null;
  }

  const handleScrollTo = (id: string) => {
    setIsOpen(false);
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleWhatsAppChat = (message: string) => {
    const link = getWhatsAppLink(`Hello Yamaha Showroom! ${message}`);
    if (link) {
      window.open(link, '_blank', 'noopener,noreferrer');
      setIsOpen(false);
    }
  };

  return (
    <div className={styles.container}>
      {isOpen && (
        <div className={styles.popover}>
          <div className={styles.popHeader}>
            <div className={styles.headerText}>
              <h4>Showroom Assistance</h4>
              <p>
                {SHOWROOM_DETAILS.isVerified
                  ? '🟢 Online | Response during showroom hours'
                  : 'Official line to be confirmed'}
              </p>
            </div>
            <button
              className={styles.closePopBtn}
              onClick={() => setIsOpen(false)}
              aria-label="Close support popover"
            >
              <FiX size={18} />
            </button>
          </div>

          <div className={styles.popBody}>
            {!SHOWROOM_DETAILS.isVerified ? (
              <>
                <div className={styles.unverifiedNotice}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px', fontWeight: 600, color: '#f59e0b' }}>
                    <FiInfo size={14} /> Showroom Notice
                  </div>
                  Direct WhatsApp messaging will be activated once the showroom business line is confirmed. You can browse motorcycles, submit a financing enquiry, or check visiting hours below.
                </div>

                <button
                  className={styles.optionBtn}
                  onClick={() => handleScrollTo('categories')}
                >
                  <span>🏍️ Explore Motorcycles</span>
                  <FiChevronRight size={16} />
                </button>

                <button
                  className={styles.optionBtn}
                  onClick={() => handleScrollTo('finance')}
                >
                  <span>💰 Financing Enquiry</span>
                  <FiChevronRight size={16} />
                </button>

                <button
                  className={styles.optionBtn}
                  onClick={() => handleScrollTo('dealers')}
                >
                  <span>📍 Showroom & Hours</span>
                  <FiChevronRight size={16} />
                </button>
              </>
            ) : (
              <>
                <button
                  className={styles.optionBtn}
                  onClick={() => handleWhatsAppChat('I would like to enquire about test rides.')}
                >
                  <span>🏍️ Enquire About Test Ride</span>
                  <FiChevronRight size={16} />
                </button>

                <button
                  className={styles.optionBtn}
                  onClick={() => handleWhatsAppChat('Please share on-road price and availability.')}
                >
                  <span>💰 On-Road Price Quotation</span>
                  <FiChevronRight size={16} />
                </button>

                <button
                  className={styles.optionBtn}
                  onClick={() => handleWhatsAppChat('I have an enquiry regarding spare parts or service.')}
                >
                  <span>⚙️ Service & Spare Parts</span>
                  <FiChevronRight size={16} />
                </button>
              </>
            )}
          </div>
        </div>
      )}

      <button
        className={styles.triggerBtn}
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Showroom Assistance"
      >
        <span className={styles.onlineBadge}></span>
        {isOpen ? <FiX size={26} /> : <FaWhatsapp size={32} />}
      </button>
    </div>
  );
};
