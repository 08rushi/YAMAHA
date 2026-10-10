'use client';

import React from 'react';
import { BikeCatalogView } from '@/components/catalog/BikeCatalogView';

export default function MotorcyclesView() {
  return (
    <BikeCatalogView
      category="Motorcycles"
      badgeText="Yamaha Supersports & Nakeds"
      heroTitle="Motorcycle Lineup"
      heroSubtitle="From MotoGP track supremacy in the YZF-R1M to torque-loaded street fighters in the MT series."
      badgeColor="#5865f2"
    />
  );
}
