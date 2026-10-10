'use client';

import React, { useState } from 'react';
import { Navbar } from '@/layouts/Navbar';
import { Footer } from '@/layouts/Footer';
import { CustomCursor } from '@/components/ui/CustomCursor';
import { YamahaLogo } from '@/components/ui/YamahaLogo';
import { Modal } from '@/components/ui/Modal';
import { useLenis } from '@/hooks/useLenis';

export default function AboutView() {
  useLenis();
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <main style={{ backgroundColor: '#080a0f', minHeight: '100vh', color: '#ffffff' }}>
      <CustomCursor />
      <Navbar onOpenTestRide={() => setModalOpen(true)} />

      {/* Hero Header */}
      <section
        style={{
          padding: '180px 2rem 100px 2rem',
          backgroundColor: '#0f121a',
          color: '#ffffff',
          textAlign: 'center',
          position: 'relative',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)'
        }}
      >
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
          <YamahaLogo size={60} color="#ffffff" className="mb-4" />
          <h1
            style={{
              fontSize: '3.8rem',
              fontWeight: 900,
              margin: '2rem 0 1rem 0',
              fontFamily: 'var(--font-heading)',
            }}
          >
            The Spirit of Kando
          </h1>
          <p style={{ fontSize: '1.25rem', color: 'rgba(255, 255, 255, 0.75)', maxWidth: '780px', margin: '0 auto', lineHeight: 1.7 }}>
            <em>Kando</em> is a Japanese word for the simultaneous feelings of deep satisfaction and intense excitement that we experience when we encounter something of exceptional value.
          </p>
        </div>
      </section>

      {/* Heritage Narrative */}
      <section style={{ padding: '6rem 2rem', maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4rem', alignItems: 'center' }}>
          <div>
            <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#5865f2', letterSpacing: '0.15em', textTransform: 'uppercase' }}>
              70 Years of Racing Dominance
            </span>
            <h2 style={{ fontSize: '2.5rem', fontWeight: 800, margin: '1rem 0 1.5rem 0', lineHeight: 1.2 }}>
              Engineering Without Compromise
            </h2>
            <p style={{ fontSize: '1.05rem', color: '#a0aec0', lineHeight: 1.8, marginBottom: '1.5rem' }}>
              Ever since Genichi Kawakami founded Yamaha Motor in 1955, our philosophy has been rooted in motorsport competition. From Valentino Rossi’s legendary MotoGP championships on the YZR-M1 to Dakar rally endurance victories, every line, intake, and crankshaft we forge carries track DNA.
            </p>
            <p style={{ fontSize: '1.05rem', color: '#a0aec0', lineHeight: 1.8 }}>
              Today, Yamaha Blue Square flagships across India bring this racing legacy into minimalist luxury showrooms, offering track telemetry simulation, white-glove concierges, and next-generation zero-emission mobility.
            </p>
          </div>

          <div style={{ borderRadius: '16px', overflow: 'hidden', boxShadow: '0 20px 40px rgba(0,0,0,0.5)' }}>
            <img
              src="https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=1000&q=85"
              alt="Yamaha Racing Heritage"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>
        </div>
      </section>

      {/* Pillars Grid */}
      <section style={{ padding: '4rem 2rem 6rem 2rem', backgroundColor: '#0f121a' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', textAlign: 'center' }}>
          <h2 style={{ fontSize: '2.2rem', fontWeight: 800, marginBottom: '3rem' }}>Our Core Pillars</h2>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '2rem' }}>
            <div style={{ padding: '2.5rem', backgroundColor: '#141824', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.08)' }}>
              <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#5865f2', marginBottom: '1rem' }}>Revs Your Heart</h3>
              <p style={{ fontSize: '0.95rem', color: '#a0aec0' }}>Creating thrilling emotional resonance in every throttle roll, lean angle, and exhaust note.</p>
            </div>
            <div style={{ padding: '2.5rem', backgroundColor: '#141824', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.08)' }}>
              <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#5865f2', marginBottom: '1rem' }}>Innovation & VVA</h3>
              <p style={{ fontSize: '0.95rem', color: '#a0aec0' }}>Pioneering Variable Valve Actuation, Crossplane CP4 crankshafts, and direct-drive EV motors.</p>
            </div>
            <div style={{ padding: '2.5rem', backgroundColor: '#141824', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.08)' }}>
              <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#5865f2', marginBottom: '1rem' }}>Blue Square Luxury</h3>
              <p style={{ fontSize: '0.95rem', color: '#a0aec0' }}>Redefining the customer experience with premium concierges, track days, and owner communities.</p>
            </div>
          </div>
        </div>
      </section>

      <Footer />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </main>
  );
}
