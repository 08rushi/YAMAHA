'use client';

import React, { useState } from 'react';
import styles from './BikeCompareMatrix.module.css';
import { BIKES, Bike } from '@/utils/bikeData';
import { useApp } from '@/context/AppContext';

export const BikeCompareMatrix: React.FC = () => {
  const [selectedIds, setSelectedIds] = useState<string[]>([
    BIKES[0]?.id || 'yamaha-r15m',
    BIKES[1]?.id || 'yamaha-r15v4',
    BIKES[2]?.id || 'yamaha-mt15-v2'
  ]);

  const { addInquiry, currentUser } = useApp();

  const selectedBikes = selectedIds.map(id => BIKES.find(b => b.id === id) || BIKES[0]);

  const handleSelectChange = (index: number, newId: string) => {
    const updated = [...selectedIds];
    updated[index] = newId;
    setSelectedIds(updated);
  };

  const handleBookTestDrive = (bike: Bike) => {
    addInquiry({
      customerName: currentUser ? currentUser.name : 'Comparison Visitor',
      customerPhone: currentUser?.phone || '+91 98765 00000',
      type: 'Test Drive',
      itemRequested: bike.name,
      notes: 'Booked directly from Yamaha Spec Comparison Tool.'
    });
    alert(`Test Drive request submitted for ${bike.name}! Check your dashboard inquiry updates.`);
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#5865f2', textTransform: uppercaseText('Side-by-side comparison') }}>
          YAMAHA MOTORRAD SPECS MATCHER
        </span>
        <h2 style={{ fontSize: '2.5rem', fontWeight: 900, margin: '0.2rem 0 0.5rem 0' }}>
          Compare Yamaha Motorcycles & Scooters
        </h2>
        <p style={{ color: '#a0aec0', fontSize: '1rem', margin: 0 }}>
          Evaluate engineering specs, power-to-weight ratio, pricing, and electronics side-by-side.
        </p>
      </div>

      <div className={styles.selectors}>
        {selectedBikes.map((bike, idx) => (
          <div key={idx} className={styles.selectorCard}>
            <select
              className={styles.select}
              value={bike.id}
              onChange={(e) => handleSelectChange(idx, e.target.value)}
            >
              {BIKES.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>

            <img src={bike.featuredImage} alt={bike.name} className={styles.bikeImg} />
            <h3 className={styles.bikeTitle}>{bike.name}</h3>
            <p className={styles.bikePrice}>{bike.formattedPrice}</p>
            <button className={styles.bookBtn} onClick={() => handleBookTestDrive(bike)}>
              Book Test Ride
            </button>
          </div>
        ))}
      </div>

      <div className={styles.compareTable}>
        {/* Row 1: Series & Category */}
        <div className={styles.tableRow}>
          <div className={styles.paramCell}>Category / Series</div>
          {selectedBikes.map((b, i) => (
            <div key={i} className={styles.valCell}>
              {b.category} • {b.series}
            </div>
          ))}
        </div>

        {/* Row 2: Engine & Displacement */}
        <div className={styles.tableRow}>
          <div className={styles.paramCell}>Engine</div>
          {selectedBikes.map((b, i) => (
            <div key={i} className={styles.valCell}>
              {b.engine}
            </div>
          ))}
        </div>

        {/* Row 3: Max Power */}
        <div className={styles.tableRow}>
          <div className={styles.paramCell}>Max Power</div>
          {selectedBikes.map((b, i) => (
            <div key={i} className={styles.valCell} style={{ fontWeight: 800, color: '#5865f2' }}>
              {b.power}
            </div>
          ))}
        </div>

        {/* Row 4: Max Torque */}
        <div className={styles.tableRow}>
          <div className={styles.paramCell}>Max Torque</div>
          {selectedBikes.map((b, i) => (
            <div key={i} className={styles.valCell}>
              {b.torque}
            </div>
          ))}
        </div>

        {/* Row 5: Mileage & Top Speed */}
        <div className={styles.tableRow}>
          <div className={styles.paramCell}>Fuel Economy / Speed</div>
          {selectedBikes.map((b, i) => (
            <div key={i} className={styles.valCell}>
              {b.mileage} • Top: {b.topSpeed}
            </div>
          ))}
        </div>

        {/* Row 6: Weight & Fuel Tank */}
        <div className={styles.tableRow}>
          <div className={styles.paramCell}>Kerb Weight / Tank</div>
          {selectedBikes.map((b, i) => (
            <div key={i} className={styles.valCell}>
              {b.weight} | {b.fuelTank}
            </div>
          ))}
        </div>

        {/* Row 7: Brakes & ABS */}
        <div className={styles.tableRow}>
          <div className={styles.paramCell}>Braking System</div>
          {selectedBikes.map((b, i) => (
            <div key={i} className={styles.valCell}>
              {b.specs.brakes}
            </div>
          ))}
        </div>

        {/* Row 8: Front Suspension */}
        <div className={styles.tableRow}>
          <div className={styles.paramCell}>Front Suspension</div>
          {selectedBikes.map((b, i) => (
            <div key={i} className={styles.valCell}>
              {b.specs.suspension}
            </div>
          ))}
        </div>

        {/* Row 9: Gearbox & Clutch */}
        <div className={styles.tableRow}>
          <div className={styles.paramCell}>Gearbox & Clutch</div>
          {selectedBikes.map((b, i) => (
            <div key={i} className={styles.valCell}>
              {b.specs.gearbox}
            </div>
          ))}
        </div>

        {/* Row 10: Seat Height */}
        <div className={styles.tableRow}>
          <div className={styles.paramCell}>Seat Height</div>
          {selectedBikes.map((b, i) => (
            <div key={i} className={styles.valCell}>
              {b.specs.seatHeight}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

function uppercaseText(str: string) {
  return str.toUpperCase();
}
