'use client';

import React from 'react';
import styles from './YamahaLogo.module.css';
import clsx from 'clsx';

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
    <div className={clsx(styles.logoContainer, className)}>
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
        <div className={styles.wordmarkCol}>
          <span className={styles.brandName}>
            YAMAHA
          </span>
          <span className={styles.brandSub}>
            UNIQUE AUTOMOTIVE
          </span>
        </div>
      )}
    </div>
  );
};
