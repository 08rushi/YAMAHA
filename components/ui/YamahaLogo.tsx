'use client';

import React from 'react';

interface YamahaLogoProps {
  size?: number;
  color?: string;
  showWordmark?: boolean;
  className?: string;
}

export const YamahaLogo: React.FC<YamahaLogoProps> = ({
  size = 36,
  color = 'currentColor',
  showWordmark = true,
  className,
}) => {
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '12px',
        cursor: 'pointer',
      }}
      className={className}
    >
      {/* Authentic Yamaha Tuning Fork Circle Emblem */}
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Outer Ring */}
        <circle cx="50" cy="50" r="46" stroke={color} strokeWidth="7" />
        
        {/* Center hub */}
        <circle cx="50" cy="50" r="8" fill={color} />
        
        {/* Top Fork (Pointing Upwards 0 deg) */}
        <path
          d="M50 14 L46 50 L54 50 Z"
          fill={color}
        />
        <path
          d="M50 14 L38 32 L46 36 Z"
          fill={color}
        />
        <path
          d="M50 14 L62 32 L54 36 Z"
          fill={color}
        />

        {/* Bottom Left Fork (Pointing 120 deg) */}
        <g transform="rotate(120 50 50)">
          <path d="M50 14 L46 50 L54 50 Z" fill={color} />
          <path d="M50 14 L38 32 L46 36 Z" fill={color} />
          <path d="M50 14 L62 32 L54 36 Z" fill={color} />
        </g>

        {/* Bottom Right Fork (Pointing 240 deg) */}
        <g transform="rotate(240 50 50)">
          <path d="M50 14 L46 50 L54 50 Z" fill={color} />
          <path d="M50 14 L38 32 L46 36 Z" fill={color} />
          <path d="M50 14 L62 32 L54 36 Z" fill={color} />
        </g>
      </svg>

      {/* YAMAHA Bold Wordmark */}
      {showWordmark && (
        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1 }}>
          <span
            style={{
              fontFamily: 'var(--font-heading)',
              fontSize: `${size * 0.55}px`,
              fontWeight: 900,
              letterSpacing: '0.04em',
              color: color === 'currentColor' ? 'inherit' : color,
            }}
          >
            YAMAHA
          </span>
          <span
            style={{
              fontSize: `${size * 0.22}px`,
              fontWeight: 800,
              letterSpacing: '0.2em',
              color: 'var(--color-royal-blue)',
              textTransform: uppercase(showWordmark ? 'MOTORRAD' : ''),
              marginTop: '2px',
            }}
          >
            MOTORRAD
          </span>
        </div>
      )}
    </div>
  );
};

function uppercase(str: string) {
  return str.toUpperCase();
}
