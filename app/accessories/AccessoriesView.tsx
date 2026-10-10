'use client';

import React, { useState } from 'react';
import { Navbar } from '@/layouts/Navbar';
import { Footer } from '@/layouts/Footer';
import { CustomCursor } from '@/components/ui/CustomCursor';
import { PageHeroHeader } from '@/components/ui/PageHeroHeader';
import { AccessoriesCarousel } from '@/sections/AccessoriesCarousel';
import { ACCESSORIES, Accessory } from '@/utils/accessoriesData';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useLenis } from '@/hooks/useLenis';
import { FiInfo, FiX, FiCheck } from 'react-icons/fi';

// Swiper imports
import { Swiper, SwiperSlide } from 'swiper/react';
import { Pagination, Navigation, Autoplay } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/navigation';

export default function AccessoriesView() {
  useLenis();
  const [modalOpen, setModalOpen] = useState(false);
  const [activeAccessory, setActiveAccessory] = useState<Accessory | null>(null);

  return (
    <main style={{ backgroundColor: '#080a0f', minHeight: '100vh', color: '#ffffff' }}>
      <CustomCursor />
      <Navbar onOpenTestRide={() => setModalOpen(true)} />

      {/* Hero Header */}
      <PageHeroHeader
        badgeText="Illustrative Gear & Merchandise"
        title="Accessories & Riding Gear Reference"
        subtitle="Illustrative catalogue of riding gear, consumables, and motorcycle protection accessories. Specifications and prices are unverified."
        badgeColor="#233BFF"
      />

      {/* Demonstration Notice Banner */}
      <div style={{ maxWidth: '1400px', margin: '2rem auto 0 auto', padding: '0 2rem' }}>
        <div
          style={{
            backgroundColor: 'rgba(35, 59, 255, 0.08)',
            border: '1px solid rgba(35, 59, 255, 0.25)',
            borderRadius: '12px',
            padding: '1.25rem 1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            color: 'rgba(255, 255, 255, 0.85)',
            fontSize: '0.88rem',
            lineHeight: 1.5
          }}
          role="region"
          aria-label="Demonstration Notice"
        >
          <FiInfo size={22} style={{ color: '#5865f2', flexShrink: 0 }} />
          <div>
            <strong style={{ display: 'block', color: '#8da4ff', marginBottom: '0.2rem' }}>
              Front-End Demonstration Mode
            </strong>
            Accessory items, images, and prices are displayed as illustrative front-end previews. Pictured items are illustrative representations and do not represent verified official Yamaha merchandise. E-commerce checkout, shopping cart storage, and online ordering are not available. Physical stock, official merchandise lines, and verified pricing must be confirmed directly at the dealership counter once credentials and operations are confirmed.
          </div>
        </div>
      </div>

      {/* Accessories Featured Carousel */}
      <AccessoriesCarousel />

      {/* Full Catalog Section */}
      <section style={{ padding: '2rem 2rem 6rem 2rem', maxWidth: '1400px', margin: '0 auto' }}>
        <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '2.5rem', textAlign: 'center' }}>
          Complete Accessories & Gear Catalogue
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
                  <div style={{ position: 'relative', height: '220px', backgroundColor: '#1a202c', overflow: 'hidden' }}>
                    <span
                      style={{
                        position: 'absolute',
                        top: '10px',
                        left: '10px',
                        backgroundColor: 'rgba(0, 0, 0, 0.75)',
                        color: '#cbd5e0',
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        padding: '3px 8px',
                        borderRadius: '4px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        zIndex: 2
                      }}
                    >
                      Illustrative Sample
                    </span>
                    <img
                      src={acc.image}
                      alt={acc.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      loading="lazy"
                    />
                  </div>
                  <div style={{ padding: '1.8rem' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#5865f2', textTransform: 'uppercase' }}>
                      {acc.category} {acc.badge ? `• ${acc.badge}` : ''}
                    </span>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: '6px 0 1rem 0', color: '#ffffff', lineHeight: 1.3 }}>
                      {acc.name}
                    </h3>
                  </div>
                </div>

                <div
                  style={{
                    padding: '0 1.8rem 1.8rem 1.8rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    borderTop: '1px solid rgba(255,255,255,0.06)',
                    paddingTop: '1rem'
                  }}
                >
                  <div>
                    <span style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', fontWeight: 800, color: '#ffffff' }}>
                      {acc.formattedPrice}*
                    </span>
                    <span style={{ display: 'block', fontSize: '0.72rem', color: '#a0aec0' }}>
                      Indicative / Unverified
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveAccessory(acc)}
                    style={{
                      padding: '0.65rem 1.25rem',
                      backgroundColor: '#233BFF',
                      border: 'none',
                      borderRadius: '8px',
                      color: '#ffffff',
                      fontSize: '0.85rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      transition: 'background 0.2s'
                    }}
                    aria-label={`Enquire about ${acc.name}`}
                  >
                    Enquire Item
                  </button>
                </div>
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </section>

      {/* Accessory Enquiry Demo Dialog */}
      {activeAccessory && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            backdropFilter: 'blur(10px)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem'
          }}
          onClick={() => setActiveAccessory(null)}
        >
          <div
            style={{
              backgroundColor: '#0f121a',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              borderRadius: '16px',
              maxWidth: '520px',
              width: '100%',
              padding: '2rem',
              color: '#ffffff',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.6)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#5865f2', textTransform: 'uppercase' }}>
                Accessory Enquiry Preview (Illustrative)
              </span>
              <button
                type="button"
                onClick={() => setActiveAccessory(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#a0aec0',
                  cursor: 'pointer',
                  padding: '4px'
                }}
                aria-label="Close dialog"
              >
                <FiX size={20} />
              </button>
            </div>

            <h3 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '0.5rem', color: '#ffffff' }}>
              {activeAccessory.name}
            </h3>
            <p style={{ color: '#a0aec0', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
              Category: <strong>{activeAccessory.category}</strong> | Indicative Price: <strong>{activeAccessory.formattedPrice} (Unverified)</strong>
            </p>

            <div
              style={{
                backgroundColor: 'rgba(245, 158, 11, 0.1)',
                border: '1px solid rgba(245, 158, 11, 0.3)',
                borderRadius: '10px',
                padding: '1rem',
                color: '#f59e0b',
                fontSize: '0.85rem',
                lineHeight: 1.5,
                marginBottom: '1.5rem'
              }}
            >
              <strong style={{ display: 'block', color: '#fbbf24', marginBottom: '0.25rem' }}>
                Front-End Demonstration Mode
              </strong>
              [Demonstration Mode: This is an enquiry preview for "{activeAccessory.name}". Pictured items and pricing are illustrative representations and are not verified official Yamaha products. Online checkout, cart persistence, and online ordering are not active. Physical stock, official gear lines, and verified pricing must be confirmed directly at the dealership counter once credentials and operations are confirmed.]
            </div>

            <button
              type="button"
              onClick={() => setActiveAccessory(null)}
              style={{
                width: '100%',
                padding: '0.85rem',
                backgroundColor: '#233BFF',
                border: 'none',
                borderRadius: '8px',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '0.9rem',
                cursor: 'pointer'
              }}
            >
              Close Preview
            </button>
          </div>
        </div>
      )}

      <Footer />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </main>
  );
}
