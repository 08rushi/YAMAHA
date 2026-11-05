'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { FiArrowRight, FiInfo, FiSearch } from 'react-icons/fi';
import { Navbar } from '@/layouts/Navbar';
import { Footer } from '@/layouts/Footer';
import { CustomCursor } from '@/components/ui/CustomCursor';
import { Modal } from '@/components/ui/Modal';
import { useLenis } from '@/hooks/useLenis';
import { BIKES, type Bike } from '@/utils/bikeData';
import { MotorcycleCard } from './MotorcycleCard';
import styles from './MotorcycleCatalog.module.css';

type SortKey = 'featured' | 'price-asc' | 'price-desc';

const MOTORCYCLES = BIKES.filter((b) => b.category === 'Motorcycles');
const SERIES = ['All', ...Array.from(new Set(MOTORCYCLES.map((b) => b.series)))];

function matches(bike: Bike, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [bike.name, bike.tagline, bike.series, bike.engine, bike.specs.displacement, bike.power]
    .some((v) => v.toLowerCase().includes(q));
}

// Unknown prices (0) always sort last regardless of direction.
function byPrice(dir: 1 | -1) {
  return (a: Bike, b: Bike) => {
    const aKnown = a.price > 0;
    const bKnown = b.price > 0;
    if (!aKnown && !bKnown) return 0;
    if (!aKnown) return 1;
    if (!bKnown) return -1;
    return (a.price - b.price) * dir;
  };
}

export const MotorcycleCatalog: React.FC = () => {
  useLenis();
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedBike, setSelectedBike] = useState<Bike>(MOTORCYCLES[0] ?? BIKES[0]);
  const [query, setQuery] = useState('');
  const [series, setSeries] = useState('All');
  const [sortBy, setSortBy] = useState<SortKey>('featured');

  const results = useMemo(() => {
    const list = MOTORCYCLES.filter((b) => (series === 'All' || b.series === series) && matches(b, query));
    if (sortBy === 'price-asc') list.sort(byPrice(1));
    if (sortBy === 'price-desc') list.sort(byPrice(-1));
    return list;
  }, [query, series, sortBy]);

  const filtered = query.trim() !== '' || series !== 'All' || sortBy !== 'featured';
  const reset = () => { setQuery(''); setSeries('All'); setSortBy('featured'); };
  const openRide = (bike?: Bike) => {
    if (bike) setSelectedBike(bike);
    setModalOpen(true);
  };

  return (
    <main className={styles.page}>
      <CustomCursor />
      <Navbar onOpenTestRide={() => openRide()} />

      <header className={styles.hero}>
        <div className={styles.heroInner}>
          <nav aria-label="Breadcrumb" className={styles.crumbs}>
            <Link href="/">Home</Link> <span aria-hidden="true">/</span> <span>Motorcycles</span>
          </nav>
          <h1 className={styles.heroTitle}>Yamaha Motorcycles</h1>
          <p className={styles.heroText}>
            From the R-Series supersport range to the MT-Series street naked and everyday FZ bikes — compare
            specifications and book a test ride at Unique Yamaha, Pune.
          </p>
          <ul className={styles.stats} aria-label="Catalogue summary">
            <li><strong>{MOTORCYCLES.length}</strong> models</li>
            <li><strong>{SERIES.length - 1}</strong> series</li>
            <li><strong>Test rides</strong> on request</li>
          </ul>
          <nav className={styles.switcher} aria-label="Vehicle categories">
            <span className={styles.switchActive} aria-current="page">Motorcycles</span>
            <Link href="/scooters">Scooters</Link>
            <Link href="/electric">Electric</Link>
            <Link href="/compare">Compare models <FiArrowRight aria-hidden="true" /></Link>
          </nav>
        </div>
      </header>

      <section className={styles.catalog} aria-label="Motorcycle models">
        <div className={styles.inner}>
          <aside className={styles.notice} aria-label="Pricing notice">
            <FiInfo aria-hidden="true" size={18} />
            <p>
              Prices shown are indicative ex-showroom figures. On-road price, colour availability and
              delivery timelines are confirmed by the showroom on enquiry.
            </p>
          </aside>

          <div className={styles.toolbar}>
            <div className={styles.search}>
              <FiSearch aria-hidden="true" size={16} />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by model, series or engine"
                aria-label="Search motorcycles"
              />
            </div>
            <div className={styles.sort}>
              <label htmlFor="moto-sort">Sort by</label>
              <select id="moto-sort" value={sortBy} onChange={(e) => setSortBy(e.target.value as SortKey)}>
                <option value="featured">Featured</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
              </select>
            </div>
          </div>

          <div className={styles.chips} role="group" aria-label="Filter by series">
            {SERIES.map((s) => (
              <button
                key={s}
                type="button"
                className={`${styles.chip} ${series === s ? styles.chipActive : ''}`}
                aria-pressed={series === s}
                onClick={() => setSeries(s)}
              >
                {s === 'All' ? 'All series' : s}
              </button>
            ))}
          </div>

          <div className={styles.resultRow} aria-live="polite">
            <p>
              Showing <strong>{results.length}</strong> of {MOTORCYCLES.length} motorcycles
            </p>
            {filtered && (
              <button type="button" className={styles.resetBtn} onClick={reset}>Reset filters</button>
            )}
          </div>

          {results.length > 0 ? (
            <ul className={styles.grid}>
              {results.map((bike) => (
                <li key={bike.id}>
                  <MotorcycleCard bike={bike} onTestRide={openRide} />
                </li>
              ))}
            </ul>
          ) : (
            <div className={styles.empty} role="status">
              <h2>No motorcycles match your search</h2>
              <p>Try a different keyword or clear the filters to see the full lineup.</p>
              <button type="button" className={styles.resetBtn} onClick={reset}>Show all motorcycles</button>
            </div>
          )}
        </div>
      </section>

      <Footer />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} initialBike={selectedBike} />
    </main>
  );
};
