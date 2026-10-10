'use client';

import React, { useState, use } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import styles from './page.module.css';
import { Navbar } from '@/layouts/Navbar';
import { Footer } from '@/layouts/Footer';
import { CustomCursor } from '@/components/ui/CustomCursor';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { BIKES, Bike } from '@/utils/bikeData';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { FinanceCalculator } from '@/sections/FinanceCalculator';
import { useLenis } from '@/hooks/useLenis';
import { FiChevronRight, FiCheckCircle } from 'react-icons/fi';
import { motion } from 'framer-motion';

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

  const currentColor = bike.colors[selectedColorIndex] || bike.colors[0];

  return (
    <main className={styles.main}>
      <CustomCursor />
      <Navbar onOpenTestRide={() => setModalOpen(true)} />

      {/* Breadcrumb */}
      <div className={styles.breadcrumb}>
        <Link href="/">Home</Link>
        <FiChevronRight size={14} />
        <Link href={`/${bike.category.toLowerCase()}`}>{bike.category}</Link>
        <FiChevronRight size={14} />
        <span>{bike.name}</span>
      </div>

      {/* Hero Detail Grid */}
      <section className={styles.heroDetail}>
        {/* Left Column - Image & Colorway */}
        <div className={styles.imgGallery}>
          <motion.img
            key={currentColor.image + selectedColorIndex}
            src={currentColor.image}
            alt={bike.name}
            className={styles.mainImg}
            initial={{ opacity: 0.5, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
          />

          <div className={styles.colorPicker}>
            <span style={{ fontSize: '0.8rem', color: 'rgba(255, 255, 255, 0.7)', textTransform: 'uppercase' }}>
              Colorway: {currentColor.name}
            </span>
            <div className={styles.colorDots}>
              {bike.colors.map((c, idx) => (
                <button
                  key={c.name}
                  className={`${styles.dot} ${selectedColorIndex === idx ? styles.activeDot : ''}`}
                  style={{ backgroundColor: c.hex }}
                  onClick={() => setSelectedColorIndex(idx)}
                  title={c.name}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Right Column - Info & Telemetry */}
        <div className={styles.infoCol}>
          <span className={styles.badge}>{bike.series} • Model Details</span>
          <h1 className={styles.title}>{bike.name}</h1>
          <p className={styles.tagline}>{bike.tagline}</p>

          <div className={styles.priceBox}>
            <div>
              <span className={styles.priceLabel}>{bike.price > 0 ? 'Indicative Ex-Showroom Price' : 'Showroom Quotation'}</span>
              <div className={styles.priceVal}>{bike.formattedPrice}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <span style={{ fontSize: '0.85rem', color: '#5865f2', fontWeight: '700', display: 'block' }}>
                Financing Consultation Available
              </span>
              <span style={{ fontSize: '0.72rem', color: '#718096' }}>
                Indicative tenure & EMI plans on enquiry
              </span>
            </div>
          </div>
          <p style={{ fontSize: '0.78rem', color: '#718096', marginTop: '-1.4rem', marginBottom: '1.5rem', lineHeight: 1.5 }}>
            *Ex-showroom price. Final on-road cost includes mandatory RTO registration, road tax, comprehensive insurance, and standard dealer handling. Showroom stock and delivery timelines are confirmed upon enquiry.
          </p>

          <p style={{ fontSize: '0.95rem', color: '#4a5568', lineHeight: '1.7', marginBottom: '2rem' }}>
            {bike.description}
          </p>

          {/* Specs Matrix Grid */}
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
                {bike.category === 'Electric' ? 'Top Speed (Claimed)' : 'Top Speed (Est.)'}
              </span>
              <div className={styles.specVal}>{bike.topSpeed}</div>
            </div>
            <div className={styles.specCard}>
              <span className={styles.specName}>Mileage / Range</span>
              <div className={styles.specVal}>{bike.mileage}</div>
            </div>
            <div className={styles.specCard}>
              <span className={styles.specName}>Weight</span>
              <div className={styles.specVal}>{bike.weight}</div>
            </div>
            <div className={styles.specCard}>
              <span className={styles.specName}>Fuel Tank</span>
              <div className={styles.specVal}>{bike.fuelTank}</div>
            </div>
          </div>

          <p style={{ fontSize: '0.75rem', color: '#718096', margin: '0.75rem 0 1.5rem 0', lineHeight: 1.4 }}>
            *Top speed figures for petrol models are third-party road test estimates; manufacturer does not publish official top speed ratings. Mileage and range figures vary by riding conditions.
          </p>

          <div className={styles.ctaGroup}>
            <Button variant="primary" icon={<FiCheckCircle size={18} />} onClick={() => setModalOpen(true)}>
              Request Test Ride
            </Button>
            <Link href="/compare">
              <Button variant="outline">Compare Specs</Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Full Telemetry Spec Table */}
      <section className={styles.sectionBlock}>
        <SectionHeading
          badge="Technical Specifications"
          title={`${bike.name} Specifications`}
          subtitle="Standard manufacturer vehicle specifications. Technical metrics are indicative and subject to manufacturer updates."
        />

        <table className={styles.specTable}>
          <tbody>
            <tr>
              <td className={styles.tableLabel}>Engine Type</td>
              <td className={styles.tableVal}>{bike.engine}</td>
            </tr>
            <tr>
              <td className={styles.tableLabel}>Displacement</td>
              <td className={styles.tableVal}>{bike.specs.displacement}</td>
            </tr>
            <tr>
              <td className={styles.tableLabel}>Cylinder Config</td>
              <td className={styles.tableVal}>{bike.specs.cylinders}</td>
            </tr>
            <tr>
              <td className={styles.tableLabel}>Braking System</td>
              <td className={styles.tableVal}>{bike.specs.brakes}</td>
            </tr>
            <tr>
              <td className={styles.tableLabel}>Front Suspension</td>
              <td className={styles.tableVal}>{bike.specs.suspension}</td>
            </tr>
            <tr>
              <td className={styles.tableLabel}>Transmission</td>
              <td className={styles.tableVal}>{bike.specs.gearbox}</td>
            </tr>
            <tr>
              <td className={styles.tableLabel}>Seat Height</td>
              <td className={styles.tableVal}>{bike.specs.seatHeight}</td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* Pre-filled Finance Consultation Form */}
      <FinanceCalculator initialBikeId={bike.id} />

      <Footer />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} initialBike={bike} />
    </main>
  );
}
