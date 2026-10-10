'use client';

import React from 'react';
import Link from 'next/link';
import styles from './FeaturedBikes.module.css';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { BIKES, Bike } from '@/utils/bikeData';
import { Button } from '@/components/ui/Button';
import { motion } from 'framer-motion';
import { FiEye, FiRepeat, FiCheckCircle } from 'react-icons/fi';

interface FeaturedBikesProps {
  onSelectBike?: (bike: Bike) => void;
  onBookNow?: (bike: Bike) => void;
}

export const FeaturedBikes: React.FC<FeaturedBikesProps> = ({ onSelectBike, onBookNow }) => {
  const featuredList = BIKES.slice(0, 3); // Take top flagship bikes

  return (
    <section className={styles.section}>
      <div className={styles.container}>
        <SectionHeading
          badge="Flagship Machines"
          title="Featured Superbikes & Hyper Nakeds"
          subtitle="Precision engineered for track dominance and road supremacy."
        />

        <div className={styles.grid}>
          {featuredList.map((bike, index) => (
            <motion.div
              key={bike.id}
              className={styles.card}
              initial={{ opacity: 0, y: 35 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: index * 0.15 }}
            >
              {/* Image Column */}
              <div className={styles.imgCol}>
                <img src={bike.featuredImage} alt={bike.name} className={styles.cardImg} />
                {bike.badge && <span className={styles.badge}>{bike.badge}</span>}
              </div>

              {/* Info Column */}
              <div className={styles.infoCol}>
                <div>
                  <div className={styles.headerRow}>
                    <div className={styles.titleGroup}>
                      <span className={styles.seriesTag}>{bike.series}</span>
                      <h3 className={styles.bikeTitle}>{bike.name}</h3>
                    </div>
                    <div className={styles.priceTag}>
                      <span className={styles.priceLabel}>Starting Price</span>
                      <div className={styles.priceValue}>{bike.formattedPrice}</div>
                    </div>
                  </div>

                  <p className={styles.description}>{bike.description}</p>

                  {/* Specs Matrix */}
                  <div className={styles.specsGrid}>
                    <div className={styles.specBox}>
                      <span className={styles.specLabel}>Engine</span>
                      <span className={styles.specVal}>{bike.engine}</span>
                    </div>
                    <div className={styles.specBox}>
                      <span className={styles.specLabel}>Power</span>
                      <span className={styles.specVal}>{bike.power}</span>
                    </div>
                    <div className={styles.specBox}>
                      <span className={styles.specLabel}>Top Speed (Est.)</span>
                      <span className={styles.specVal}>{bike.topSpeed}</span>
                    </div>
                    <div className={styles.specBox}>
                      <span className={styles.specLabel}>Mileage</span>
                      <span className={styles.specVal}>{bike.mileage}</span>
                    </div>
                  </div>
                </div>

                {/* Buttons */}
                <div className={styles.actionsRow}>
                  <Button
                    variant="primary"
                    icon={<FiCheckCircle size={16} />}
                    onClick={() => onBookNow && onBookNow(bike)}
                  >
                    Request Test Ride
                  </Button>
                  <Link href={`/bike/${bike.id}`}>
                    <Button
                      variant="outline"
                      icon={<FiEye size={16} />}
                      onClick={() => onSelectBike && onSelectBike(bike)}
                    >
                      View Details
                    </Button>
                  </Link>
                  <Link href="/#compare">
                    <Button variant="secondary" icon={<FiRepeat size={16} />}>
                      Compare
                    </Button>
                  </Link>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
