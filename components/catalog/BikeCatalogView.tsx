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

// Swiper imports
import { Swiper, SwiperSlide } from 'swiper/react';
import { Pagination, Navigation, Autoplay } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/navigation';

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

      {/* Interactive Swiper Slider of Cards */}
      <section style={{ padding: '5rem 2rem 7rem 2rem', maxWidth: '1400px', margin: '0 auto' }}>
        <Swiper
          modules={[Pagination, Navigation, Autoplay]}
          spaceBetween={30}
          slidesPerView={1}
          autoplay={{ delay: 5000, disableOnInteraction: false }}
          pagination={{ clickable: true }}
          navigation={true}
          breakpoints={{
            640: { slidesPerView: 1.5 },
            768: { slidesPerView: 2 },
            1200: { slidesPerView: 3 },
          }}
          style={{ paddingBottom: '4rem', paddingLeft: '0.5rem', paddingRight: '0.5rem' }}
        >
          {filteredBikes.map((bike) => (
            <SwiperSlide key={bike.id} style={{ height: 'auto', display: 'flex' }}>
              <div style={{ width: '100%', display: 'flex' }}>
                <BikeCard bike={bike} onBookRide={handleBookRide} />
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </section>

      <Footer />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} initialBike={selectedBike} />
    </main>
  );
};
