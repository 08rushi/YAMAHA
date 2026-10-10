import React from 'react';
import Link from 'next/link';

export const metadata = {
  title: 'Staff Portal | Yamaha Showroom',
  description: 'Internal staff login and management access portal notice.',
};

export default function LoginPage() {
  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#080a0f',
        color: '#ffffff',
        padding: '2rem',
        fontFamily: 'var(--font-body)',
      }}
    >
      <div
        style={{
          maxWidth: '460px',
          width: '100%',
          textAlign: 'center',
          padding: '2.5rem',
          background: '#121824',
          borderRadius: '16px',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.5)',
        }}
      >
        <h1
          style={{
            fontSize: '1.8rem',
            fontWeight: 800,
            marginBottom: '0.5rem',
            fontFamily: 'var(--font-heading)',
            color: '#ffffff',
          }}
        >
          Staff Management Portal
        </h1>

        <p
          style={{
            fontSize: '0.85rem',
            color: 'rgba(255, 255, 255, 0.6)',
            marginBottom: '1.5rem',
          }}
        >
          Internal showroom administration and staff access
        </p>

        <div
          style={{
            background: 'rgba(245, 158, 11, 0.12)',
            border: '1px solid rgba(245, 158, 11, 0.35)',
            borderRadius: '10px',
            padding: '1.25rem',
            color: '#fbbf24',
            fontSize: '0.85rem',
            lineHeight: 1.5,
            marginBottom: '2rem',
            textAlign: 'left',
          }}
        >
          <strong style={{ display: 'block', color: '#f59e0b', marginBottom: '0.35rem' }}>
            Authentication Notice
          </strong>
          Staff authentication and secure session control have not yet been implemented in this phase. The management dashboard is not currently open or active. Secure authentication will be introduced in an authorized backend milestone.
        </div>

        <Link
          href="/"
          style={{
            display: 'inline-block',
            padding: '0.75rem 1.75rem',
            backgroundColor: '#233BFF',
            color: '#ffffff',
            borderRadius: '100px',
            textDecoration: 'none',
            fontWeight: 700,
            fontSize: '0.88rem',
            transition: 'opacity 0.2s ease',
          }}
        >
          Return to Public Showroom
        </Link>
      </div>
    </main>
  );
}
