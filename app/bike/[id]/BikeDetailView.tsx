'use client';

import React, { useState, use } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import styles from './page.module.css';
import { Navbar } from '@/layouts/Navbar';
import { Footer } from '@/layouts/Footer';
import { CustomCursor } from '@/components/ui/CustomCursor';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { BIKES } from '@/utils/bikeData';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { FinanceCalculator } from '@/sections/FinanceCalculator';
import { useLenis } from '@/hooks/useLenis';
import { FiChevronRight, FiCheckCircle, FiSliders } from 'react-icons/fi';
import { motion, AnimatePresence } from 'framer-motion';

export default function BikeDetailView({ params }: { params: Promise<{ id: string }> }) {
  useLenis();
  const resolvedParams = use(params);
  const bikeId = resolvedParams.id;

  const bike = BIKES.find((b) => b.id === bikeId);
  if (!bike) {
    notFound();
  }

  const [selectedColorIndex, setSelectedColorIndex] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);

  const hasColors = Boolean(bike.colors && bike.colors.length > 0);
  const currentColor = hasColors ? bike.colors[selectedColorIndex] || bike.colors[0] : null;
  const currentImage = currentColor?.image || bike.featuredImage;
  const isEV = bike.category === 'Electric';

  return (
    <main className={styles.main}>
      <CustomCursor />
      <Navbar onOpenTestRide={() => setModalOpen(true)} />

      {/* Breadcrumb Navigation */}
      <nav className={styles.breadcrumb} aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <FiChevronRight size={14} aria-hidden="true" />
        <Link href={`/${bike.category.toLowerCase()}`}>{bike.category}</Link>
        <FiChevronRight size={14} aria-hidden="true" />
        <span className={styles.activeCrumb}>{bike.name}</span>
      </nav>

      {/* Hero Detail Grid */}
      <section className={styles.heroDetail}>
        {/* Left Column - Turntable Stage & Swatches */}
        <div className={styles.stageWrapper}>
          <div className={styles.imgGallery}>
            <div
              className={`${styles.ambientGlow} ${isEV ? styles.ambientGlowEV : ''}`}
              aria-hidden="true"
            />
            <AnimatePresence mode="wait">
              <motion.img
                key={currentImage + selectedColorIndex}
                src={currentImage}
                alt={`${bike.name}${currentColor ? ` in ${currentColor.name}` : ''}`}
                className={styles.mainImg}
                initial={{ opacity: 0.6, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0.6 }}
                transition={{ duration: 0.35, ease: 'easeOut' }}
              />
            </AnimatePresence>
            <div className={styles.floorShadow} aria-hidden="true" />

            {bike.badge && (
              <span className={`${styles.modelBadge} ${isEV ? styles.modelBadgeEV : ''}`}>
                {bike.badge}
              </span>
            )}
          </div>

          {/* Colorway Finishes Selector */}
          {hasColors && (
            <div className={styles.colorPickerCard} role="group" aria-label="Available Colourway Finishes">
              <div className={styles.colorLabelGroup}>
                <span className={styles.colorPickerTitle}>Selected Finish</span>
                <span className={styles.colorPickerActiveName}>{currentColor?.name}</span>
              </div>
              <div className={styles.colorDots}>
                {bike.colors.map((c, idx) => (
                  <button
                    key={c.name}
                    type="button"
                    className={`${styles.dot} ${selectedColorIndex === idx ? styles.activeDot : ''}`}
                    data-color={c.hex}
                    onClick={() => setSelectedColorIndex(idx)}
                    title={c.name}
                    aria-label={`Select ${c.name} finish`}
                    aria-pressed={selectedColorIndex === idx}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column - Engineering Intel, Pricing & CTAs */}
        <div className={styles.infoCol}>
          <div className={styles.seriesHeader}>
            <span className={`${styles.seriesTag} ${isEV ? styles.seriesTagEV : ''}`}>
              {bike.series} • Precision Engineering
            </span>
          </div>

          <h1 className={styles.title}>{bike.name}</h1>
          <p className={styles.tagline}>{bike.tagline}</p>

          {/* Pricing Command Box */}
          <div className={styles.priceBox}>
            <div>
              <span className={styles.priceLabel}>
                {bike.price > 0 ? 'Ex-Showroom Price (Indicative)*' : 'Showroom Quotation on Enquiry*'}
              </span>
              <div className={styles.priceVal}>{bike.formattedPrice}</div>
            </div>
            <div className={styles.priceFinanceCol}>
              <span className={styles.financeBadge}>
                Showroom Finance Available
              </span>
              <span className={styles.financeSubtitle}>
                Indicative tenure & EMI plans on enquiry
              </span>
            </div>
          </div>

          <p className={styles.priceNotice}>
            *Indicative ex-showroom price. Final on-road cost includes mandatory RTO registration, road taxation, comprehensive insurance, and standard dealer handling. Showroom unit allocation, colourway inventory, and delivery timelines are verified upon direct enquiry.
          </p>

          <p className={styles.description}>
            {bike.description}
          </p>

          {/* 6-Point Engineering Telemetry Grid */}
          <div className={styles.specsGrid}>
            <div className={styles.specCard}>
              <span className={styles.specName}>Peak Power</span>
              <div className={styles.specVal}>{bike.power}</div>
            </div>
            <div className={styles.specCard}>
              <span className={styles.specName}>Torque</span>
              <div className={styles.specVal}>{bike.torque}</div>
            </div>
            <div className={styles.specCard}>
              <span className={styles.specName}>
                {isEV ? 'Top Speed (Claimed)' : 'Top Speed (Est.)'}
              </span>
              <div className={styles.specVal}>{bike.topSpeed}</div>
            </div>
            <div className={styles.specCard}>
              <span className={styles.specName}>
                {isEV ? 'Claimed Range' : 'Mileage (Approx)'}
              </span>
              <div className={styles.specVal}>{bike.mileage}</div>
            </div>
            <div className={styles.specCard}>
              <span className={styles.specName}>Kerb Weight</span>
              <div className={styles.specVal}>{bike.weight}</div>
            </div>
            <div className={styles.specCard}>
              <span className={styles.specName}>
                {isEV ? 'Battery Unit' : 'Fuel Tank'}
              </span>
              <div className={styles.specVal}>{bike.fuelTank}</div>
            </div>
          </div>

          <p className={styles.telemetryNotice}>
            *Top speed figures for ICE models are estimated road-test values; manufacturer does not publish official top-speed ratings. Mileage and range figures vary according to riding conditions and maintenance.
          </p>

          {/* Action CTAs */}
          <div className={styles.ctaGroup}>
            <Button
              variant="primary"
              icon={<FiCheckCircle size={18} />}
              onClick={() => setModalOpen(true)}
              className={styles.ctaBtn}
            >
              Request Test Ride
            </Button>
            <Link href={`/compare?bikes=${bike.id}`}>
              <Button
                variant="whiteOutline"
                icon={<FiSliders size={16} />}
                className={styles.ctaBtn}
              >
                Compare Model Specs
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Deep Technical Specifications Table */}
      <section className={styles.sectionBlock}>
        <SectionHeading
          badge="Factory Specifications"
          title={`${bike.name} Technical Specifications`}
          subtitle="Standard manufacturer vehicle specifications. Technical metrics are indicative and subject to official manufacturer revisions."
        />

        <div className={styles.specTableContainer}>
          <table className={styles.specTable}>
            <tbody>
              <tr>
                <td className={styles.tableLabel}>Engine Architecture</td>
                <td className={styles.tableVal}>{bike.engine}</td>
              </tr>
              <tr>
                <td className={styles.tableLabel}>Displacement</td>
                <td className={styles.tableVal}>{bike.specs.displacement}</td>
              </tr>
              <tr>
                <td className={styles.tableLabel}>Cylinder Configuration</td>
                <td className={styles.tableVal}>{bike.specs.cylinders}</td>
              </tr>
              <tr>
                <td className={styles.tableLabel}>Braking Hardware</td>
                <td className={styles.tableVal}>{bike.specs.brakes}</td>
              </tr>
              <tr>
                <td className={styles.tableLabel}>Suspension Setup</td>
                <td className={styles.tableVal}>{bike.specs.suspension}</td>
              </tr>
              <tr>
                <td className={styles.tableLabel}>Transmission / Gearbox</td>
                <td className={styles.tableVal}>{bike.specs.gearbox}</td>
              </tr>
              <tr>
                <td className={styles.tableLabel}>Seat Height</td>
                <td className={styles.tableVal}>{bike.specs.seatHeight}</td>
              </tr>
              <tr>
                <td className={styles.tableLabel}>Fuel / Battery Capacity</td>
                <td className={styles.tableVal}>{bike.fuelTank}</td>
              </tr>
              <tr>
                <td className={styles.tableLabel}>Total Kerb Weight</td>
                <td className={styles.tableVal}>{bike.weight}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Pre-filled Finance Consultation Form */}
      <FinanceCalculator initialBikeId={bike.id} />

      <Footer />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} initialBike={bike} />
    </main>
  );
}
