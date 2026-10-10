'use client';

import React, { useState } from 'react';
import { Navbar } from '@/layouts/Navbar';
import { HeroSection } from '@/sections/HeroSection';
import { BikeCategories } from '@/sections/BikeCategories';
import { FeaturedBikes } from '@/sections/FeaturedBikes';
import { BikeDetailPreview } from '@/sections/BikeDetailPreview';
import { BikeChooser } from '@/sections/BikeChooser';
import { FinanceCalculator } from '@/sections/FinanceCalculator';
import { ServicesSection } from '@/sections/ServicesSection';
import { AccessoriesCarousel } from '@/sections/AccessoriesCarousel';
import { CompareBikes } from '@/sections/CompareBikes';
import { Testimonials } from '@/sections/Testimonials';
import { GallerySection } from '@/sections/GallerySection';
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
    <main style={{ minHeight: '100vh', position: 'relative' }}>
      {/* Custom Cursor */}
      <CustomCursor />

      {/* Header Navigation */}
      <Navbar onOpenTestRide={() => handleOpenTestRide()} />

      {/* Hero Section */}
      <HeroSection
        onExploreClick={() => {
          const el = document.getElementById('categories');
          el?.scrollIntoView({ behavior: 'smooth' });
        }}
        onBookRideClick={() => handleOpenTestRide()}
      />

      {/* Bike Categories */}
      <BikeCategories onSelectBike={(b) => setSelectedBike(b)} />

      {/* Featured Bikes */}
      <FeaturedBikes
        onSelectBike={(b) => setSelectedBike(b)}
        onBookNow={(b) => handleOpenTestRide(b)}
      />

      {/* Bike Detail Preview */}
      <BikeDetailPreview
        selectedBike={selectedBike}
        onBookRide={(b) => handleOpenTestRide(b)}
      />

      {/* Choose Your Bike Stagger Slider */}
      <BikeChooser onSelectBike={(b) => setSelectedBike(b)} />

      {/* Finance EMI Calculator */}
      <FinanceCalculator />

      {/* Ownership Services */}
      <ServicesSection />

      {/* Official Accessories */}
      <AccessoriesCarousel />

      {/* Side by Side Specs Comparison */}
      <CompareBikes />

      {/* Customer Testimonials */}
      <Testimonials />

      {/* Pinterest Lightbox Gallery */}
      <GallerySection />

      {/* Showroom Location & Facility */}
      <DealerLocator />

      {/* FAQ Accordion */}
      <FAQSection />

      {/* Luxury Footer */}
      <Footer />

      {/* Interactive Reservation Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialBike={selectedBike}
      />
    </main>
  );
}
