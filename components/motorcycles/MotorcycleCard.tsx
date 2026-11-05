'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { FiArrowRight } from 'react-icons/fi';
import type { Bike } from '@/utils/bikeData';
import styles from './MotorcycleCard.module.css';

interface MotorcycleCardProps {
  bike: Bike;
  onTestRide: (bike: Bike) => void;
}

export const MotorcycleCard: React.FC<MotorcycleCardProps> = ({ bike, onTestRide }) => {
  const [colorIdx, setColorIdx] = useState(0);
  const color = bike.colors[colorIdx] ?? bike.colors[0];
  const image = color?.image || bike.featuredImage;
  const specs = [
    { label: 'Engine', value: bike.specs.displacement },
    { label: 'Power', value: bike.power },
    { label: 'Top speed', value: bike.topSpeed },
  ];

  return (
    <article className={styles.card}>
      <div className={styles.media}>
        <span className={styles.series}>{bike.series}</span>
        {bike.badge && <span className={styles.badge}>{bike.badge}</span>}
        <img
          src={image}
          alt={`${bike.name}${color ? ` in ${color.name}` : ''}`}
          width={480}
          height={320}
          loading="lazy"
        />
      </div>

      <div className={styles.body}>
        <h2 className={styles.name}>
          <Link href={`/bike/${bike.id}`}>{bike.name}</Link>
        </h2>
        <p className={styles.tagline}>{bike.tagline}</p>

        {bike.colors.length > 1 && (
          <div className={styles.colors} role="group" aria-label={`${bike.name} colours`}>
            <span className={styles.colorName}>{color?.name}</span>
            <div className={styles.swatches}>
              {bike.colors.map((c, i) => (
                <button
                  key={c.name}
                  type="button"
                  className={`${styles.swatch} ${i === colorIdx ? styles.swatchActive : ''}`}
                  style={{ backgroundColor: c.hex }}
                  aria-label={`Show ${c.name}`}
                  aria-pressed={i === colorIdx}
                  title={c.name}
                  onClick={() => setColorIdx(i)}
                />
              ))}
            </div>
          </div>
        )}

        <dl className={styles.specs}>
          {specs.map((s) => (
            <div key={s.label}>
              <dt>{s.label}</dt>
              <dd title={s.value}>{s.value}</dd>
            </div>
          ))}
        </dl>

        <div className={styles.priceRow}>
          <p className={styles.price}>
            {bike.price > 0 ? bike.formattedPrice : 'Price on enquiry'}
            <small>{bike.price > 0 ? 'Ex-showroom, indicative' : 'Showroom quote on request'}</small>
          </p>
        </div>

        <div className={styles.actions}>
          <Link href={`/bike/${bike.id}`} className={styles.detailsBtn}>
            Details <FiArrowRight aria-hidden="true" />
          </Link>
          <button type="button" className={styles.rideBtn} onClick={() => onTestRide(bike)}>
            Book test ride
          </button>
        </div>
      </div>
    </article>
  );
};
