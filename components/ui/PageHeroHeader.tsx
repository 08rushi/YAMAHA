'use client';

import React from 'react';

interface PageHeroHeaderProps {
  badgeText: string;
  title: string;
  subtitle: string;
  badgeColor?: string;
}

export const PageHeroHeader: React.FC<PageHeroHeaderProps> = ({
  badgeText,
  title,
  subtitle,
  badgeColor = '#5865f2'
}) => {
  return (
    <section
      style={{
        padding: '120px 2rem 40px 2rem',
        backgroundColor: '#0f121a',
        color: '#ffffff',
        textAlign: 'center',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)'
      }}
    >
      <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
        <span
          style={{
            padding: '6px 16px',
            backgroundColor: `${badgeColor}25`,
            color: badgeColor,
            border: `1px solid ${badgeColor}40`,
            borderRadius: '999px',
            fontSize: '0.8rem',
            fontWeight: 800,
            letterSpacing: '0.15em',
            textTransform: 'uppercase',
          }}
        >
          {badgeText}
        </span>
        <h1
          style={{
            fontSize: 'clamp(2rem, 5vw, 3.2rem)',
            fontWeight: 900,
            color: '#ffffff',
            margin: '1rem 0 0.85rem 0',
            lineHeight: 1.2,
            fontFamily: 'var(--font-heading)',
          }}
        >
          {title}
        </h1>
        <p style={{ fontSize: '1.15rem', color: 'rgba(255, 255, 255, 0.7)', maxWidth: '700px', margin: '0 auto' }}>
          {subtitle}
        </p>
      </div>
    </section>
  );
};
