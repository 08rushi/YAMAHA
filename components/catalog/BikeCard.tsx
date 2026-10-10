'use client';

import React from 'react';
import Link from 'next/link';
import { Bike } from '@/utils/bikeData';
import { Button } from '@/components/ui/Button';
import { motion } from 'framer-motion';
import { FiArrowRight, FiCheckCircle, FiZap } from 'react-icons/fi';

interface BikeCardProps {
  bike: Bike;
  onBookRide: (bike: Bike) => void;
}

export const BikeCard: React.FC<BikeCardProps> = ({ bike, onBookRide }) => {
  const isEV = bike.category === 'Electric';

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      style={{
        backgroundColor: '#0f121a',
        borderRadius: '16px',
        overflow: 'hidden',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        boxShadow: '0 8px 25px rgba(0,0,0,0.4)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        transition: 'all 0.3s ease',
        width: '100%'
      }}
    >
      <div>
        {/* Compact Image Header */}
        <div style={{ width: '100%', height: '180px', backgroundColor: '#1a202c', overflow: 'hidden', position: 'relative' }}>
          <img
            src={bike.featuredImage}
            alt={bike.name}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
          {bike.badge && (
            <span style={{
              position: 'absolute',
              top: '0.6rem',
              right: '0.6rem',
              background: 'rgba(35, 59, 255, 0.85)',
              backdropFilter: 'blur(8px)',
              color: '#ffffff',
              fontSize: '0.68rem',
              fontWeight: 800,
              padding: '0.2rem 0.55rem',
              borderRadius: '100px',
              textTransform: 'uppercase',
              letterSpacing: '0.04em'
            }}>
              {bike.badge}
            </span>
          )}
        </div>

        {/* Compact Card Body */}
        <div style={{ padding: '1.25rem' }}>
          <span style={{ fontSize: '0.7rem', fontWeight: 800, color: isEV ? '#00E5FF' : '#5865f2', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
            {bike.series}
          </span>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: '4px 0 6px 0', color: '#ffffff', lineHeight: 1.25 }}>
            {bike.name}
          </h3>
          <p style={{ fontSize: '0.82rem', color: '#a0aec0', marginBottom: '0.6rem', lineHeight: 1.4, height: '2.4em', overflow: 'hidden' }}>
            {bike.tagline}
          </p>

          {bike.availabilityNote && (
            <div style={{ fontSize: '0.72rem', color: '#cbd5e0', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
              <span style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#f6ad55', flexShrink: 0 }} />
              <span>{bike.availabilityNote}</span>
            </div>
          )}

          {/* Specs Box */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', padding: '0.75rem', backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: '10px', marginBottom: '1rem' }}>
            <div>
              <span style={{ fontSize: '0.68rem', color: '#718096', textTransform: 'uppercase', fontWeight: 700 }}>
                {isEV ? 'Range' : bike.category === 'Scooters' ? 'Mileage' : 'Power'}
              </span>
              <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#ffffff' }}>
                {isEV ? bike.mileage : bike.category === 'Scooters' ? bike.mileage : bike.power}
              </div>
            </div>
            <div>
              <span style={{ fontSize: '0.68rem', color: '#718096', textTransform: 'uppercase', fontWeight: 700 }}>
                {isEV ? 'Torque' : bike.category === 'Scooters' ? 'Weight' : 'Top Speed (Est.)'}
              </span>
              <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#ffffff' }}>
                {isEV ? bike.torque : bike.category === 'Scooters' ? bike.weight : bike.topSpeed}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Price & Buttons */}
      <div style={{ padding: '0 1.25rem 1.25rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '0.85rem' }}>
        <div>
          <span style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', fontWeight: 900, color: '#ffffff', display: 'block', lineHeight: 1.1 }}>
            {bike.formattedPrice}
          </span>
          <span style={{ fontSize: '0.65rem', color: '#718096', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            {bike.price > 0 ? 'Ex-Showroom*' : 'Showroom Quote*'}
          </span>
        </div>
        <div style={{ display: 'flex', gap: '6px' }}>
          <Link href={`/bike/${bike.id}`}>
            <Button variant="whiteOutline" icon={<FiArrowRight size={13} />} style={{ padding: '0.4rem 0.75rem', fontSize: '0.78rem' }}>
              Details
            </Button>
          </Link>
          <Button
            variant="primary"
            icon={<FiCheckCircle size={13} />}
            onClick={() => onBookRide(bike)}
            style={{ padding: '0.4rem 0.75rem', fontSize: '0.78rem' }}
          >
            Test Ride
          </Button>
        </div>
      </div>
    </motion.div>
  );
};
