'use client';

import React, { useState } from 'react';
import { Navbar } from '@/layouts/Navbar';
import { Footer } from '@/layouts/Footer';
import { CustomCursor } from '@/components/ui/CustomCursor';
import { PageHeroHeader } from '@/components/ui/PageHeroHeader';
import { YamahaLogo } from '@/components/ui/YamahaLogo';
import { SHOWROOM_DETAILS } from '@/utils/showroomData';
import { Modal } from '@/components/ui/Modal';
import { useLenis } from '@/hooks/useLenis';
import { FiInfo, FiCheck, FiMapPin, FiClock, FiPhone, FiMail } from 'react-icons/fi';

export default function AboutView() {
  useLenis();
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <main style={{ backgroundColor: '#080a0f', minHeight: '100vh', color: '#ffffff' }}>
      <CustomCursor />
      <Navbar onOpenTestRide={() => setModalOpen(true)} />

      {/* Hero Header */}
      <PageHeroHeader
        badgeText="Yamaha Heritage & Philosophy"
        title="The Spirit of Kando"
        subtitle="Kando expresses the Japanese concept of simultaneous deep satisfaction and excitement felt when encountering exceptional engineering."
        badgeColor="#233BFF"
      />

      {/* Dealership Profile Verification Notice */}
      <div style={{ maxWidth: '1200px', margin: '2rem auto 0 auto', padding: '0 1.5rem' }}>
        <div
          style={{
            backgroundColor: 'rgba(35, 59, 255, 0.08)',
            border: '1px solid rgba(35, 59, 255, 0.25)',
            borderRadius: '12px',
            padding: '1.25rem 1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            color: 'rgba(255, 255, 255, 0.85)',
            fontSize: '0.88rem',
            lineHeight: 1.5
          }}
          role="region"
          aria-label="Dealership Profile Notice"
        >
          <FiInfo size={22} style={{ color: '#5865f2', flexShrink: 0 }} />
          <div>
            <strong style={{ display: 'block', color: '#8da4ff', marginBottom: '0.2rem' }}>
              Dealership Profile Notice
            </strong>
            This web interface serves as a digital showroom prototype for <strong>{SHOWROOM_DETAILS.name}</strong>. Dealership address, operating hours, facility certifications, and contact channels are pending final owner verification.
          </div>
        </div>
      </div>

      {/* Heritage Narrative */}
      <section style={{ padding: '5rem 1.5rem', maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '4rem', alignItems: 'center' }}>
          <div>
            <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#5865f2', letterSpacing: '0.15em', textTransform: 'uppercase' }}>
              Yamaha Motor Heritage
            </span>
            <h2 style={{ fontSize: '2.4rem', fontWeight: 800, margin: '1rem 0 1.5rem 0', lineHeight: 1.2, color: '#ffffff' }}>
              Engineering Built on Motorsport DNA
            </h2>
            <p style={{ fontSize: '1.02rem', color: '#a0aec0', lineHeight: 1.8, marginBottom: '1.25rem' }}>
              Founded in 1955 by Genichi Kawakami, Yamaha Motor Company established its identity through racing competition, precision metallurgy, and human-centric engineering. From early Grand Prix milestones to modern production motorcycles, performance remains at the core of the brand.
            </p>
            <p style={{ fontSize: '1.02rem', color: '#a0aec0', lineHeight: 1.8 }}>
              In the Indian market, Yamaha has introduced pioneering technologies including Variable Valve Actuation (VVA), Assist & Slipper Clutches, Traction Control Systems, and Hybrid scooter powertrains—bringing track-tested responsiveness to daily riders.
            </p>
          </div>

          <div style={{ borderRadius: '16px', overflow: 'hidden', boxShadow: '0 20px 40px rgba(0,0,0,0.5)', height: '380px' }}>
            <img
              src="https://images.unsplash.com/photo-1514760263916-4ac83991b2e6?auto=format&fit=crop&w=1000&q=85"
              alt="Yamaha Racing Heritage"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              loading="lazy"
            />
          </div>
        </div>
      </section>

      {/* Pillars Grid */}
      <section style={{ padding: '4rem 1.5rem 5rem 1.5rem', backgroundColor: '#0f121a' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', textAlign: 'center' }}>
          <h2 style={{ fontSize: '2.2rem', fontWeight: 800, marginBottom: '2.5rem' }}>Core Brand Pillars</h2>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '2rem' }}>
            <div style={{ padding: '2.5rem 2rem', backgroundColor: '#141824', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.08)', textAlign: 'left' }}>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#5865f2', marginBottom: '0.75rem' }}>Revs Your Heart</h3>
              <p style={{ fontSize: '0.92rem', color: '#a0aec0', lineHeight: 1.6 }}>
                Delivering responsive performance, ergonomic handling, and emotional connection across every model in the lineup.
              </p>
            </div>

            <div style={{ padding: '2.5rem 2rem', backgroundColor: '#141824', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.08)', textAlign: 'left' }}>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#5865f2', marginBottom: '0.75rem' }}>Technological Innovation</h3>
              <p style={{ fontSize: '0.92rem', color: '#a0aec0', lineHeight: 1.6 }}>
                Advancing efficient mobility through Variable Valve Actuation (VVA), smart micro-hybrid electronics, and electric powertrains.
              </p>
            </div>

            <div style={{ padding: '2.5rem 2rem', backgroundColor: '#141824', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.08)', textAlign: 'left' }}>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#5865f2', marginBottom: '0.75rem' }}>Ownership Integrity</h3>
              <p style={{ fontSize: '0.92rem', color: '#a0aec0', lineHeight: 1.6 }}>
                Commitment to standard service procedures, quality replacement parts sourcing, and transparent customer assistance.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Showroom Verification & Placeholder Information Section */}
      <section style={{ padding: '4rem 1.5rem 6rem 1.5rem', maxWidth: '1000px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#5865f2', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
            Dealership Information
          </span>
          <h2 style={{ fontSize: '2rem', fontWeight: 800, margin: '0.5rem 0' }}>
            Showroom Details
          </h2>
          <p style={{ color: '#a0aec0', fontSize: '0.95rem' }}>
            Business details, location, and contact information (pending final verification).
          </p>
        </div>

        <div
          style={{
            backgroundColor: '#0f121a',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: '16px',
            padding: '2.5rem',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '2rem'
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#5865f2', marginBottom: '0.5rem', fontWeight: 700, fontSize: '0.9rem' }}>
              <FiMapPin size={18} /> Showroom Facility
            </div>
            <p style={{ color: '#ffffff', fontWeight: 700, fontSize: '1.05rem', margin: '0 0 0.35rem 0' }}>
              {SHOWROOM_DETAILS.name}
            </p>
            <p style={{ color: '#a0aec0', fontSize: '0.85rem', margin: 0 }}>
              {SHOWROOM_DETAILS.displayAddress}
            </p>
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#5865f2', marginBottom: '0.5rem', fontWeight: 700, fontSize: '0.9rem' }}>
              <FiClock size={18} /> Visiting Hours
            </div>
            <p style={{ color: '#ffffff', fontWeight: 700, fontSize: '1.05rem', margin: '0 0 0.35rem 0' }}>
              Showroom & Service Hours
            </p>
            <p style={{ color: '#a0aec0', fontSize: '0.85rem', margin: 0 }}>
              {SHOWROOM_DETAILS.displayHoursWeekday}
            </p>
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#5865f2', marginBottom: '0.5rem', fontWeight: 700, fontSize: '0.9rem' }}>
              <FiPhone size={18} /> Contact Channel
            </div>
            <p style={{ color: '#ffffff', fontWeight: 700, fontSize: '1.05rem', margin: '0 0 0.35rem 0' }}>
              Showroom Inquiries
            </p>
            <p style={{ color: '#a0aec0', fontSize: '0.85rem', margin: 0 }}>
              {SHOWROOM_DETAILS.displayPhone}
            </p>
          </div>
        </div>
      </section>

      <Footer />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </main>
  );
}
