'use client';

import React, { useState } from 'react';
import styles from './FestivalBanner.module.css';
import { useApp } from '@/context/AppContext';
import { FiGift, FiX, FiCheck } from 'react-icons/fi';

export const FestivalBanner: React.FC = () => {
  const { activeOffer, addInquiry, currentUser } = useApp();
  const [dismissed, setDismissed] = useState(false);
  const [claimed, setClaimed] = useState(false);

  if (!activeOffer || dismissed) return null;

  const handleClaim = () => {
    addInquiry({
      customerName: currentUser ? currentUser.name : 'Festive Deal Customer',
      customerPhone: currentUser?.phone || '+91 98765 00000',
      type: 'Bike Buying',
      itemRequested: `Festive Offer Claim: ${activeOffer.code}`,
      notes: `Claimed ${activeOffer.discountValue} offer.`
    });

    setClaimed(true);
    setTimeout(() => {
      setClaimed(false);
      setDismissed(true);
    }, 2500);
  };

  return (
    <div className={styles.banner}>
      <div className={styles.container}>
        <div className={styles.content}>
          <span className={styles.sparkleBadge}>
            <FiGift size={12} style={{ marginRight: '4px' }} /> FESTIVE SPECIAL
          </span>
          <div className={styles.textGroup}>
            <h4 className={styles.title}>{activeOffer.title}</h4>
            <p className={styles.desc}>{activeOffer.tagline}</p>
          </div>
        </div>

        <div className={styles.actionGroup}>
          {claimed ? (
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#00E676', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <FiCheck size={16} /> Coupon Code Applied to Account!
            </span>
          ) : (
            <button className={styles.claimBtn} onClick={handleClaim}>
              Claim {activeOffer.discountValue}
            </button>
          )}

          <button className={styles.dismissBtn} onClick={() => setDismissed(true)} aria-label="Dismiss banner">
            <FiX size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};
