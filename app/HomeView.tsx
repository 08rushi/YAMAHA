'use client';

import React, { useState } from 'react';
import { Navbar } from '@/layouts/Navbar';
import { HomeHero } from '@/components/home/HomeHero';
import { HomeDiscovery } from '@/components/home/HomeDiscovery';
import { HomeHighlights } from '@/components/home/HomeHighlights';
import styles from './HomeView.module.css';
import { FlagshipShowcase } from '@/sections/FlagshipShowcase';
import { FinanceCalculator } from '@/sections/FinanceCalculator';
import { AccessoriesCarousel } from '@/sections/AccessoriesCarousel';
import { CompareBikes } from '@/sections/CompareBikes';
import { Testimonials } from '@/sections/Testimonials';
import { DealerLocator } from '@/sections/DealerLocator';
import { FAQSection } from '@/sections/FAQSection';
import { Footer } from '@/layouts/Footer';
import { CustomCursor } from '@/components/ui/CustomCursor';
import { Modal } from '@/components/ui/Modal';
import { useLenis } from '@/hooks/useLenis';
import { Bike, BIKES } from '@/utils/bikeData';

export default function HomeView() {
  useLenis(); // Initialize Lenis smooth scroll

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedBike, setSelectedBike] = useState<Bike>(BIKES[0]);

  const handleOpenTestRide = (bike?: Bike) => {
    if (bike) setSelectedBike(bike);
    setModalOpen(true);
  };

  return (
    <main className={styles.mainWrapper}>
      {/* Custom Cursor */}
      <CustomCursor />

      {/* Header Navigation */}
      <Navbar onOpenTestRide={() => handleOpenTestRide()} />

      <HomeHero onBookRide={() => handleOpenTestRide()} />

      <HomeDiscovery onBookRide={(b) => handleOpenTestRide(b)} />

      {/* Interactive model showcase (existing component) */}
      <FlagshipShowcase
        onSelectBike={(b) => setSelectedBike(b)}
        onBookNow={(b) => handleOpenTestRide(b)}
      />

      <CompareBikes />

      <FinanceCalculator />

      <HomeHighlights />

      <AccessoriesCarousel />

      {/* Customer Feedback & Delivery Moments (Verified Disclosures) */}
      <Testimonials />

      {/* Showroom Location, Facilities & Directions */}
      <DealerLocator />

      {/* Ownership & Model FAQs */}
      <FAQSection />

      {/* Luxury Showroom Footer */}
      <Footer />

      {/* Test Ride Reservation Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialBike={selectedBike}
      />
    </main>
  );
}
