'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import styles from './BikeCompareMatrix.module.css';
import { BIKES, Bike } from '@/utils/bikeData';
import { Modal } from '@/components/ui/Modal';
import {
  FiX,
  FiPlus,
  FiInfo,
  FiAlertCircle,
  FiSliders,
  FiRotateCcw,
  FiLayers,
  FiExternalLink,
  FiCalendar,
  FiArrowRight
} from 'react-icons/fi';

interface SpecRowDef {
  id: string;
  label: string;
  category: 'General & Pricing' | 'Engine & Performance' | 'Chassis & Dimensions';
  getValue: (bike: Bike) => { main: string; note?: string };
}

const SPEC_ROWS: SpecRowDef[] = [
  // General & Pricing
  {
    id: 'category',
    label: 'Category & Series',
    category: 'General & Pricing',
    getValue: (b) => ({ main: `${b.category} • ${b.series}` })
  },
  {
    id: 'price',
    label: 'Ex-Showroom Price',
    category: 'General & Pricing',
    getValue: (b) => ({
      main: b.formattedPrice,
      note: b.priceNote || 'Ex-Showroom Delhi base'
    })
  },
  {
    id: 'availability',
    label: 'Showroom Availability',
    category: 'General & Pricing',
    getValue: (b) => ({
      main: b.availabilityNote || 'Showroom allocation to be confirmed'
    })
  },
  // Engine & Performance
  {
    id: 'engine',
    label: 'Engine Architecture',
    category: 'Engine & Performance',
    getValue: (b) => ({ main: b.engine })
  },
  {
    id: 'displacement',
    label: 'Displacement',
    category: 'Engine & Performance',
    getValue: (b) => ({ main: b.specs.displacement })
  },
  {
    id: 'cylinders',
    label: 'Cylinders',
    category: 'Engine & Performance',
    getValue: (b) => ({ main: b.specs.cylinders })
  },
  {
    id: 'power',
    label: 'Maximum Power',
    category: 'Engine & Performance',
    getValue: (b) => ({ main: b.power })
  },
  {
    id: 'torque',
    label: 'Maximum Torque',
    category: 'Engine & Performance',
    getValue: (b) => ({ main: b.torque })
  },
  {
    id: 'gearbox',
    label: 'Gearbox / Transmission',
    category: 'Engine & Performance',
    getValue: (b) => ({ main: b.specs.gearbox })
  },
  {
    id: 'mileage',
    label: 'Fuel Economy / Range',
    category: 'Engine & Performance',
    getValue: (b) => ({
      main: b.mileage,
      note: b.category === 'Electric' ? 'IDC/Claimed Test Range' : 'Indicative road average (Varies by conditions)'
    })
  },
  {
    id: 'topSpeed',
    label: 'Top Velocity',
    category: 'Engine & Performance',
    getValue: (b) => ({
      main: b.topSpeed,
      note: 'Road test estimate (Not officially rated by manufacturer)'
    })
  },
  // Chassis & Dimensions
  {
    id: 'weight',
    label: 'Kerb Weight',
    category: 'Chassis & Dimensions',
    getValue: (b) => ({ main: b.weight })
  },
  {
    id: 'fuelTank',
    label: 'Fuel Tank Capacity',
    category: 'Chassis & Dimensions',
    getValue: (b) => ({ main: b.fuelTank })
  },
  {
    id: 'brakes',
    label: 'Braking System',
    category: 'Chassis & Dimensions',
    getValue: (b) => ({ main: b.specs.brakes })
  },
  {
    id: 'suspension',
    label: 'Front Suspension',
    category: 'Chassis & Dimensions',
    getValue: (b) => ({ main: b.specs.suspension })
  },
  {
    id: 'seatHeight',
    label: 'Seat Height',
    category: 'Chassis & Dimensions',
    getValue: (b) => ({ main: b.specs.seatHeight })
  }
];

const PRESETS = [
  { name: 'R15M vs MT-15 V2', ids: ['yamaha-r15m', 'yamaha-mt15-v2'] },
  { name: 'R15 V4 vs XSR 155', ids: ['yamaha-r15v4', 'yamaha-xsr155'] },
  { name: 'FZ-S V4 vs FZ-X', ids: ['yamaha-fzs-fi-v4', 'yamaha-fzx'] },
  { name: 'Aerox 155 vs RayZR 125', ids: ['yamaha-aerox155-s', 'yamaha-rayzr-125'] },
  { name: 'Fascino 125 vs EC-06 EV', ids: ['yamaha-fascino-125', 'yamaha-ec06'] }
];

export const BikeCompareMatrix: React.FC = () => {
  const searchParams = useSearchParams();

  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    const param = searchParams?.get('bikes') || searchParams?.get('bike');
    if (param) {
      const rawIds = param.split(',').map((s) => s.trim()).filter(Boolean);
      const valid = rawIds.filter((id) => BIKES.some((b) => b.id === id));
      const unique = Array.from(new Set(valid)).slice(0, 3);
      if (unique.length > 0) return unique;
    }
    return ['yamaha-r15m', 'yamaha-mt15-v2'];
  });

  const [invalidRequestedIds, setInvalidRequestedIds] = useState<string[]>([]);
  const [highlightDiff, setHighlightDiff] = useState(true);

  // Test Ride Modal state
  const [testRideBike, setTestRideBike] = useState<Bike | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const updateUrl = (ids: string[]) => {
    if (typeof window === 'undefined') return;
    const search = ids.length > 0 ? `?bikes=${ids.join(',')}` : '';
    const newUrl = `${window.location.pathname}${search}`;
    if (window.location.search !== search) {
      window.history.pushState({ bikes: ids }, '', newUrl);
    }
  };

  // Sync searchParams if URL changes dynamically
  useEffect(() => {
    const param = searchParams?.get('bikes') || searchParams?.get('bike');
    if (param) {
      const rawIds = param.split(',').map((s) => s.trim()).filter(Boolean);
      const valid = rawIds.filter((id) => BIKES.some((b) => b.id === id));
      const invalid = rawIds.filter((id) => !BIKES.some((b) => b.id === id));

      if (invalid.length > 0) {
        setInvalidRequestedIds(invalid);
      }
      const unique = Array.from(new Set(valid)).slice(0, 3);
      if (unique.length > 0) {
        setSelectedIds(unique);
      } else if (rawIds.length > 0 && valid.length === 0) {
        // Only invalid IDs provided in URL
        setSelectedIds([]);
      }
    }
  }, [searchParams]);

  // Support browser Back and Forward navigation controls
  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const param = params.get('bikes') || params.get('bike');
      if (param) {
        const rawIds = param.split(',').map((s) => s.trim()).filter(Boolean);
        const valid = rawIds.filter((id) => BIKES.some((b) => b.id === id));
        const invalid = rawIds.filter((id) => !BIKES.some((b) => b.id === id));
        setInvalidRequestedIds(invalid);
        setSelectedIds(valid.slice(0, 3));
      } else {
        setSelectedIds(['yamaha-r15m', 'yamaha-mt15-v2']);
        setInvalidRequestedIds([]);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Derived selected bikes array
  const selectedBikes = selectedIds
    .map((id) => BIKES.find((b) => b.id === id))
    .filter((b): b is Bike => Boolean(b));

  // Available bikes not currently selected
  const availableToAddBikes = BIKES.filter((b) => !selectedIds.includes(b.id));

  // Handlers
  const handleSelectChange = (index: number, newId: string) => {
    const updated = [...selectedIds];
    updated[index] = newId;
    setSelectedIds(updated);
    updateUrl(updated);
  };

  const handleRemove = (index: number) => {
    const updated = selectedIds.filter((_, i) => i !== index);
    setSelectedIds(updated);
    updateUrl(updated);
  };

  const handleAddModel = (newId: string) => {
    if (selectedIds.length >= 3) return;
    if (selectedIds.includes(newId)) return;
    const updated = [...selectedIds, newId];
    setSelectedIds(updated);
    updateUrl(updated);
  };

  const handleClearAll = () => {
    setSelectedIds([]);
    updateUrl([]);
  };

  const handleResetDefaults = () => {
    const defaults = ['yamaha-r15m', 'yamaha-mt15-v2'];
    setSelectedIds(defaults);
    setInvalidRequestedIds([]);
    updateUrl(defaults);
  };

  const handleApplyPreset = (presetIds: string[]) => {
    setSelectedIds(presetIds);
    setInvalidRequestedIds([]);
    updateUrl(presetIds);
  };

  const handleOpenTestRide = (bike: Bike) => {
    setTestRideBike(bike);
    setModalOpen(true);
  };

  // Difference detection
  const isRowDifferent = (row: SpecRowDef) => {
    if (selectedBikes.length <= 1) return false;
    const values = selectedBikes.map((b) => row.getValue(b).main.trim().toLowerCase());
    return new Set(values).size > 1;
  };

  // Grouped rows
  const generalRows = SPEC_ROWS.filter((r) => r.category === 'General & Pricing');
  const perfRows = SPEC_ROWS.filter((r) => r.category === 'Engine & Performance');
  const chassisRows = SPEC_ROWS.filter((r) => r.category === 'Chassis & Dimensions');

  const maxSlots = 3;
  const canAddMore = selectedBikes.length < maxSlots && availableToAddBikes.length > 0;
  const colSpanCount = selectedBikes.length + (canAddMore ? 1 : 0) + 1;

  return (
    <div className={styles.container}>
      {/* Demonstration Notice */}
      <div className={styles.demoNotice} role="region" aria-label="Demonstration Notice">
        <div className={styles.demoNoticeHeader}>
          <FiInfo size={18} className={styles.demoIcon} />
          <span>Front-End Demonstration Mode</span>
        </div>
        <p className={styles.demoNoticeText}>
          Catalogue specifications and indicative prices are provided for comparison and have not all been independently verified.
          Top speed figures for ICE models are road-test estimates; mileage varies with riding conditions.
          Test ride requests and quotes launched from this tool are front-end demonstration previews; no inquiries are transmitted or saved without live backend integration.
          Showroom vehicle allocation, waiting periods, and final on-road quotes must be confirmed directly with the dealership.
        </p>
      </div>

      {/* Invalid Selection Alert */}
      {invalidRequestedIds.length > 0 && (
        <div className={styles.invalidAlert} role="alert">
          <div className={styles.invalidAlertContent}>
            <FiAlertCircle size={20} className={styles.alertIcon} />
            <span>
              The following requested model ID(s) were not found in the current catalogue and were omitted from comparison:{' '}
              <strong>{invalidRequestedIds.join(', ')}</strong>.
            </span>
          </div>
          <button
            type="button"
            className={styles.dismissBtn}
            onClick={() => setInvalidRequestedIds([])}
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Controls Bar */}
      <div className={styles.controlsBar}>
        <div className={styles.controlsLeft}>
          <span className={styles.modelCountBadge}>
            <FiSliders size={15} />
            Comparing <span className={styles.countNumber}>{selectedBikes.length}</span> of {maxSlots} Models
          </span>

          {selectedBikes.length > 1 && (
            <label className={styles.toggleLabel}>
              <input
                type="checkbox"
                className={styles.toggleCheckbox}
                checked={highlightDiff}
                onChange={(e) => setHighlightDiff(e.target.checked)}
              />
              Highlight Differences
            </label>
          )}
        </div>

        <div className={styles.controlsRight}>
          {selectedBikes.length > 0 && (
            <button
              type="button"
              className={styles.controlActionBtn}
              onClick={handleClearAll}
              title="Remove all models from comparison"
            >
              <FiX size={14} /> Clear All
            </button>
          )}
          <button
            type="button"
            className={styles.controlActionBtn}
            onClick={handleResetDefaults}
            title="Reset to default comparison"
          >
            <FiRotateCcw size={14} /> Reset Defaults
          </button>
        </div>
      </div>

      {/* Quick Presets Strip */}
      <div className={styles.presetsBar}>
        <span className={styles.presetsLabel}>Quick Matchups:</span>
        {PRESETS.map((p) => (
          <button
            key={p.name}
            type="button"
            className={styles.presetPill}
            onClick={() => handleApplyPreset(p.ids)}
          >
            {p.name}
          </button>
        ))}
      </div>

      {/* Empty State */}
      {selectedBikes.length === 0 ? (
        <div className={styles.emptyStateContainer}>
          <div className={styles.emptyIconCircle}>
            <FiLayers size={36} />
          </div>
          <h2 className={styles.emptyTitle}>No Models Selected for Comparison</h2>
          <p className={styles.emptySubtitle}>
            Select up to 3 Yamaha motorcycles or scooters to evaluate their technical specifications, telemetry estimates, and indicative pricing side-by-side.
          </p>

          <div className={styles.emptySelectorBox}>
            <select
              className={styles.emptySelectDropdown}
              value=""
              onChange={(e) => {
                if (e.target.value) handleAddModel(e.target.value);
              }}
              aria-label="Select a Yamaha model to start comparison"
            >
              <option value="" disabled>Select a Yamaha model to start...</option>
              {BIKES.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.formattedPrice})
                </option>
              ))}
            </select>
          </div>

          <div className={styles.emptyPresetSection}>
            <span className={styles.emptyPresetTitle}>Or Choose a Popular Matchup</span>
            <div className={styles.emptyPresetGrid}>
              {PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  className={styles.presetPill}
                  onClick={() => handleApplyPreset(p.ids)}
                >
                  {p.name}
                </button>
              ))}
            </div>

            <div className={styles.emptyCatalogLinks}>
              <Link href="/motorcycles" className={styles.catalogLink}>
                Browse All Motorcycles →
              </Link>
              <Link href="/scooters" className={styles.catalogLink}>
                Browse All Scooters →
              </Link>
            </div>
          </div>
        </div>
      ) : (
        /* Comparison Table Matrix */
        <div>
          <div className={styles.scrollHint} role="status" aria-label="Horizontal scroll guidance">
            <div className={styles.scrollHintLeft}>
              <span className={styles.scrollHintIcon}>↔</span>
              <span>Swipe table horizontally to compare models</span>
            </div>
            <div className={styles.scrollHintBadge}>
              {selectedBikes.length} of 3 Models
            </div>
          </div>
          <div
            className={styles.tableWrapper}
            role="region"
            aria-label="Scrollable motorcycle comparison table"
            tabIndex={0}
          >
            <table className={styles.compareTable} aria-label="Yamaha Motorcycle and Scooter Specification Matrix">
            <thead>
              <tr className={styles.headerRow}>
                {/* Top-Left Corner Header */}
                <th className={styles.stickyHeaderCorner} scope="col">
                  <div className={styles.cornerContent}>
                    <span className={styles.cornerBadge}>YAMAHA MATRIX</span>
                    <h2 className={styles.cornerTitle}>Model Specs</h2>
                    <p className={styles.cornerSubtitle}>
                      Technical specs & indicative showroom figures side-by-side.
                    </p>
                  </div>
                </th>

                {/* Bike Columns */}
                {selectedBikes.map((bike, idx) => (
                  <th key={bike.id} className={styles.bikeHeaderCell} scope="col">
                    <div className={styles.bikeHeaderCard}>
                      {/* Top Row: Switch Selector & Remove Button */}
                      <div className={styles.cardTopRow}>
                        <select
                          className={styles.modelSelect}
                          value={bike.id}
                          onChange={(e) => handleSelectChange(idx, e.target.value)}
                          aria-label={`Change model for column ${idx + 1}`}
                        >
                          {BIKES.map((b) => {
                            const isAlreadySelected = selectedIds.some((id, i) => id === b.id && i !== idx);
                            return (
                              <option key={b.id} value={b.id} disabled={isAlreadySelected}>
                                {b.name} {isAlreadySelected ? '(Selected)' : `(${b.formattedPrice})`}
                              </option>
                            );
                          })}
                        </select>

                        <button
                          type="button"
                          className={styles.removeColBtn}
                          onClick={() => handleRemove(idx)}
                          aria-label={`Remove ${bike.name} from comparison`}
                          title={`Remove ${bike.name}`}
                        >
                          <FiX size={16} />
                        </button>
                      </div>

                      {/* Motorcycle Image */}
                      <div className={styles.bikeImgWrapper}>
                        <img
                          src={bike.featuredImage}
                          alt={bike.name}
                          className={styles.bikeImg}
                          loading="lazy"
                        />
                      </div>

                      {/* Basic Info */}
                      <div className={styles.bikeInfo}>
                        <span className={styles.seriesTag}>{bike.series}</span>
                        <h3 className={styles.bikeName}>{bike.name}</h3>
                        <span className={styles.priceTag}>{bike.formattedPrice}</span>
                        {bike.priceNote && (
                          <span className={styles.priceNote}>* {bike.priceNote}</span>
                        )}
                      </div>

                      {/* Action CTAs */}
                      <div className={styles.cardActionGroup}>
                        <button
                          type="button"
                          className={styles.testRideBtn}
                          onClick={() => handleOpenTestRide(bike)}
                          aria-label={`Request test ride preview for ${bike.name}`}
                        >
                          Request Test Ride
                        </button>
                        <Link
                          href={`/bike/${bike.id}`}
                          className={styles.detailLink}
                          aria-label={`View full details of ${bike.name}`}
                        >
                          Full Details <FiExternalLink size={12} />
                        </Link>
                      </div>
                    </div>
                  </th>
                ))}

                {/* Add Model Slot Column (if < 3 models selected) */}
                {canAddMore && (
                  <th className={styles.addSlotCell} scope="col">
                    <div className={styles.addSlotCard}>
                      <div className={styles.addIconCircle}>
                        <FiPlus size={22} />
                      </div>
                      <h3 className={styles.addTitle}>Add Model</h3>
                      <p className={styles.addSubtitle}>
                        Select another Yamaha model to compare.
                      </p>
                      <select
                        className={styles.addSelectDropdown}
                        value=""
                        onChange={(e) => {
                          if (e.target.value) handleAddModel(e.target.value);
                        }}
                        aria-label="Add another Yamaha model to comparison"
                      >
                        <option value="" disabled>Choose model...</option>
                        {availableToAddBikes.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name} ({b.formattedPrice})
                          </option>
                        ))}
                      </select>
                    </div>
                  </th>
                )}
              </tr>
            </thead>

            <tbody>
              {/* Group 1: General & Pricing */}
              <tr className={styles.groupHeaderRow}>
                <td colSpan={colSpanCount} className={styles.stickyGroupCorner}>
                  General & Pricing
                </td>
              </tr>
              {generalRows.map((row) => {
                const isDiff = isRowDifferent(row);
                return (
                  <tr
                    key={row.id}
                    className={`${styles.specRow} ${highlightDiff && isDiff ? styles.diffRow : ''}`}
                  >
                    <th className={styles.paramCell} scope="row">
                      <div className={styles.paramInner}>
                        <span>{row.label}</span>
                        {highlightDiff && isDiff && (
                          <span className={styles.diffBadge}>Diff</span>
                        )}
                      </div>
                    </th>
                    {selectedBikes.map((bike) => {
                      const val = row.getValue(bike);
                      return (
                        <td
                          key={bike.id}
                          className={`${styles.valCell} ${highlightDiff && isDiff ? styles.diffVal : ''}`}
                        >
                          <span className={styles.mobileModelTag} aria-hidden="true">
                            {bike.name.replace('Yamaha ', '')}
                          </span>
                          <div className={styles.valMainText}>{val.main}</div>
                          {val.note && <span className={styles.valNote}>* {val.note}</span>}
                        </td>
                      );
                    })}
                    {canAddMore && (
                      <td className={`${styles.valCell} ${styles.emptySlotVal}`}>—</td>
                    )}
                  </tr>
                );
              })}

              {/* Group 2: Engine & Performance */}
              <tr className={styles.groupHeaderRow}>
                <td colSpan={colSpanCount} className={styles.stickyGroupCorner}>
                  Engine & Performance
                </td>
              </tr>
              {perfRows.map((row) => {
                const isDiff = isRowDifferent(row);
                return (
                  <tr
                    key={row.id}
                    className={`${styles.specRow} ${highlightDiff && isDiff ? styles.diffRow : ''}`}
                  >
                    <th className={styles.paramCell} scope="row">
                      <div className={styles.paramInner}>
                        <span>{row.label}</span>
                        {highlightDiff && isDiff && (
                          <span className={styles.diffBadge}>Diff</span>
                        )}
                      </div>
                    </th>
                    {selectedBikes.map((bike) => {
                      const val = row.getValue(bike);
                      return (
                        <td
                          key={bike.id}
                          className={`${styles.valCell} ${highlightDiff && isDiff ? styles.diffVal : ''}`}
                        >
                          <span className={styles.mobileModelTag} aria-hidden="true">
                            {bike.name.replace('Yamaha ', '')}
                          </span>
                          <div className={styles.valMainText}>{val.main}</div>
                          {val.note && <span className={styles.valNote}>* {val.note}</span>}
                        </td>
                      );
                    })}
                    {canAddMore && (
                      <td className={`${styles.valCell} ${styles.emptySlotVal}`}>—</td>
                    )}
                  </tr>
                );
              })}

              {/* Group 3: Chassis & Dimensions */}
              <tr className={styles.groupHeaderRow}>
                <td colSpan={colSpanCount} className={styles.stickyGroupCorner}>
                  Chassis & Dimensions
                </td>
              </tr>
              {chassisRows.map((row) => {
                const isDiff = isRowDifferent(row);
                return (
                  <tr
                    key={row.id}
                    className={`${styles.specRow} ${highlightDiff && isDiff ? styles.diffRow : ''}`}
                  >
                    <th className={styles.paramCell} scope="row">
                      <div className={styles.paramInner}>
                        <span>{row.label}</span>
                        {highlightDiff && isDiff && (
                          <span className={styles.diffBadge}>Diff</span>
                        )}
                      </div>
                    </th>
                    {selectedBikes.map((bike) => {
                      const val = row.getValue(bike);
                      return (
                        <td
                          key={bike.id}
                          className={`${styles.valCell} ${highlightDiff && isDiff ? styles.diffVal : ''}`}
                        >
                          <span className={styles.mobileModelTag} aria-hidden="true">
                            {bike.name.replace('Yamaha ', '')}
                          </span>
                          <div className={styles.valMainText}>{val.main}</div>
                          {val.note && <span className={styles.valNote}>* {val.note}</span>}
                        </td>
                      );
                    })}
                    {canAddMore && (
                      <td className={`${styles.valCell} ${styles.emptySlotVal}`}>—</td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    )}

      {/* Test Ride Demo Modal */}
      {modalOpen && (
        <Modal
          key={testRideBike?.id || 'modal'}
          isOpen={modalOpen}
          onClose={() => {
            setModalOpen(false);
            setTestRideBike(null);
          }}
          initialBike={testRideBike}
        />
      )}
    </div>
  );
};
