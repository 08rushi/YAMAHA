'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import styles from './Navbar.module.css';
import { useScrollPosition } from '@/hooks/useScrollPosition';
import { Button } from '@/components/ui/Button';
import { MegaMenu } from '@/components/mega-menu/MegaMenu';
import { YamahaLogo } from '@/components/ui/YamahaLogo';
import { FiRepeat, FiMenu, FiX, FiUser } from 'react-icons/fi';
import clsx from 'clsx';

interface NavbarProps {
  onOpenTestRide?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenTestRide }) => {
  const { scrolled } = useScrollPosition();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navCategories = [
    { label: 'Motorcycles', href: '/motorcycles' },
    { label: 'Scooters', href: '/scooters' },
    { label: 'Services', href: '/services' },
    { label: 'Compare', href: '/compare' },
    { label: 'Blogs & Reviews', href: '/blogs' },
    { label: 'About', href: '/about' }
  ];

  return (
    <>
      <header className={clsx(styles.headerWrapper, scrolled && styles.scrolled)}>
        {/* Main Navigation Bar */}
        <div className={styles.navbar}>
          <div className={styles.container}>
            {/* Left - Yamaha Emblem Logo */}
            <Link href="/" style={{ textDecoration: 'none' }} aria-label="Yamaha Dealership Home">
              <YamahaLogo size={30} color={scrolled ? 'var(--color-black)' : 'var(--color-white)'} />
            </Link>

            {/* Center - Navigation Links */}
            <nav aria-label="Main Navigation">
              <ul className={styles.navLinks}>
                {navCategories.map((item) => (
                  <li key={item.label} className={styles.navItem}>
                    <Link href={item.href} className={styles.navLink}>
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            {/* Right Action Group */}
            <div className={styles.rightGroup}>
              <Link href="/compare" className={styles.iconBtn} aria-label="Compare Bikes" title="Compare Models">
                <FiRepeat size={17} />
              </Link>

              {/* Staff Portal Navigation Link */}
              <Link
                href="/login"
                className={styles.iconBtn}
                aria-label="Staff Portal"
                title="Staff Portal (Login)"
              >
                <FiUser size={18} />
              </Link>

              <Button
                variant={scrolled ? 'primary' : 'whiteOutline'}
                onClick={onOpenTestRide}
                style={{ padding: '0.4rem 0.9rem', fontSize: '0.8rem' }}
              >
                Book Test Ride
              </Button>

              <button
                className={clsx(styles.iconBtn, styles.mobileMenuBtn)}
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label="Toggle menu"
              >
                {mobileMenuOpen ? <FiX size={18} /> : <FiMenu size={18} />}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Drawer Navigation */}
      <MegaMenu
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        activeTab="Motorcycles"
      />
    </>
  );
};
