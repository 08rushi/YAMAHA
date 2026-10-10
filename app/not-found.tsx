import React from 'react';
import Link from 'next/link';
import { Navbar } from '@/layouts/Navbar';
import { Footer } from '@/layouts/Footer';
import { Button } from '@/components/ui/Button';
import { FiArrowLeft, FiSearch } from 'react-icons/fi';

export default function NotFound() {
  return (
    <main style={{ backgroundColor: '#080a0f', minHeight: '100vh', color: '#ffffff', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
      <Navbar />

      <section style={{ padding: '160px 2rem 100px 2rem', textAlign: 'center', maxWidth: '700px', margin: '0 auto' }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '72px',
          height: '72px',
          borderRadius: '50%',
          backgroundColor: 'rgba(88, 101, 242, 0.15)',
          color: '#5865f2',
          marginBottom: '1.5rem'
        }}>
          <FiSearch size={32} />
        </div>

        <h1 style={{ fontSize: '2.5rem', fontWeight: 900, marginBottom: '1rem', color: '#ffffff', fontFamily: 'var(--font-heading)' }}>
          Vehicle or Page Not Found
        </h1>

        <p style={{ color: '#a0aec0', fontSize: '1.05rem', lineHeight: 1.6, marginBottom: '2.5rem' }}>
          The requested model or page could not be located in our current showroom inventory catalogue. Please verify the URL or explore our active vehicle lineup below.
        </p>

        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link href="/motorcycles">
            <Button variant="primary">
              Browse Motorcycles
            </Button>
          </Link>
          <Link href="/scooters">
            <Button variant="whiteOutline">
              Browse Scooters
            </Button>
          </Link>
          <Link href="/">
            <Button variant="whiteOutline" icon={<FiArrowLeft size={16} />}>
              Back to Home
            </Button>
          </Link>
        </div>
      </section>

      <Footer />
    </main>
  );
}
