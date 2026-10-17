'use client';

import React, { useState } from 'react';
import styles from './page.module.css';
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
    <main className={styles.main}>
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
      <div className={styles.noticeContainer}>
        <div
          className={styles.noticeBox}
          role="region"
          aria-label="Demonstration Notice"
        >
          <FiInfo size={22} className={styles.noticeIcon} />
          <div>
            <strong className={styles.noticeHeading}>
              Front-End Demonstration Mode
            </strong>
            Service appointment requests and spare parts lookups presented on this page are front-end previews. Workshop scheduling, parts availability, and dealership authorization status are subject to physical showroom verification.
          </div>
        </div>
      </div>

      {/* Services Cards Overview */}
      <ServicesSection hideHeading />

      {/* Service Slot Booking Tool */}
      <div className={styles.slotCheckerWrapper}>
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
