'use client';

import React, { useState } from 'react';
import { Navbar } from '@/layouts/Navbar';
import { Footer } from '@/layouts/Footer';
import { CustomCursor } from '@/components/ui/CustomCursor';
import { PageHeroHeader } from '@/components/ui/PageHeroHeader';
import { BikeCard } from '@/components/catalog/BikeCard';
import { BIKES, Bike } from '@/utils/bikeData';
import { Modal } from '@/components/ui/Modal';
import { useLenis } from '@/hooks/useLenis';
import { FiInfo } from 'react-icons/fi';

interface BikeCatalogViewProps {
  category: 'Motorcycles' | 'Scooters' | 'Electric';
  badgeText: string;
  heroTitle: string;
  heroSubtitle: string;
  badgeColor?: string;
}

export const BikeCatalogView: React.FC<BikeCatalogViewProps> = ({
  category,
  badgeText,
  heroTitle,
  heroSubtitle,
  badgeColor
}) => {
  useLenis();
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedBike, setSelectedBike] = useState<Bike>(BIKES[0]);

  const filteredBikes = BIKES.filter((b) => b.category === category);

  const handleBookRide = (bike: Bike) => {
    setSelectedBike(bike);
    setModalOpen(true);
  };

  return (
    <main style={{ backgroundColor: '#080a0f', minHeight: '100vh', color: '#ffffff' }}>
      <CustomCursor />
      <Navbar onOpenTestRide={() => setModalOpen(true)} />

      {/* Reusable Hero Header */}
      <PageHeroHeader
        badgeText={badgeText}
        title={heroTitle}
        subtitle={heroSubtitle}
        badgeColor={badgeColor}
      />

      {/* Responsive Grid Section */}
      <section style={{ padding: '2rem 1.5rem 5rem 1.5rem', maxWidth: '1380px', margin: '0 auto' }}>
        {/* Transparent Showroom Pricing & Stock Notice Banner */}
        <div
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.03)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: '12px',
            padding: '1.2rem 1.5rem',
            marginBottom: '2.5rem',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '12px',
            color: '#cbd5e0',
            fontSize: '0.85rem',
            lineHeight: 1.6
          }}
        >
          <FiInfo size={20} color="#5865f2" style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <strong style={{ color: '#ffffff' }}>Showroom Pricing & Stock Information:</strong> All listed prices are indicative ex-showroom figures. Final on-road pricing varies by regional RTO registration, mandatory insurance, road taxes, and optional accessories. Showroom allocation, colourway availability, and delivery timelines are confirmed upon direct enquiry.
          </div>
        </div>

        {/* Responsive Bike Cards Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: '2rem',
            alignItems: 'stretch'
          }}
        >
          {filteredBikes.map((bike) => (
            <div key={bike.id} style={{ display: 'flex' }}>
              <BikeCard bike={bike} onBookRide={handleBookRide} />
            </div>
          ))}
        </div>
      </section>

      <Footer />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} initialBike={selectedBike} />
    </main>
  );
};
