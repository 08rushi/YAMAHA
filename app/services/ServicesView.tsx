'use client';

import React, { useState } from 'react';
import { Navbar } from '@/layouts/Navbar';
import { Footer } from '@/layouts/Footer';
import { CustomCursor } from '@/components/ui/CustomCursor';
import { PageHeroHeader } from '@/components/ui/PageHeroHeader';
import { ServicesSection } from '@/sections/ServicesSection';
import { ServiceSlotChecker } from '@/components/services/ServiceSlotChecker';
import { SparePartsCatalog } from '@/components/services/SparePartsCatalog';
import { FAQSection } from '@/sections/FAQSection';
import { Modal } from '@/components/ui/Modal';
import { useLenis } from '@/hooks/useLenis';
import { FiInfo } from 'react-icons/fi';

export default function ServicesView() {
  useLenis();
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <main style={{ backgroundColor: '#080a0f', minHeight: '100vh', color: '#ffffff' }}>
      <CustomCursor />
      <Navbar onOpenTestRide={() => setModalOpen(true)} />

      {/* Reusable Page Hero Header */}
      <PageHeroHeader
        badgeText="Workshop Care & Maintenance"
        title="Yamaha Service & Maintenance"
        subtitle="Scheduled maintenance overview, spare parts reference, and workshop appointment booking previews."
        badgeColor="#233BFF"
      />

      {/* Demonstration Notice Banner */}
      <div style={{ maxWidth: '1200px', margin: '2rem auto 0 auto', padding: '0 1.5rem' }}>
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
            Service appointment requests and spare parts lookups presented on this page are front-end previews. Workshop scheduling, parts availability, and dealership authorization status are subject to physical showroom verification.
          </div>
        </div>
      </div>

      {/* Services Cards Overview */}
      <ServicesSection />

      {/* Service Slot Booking Tool */}
      <div style={{ padding: '2rem 1.5rem' }}>
        <ServiceSlotChecker />
      </div>

      {/* Spare Parts Catalog & Availability Search */}
      <SparePartsCatalog />

      <FAQSection />

      <Footer />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </main>
  );
}
