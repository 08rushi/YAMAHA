'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import styles from './AuthModal.module.css';
import { useApp } from '@/context/AppContext';
import { FiX, FiShield } from 'react-icons/fi';

export const AuthModal: React.FC = () => {
  const { authModalOpen, setAuthModalOpen } = useApp();
  const [activeTab, setActiveTab] = useState<'owner' | 'customer'>('owner');
  if (!authModalOpen) return null;
  return <div className={styles.overlay} onClick={() => setAuthModalOpen(false)}>
    <section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="auth-modal-title" onClick={(event) => event.stopPropagation()}>
      <button type="button" className={styles.closeBtn} onClick={() => setAuthModalOpen(false)} aria-label="Close sign-in dialog"><FiX size={18} /></button>
      <div className={styles.header}><span className={styles.badge}><FiShield size={14} /> Showroom Access Portal</span><h2 id="auth-modal-title" className={styles.title}>Secure account sign-in</h2><p className={styles.subtitle}>Your role is verified by the server after authentication. Selecting a portal never grants access.</p></div>
      <div className={styles.tabs} role="group" aria-label="Choose sign-in portal">
        <button type="button" className={activeTab === 'owner' ? `${styles.tab} ${styles.activeTab}` : styles.tab} aria-pressed={activeTab === 'owner'} onClick={() => setActiveTab('owner')}>Owner / Staff</button>
        <button type="button" className={activeTab === 'customer' ? `${styles.tab} ${styles.activeTab}` : styles.tab} aria-pressed={activeTab === 'customer'} onClick={() => setActiveTab('customer')}>Customer</button>
      </div>
      <p>{activeTab === 'owner' ? 'Owner and staff accounts are invitation-only.' : 'Customers can create an account using email and password.'}</p>
      <Link className={styles.submitBtn} href={activeTab === 'owner' ? '/login?portal=staff' : '/login?portal=customer'} onClick={() => setAuthModalOpen(false)}>Continue to secure sign-in</Link>
    </section>
  </div>;
};
