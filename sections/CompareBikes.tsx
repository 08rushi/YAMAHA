'use client';

import React, { useState } from 'react';
import styles from './CompareBikes.module.css';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { BIKES, Bike } from '@/utils/bikeData';
import { Button } from '@/components/ui/Button';

export const CompareBikes: React.FC = () => {
  const [highlightDiff, setHighlightDiff] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([
    BIKES[0]?.id || 'yamaha-r15m',
    BIKES[1]?.id || 'yamaha-r15v4',
    BIKES[2]?.id || 'yamaha-mt15-v2'
  ]);

  const compareBikes = selectedIds.map(id => BIKES.find(b => b.id === id) || BIKES[0]);

  const handleSelectChange = (index: number, newId: string) => {
    const updated = [...selectedIds];
    updated[index] = newId;
    setSelectedIds(updated);
  };

  const specRows = [
    { label: 'Category & Series', key: 'category' },
    { label: 'Engine Specification', key: 'engine' },
    { label: 'Power Output', key: 'power' },
    { label: 'Torque Output', key: 'torque' },
    { label: 'Top Velocity (Est.)', key: 'topSpeed' },
    { label: 'Mileage / Range', key: 'mileage' },
    { label: 'Curb Weight', key: 'weight' },
    { label: 'Fuel Tank Capacity', key: 'fuelTank' },
  ];

  return (
    <section id="compare" className={styles.section}>
      <div className={styles.container}>
        <SectionHeading
          badge="Direct Spec Matcher"
          title="Side-by-Side Yamaha Bike Comparison"
          subtitle="Select any Yamaha models below to compare engine specs, power output, weight, and pricing."
        />

        {/* Toggle Bar */}
        <div className={styles.toggleRow}>
          <span className={styles.switchLabel}>Highlight Differences</span>
          <input
            type="checkbox"
            checked={highlightDiff}
            onChange={(e) => setHighlightDiff(e.target.checked)}
            style={{ width: '20px', height: '20px', accentColor: 'var(--color-royal-blue)', cursor: 'pointer' }}
          />
        </div>

        {/* Comparison Table */}
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr className={styles.stickyHeader}>
                <th className={styles.specNameCell}>
                  <div style={{ fontSize: '0.85rem', color: 'var(--color-royal-blue)', fontWeight: 800 }}>
                    SELECT MODELS TO COMPARE
                  </div>
                </th>
                {compareBikes.map((b, idx) => (
                  <th key={idx} className={styles.bikeHeaderCell}>
                    <select
                      value={b.id}
                      onChange={(e) => handleSelectChange(idx, e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        marginBottom: '0.75rem',
                        borderRadius: '8px',
                        border: '1px solid rgba(255, 255, 255, 0.2)',
                        backgroundColor: '#0f121a',
                        color: '#ffffff',
                        fontWeight: 700,
                        fontSize: '0.85rem',
                        outline: 'none'
                      }}
                    >
                      {BIKES.map((bikeOption) => (
                        <option key={bikeOption.id} value={bikeOption.id}>
                          {bikeOption.name}
                        </option>
                      ))}
                    </select>

                    <img src={b.featuredImage} alt={b.name} className={styles.headerBikeImg} />
                    <div className={styles.headerBikeName}>{b.name}</div>
                    <div className={styles.headerPrice}>{b.formattedPrice}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {specRows.map((row) => {
                const values = compareBikes.map((b) => (b as any)[row.key]);
                const isDifferent = new Set(values).size > 1;

                return (
                  <tr
                    key={row.key}
                    className={highlightDiff && isDifferent ? styles.diffRow : undefined}
                  >
                    <td className={styles.specNameCell}>{row.label}</td>
                    {compareBikes.map((b, colIdx) => {
                      const val = (b as any)[row.key];
                      return (
                        <td
                          key={colIdx}
                          className={highlightDiff && isDifferent ? styles.diffValue : undefined}
                        >
                          {row.key === 'category' ? `${b.category} (${b.series})` : val}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
