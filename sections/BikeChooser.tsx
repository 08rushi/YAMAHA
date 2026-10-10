'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import styles from './BikeChooser.module.css';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { BIKES, Bike } from '@/utils/bikeData';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/Button';
import { FiArrowRight } from 'react-icons/fi';
import clsx from 'clsx';

interface BikeChooserProps {
  onSelectBike?: (bike: Bike) => void;
}

export const BikeChooser: React.FC<BikeChooserProps> = ({ onSelectBike }) => {
  const [activeSeries, setActiveSeries] = useState<string>('All');

  const seriesList = ['All', 'R-Series', 'MT-Series', 'Adventure', 'Urban Maxi', 'EV Neo'];

  const filtered = activeSeries === 'All'
    ? BIKES
    : BIKES.filter((b) => b.series === activeSeries || b.category === activeSeries);

  return (
    <section className={styles.section}>
      <div className={styles.container}>
        <SectionHeading
          badge="Interactive Selector"
          title="Choose Your Riding Personality"
          subtitle="Filter through supersport track weapons, torque-loaded streetfighters, and zero-emission tourers."
        />

        {/* Series Filter Chips */}
        <div className={styles.categoryNav}>
          {seriesList.map((ser) => (
            <button
              key={ser}
              className={clsx(styles.categoryChip, activeSeries === ser && styles.activeChip)}
              onClick={() => setActiveSeries(ser)}
            >
              {ser}
            </button>
          ))}
        </div>

        {/* Staggered Cards */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeSeries}
            className={styles.sliderTrack}
            initial="hidden"
            animate="show"
            exit="exit"
            variants={{
              hidden: { opacity: 0 },
              show: {
                opacity: 1,
                transition: {
                  staggerChildren: 0.1,
                },
              },
              exit: { opacity: 0 },
            }}
          >
            {filtered.map((bike) => (
              <motion.div
                key={bike.id}
                className={styles.chooserCard}
                variants={{
                  hidden: { opacity: 0, y: 30 },
                  show: { opacity: 1, y: 0, transition: { duration: 0.5 } },
                }}
              >
                <div>
                  <div className={styles.imgHolder}>
                    <img src={bike.featuredImage} alt={bike.name} className={styles.img} />
                  </div>
                  <h3 className={styles.title}>{bike.name}</h3>
                  <p className={styles.tagline}>{bike.tagline}</p>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className={styles.price}>{bike.formattedPrice}</span>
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
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
};
