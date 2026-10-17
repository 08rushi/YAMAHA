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

      <div className={styles.reviewModelText}>
        Model / Service: {review.bikeModelOrService}
      </div>

      <p className={styles.reviewComment}>"{review.comment}"</p>

      <div className={styles.reviewCardFooter}>
        <span>Customer Feedback (Preview)</span>
        <span>{review.date}</span>
      </div>
    </div>
  );
};
