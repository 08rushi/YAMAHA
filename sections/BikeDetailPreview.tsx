'use client';

import React, { useState } from 'react';
import styles from './BikeDetailPreview.module.css';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { BIKES, Bike } from '@/utils/bikeData';
import { Button } from '@/components/ui/Button';
import { motion } from 'framer-motion';
import { FiCompass, FiShoppingCart } from 'react-icons/fi';
import clsx from 'clsx';

interface BikeDetailPreviewProps {
  selectedBike?: Bike;
  onBookRide?: (bike: Bike) => void;
}

export const BikeDetailPreview: React.FC<BikeDetailPreviewProps> = ({
  selectedBike = BIKES[0],
  onBookRide,
}) => {
  const [activeBike, setActiveBike] = useState<Bike>(selectedBike);
  const [selectedColorIndex, setSelectedColorIndex] = useState(0);
  const [is360Active, setIs360Active] = useState(false);

  const currentColor = activeBike.colors[selectedColorIndex] || activeBike.colors[0];

  return (
    <section className={styles.container}>
      <SectionHeading
        badge="Interactive Studio"
        title="360° Motorcycle Detail Preview"
        subtitle="Explore key telemetry, customizable colorways, and real-time specs."
      />

      <div className={styles.previewGrid}>
        {/* Viewer Column */}
        <div className={styles.viewerCol}>
          <div className={styles.imageStage}>
            <motion.img
              key={`${activeBike.id}-${selectedColorIndex}`}
              src={currentColor.image}
              alt={activeBike.name}
              className={clsx(styles.bikeMainImg, is360Active && styles.is360Active)}
              initial={{ opacity: 0.5, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4 }}
            />
          </div>

          {/* Controls Bar */}
          <div className={styles.controlsBar}>
            <div className={styles.colorPicker}>
              <span className={styles.colorLabel}>Colorway:</span>
              <div className={styles.colorDots}>
                {activeBike.colors.map((c, idx) => (
                  <button
                    key={c.name}
                    className={clsx(styles.dot, selectedColorIndex === idx && styles.activeDot)}
                    style={{ backgroundColor: c.hex }}
                    onClick={() => setSelectedColorIndex(idx)}
                    title={c.name}
                  />
                ))}
              </div>
            </div>

            <Button
              variant={is360Active ? 'primary' : 'whiteOutline'}
              icon={<FiCompass size={18} />}
              onClick={() => setIs360Active(!is360Active)}
            >
              {is360Active ? 'Stop 360° Spin' : '360° Viewer'}
            </Button>
          </div>
        </div>

        {/* Specs Column */}
        <div className={styles.detailsCol}>
          <span className={styles.bikeBadge}>{activeBike.series} Series</span>
          <h2 className={styles.title}>{activeBike.name}</h2>
          <p className={styles.tagline}>{activeBike.tagline}</p>

          <div className={styles.specsList}>
            <div className={styles.specCard}>
              <span className={styles.specName}>Mileage / Range</span>
              <div className={styles.specValue}>{activeBike.mileage}</div>
            </div>
            <div className={styles.specCard}>
              <span className={styles.specName}>Peak Power</span>
              <div className={styles.specValue}>{activeBike.power}</div>
            </div>
            <div className={styles.specCard}>
              <span className={styles.specName}>Torque</span>
              <div className={styles.specValue}>{activeBike.torque}</div>
            </div>
            <div className={styles.specCard}>
              <span className={styles.specName}>
                {activeBike.category === 'Electric' ? 'Top Speed (Claimed)' : 'Top Speed (Est.)'}
              </span>
              <div className={styles.specValue}>{activeBike.topSpeed}</div>
            </div>
            <div className={styles.specCard}>
              <span className={styles.specName}>Curb Weight</span>
              <div className={styles.specValue}>{activeBike.weight}</div>
            </div>
            <div className={styles.specCard}>
              <span className={styles.specName}>Fuel Tank</span>
              <div className={styles.specValue}>{activeBike.fuelTank}</div>
            </div>
          </div>

          <Button
            variant="primary"
            icon={<FiShoppingCart size={18} />}
            onClick={() => onBookRide && onBookRide(activeBike)}
          >
            Reserve Test Ride - {activeBike.formattedPrice}
          </Button>
        </div>
      </div>
    </section>
  );
};
