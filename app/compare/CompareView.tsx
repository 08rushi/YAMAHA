'use client';

import React, { Suspense, useState } from 'react';
import styles from './page.module.css';
import { Navbar } from '@/layouts/Navbar';
import { Footer } from '@/layouts/Footer';
import { CustomCursor } from '@/components/ui/CustomCursor';
import { PageHeroHeader } from '@/components/ui/PageHeroHeader';
import { BikeCompareMatrix } from '@/components/compare/BikeCompareMatrix';
import { Modal } from '@/components/ui/Modal';
import { useLenis } from '@/hooks/useLenis';

export default function CompareView() {
  useLenis();
  const [navModalOpen, setNavModalOpen] = useState(false);

  return (
    <main className={styles.main}>
      <CustomCursor />
      <Navbar onOpenTestRide={() => setNavModalOpen(true)} />

      <PageHeroHeader
        badgeText="Showroom Spec Matcher"
        title="Side-by-Side Model Comparison"
        subtitle="Evaluate engineering specifications, power-to-weight, fuel economy, and ex-showroom pricing side-by-side across Yamaha models."
        badgeColor="#233BFF"
      />

      <Suspense
        fallback={
          <div className={styles.fallbackContainer}>
            Loading Yamaha Comparison Matrix...
          </div>
        }
      >
        <BikeCompareMatrix />
      </Suspense>

      <Footer />

      {/* Nav-initiated Test Ride Preview Modal */}
      {navModalOpen && (
        <Modal
          isOpen={navModalOpen}
          onClose={() => setNavModalOpen(false)}
        />
      )}
    </main>
  );
}
