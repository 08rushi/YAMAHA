'use client';

import React, { useState } from 'react';
import styles from './WhatsAppSticky.module.css';
import { FaWhatsapp } from 'react-icons/fa';
import { FiX, FiChevronRight, FiCheck } from 'react-icons/fi';
import { useApp } from '@/context/AppContext';

export const WhatsAppSticky: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [sentToast, setSentToast] = useState(false);
  const { addInquiry } = useApp();

  const handleOptionClick = (type: string, message: string) => {
    // Record inquiry in system
    addInquiry({
      customerName: 'WhatsApp Visitor',
      customerPhone: '+91 98765 YAMAH',
      type: type as any,
      itemRequested: message,
      notes: 'Initiated via WhatsApp Quick Chat Widget.'
    });

    // Launch WhatsApp web / app link with prefilled text
    const encoded = encodeURIComponent(`Hello Yamaha Showroom! ${message}`);
    window.open(`https://wa.me/919876543210?text=${encoded}`, '_blank', 'noopener,noreferrer');
    
    setSentToast(true);
    setTimeout(() => {
      setSentToast(false);
      setIsOpen(false);
    }, 2000);
  };

  return (
    <div className={styles.container}>
      {isOpen && (
        <div className={styles.popover}>
          <div className={styles.popHeader}>
            <div className={styles.headerText}>
              <h4>Yamaha Showroom Live Support</h4>
              <p>🟢 Online | Typical response in 2 mins</p>
            </div>
            <button className={styles.closePopBtn} onClick={() => setIsOpen(false)}>
              <FiX size={18} />
            </button>
          </div>

          <div className={styles.popBody}>
            {sentToast ? (
              <div style={{ textAlign: 'center', padding: '1rem', color: '#25D366', fontWeight: 'bold' }}>
                <FiCheck size={28} style={{ marginBottom: '0.5rem' }} />
                <p style={{ margin: 0 }}>Redirecting to WhatsApp Chat...</p>
              </div>
            ) : (
              <>
                <button
                  className={styles.optionBtn}
                  onClick={() => handleOptionClick('Test Drive', 'I want to book a test drive for Yamaha YZF-R15M')}
                >
                  <span>🏍️ Book Test Drive (R15M / MT-15)</span>
                  <FiChevronRight size={16} />
                </button>

                <button
                  className={styles.optionBtn}
                  onClick={() => handleOptionClick('Bike Buying', 'Please send on-road price quote for Aerox 155')}
                >
                  <span>💰 On-Road Price Quotation & Offers</span>
                  <FiChevronRight size={16} />
                </button>

                <button
                  className={styles.optionBtn}
                  onClick={() => handleOptionClick('Spare Parts', 'Checking availability for high-flow air filter & brake pads')}
                >
                  <span>⚙️ Spare Parts Availability Check</span>
                  <FiChevronRight size={16} />
                </button>

                <button
                  className={styles.optionBtn}
                  onClick={() => handleOptionClick('Bike Buying', 'Talk to Sales Manager regarding bike exchange & loan EMI')}
                >
                  <span>💬 Talk to Sales Manager</span>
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
        aria-label="WhatsApp Support"
      >
        <span className={styles.onlineBadge}></span>
        {isOpen ? <FiX size={26} /> : <FaWhatsapp size={32} />}
      </button>
    </div>
  );
};
