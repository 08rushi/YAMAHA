'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import styles from './FlagshipShowcase.module.css';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { BIKES, Bike } from '@/utils/bikeData';
import { Button } from '@/components/ui/Button';
import { motion, AnimatePresence } from 'framer-motion';
import { FiCheckCircle, FiArrowRight, FiSliders } from 'react-icons/fi';
import clsx from 'clsx';

interface FlagshipShowcaseProps {
  onSelectBike?: (bike: Bike) => void;
  onBookNow?: (bike: Bike) => void;
}

type CategoryFilter = 'All' | 'R-Series' | 'MT-Series' | 'Scooters' | 'Street' | 'Electric';

export const FlagshipShowcase: React.FC<FlagshipShowcaseProps> = ({
  onSelectBike,
  onBookNow,
}) => {
  const [showStats, setShowStats] = useState(false);
  const rail = useRef<HTMLDivElement>(null);

  const scrollRail = (direction: number) => {
    const list = rail.current;
    if (!list || list.children.length < 2) return;
    const step = list.children[1].getBoundingClientRect().left - list.children[0].getBoundingClientRect().left;
    list.scrollBy({ left: direction * step, behavior: 'auto' });
  };

  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('All');
  const [activeBikeId, setActiveBikeId] = useState<string>(BIKES[0].id);
  const [activeColorIndex, setActiveColorIndex] = useState<number>(0);

  // Filter bikes based on category
  const filteredBikes = BIKES.filter((b) => {
    if (activeCategory === 'All') return true;
    if (activeCategory === 'R-Series') return b.series === 'R-Series';
    if (activeCategory === 'MT-Series') return b.series === 'MT-Series';
    if (activeCategory === 'Scooters') return b.category === 'Scooters';
    if (activeCategory === 'Street') return b.series === 'FZ' || b.series === 'Touring' || b.series === 'Adventure';
    if (activeCategory === 'Electric') return b.category === 'Electric';
    return true;
  });

  // Ensure active bike is in filtered list or fallback
  const activeBike =
    filteredBikes.find((b) => b.id === activeBikeId) || filteredBikes[0] || BIKES[0];

  const handleSelectBike = (bike: Bike) => {
    setActiveBikeId(bike.id);
    setActiveColorIndex(0);
    if (onSelectBike) onSelectBike(bike);
  };

  const currentColor =
    activeBike.colors[activeColorIndex] || activeBike.colors[0] || { image: activeBike.featuredImage, name: 'Standard', hex: '#233bff' };

  return (
    <section id="showcase" className={styles.section}>
      <div className={styles.container}>
        {/* Section Header */}
        <SectionHeading
          badge="Yamaha Motor India Lineup"
          title="Flagship Machines & Digital Showroom"
          subtitle="Explore track-derived supersports, aggressive hyper nakeds, premium maxi scooters, and clean mobility."
          light
          align="split"
          action={
            <Link href="/motorcycles">
              <Button
                variant="whiteOutline"
                icon={<FiArrowRight size={16} />}
                className={styles.viewCatalogBtn}
              >
                View Full Catalogue
              </Button>
            </Link>
          }
        />

        {/* Category Filter Pills */}
        <div className={styles.filterBar}>
          {[
            { id: 'All', label: 'All Flagships' },
            { id: 'R-Series', label: 'Supersport (R-Series)' },
            { id: 'MT-Series', label: 'Hyper Naked (MT)' },
            { id: 'Scooters', label: 'Urban Maxi (Scooters)' },
            { id: 'Street', label: 'Street & Retro (FZ/XSR)' },
            { id: 'Electric', label: 'Clean Mobility (EV)' },
          ].map((cat) => (
            <button
              key={cat.id}
              aria-pressed={activeCategory === cat.id}
              className={clsx(
                styles.filterPill,
                activeCategory === cat.id && styles.activeFilterPill
              )}
              onClick={() => {
                setActiveCategory(cat.id as CategoryFilter);
                const nextList = BIKES.filter((b) => {
                  if (cat.id === 'All') return true;
                  if (cat.id === 'R-Series') return b.series === 'R-Series';
                  if (cat.id === 'MT-Series') return b.series === 'MT-Series';
                  if (cat.id === 'Scooters') return b.category === 'Scooters';
                  if (cat.id === 'Street') return b.series === 'FZ' || b.series === 'Touring' || b.series === 'Adventure';
                  if (cat.id === 'Electric') return b.category === 'Electric';
                  return true;
                });
                if (nextList.length > 0) {
                  setActiveBikeId(nextList[0].id);
                  setActiveColorIndex(0);
                }
              }}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Main Stage Display */}
        <div className={styles.stageGrid}>
          {/* Central Showcase Pedestal */}
          <div className={styles.pedestalStage}>
            <div className={styles.pedestalHeader}>
              <div>
                <div className={styles.badgeRow}>
                  <span className={styles.seriesBadge}>{activeBike.series}</span>
                  {activeBike.badge && (
                    <span className={styles.highlightBadge}>{activeBike.badge}</span>
                  )}
                </div>
                <h3 className={styles.bikeName}>{activeBike.name}</h3>
                <p className={styles.bikeTagline}>{activeBike.tagline}</p>
              </div>

              <div className={styles.priceCallout}>
                <span className={styles.priceLabel}>
                  {activeBike.formattedPrice.startsWith('₹') ? 'Indicative Starting Price' : 'Pricing Status'}
                </span>
                <span className={styles.priceVal}>{activeBike.formattedPrice}</span>
                <span className={styles.priceNote}>
                  {activeBike.priceNote || 'Ex-Showroom (Indicative). On-road prices vary by state and local RTO registration.'}
                </span>
              </div>
            </div>

            {/* Vehicle Visual Stage */}
            <div className={styles.vehicleStage}>
              <div className={styles.spotlightBackdrop} />
              <AnimatePresence>
                <motion.img
                  key={`${activeBike.id}-${activeColorIndex}`}
                  src={currentColor.image}
                  onError={(event) => {
                    if (event.currentTarget.src !== activeBike.featuredImage) {
                      event.currentTarget.src = activeBike.featuredImage;
                      event.currentTarget.alt = activeBike.name;
                    }
                  }}
                  alt={`${activeBike.name} - ${currentColor.name}`}
                  className={styles.vehicleRender}
                  initial={{ opacity: 0.6, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, position: 'absolute' }}
                  transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                />
              </AnimatePresence>
              <div className={styles.floorShadow} />
            </div>

            {/* Interactive Color Swatches & Action Bar */}
            <div className={styles.interactionRow}>
              <div className={styles.colorSelector}>
                <span className={styles.colorHeading}>Colorway: {currentColor.name}</span>
                <div className={styles.colorPills}>
                  {activeBike.colors.map((c, idx) => (
                    <button
                      key={c.name}
                      className={clsx(
                        styles.colorDot,
                        activeColorIndex === idx && styles.activeColorDot
                      )}
                      data-color={c.hex}
                      aria-pressed={activeColorIndex === idx}
                      onClick={() => setActiveColorIndex(idx)}
                      title={c.name}
                      aria-label={`Select color ${c.name}`}
                    />
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className={styles.actionGroup}>
                <Button
                  variant="racing"
                  icon={<FiCheckCircle size={16} />}
                  onClick={() => onBookNow && onBookNow(activeBike)}
                >
                  Book Test Ride
                </Button>
                <Link href={`/bike/${activeBike.id}`}>
                  <Button variant="whiteOutline">Model Specs</Button>
                </Link>
                <Link href={`/compare?b1=${activeBike.id}`}>
                  <Button
                    variant="outline"
                    icon={<FiSliders size={15} />}
                    className={styles.compareBtn}
                  >
                    Compare
                  </Button>
                </Link>
              </div>
            </div>

            {/* Live Telemetry Strip */}
            <button
              type="button"
              className={styles.statsToggle}
              aria-controls="machine-stats"
              aria-expanded={showStats}
              onClick={() => setShowStats(!showStats)}
            >
              Quick specs <span aria-hidden="true">{showStats ? '−' : '+'}</span>
            </button>
            <div id="machine-stats" className={styles.telemetryStrip} data-expanded={showStats}>
              <div className={styles.telemetryCol}>
                <span className={styles.telemetryVal}>{activeBike.specs.displacement}</span>
                <span className={styles.telemetryLbl}>Displacement</span>
              </div>
              <div className={styles.telemetryCol}>
                <span className={styles.telemetryVal}>{activeBike.power}</span>
                <span className={styles.telemetryLbl}>Peak Power</span>
              </div>
              <div className={styles.telemetryCol}>
                <span className={styles.telemetryVal}>{activeBike.torque}</span>
                <span className={styles.telemetryLbl}>Max Torque</span>
              </div>
              <div className={styles.telemetryCol}>
                <span className={styles.telemetryVal}>{activeBike.topSpeed}</span>
                <span className={styles.telemetryLbl}>Top Speed</span>
              </div>
              <div className={styles.telemetryCol}>
                <span className={styles.telemetryVal}>{activeBike.mileage}</span>
                <span className={styles.telemetryLbl}>Mileage (Approx)</span>
              </div>
            </div>
          </div>

          {/* Model Switcher Rail */}
          <div className={styles.modelRail}>
            <div className={styles.railHeader}>
              <span className={styles.railTitle}>Select Machine ({filteredBikes.length})</span>
              {filteredBikes.length > 1 && (
                <div className={styles.railControls}>
                  <button type="button" aria-label="Scroll to previous bike" onClick={() => scrollRail(-1)}>‹</button>
                  <button type="button" aria-label="Scroll to next bike" onClick={() => scrollRail(1)}>›</button>
                </div>
              )}
            </div>
            <div key={activeCategory} ref={rail} className={styles.railList} data-lenis-prevent-touch="">
              {filteredBikes.map((bike) => {
                const isSelected = bike.id === activeBike.id;
                return (
                  <button
                    key={bike.id}
                    aria-pressed={isSelected}
                    className={clsx(
                      styles.railCard,
                      isSelected && styles.activeRailCard
                    )}
                    onClick={() => handleSelectBike(bike)}
                  >
                    <div className={styles.railImgWrapper}>
                      <img
                        src={bike.featuredImage}
                        alt={bike.name}
                        className={styles.railImg}
                      />
                    </div>
                    <div className={styles.railInfo}>
                      <span className={styles.railSeries}>{bike.series}</span>
                      <h4 className={styles.railBikeName}>{bike.name}</h4>
                      <span className={styles.railPrice}>
                        {bike.formattedPrice.startsWith('₹') ? `${bike.formattedPrice} (Ex-Showroom)` : bike.formattedPrice}
                      </span>
                    </div>
                    {isSelected && <div className={styles.activeIndicatorBar} />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
