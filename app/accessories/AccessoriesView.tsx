'use client';

import React, { useState } from 'react';
import { Navbar } from '@/layouts/Navbar';
import { Footer } from '@/layouts/Footer';
import { CustomCursor } from '@/components/ui/CustomCursor';
import { AccessoriesCarousel } from '@/sections/AccessoriesCarousel';
import { ACCESSORIES } from '@/utils/accessoriesData';
import { Button } from '@/components/ui/Button';
import { FiShoppingBag } from 'react-icons/fi';
import { Modal } from '@/components/ui/Modal';
import { useLenis } from '@/hooks/useLenis';

// Swiper imports
import { Swiper, SwiperSlide } from 'swiper/react';
import { Pagination, Navigation, Autoplay } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/navigation';

export default function AccessoriesView() {
  useLenis();
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <main style={{ backgroundColor: '#080a0f', minHeight: '100vh', color: '#ffffff' }}>
      <CustomCursor />
      <Navbar onOpenTestRide={() => setModalOpen(true)} />

      {/* Hero Header */}
      <section
        style={{
          padding: '160px 2rem 80px 2rem',
          backgroundColor: '#0f121a',
          color: '#ffffff',
          textAlign: 'center',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)'
        }}
      >
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
          <span
            style={{
              padding: '6px 16px',
              backgroundColor: 'rgba(35, 59, 255, 0.2)',
              color: '#5865f2',
              borderRadius: '999px',
              fontSize: '0.8rem',
              fontWeight: 800,
              letterSpacing: '0.15em',
              textTransform: 'uppercase',
            }}
          >
            GYTR Factory Racing & Apparel
          </span>
          <h1
            style={{
              fontSize: '3.5rem',
              fontWeight: 900,
              margin: '1.5rem 0 1rem 0',
              fontFamily: 'var(--font-heading)',
            }}
          >
            Official Accessories & Riding Gear
          </h1>
          <p style={{ fontSize: '1.2rem', color: 'rgba(255, 255, 255, 0.7)', maxWidth: '700px', margin: '0 auto' }}>
            Akrapovič titanium exhaust systems, carbon fiber helmets, CE Level 2 leather suits, and Bluetooth telematics.
          </p>
        </div>
      </section>

      {/* Accessories Carousel 1 */}
      <AccessoriesCarousel />

      {/* Full Slider for Complete Performance Catalog */}
      <section style={{ padding: '4rem 2rem 6rem 2rem', maxWidth: '1400px', margin: '0 auto' }}>
        <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '2.5rem', textAlign: 'center' }}>
          Complete Performance Catalog
        </h2>

        <Swiper
          modules={[Pagination, Navigation, Autoplay]}
          spaceBetween={30}
          slidesPerView={1}
          autoplay={{ delay: 4500, disableOnInteraction: false }}
          pagination={{ clickable: true }}
          navigation={true}
          breakpoints={{
            640: { slidesPerView: 1.5 },
            768: { slidesPerView: 2 },
            1200: { slidesPerView: 3 },
          }}
          style={{ paddingBottom: '3.5rem' }}
        >
          {ACCESSORIES.map((acc) => (
            <SwiperSlide key={acc.id} style={{ height: 'auto', display: 'flex' }}>
              <div
                style={{
                  backgroundColor: '#0f121a',
                  borderRadius: '16px',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  overflow: 'hidden',
                  boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  width: '100%'
                }}
              >
                <div>
                  <div style={{ height: '220px', backgroundColor: '#1a202c', overflow: 'hidden' }}>
                    <img src={acc.image} alt={acc.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <div style={{ padding: '1.8rem' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#5865f2', textTransform: 'uppercase' }}>
                      {acc.category}
                    </span>
                    <h3 style={{ fontSize: '1.3rem', fontWeight: 800, margin: '6px 0 1rem 0', color: '#ffffff' }}>{acc.name}</h3>
                  </div>
                </div>

                <div style={{ padding: '0 1.8rem 1.8rem 1.8rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '1rem' }}>
                  <span style={{ fontFamily: 'var(--font-heading)', fontSize: '1.3rem', fontWeight: 800, color: '#ffffff' }}>{acc.formattedPrice}</span>
                  <Button variant="primary" icon={<FiShoppingBag size={16} />}>
                    Buy Now
                  </Button>
                </div>
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </section>

      <Footer />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </main>
  );
}
