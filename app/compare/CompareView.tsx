'use client';

import React from 'react';
import { Navbar } from '@/layouts/Navbar';
import { Footer } from '@/layouts/Footer';
import { BikeCompareMatrix } from '@/components/compare/BikeCompareMatrix';

export default function CompareView() {
  return (
    <main style={{ minHeight: '100vh', background: '#080a0f' }}>
      <Navbar />
      <div style={{ paddingTop: '2rem' }}>
        <BikeCompareMatrix />
      </div>
      <Footer />
    </main>
  );
}
