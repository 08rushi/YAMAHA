'use client';

import React from 'react';
import { BikeCatalogView } from '@/components/catalog/BikeCatalogView';

export default function ElectricView() {
  return (
    <BikeCatalogView
      category="Electric"
      badgeText="Zero Emissions • Future EV Mobility"
      heroTitle="Yamaha Electric Mobility"
      heroSubtitle="Swappable lithium-ion battery packs, direct-drive hub motors, and high-speed fast charging technology."
      badgeColor="#00E5FF"
    />
  );
}
