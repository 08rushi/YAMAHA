'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { Navbar } from '@/layouts/Navbar';
import { Footer } from '@/layouts/Footer';
import { CustomCursor } from '@/components/ui/CustomCursor';
import { PageHeroHeader } from '@/components/ui/PageHeroHeader';
import { BikeCard } from '@/components/catalog/BikeCard';
import { BIKES, Bike } from '@/utils/bikeData';
import { Modal } from '@/components/ui/Modal';
import { useLenis } from '@/hooks/useLenis';
import { FiInfo, FiSearch, FiSliders } from 'react-icons/fi';
import styles from './BikeCatalogView.module.css';

interface BikeCatalogViewProps {
  category: 'Motorcycles' | 'Scooters' | 'Electric';
  badgeText: string;
  heroTitle: string;
  heroSubtitle: string;
  badgeColor?: string;
}

export const BikeCatalogView: React.FC<BikeCatalogViewProps> = ({
  category,
  badgeText,
  heroTitle,
  heroSubtitle,
  badgeColor
}) => {
  useLenis();
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedBike, setSelectedBike] = useState<Bike>(BIKES[0]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSeries, setSelectedSeries] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');

  // Category pool
  const categoryBikes = useMemo(() => {
    return BIKES.filter((b) => b.category === category);
  }, [category]);

  // Available series in this category
  const availableSeries = useMemo(() => {
    const seriesSet = new Set(categoryBikes.map((b) => b.series));
    return ['All', ...Array.from(seriesSet)];
  }, [categoryBikes]);

  // Filtered and sorted machines
  const processedBikes = useMemo(() => {
    let result = [...categoryBikes];

    // Filter by sub-series
    if (selectedSeries !== 'All') {
      result = result.filter((b) => b.series === selectedSeries);
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (b) =>
          b.name.toLowerCase().includes(q) ||
          b.tagline.toLowerCase().includes(q) ||
          b.series.toLowerCase().includes(q) ||
          b.engine.toLowerCase().includes(q)
      );
    }

    // Sorting
    if (sortBy === 'price-asc') {
      result.sort((a, b) => {
        if (a.price === 0) return 1;
        if (b.price === 0) return -1;
        return a.price - b.price;
      });
    } else if (sortBy === 'price-desc') {
      result.sort((a, b) => {
        if (a.price === 0) return 1;
        if (b.price === 0) return -1;
        return b.price - a.price;
      });
    }

    return result;
  }, [categoryBikes, selectedSeries, searchQuery, sortBy]);

  const handleBookRide = (bike: Bike) => {
    setSelectedBike(bike);
    setModalOpen(true);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedSeries('All');
    setSortBy('featured');
  };

  const isEV = category === 'Electric';

  return (
    <main className={styles.container}>
      <CustomCursor />
      <Navbar onOpenTestRide={() => setModalOpen(true)} />

      {/* Hero Header */}
      <PageHeroHeader
        badgeText={badgeText}
        title={heroTitle}
        subtitle={heroSubtitle}
        badgeColor={badgeColor}
      />

      <section className={styles.catalogSection}>
        {/* Category Segment Switcher */}
        <nav className={styles.segmentNav} aria-label="Showroom Categories">
          <Link
            href="/motorcycles"
            className={`${styles.segmentLink} ${category === 'Motorcycles' ? styles.segmentLinkActive : ''}`}
          >
            Motorcycles ({BIKES.filter((b) => b.category === 'Motorcycles').length})
          </Link>
          <Link
            href="/scooters"
            className={`${styles.segmentLink} ${category === 'Scooters' ? styles.segmentLinkActive : ''}`}
          >
            Scooters ({BIKES.filter((b) => b.category === 'Scooters').length})
          </Link>
          <Link
            href="/electric"
            className={`${styles.segmentLink} ${
              category === 'Electric' ? styles.segmentLinkActiveEV : ''
            }`}
          >
            Electric EV ({BIKES.filter((b) => b.category === 'Electric').length})
          </Link>
        </nav>

        {/* Showroom Pricing & Stock Transparency Banner */}
        <aside
          className={`${styles.noticeBanner} ${isEV ? styles.noticeBannerEV : ''}`}
          aria-label="Showroom Pricing Disclaimer"
        >
          <FiInfo
            size={20}
            className={`${styles.noticeIcon} ${isEV ? styles.noticeIconEV : ''}`}
            aria-hidden="true"
          />
          <div>
            <strong className={styles.noticeStrong}>Showroom Allocation & Pricing Notice:</strong> All listed prices are indicative ex-showroom figures. Final on-road pricing varies by regional state RTO registration, mandatory insurance, road taxation, and dealer accessory fitment. Showroom unit allocation, colourway inventory, and delivery timelines are confirmed upon direct enquiry.
          </div>
        </aside>

        {/* Toolbar: Search, Series Chips, Sorting */}
        <div className={styles.toolbar}>
          <div className={styles.leftControls}>
            <div className={styles.searchWrapper}>
              <FiSearch size={16} className={styles.searchIcon} aria-hidden="true" />
              <input
                type="text"
                placeholder={`Search ${category.toLowerCase()} by name, tech or series...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={styles.searchInput}
                aria-label={`Search ${category}`}
              />
            </div>

            {/* Sub-series chips */}
            {availableSeries.length > 2 && (
              <div className={styles.seriesChips} role="group" aria-label="Filter by series">
                {availableSeries.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSelectedSeries(s)}
                    className={`${styles.chipBtn} ${selectedSeries === s ? styles.activeChip : ''}`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className={styles.rightControls}>
            <div className={styles.sortWrapper}>
              <FiSliders size={14} color="#64748b" aria-hidden="true" />
              <label htmlFor="sort-select" className={styles.sortLabel}>
                Sort:
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className={styles.sortSelect}
              >
                <option value="featured">Featured Lineup</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Status bar */}
        <div className={styles.statusRow}>
          <span className={styles.modelCount}>
            Showing <strong className={styles.modelCountHighlight}>{processedBikes.length}</strong>{' '}
            of {categoryBikes.length} {category}
          </span>
          {(searchQuery || selectedSeries !== 'All' || sortBy !== 'featured') && (
            <button
              type="button"
              onClick={handleResetFilters}
              className={styles.clearFilterBtn}
            >
              Reset Filters
            </button>
          )}
        </div>

        {/* Cards Grid or Empty State */}
        {processedBikes.length > 0 ? (
          <div className={styles.grid}>
            {processedBikes.map((bike) => (
              <BikeCard key={bike.id} bike={bike} onBookRide={handleBookRide} />
            ))}
          </div>
        ) : (
          <div className={styles.emptyState}>
            <h4 className={styles.emptyTitle}>No matching {category.toLowerCase()} found</h4>
            <p className={styles.emptyText}>
              No models match &ldquo;{searchQuery}&rdquo;. Try clearing filters or searching for another keyword.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className={styles.chipBtn}
            >
              View Full {category} Lineup
            </button>
          </div>
        )}
      </section>

      <Footer />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} initialBike={selectedBike} />
    </main>
  );
};
