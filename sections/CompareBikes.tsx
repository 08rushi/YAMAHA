'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import styles from './CompareBikes.module.css';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { BIKES } from '@/utils/bikeData';
import { FiArrowRight, FiEdit2 } from 'react-icons/fi';

const groups = ['Overview', 'Engine', 'Output', 'Range'] as const;
type Group = typeof groups[number];

export const CompareBikes: React.FC = () => {
  const [group, setGroup] = useState<Group>('Overview');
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
    { label: 'Category & Series', key: 'category', group: 'Overview' },
    { label: 'Engine Specification', key: 'engine', group: 'Engine' },
    { label: 'Power Output', key: 'power', group: 'Output' },
    { label: 'Torque Output', key: 'torque', group: 'Output' },
    { label: 'Top Velocity (Est.)', key: 'topSpeed', group: 'Engine' },
    { label: 'Mileage / Range', key: 'mileage', group: 'Range' },
    { label: 'Curb Weight', key: 'weight', group: 'Overview' },
    { label: 'Fuel Tank Capacity', key: 'fuelTank', group: 'Range' },
  ] as const;

  return (
    <section id="compare" className={styles.section}>
      <div className={styles.bgGlow} />

      <div className={styles.container}>
        <SectionHeading
          className={styles.fullHeading}
          badge="Direct Spec Matcher"
          title="Side-by-Side Performance Comparison"
          subtitle="Select up to three Yamaha models below to compare engine architecture, output figures, dimensions, and indicative pricing."
          light
          align="center"
        />

        <h2 className={styles.shortHeading}>Compare bikes</h2>
        <div className={styles.controlsBar}>
          <label className={styles.toggleRow}>
            <span className={styles.switchLabel}>Highlight Differences</span>
            <input
              type="checkbox"
              checked={highlightDiff}
              onChange={(e) => setHighlightDiff(e.target.checked)}
              className={styles.diffCheckbox}
              aria-label="Toggle highlight differences"
            />
          </label>

          <Link
            href={`/compare?b1=${selectedIds[0]}&b2=${selectedIds[1]}&b3=${selectedIds[2]}`}
            className={styles.directCompareLink}
          >
            <span>Full comparison</span>
            <FiArrowRight size={14} />
          </Link>
        </div>

        {/* Comparison Table */}
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr className={styles.stickyHeader}>
                <th className={styles.specHeaderCorner}>
                  <div className={styles.cornerHeading}>Model Selector</div>
                  <div className={styles.cornerSubtext}>Choose machines to inspect side-by-side</div>
                </th>
                {compareBikes.map((b, idx) => (
                  <th key={idx} scope="col" className={styles.bikeHeaderCell}>
                    <select
                      value={b.id}
                      onChange={(e) => handleSelectChange(idx, e.target.value)}
                      className={styles.modelSelect}
                      aria-label={`Select model for slot ${idx + 1}`}
                    >
                      {BIKES.map((bikeOption) => (
                        <option key={bikeOption.id} value={bikeOption.id}>
                          {bikeOption.name.replace(/^Yamaha /, '')}
                        </option>
                      ))}
                    </select>

                    <div className={styles.bikeImgContainer}>
                      <img src={b.featuredImage} alt={b.name} className={styles.headerBikeImg} />
                    </div>

                    <div className={styles.headerBikeName}>
                      {b.name.replace(/^Yamaha /, '')} <FiEdit2 aria-hidden="true" size={12} />
                    </div>
                    <div className={styles.headerPrice}>{b.formattedPrice}</div>
                    <div className={styles.headerPriceNote}>{b.priceNote || 'Ex-Showroom (Indicative)'}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className={styles.groupRow}>
                <td colSpan={4}>
                  <p>Indicative ex-showroom prices · Confirm with showroom</p>
                  <div role="group" aria-label="Comparison categories">
                    {groups.map((name) => (
                      <button key={name} type="button" aria-pressed={name === group} onClick={() => setGroup(name)}>
                        {name}
                      </button>
                    ))}
                  </div>
                </td>
              </tr>
              {specRows.map((row) => {
                const values = compareBikes.map((b) =>
                  row.key === 'category' ? `${b.category} (${b.series})` : b[row.key]
                );
                const isDifferent = new Set(values).size > 1;

                return (
                  <tr
                    key={row.key}
                    data-active={row.group === group}
                    className={highlightDiff && isDifferent ? styles.diffRow : undefined}
                  >
                    <th scope="row" className={styles.specNameCell}>{row.label}</th>
                    {values.map((value, colIdx) => (
                      <td
                        key={colIdx}
                        className={`${styles.specValueCell} ${highlightDiff && isDifferent ? styles.diffValue : ''}`}
                      >
                        {value}
                      </td>
                    ))}
                  </tr>
                );
              })}

              {/* Bottom Action Row */}
              <tr>
                <th scope="row" className={styles.actionLabel}>Action</th>
                {compareBikes.map((b, colIdx) => (
                  <td key={colIdx} className={styles.ctaRowCell}>
                    <Link href={`/bike/${b.id}`} className={styles.viewDetailsBtn} aria-label={`View ${b.name} details`}>
                      Details
                    </Link>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
