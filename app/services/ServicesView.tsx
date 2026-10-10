'use client';

import React, { useState } from 'react';
import { Navbar } from '@/layouts/Navbar';
import { Footer } from '@/layouts/Footer';
import { CustomCursor } from '@/components/ui/CustomCursor';
import { ServicesSection } from '@/sections/ServicesSection';
import { ServiceSlotChecker } from '@/components/services/ServiceSlotChecker';
import { SparePartsCatalog } from '@/components/services/SparePartsCatalog';
import { FAQSection } from '@/sections/FAQSection';
import { Modal } from '@/components/ui/Modal';
import { useLenis } from '@/hooks/useLenis';

export default function ServicesView() {
  useLenis();
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <main style={{ backgroundColor: '#080a0f', minHeight: '100vh', color: '#ffffff' }}>
      <CustomCursor />
      <Navbar onOpenTestRide={() => setModalOpen(true)} />

      {/* Hero Header */}
      <section
        style={{
          padding: '160px 2rem 60px 2rem',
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
            Yamaha Factory Aftersales & Parts Concierge
          </span>
          <h1
            style={{
              fontSize: '3.5rem',
              fontWeight: 900,
              margin: '1.5rem 0 1rem 0',
              fontFamily: 'var(--font-heading)',
            }}
          >
            White-Glove Ownership & Spare Parts
          </h1>
          <p style={{ fontSize: '1.2rem', color: 'rgba(255, 255, 255, 0.7)', maxWidth: '700px', margin: '0 auto' }}>
            Book periodic maintenance, check real-time service slot availability, order 100% factory OEM spare parts & telemetry diagnostics.
          </p>
        </div>
      </section>

      {/* Services Cards Overview */}
      <ServicesSection />

      {/* Real-time Service Slot Booking Tool */}
      <div style={{ padding: '3rem 1.5rem' }}>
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
