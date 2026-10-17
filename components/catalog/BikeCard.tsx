'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Bike } from '@/utils/bikeData';
import { Button } from '@/components/ui/Button';
import { FiArrowRight, FiCheckCircle } from 'react-icons/fi';
import styles from './BikeCard.module.css';

interface BikeCardProps {
  bike: Bike;
  onBookRide: (bike: Bike) => void;
}

export const BikeCard: React.FC<BikeCardProps> = ({ bike, onBookRide }) => {
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const isEV = bike.category === 'Electric';
  const hasColors = Boolean(bike.colors && bike.colors.length > 0);
  const activeColor = hasColors ? bike.colors[selectedColorIdx] || bike.colors[0] : null;
  const currentImage = activeColor?.image || bike.featuredImage;

  // Key engineering telemetry with full estimate / claimed qualifications preserved
  const getTelemetry = () => {
    if (isEV) {
      return [
        { label: 'Range', value: bike.mileage },
        { label: 'Top Speed', value: bike.topSpeed },
        { label: 'Battery', value: bike.fuelTank }
      ];
    }
    if (bike.category === 'Scooters') {
      return [
        { label: 'Displacement', value: bike.specs.displacement },
        { label: 'Mileage', value: bike.mileage },
        { label: 'Curb Weight', value: bike.weight }
      ];
    }
    return [
      { label: 'Displacement', value: bike.specs.displacement },
      { label: 'Max Power', value: bike.power },
      { label: 'Top Speed', value: bike.topSpeed }
    ];
  };

  const telemetry = getTelemetry();

  return (
    <article className={styles.card}>
      <div>
        {/* Uncropped Vehicle Stage */}
        <div className={styles.stage}>
          <div className={styles.stageGlow} aria-hidden="true" />
          <img
            src={currentImage}
            alt={`${bike.name}${activeColor ? ` - ${activeColor.name}` : ''}`}
            className={styles.vehicleImg}
            loading="lazy"
          />
          <div className={styles.floorShadow} aria-hidden="true" />

          {bike.badge && (
            <span className={`${styles.badge} ${isEV ? styles.badgeEV : ''}`}>
              {bike.badge}
            </span>
          )}
        </div>

        {/* Card Body */}
        <div className={styles.body}>
          <div className={styles.seriesRow}>
            <span className={`${styles.seriesTag} ${isEV ? styles.seriesTagEV : ''}`}>
              {bike.series}
            </span>
            {activeColor && (
              <span className={styles.activeVariantName} title={activeColor.name}>
                {activeColor.name}
              </span>
            )}
          </div>

          <h3 className={styles.bikeName}>
            {bike.name}
          </h3>

          <p className={styles.tagline}>
            {bike.tagline}
          </p>

          {/* Colorway Swatches */}
          {hasColors && bike.colors.length > 1 && (
            <div className={styles.swatchRow} role="group" aria-label="Available Colourways">
              <span className={styles.swatchLabel}>Finishes:</span>
              <div className={styles.swatches}>
                {bike.colors.map((color, idx) => (
                  <button
                    key={color.name}
                    type="button"
                    className={`${styles.swatchDot} ${idx === selectedColorIdx ? styles.activeSwatch : ''}`}
                    data-color={color.hex}
                    onClick={() => setSelectedColorIdx(idx)}
                    title={color.name}
                    aria-label={`Select ${color.name} finish`}
                    aria-pressed={idx === selectedColorIdx}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Open Editorial Telemetry Band */}
          <div className={styles.telemetryGrid}>
            {telemetry.map((item, index) => (
              <div key={index} className={styles.telemetryItem}>
                <span className={styles.telemetryLabel}>{item.label}</span>
                <span className={styles.telemetryValue} title={item.value}>{item.value}</span>
              </div>
            ))}
          </div>

          {/* Showroom Allocation Note */}
          {bike.availabilityNote && (
            <div className={styles.allocationNote}>
              <span className={styles.statusIndicator} aria-hidden="true" />
              <span>{bike.availabilityNote}</span>
            </div>
          )}
        </div>
      </div>

      {/* Card Footer: Price & Direct Actions */}
      <footer className={styles.footer}>
        <div className={styles.priceCol}>
          <span className={styles.priceVal}>
            {bike.formattedPrice}
          </span>
          <span className={styles.priceLabel}>
            {bike.price > 0 ? 'Ex-Showroom (Indicative)*' : 'Showroom Quote on Enquiry*'}
          </span>
        </div>

        <div className={styles.actionButtons}>
          <Link href={`/bike/${bike.id}`} tabIndex={-1}>
            <Button
              variant="whiteOutline"
              icon={<FiArrowRight size={13} />}
              className={styles.actionBtn}
            >
              Details
            </Button>
          </Link>
          <Button
            variant="primary"
            icon={<FiCheckCircle size={13} />}
            onClick={() => onBookRide(bike)}
            className={styles.actionBtn}
          >
            Test Ride
          </Button>
        </div>
      </footer>
    </article>
  );
};
