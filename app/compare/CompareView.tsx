'use client';

import React, { Suspense, useState } from 'react';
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
    <main style={{ minHeight: '100vh', background: '#080a0f', color: '#ffffff' }}>
      <CustomCursor />
      <Navbar onOpenTestRide={() => setNavModalOpen(true)} />

      <PageHeroHeader
        badgeText="Official Spec Matcher"
        title="Side-by-Side Model Comparison"
        subtitle="Evaluate engineering specifications, power-to-weight, fuel economy, and ex-showroom pricing side-by-side across Yamaha models."
        badgeColor="#233BFF"
      />

      <Suspense
        fallback={
          <div
            style={{
              minHeight: '400px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#a0aec0',
              fontSize: '0.95rem'
            }}
          >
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
