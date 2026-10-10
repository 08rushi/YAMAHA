'use client';

import React from 'react';
import styles from '@/app/blogs/BlogsPage.module.css';
import { Review } from '@/utils/dataStore';

interface ReviewCardProps {
  review: Review;
}

export const ReviewCard: React.FC<ReviewCardProps> = ({ review }) => {
  return (
    <div className={styles.reviewCard}>
      <div className={styles.reviewHeader}>
        <div>
          <h4 className={styles.reviewUser}>{review.userName}</h4>
          <span className={styles.reviewRole}>{review.userRole}</span>
        </div>
        <div className={styles.stars}>
          {'⭐'.repeat(review.rating)}
        </div>
      </div>

      <div style={{ fontSize: '0.8rem', color: '#5865f2', fontWeight: 700, margin: '0.2rem 0 0.5rem 0' }}>
        Model / Service: {review.bikeModelOrService}
      </div>

      <p className={styles.reviewComment}>"{review.comment}"</p>

      <div style={{ marginTop: '1rem', paddingTop: '0.75rem', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#718096' }}>
        <span>Verified Blue Square Customer</span>
        <span>{review.date}</span>
      </div>
    </div>
  );
};
