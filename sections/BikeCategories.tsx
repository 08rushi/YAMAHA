'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import styles from './BikeCategories.module.css';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { BIKES, Bike } from '@/utils/bikeData';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/Button';
import { FiArrowRight } from 'react-icons/fi';
import clsx from 'clsx';

interface BikeCategoriesProps {
  onSelectBike?: (bike: Bike) => void;
}

export const BikeCategories: React.FC<BikeCategoriesProps> = ({ onSelectBike }) => {
  const [activeCategory, setActiveCategory] = useState<'Motorcycles' | 'Scooters' | 'Electric'>('Motorcycles');

  const filteredBikes = BIKES.filter((b) => b.category === activeCategory);

  return (
    <section id="categories" className={styles.container}>
      <SectionHeading
        badge="Engineered For Distinction"
        title="Choose Your Machine Category"
        subtitle="Precision-engineered supersports, street nakeds, urban maxi scooters, and high-performance electric vehicles."
      />

      {/* Animated Tab Bar */}
      <div className={styles.tabBar}>
        {(['Motorcycles', 'Scooters', 'Electric'] as const).map((cat) => (
          <button
            key={cat}
            className={clsx(styles.tabBtn, activeCategory === cat && styles.activeTab)}
            onClick={() => setActiveCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grid of Bikes */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeCategory}
          className={styles.grid}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.4 }}
        >
          {filteredBikes.map((bike) => (
            <motion.div
              key={bike.id}
              className={styles.card}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4 }}
            >
              <div className={styles.imgWrapper}>
                <img src={bike.featuredImage} alt={bike.name} className={styles.cardImg} />
                {bike.badge && <span className={styles.cardBadge}>{bike.badge}</span>}
              </div>
              <div className={styles.cardBody}>
                <span className={styles.series}>{bike.series}</span>
                <h3 className={styles.bikeName}>{bike.name}</h3>
                <p className={styles.tagline}>{bike.tagline}</p>
                <div className={styles.priceRow}>
                  <div>
                    <span className={styles.priceLabel}>Ex-Showroom</span>
                    <div className={styles.priceValue}>{bike.formattedPrice}</div>
                  </div>
                  <Link href={`/bike/${bike.id}`}>
                    <Button
                      variant="outline"
                      icon={<FiArrowRight size={16} />}
                      onClick={() => onSelectBike && onSelectBike(bike)}
                    >
                      Details
                    </Button>
                  </Link>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </AnimatePresence>
    </section>
  );
};
