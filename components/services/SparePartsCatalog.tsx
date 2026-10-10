'use client';

import React, { useState } from 'react';
import styles from './SparePartsCatalog.module.css';
import { useApp } from '@/context/AppContext';
import { FiSearch, FiCheck, FiShoppingBag, FiInfo } from 'react-icons/fi';

export const SparePartsCatalog: React.FC = () => {
  const { spareParts, requestSparePartQuote, currentUser } = useApp();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [requestedId, setRequestedId] = useState<string | null>(null);

  const categories = ['All', 'Engine', 'Braking', 'Transmission', 'Electrical'];

  const filteredParts = spareParts.filter((part) => {
    const matchesCategory = selectedCategory === 'All' || part.category === selectedCategory;
    const matchesSearch =
      part.name.toLowerCase().includes(search.toLowerCase()) ||
      part.partNumber.toLowerCase().includes(search.toLowerCase()) ||
      part.compatibleModels.some((m) => m.toLowerCase().includes(search.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const handleOrderRequest = (partName: string, partId: string) => {
    requestSparePartQuote(partName, currentUser?.phone || '+91 98765 43210');
    setRequestedId(partId);
    setTimeout(() => {
      setRequestedId(null);
    }, 2500);
  };

  return (
    <div className={styles.container} id="spare-parts">
      <div className={styles.header}>
        <h2 style={{ fontSize: '2.2rem', fontWeight: 900, margin: '0 0 0.5rem 0' }}>
          Genuine Yamaha Spare Parts & Performance Catalog
        </h2>
        <p style={{ color: '#a0aec0', fontSize: '1rem', margin: 0 }}>
          100% Factory OEM Components, GYTR Racing Parts & Real-Time Stock Availability Tracker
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
              <img src={part.image} alt={part.name} className={styles.partImg} />
              <span
                className={`
                  ${styles.stockBadge}
                  ${part.stockStatus === 'In Stock' ? styles.inStock : ''}
                  ${part.stockStatus === 'Low Stock' ? styles.lowStock : ''}
                  ${part.stockStatus === 'Pre-Order Only' ? styles.preOrder : ''}
                `}
              >
                {part.stockStatus} ({part.stockQuantity})
              </span>
            </div>

            <div className={styles.cardBody}>
              <span className={styles.partSku}>OEM #: {part.partNumber}</span>
              <h4 className={styles.partName}>{part.name}</h4>
              <p className={styles.compatible}>
                Fits: {part.compatibleModels.join(', ')}
              </p>

              <div className={styles.footerRow}>
                <span className={styles.price}>{part.formattedPrice}</span>
                {requestedId === part.id ? (
                  <span style={{ fontSize: '0.78rem', color: '#00E676', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <FiCheck size={14} /> Requested!
                  </span>
                ) : (
                  <button
                    className={styles.orderBtn}
                    onClick={() => handleOrderRequest(part.name, part.id)}
                  >
                    Check & Order
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
