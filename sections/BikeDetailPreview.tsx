'use client';

import React, { useState, useEffect } from 'react';
import styles from './BikeDetailPreview.module.css';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { BIKES, Bike } from '@/utils/bikeData';
import { Button } from '@/components/ui/Button';
import { motion, AnimatePresence } from 'framer-motion';
import { FiCompass, FiCheckCircle } from 'react-icons/fi';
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

  useEffect(() => {
    setActiveBike(selectedBike);
    setSelectedColorIndex(0);
  }, [selectedBike]);

  const currentColor = activeBike.colors[selectedColorIndex] || activeBike.colors[0] || { image: activeBike.featuredImage, name: 'Standard', hex: '#233bff' };

  return (
    <section className={styles.section}>
      <div className={styles.container}>
        <SectionHeading
          badge="Interactive Studio"
          title="360° Studio & Colorway Customizer"
          subtitle="Explore key telemetry, customizable factory colorways, and real-time powertrain specs."
          light
        />

        <div className={styles.studioStage}>
          {/* Viewer Column */}
          <div className={styles.viewerCol}>
            <div className={styles.imageStage}>
              <div className={styles.stageGlow} />
              <AnimatePresence mode="wait">
                <motion.img
                  key={`${activeBike.id}-${selectedColorIndex}`}
                  src={currentColor.image}
                  alt={`${activeBike.name} - ${currentColor.name}`}
                  className={clsx(styles.bikeMainImg, is360Active && styles.is360Active)}
                  initial={{ opacity: 0.5, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0.5, scale: 0.95 }}
                  transition={{ duration: 0.4 }}
                />
              </AnimatePresence>
              <div className={styles.floorShadow} />
            </div>

            {/* Controls Bar */}
            <div className={styles.controlsBar}>
              <div className={styles.colorPicker}>
                <span className={styles.colorLabel}>Colorway: {currentColor.name}</span>
                <div className={styles.colorDots}>
                  {activeBike.colors.map((c, idx) => (
                    <button
                      key={c.name}
                      className={clsx(styles.dot, selectedColorIndex === idx && styles.activeDot)}
                      data-color={c.hex}
                      onClick={() => setSelectedColorIndex(idx)}
                      title={c.name}
                      aria-label={`Select color ${c.name}`}
                    />
                  ))}
                </div>
              </div>

              <Button
                variant={is360Active ? 'racing' : 'whiteOutline'}
                icon={<FiCompass size={17} />}
                onClick={() => setIs360Active(!is360Active)}
                className={styles.spinBtn}
              >
                {is360Active ? 'Stop 360° Spin' : '360° Perspective'}
              </Button>
            </div>
          </div>

          {/* Specs Column */}
          <div className={styles.detailsCol}>
            <div className={styles.badgeRow}>
              <span className={styles.bikeBadge}>{activeBike.series} Series</span>
              {activeBike.badge && (
                <span className={styles.highlightBadge}>{activeBike.badge}</span>
              )}
            </div>
            <h2 className={styles.title}>{activeBike.name}</h2>
            <p className={styles.tagline}>{activeBike.tagline}</p>

            <div className={styles.specsList}>
              <div className={styles.specCard}>
                <span className={styles.specName}>Mileage (Approx)</span>
                <div className={styles.specValue}>{activeBike.mileage}</div>
              </div>
              <div className={styles.specCard}>
                <span className={styles.specName}>Peak Power</span>
                <div className={styles.specValue}>{activeBike.power}</div>
              </div>
              <div className={styles.specCard}>
                <span className={styles.specName}>Max Torque</span>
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
              variant="racing"
              icon={<FiCheckCircle size={18} />}
              onClick={() => onBookRide && onBookRide(activeBike)}
              className={styles.reserveBtn}
            >
              Reserve Test Ride - {activeBike.formattedPrice}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};
