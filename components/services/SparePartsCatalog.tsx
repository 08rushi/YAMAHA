'use client';

import React, { useState } from 'react';
import styles from './SparePartsCatalog.module.css';
import { FiSearch, FiInfo, FiX, FiCheck } from 'react-icons/fi';

interface SparePartItem {
  id: string;
  partNumber: string;
  name: string;
  category: 'Engine' | 'Braking' | 'Transmission' | 'Electrical';
  compatibleModels: string[];
  price: number;
  formattedPrice: string;
  statusText: string;
  description: string;
  image: string;
}

const SPARE_PARTS_DATA: SparePartItem[] = [
  {
    id: 'part-01',
    partNumber: '2FB-E2111-00 (Illustrative SKU)',
    name: 'VVA Intake Valve Set (Illustrative)',
    category: 'Engine',
    compatibleModels: ['R15 / MT-15 Platform (Unverified)'],
    price: 1850,
    formattedPrice: '₹1,850 (Indicative)',
    statusText: 'Illustrative Reference',
    description: 'Sample valve set reference for VVA engine maintenance. Compatibility and OEM number pending verification.',
    image: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=400&q=80'
  },
  {
    id: 'part-02',
    partNumber: 'B90-F5805-00 (Illustrative SKU)',
    name: 'Front Disc Brake Pad Set (Illustrative)',
    category: 'Braking',
    compatibleModels: ['R15 / MT-15 Platform (Unverified)'],
    price: 1450,
    formattedPrice: '₹1,450 (Indicative)',
    statusText: 'Illustrative Reference',
    description: 'Sample brake pad set for disc brake calipers. OEM part number and fitment to be confirmed at counter.',
    image: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=400&q=80'
  },
  {
    id: 'part-03',
    partNumber: 'B65-E4451-00 (Illustrative SKU)',
    name: 'High-Flow Air Filter Element (Illustrative)',
    category: 'Engine',
    compatibleModels: ['Aerox / R15 Platform (Unverified)'],
    price: 680,
    formattedPrice: '₹680 (Indicative)',
    statusText: 'Illustrative Reference',
    description: 'Air filtration element reference for intake maintenance. Specification pending verification.',
    image: 'https://images.unsplash.com/photo-1776963638301-513cbd37eadd?auto=format&fit=crop&w=400&q=80'
  },
  {
    id: 'part-04',
    partNumber: 'Reference SKU (Illustrative)',
    name: 'Bluetooth Telemetry Module (Illustrative)',
    category: 'Electrical',
    compatibleModels: ['Y-Connect Supported Models (Unverified)'],
    price: 3490,
    formattedPrice: '₹3,490 (Indicative)',
    statusText: 'Illustrative Reference',
    description: 'Illustrative telematics module for smartphone connectivity. Physical SKU to be confirmed with parts desk.',
    image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=400&q=80'
  },
  {
    id: 'part-05',
    partNumber: '94568-H2120-00 (Illustrative SKU)',
    name: 'Sealed Drive Chain & Sprocket Set (Illustrative)',
    category: 'Transmission',
    compatibleModels: ['155cc Platform (Unverified)'],
    price: 2850,
    formattedPrice: '₹2,850 (Indicative)',
    statusText: 'Illustrative Reference',
    description: 'Drive chain and sprocket replacement reference. Fitment and link count to be verified.',
    image: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=400&q=80'
  },
  {
    id: 'part-06',
    partNumber: '94700-00879-00 (Illustrative SKU)',
    name: 'Laser Iridium Spark Plug (Illustrative)',
    category: 'Electrical',
    compatibleModels: ['Single Cylinder 125-155cc (Unverified)'],
    price: 890,
    formattedPrice: '₹890 (Indicative)',
    statusText: 'Illustrative Reference',
    description: 'Sample spark plug reference for engine ignition maintenance. Heat range and SKU to be confirmed.',
    image: 'https://images.unsplash.com/photo-1769537754906-768648ce2d1e?auto=format&fit=crop&w=400&q=80'
  }
];

export const SparePartsCatalog: React.FC = () => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeEnquiryPart, setActiveEnquiryPart] = useState<SparePartItem | null>(null);

  const categories = ['All', 'Engine', 'Braking', 'Transmission', 'Electrical'];

  const filteredParts = SPARE_PARTS_DATA.filter((part) => {
    const matchesCategory = selectedCategory === 'All' || part.category === selectedCategory;
    const matchesSearch =
      part.name.toLowerCase().includes(search.toLowerCase()) ||
      part.partNumber.toLowerCase().includes(search.toLowerCase()) ||
      part.compatibleModels.some((m) => m.toLowerCase().includes(search.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  return (
    <div className={styles.container} id="spare-parts">
      <div className={styles.header}>
        <h2 style={{ fontSize: '2.2rem', fontWeight: 900, margin: '0 0 0.5rem 0' }}>
          Spare Parts & Maintenance Reference
        </h2>
        <p style={{ color: '#a0aec0', fontSize: '1rem', margin: '0 0 1rem 0' }}>
          Illustrative parts catalogue for reference only. OEM numbers, compatibility, availability, and retail pricing are unverified and subject to physical dealership counter confirmation.
        </p>
      </div>

      <div className={styles.searchBarRow}>
        <div className={styles.searchBox}>
          <FiSearch className={styles.searchIcon} size={18} />
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Search by part name, SKU number, or bike model (e.g. R15 V4, Brake Pads)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className={styles.categories}>
          {categories.map((cat) => (
            <button
              key={cat}
              className={`${styles.categoryPill} ${selectedCategory === cat ? styles.activePill : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.grid}>
        {filteredParts.map((part) => (
          <div key={part.id} className={styles.partCard}>
            <div className={styles.imgWrapper}>
              <img src={part.image} alt={part.name} className={styles.partImg} loading="lazy" />
              <span className={`${styles.stockBadge} ${styles.inStock}`}>
                {part.statusText}
              </span>
            </div>

            <div className={styles.cardBody}>
              <span className={styles.partSku}>Part Reference (Unverified): {part.partNumber}</span>
              <h4 className={styles.partName}>{part.name}</h4>
              <p className={styles.compatible}>
                Fitment: {part.compatibleModels.join(', ')}
              </p>

              <div className={styles.footerRow}>
                <span className={styles.price}>{part.formattedPrice}*</span>
                <button
                  type="button"
                  className={styles.orderBtn}
                  onClick={() => setActiveEnquiryPart(part)}
                  aria-label={`Enquire about ${part.name}`}
                >
                  Enquire Part
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Part Enquiry Demo Modal */}
      {activeEnquiryPart && (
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
          onClick={() => setActiveEnquiryPart(null)}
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
                Spare Part Reference Enquiry (Illustrative)
              </span>
              <button
                type="button"
                onClick={() => setActiveEnquiryPart(null)}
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

            <h3 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '0.5rem', color: '#ffffff' }}>
              {activeEnquiryPart.name}
            </h3>
            <p style={{ color: '#a0aec0', fontSize: '0.85rem', marginBottom: '1rem' }}>
              Reference SKU: <strong>{activeEnquiryPart.partNumber}</strong> | Price: <strong>{activeEnquiryPart.formattedPrice}*</strong>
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
              [Demonstration Mode: This is an illustrative front-end preview for "{activeEnquiryPart.name}". Displayed part numbers, specifications, fitment compatibility, and prices are unverified illustrations. Online ordering is not active. Dealership authorization, parts availability, and verified billing must be confirmed directly at the physical dealership counter once credentials and operations are confirmed.]
            </div>

            <button
              type="button"
              onClick={() => setActiveEnquiryPart(null)}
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
    </div>
  );
};
