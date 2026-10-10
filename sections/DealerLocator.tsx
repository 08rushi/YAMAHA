'use client';

import React, { useState } from 'react';
import styles from './DealerLocator.module.css';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { DEALERS, Dealer } from '@/utils/dealersData';
import { Button } from '@/components/ui/Button';
import { FiSearch, FiPhone, FiNavigation } from 'react-icons/fi';
import clsx from 'clsx';

export const DealerLocator: React.FC = () => {
  const [searchCity, setSearchCity] = useState('');
  const [selectedDealer, setSelectedDealer] = useState<Dealer>(DEALERS[0]);

  const filteredDealers = DEALERS.filter((d) =>
    d.city.toLowerCase().includes(searchCity.toLowerCase()) ||
    d.name.toLowerCase().includes(searchCity.toLowerCase())
  );

  return (
    <section id="dealers" className={styles.section}>
      <div className={styles.container}>
        <SectionHeading
          badge="Blue Square Network"
          title="Locate Nearest Yamaha Blue Square Showroom"
          subtitle="Experience white-glove concierges, 3D motorcycle configurators, and Blue Square flagship studios."
        />

        <div className={styles.grid}>
          {/* Dealer Search & List */}
          <div>
            <div className={styles.searchBox}>
              <FiSearch size={20} className={styles.searchIcon} />
              <input
                type="text"
                placeholder="Search city (e.g. Mumbai, Delhi, Bengaluru, Pune)..."
                value={searchCity}
                onChange={(e) => setSearchCity(e.target.value)}
                className={styles.searchInput}
              />
            </div>

            <div className={styles.dealerList}>
              {filteredDealers.map((d) => (
                <div
                  key={d.id}
                  className={clsx(
                    styles.dealerCard,
                    selectedDealer.id === d.id && styles.activeDealerCard
                  )}
                  onClick={() => setSelectedDealer(d)}
                >
                  <div className={styles.nameRow}>
                    <h4 className={styles.dealerName}>{d.name}</h4>
                    {d.isFlagship && <span className={styles.flagshipBadge}>Flagship</span>}
                  </div>
                  <p className={styles.dealerAddr}>{d.address}</p>

                  <div className={styles.contactRow}>
                    <span><FiPhone size={12} /> {d.phone}</span>
                    <span>★ {d.rating} Rating</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Map Visual */}
          <div className={styles.mapCol}>
            <img
              src="https://www.yamaha-motor-india.com/theme/v4/images/header-footer/experience.webp"
              alt="Yamaha Blue Square Showroom Map"
              className={styles.mapPlaceholder}
            />

            <div className={styles.mapOverlayCard}>
              <div>
                <h4 style={{ fontSize: '1rem', fontWeight: '700' }}>{selectedDealer.name}</h4>
                <p style={{ fontSize: '0.8rem', color: 'rgba(255, 255, 255, 0.7)' }}>{selectedDealer.hours}</p>
              </div>
              <Button variant="primary" icon={<FiNavigation size={16} />}>
                Directions
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
