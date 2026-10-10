'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import styles from './Navbar.module.css';
import { useScrollPosition } from '@/hooks/useScrollPosition';
import { Button } from '@/components/ui/Button';
import { MegaMenu } from '@/components/mega-menu/MegaMenu';
import { YamahaLogo } from '@/components/ui/YamahaLogo';
import { FestivalBanner } from '@/components/ui/FestivalBanner';
import { useApp } from '@/context/AppContext';
import { FiRepeat, FiMenu, FiX, FiUser, FiLogOut, FiLogIn } from 'react-icons/fi';
import clsx from 'clsx';
import { useRouter } from 'next/navigation';

interface NavbarProps {
  onOpenTestRide?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenTestRide }) => {
  const { scrolled } = useScrollPosition();
  const { currentUser, setAuthModalOpen, logout } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const router = useRouter();

  const navCategories = [
    { label: 'Motorcycles', href: '/motorcycles' },
    { label: 'Scooters', href: '/scooters' },
    { label: 'Services', href: '/services' },
    { label: 'Compare', href: '/compare' },
    { label: 'Blogs & Reviews', href: '/blogs' },
    { label: 'About', href: '/about' }
  ];

  const handleDashboardClick = () => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }
    if (currentUser.role === 'owner') {
      router.push('/dashboard/owner');
    } else {
      router.push('/dashboard/user');
    }
  };

  return (
    <>
      <header className={clsx(styles.headerWrapper, scrolled && styles.scrolled)}>
        {/* Festive Offer Top Notification Banner */}
        <FestivalBanner />

        {/* Main Navigation Bar */}
        <div className={styles.navbar}>
          <div className={styles.container}>
            {/* Left - Yamaha Emblem Logo */}
            <Link href="/" style={{ textDecoration: 'none' }}>
              <YamahaLogo size={30} color={scrolled ? 'var(--color-black)' : 'var(--color-white)'} />
            </Link>

            {/* Center - Navigation Links */}
            <nav>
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

              {/* Dedicated Circular Login Icon Button */}
              <button
                className={styles.iconBtn}
                onClick={() => {
                  if (currentUser) {
                    handleDashboardClick();
                  } else {
                    setAuthModalOpen(true);
                  }
                }}
                aria-label="Account Login"
                title={currentUser ? (currentUser.role === 'owner' ? 'Owner Dashboard' : 'Customer Portal') : 'Login / Sign In'}
                style={{
                  position: 'relative',
                  background: currentUser ? (currentUser.role === 'owner' ? 'rgba(35, 59, 255, 0.25)' : 'rgba(0, 230, 118, 0.2)') : undefined,
                  border: currentUser ? `1px solid ${currentUser.role === 'owner' ? '#233BFF' : '#00E676'}` : undefined
                }}
              >
                <FiUser size={18} color={currentUser ? (currentUser.role === 'owner' ? '#5865f2' : '#00E676') : undefined} />
                {currentUser && (
                  <span
                    style={{
                      position: 'absolute',
                      top: '-2px',
                      right: '-2px',
                      width: '10px',
                      height: '10px',
                      borderRadius: '50%',
                      backgroundColor: currentUser.role === 'owner' ? '#233BFF' : '#00E676',
                      border: '2px solid #080a0f'
                    }}
                  />
                )}
              </button>

              {/* Role Badge / Quick Login Button */}
              {currentUser ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <button
                    onClick={handleDashboardClick}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      padding: '0.35rem 0.75rem',
                      background: currentUser.role === 'owner' ? 'rgba(35, 59, 255, 0.2)' : 'rgba(0, 230, 118, 0.15)',
                      border: `1px solid ${currentUser.role === 'owner' ? '#233BFF' : '#00E676'}`,
                      borderRadius: '100px',
                      color: scrolled ? 'var(--color-black)' : 'var(--color-white)',
                      fontWeight: 700,
                      fontSize: '0.78rem',
                      cursor: 'pointer'
                    }}
                  >
                    <span>{currentUser.role === 'owner' ? '👑 Owner' : '👤 Customer'}</span>
                  </button>
                  <button
                    onClick={logout}
                    className={styles.iconBtn}
                    title="Logout"
                    style={{ width: '34px', height: '34px' }}
                  >
                    <FiLogOut size={14} />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setAuthModalOpen(true)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.4rem 0.85rem',
                    background: '#233BFF',
                    border: 'none',
                    borderRadius: '100px',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(35, 59, 255, 0.4)'
                  }}
                >
                  <FiLogIn size={14} />
                  <span>Login</span>
                </button>
              )}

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
