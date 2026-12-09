'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './Navbar.module.css';
import { useScrollPosition } from '@/hooks/useScrollPosition';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { MegaMenu } from '@/components/mega-menu/MegaMenu';
import { YamahaLogo } from '@/components/ui/YamahaLogo';
import { FiMenu, FiX, FiUser } from 'react-icons/fi';
import clsx from 'clsx';

interface NavbarProps {
  onOpenTestRide?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenTestRide }) => {
  const { scrolled } = useScrollPosition();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const pathname = usePathname();

  const navCategories = [
    { label: 'Motorcycles', href: '/motorcycles' },
    { label: 'Scooters', href: '/scooters' },
    { label: 'Services', href: '/services' },
    { label: 'Compare', href: '/compare' },
    { label: 'Blogs & Reviews', href: '/blogs' },
    { label: 'Request', href: '/request' },
    { label: 'About', href: '/about' }
  ];

  return (
    <>
      <header className={clsx(styles.headerWrapper, scrolled && styles.scrolled)}>
        {/* Main Navigation Bar */}
        <div className={styles.navbar}>
          <div className={styles.container}>
            {/* Left - Yamaha Emblem Logo */}
            <Link href="/" className={styles.logoLink} aria-label="Yamaha Dealership Home">
              <YamahaLogo size={32} color="#ffffff" />
            </Link>

            {/* Center - Navigation Links */}
            <nav aria-label="Main Navigation">
              <ul className={styles.navLinks}>
                {navCategories.map((item) => {
                  const isActive =
                    pathname === item.href ||
                    (item.href !== '/' && pathname.startsWith(item.href));
                  return (
                    <li key={item.label} className={styles.navItem}>
                      <Link
                        href={item.href}
                        className={clsx(styles.navLink, isActive && styles.activeNavLink)}
                      >
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            {/* Right Action Group */}
            <div className={styles.rightGroup}>
              {/* Staff Portal Navigation Link */}
              <Link
                href="/login"
                className={clsx(styles.iconBtn, styles.desktopOnlyIcon)}
                aria-label="Staff Portal"
                title="Staff Portal (Login)"
              >
                <FiUser size={18} />
              </Link>

              <Button
                variant={scrolled ? 'primary' : 'whiteOutline'}
                onClick={onOpenTestRide ?? (() => setPreviewOpen(true))}
                className={styles.bookRideBtn}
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
      {!onOpenTestRide && (
        <Modal isOpen={previewOpen} onClose={() => setPreviewOpen(false)} />
      )}
    </>
  );
};
