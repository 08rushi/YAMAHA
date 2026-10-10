'use client';

import React from 'react';
import { BikeCatalogView } from '@/components/catalog/BikeCatalogView';

export default function ScootersView() {
  return (
    <BikeCatalogView
      category="Scooters"
      badgeText="Urban Maxi & Hybrid Efficiency"
      heroTitle="Yamaha Premium Scooters"
      heroSubtitle="R15-derived VVA engines, lightweight Fi hybrid power assist, and maxi scooter comfort."
      badgeColor="#5865f2"
    />
  );
}
