'use client';

import React, { useState } from 'react';
import styles from './AuthModal.module.css';
import { useApp } from '@/context/AppContext';
import { FiX, FiShield, FiUser, FiLock, FiMail, FiCheckCircle, FiArrowRight } from 'react-icons/fi';
import { useRouter } from 'next/navigation';

export const AuthModal: React.FC = () => {
  const { authModalOpen, setAuthModalOpen, loginAsRole } = useApp();
  const [activeTab, setActiveTab] = useState<'owner' | 'user'>('owner');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const router = useRouter();

  if (!authModalOpen) return null;

  const handleQuickLogin = (role: 'owner' | 'user') => {
    loginAsRole(role);
    setAuthModalOpen(false);
    if (role === 'owner') {
      router.push('/dashboard/owner');
    } else {
      router.push('/dashboard/user');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loginAsRole(activeTab);
    setAuthModalOpen(false);
    if (activeTab === 'owner') {
      router.push('/dashboard/owner');
    } else {
      router.push('/dashboard/user');
    }
  };

  return (
    <div className={styles.overlay} onClick={() => setAuthModalOpen(false)}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <button
          className={styles.closeBtn}
          onClick={() => setAuthModalOpen(false)}
          aria-label="Close modal"
        >
          <FiX size={18} />
        </button>

        <div className={styles.header}>
          <span className={styles.badge}>
            <FiShield size={14} /> Official Yamaha Portal
          </span>
          <h2 className={styles.title}>Role-Based Authentication</h2>
          <p className={styles.subtitle}>
            Select your account type to access specialized dashboards & features
          </p>
        </div>

        <div className={styles.tabs}>
          <button
            className={`${styles.tab} ${activeTab === 'owner' ? styles.activeTab : ''}`}
            onClick={() => setActiveTab('owner')}
          >
            <span className={styles.tabIcon}>👑</span>
            <span>Yamaha Official / Owner</span>
          </button>
          <button
            className={`${styles.tab} ${activeTab === 'user' ? styles.activeTab : ''}`}
            onClick={() => setActiveTab('user')}
          >
            <span className={styles.tabIcon}>👤</span>
            <span>Customer / Rider</span>
          </button>
        </div>

        <div className={styles.body}>
          {/* Quick Demo Login Option */}
          <div className={styles.quickLoginBox}>
            <p className={styles.quickTitle}>
              ⚡ Instant Demo Access ({activeTab === 'owner' ? 'Franchise Owner' : 'Customer Account'})
            </p>
            <button
              className={styles.quickBtn}
              onClick={() => handleQuickLogin(activeTab)}
            >
              <span>Login as {activeTab === 'owner' ? '👑 Showroom Owner / Yamaha Official' : '👤 Premium Customer'}</span>
              <FiArrowRight size={16} />
            </button>
          </div>

          <div className={styles.divider}>
            <span>OR ENTER CREDENTIALS</span>
          </div>

          <form onSubmit={handleSubmit}>
            <div className={styles.formGroup}>
              <label className={styles.label}>
                {activeTab === 'owner' ? 'Official Franchise Email' : 'Customer Phone or Email'}
              </label>
              <div className={styles.inputWrapper}>
                <FiMail className={styles.inputIcon} size={18} />
                <input
                  type="email"
                  className={styles.input}
                  placeholder={
                    activeTab === 'owner'
                      ? 'owner@yamahabluesquare.com'
                      : 'vikram.m@gmail.com'
                  }
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>Password / Security Code</label>
              <div className={styles.inputWrapper}>
                <FiLock className={styles.inputIcon} size={18} />
                <input
                  type="password"
                  className={styles.input}
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <button type="submit" className={styles.submitBtn}>
              Sign In to {activeTab === 'owner' ? 'Owner Dashboard' : 'Customer Portal'}
            </button>
          </form>

          {/* Role Features Checklist */}
          <div className={styles.featureList}>
            <p className={styles.featureTitle}>Unlocked Capabilities ({activeTab === 'owner' ? 'Owner' : 'User'}):</p>
            <div className={styles.featureGrid}>
              {activeTab === 'owner' ? (
                <>
                  <div className={styles.featureItem}><FiCheckCircle color="#233BFF" size={13} /> Inquiry Analytics</div>
                  <div className={styles.featureItem}><FiCheckCircle color="#233BFF" size={13} /> Revenue & Expenses</div>
                  <div className={styles.featureItem}><FiCheckCircle color="#233BFF" size={13} /> Customer Ratings Split</div>
                  <div className={styles.featureItem}><FiCheckCircle color="#233BFF" size={13} /> Publish Official Blogs</div>
                </>
              ) : (
                <>
                  <div className={styles.featureItem}><FiCheckCircle color="#233BFF" size={13} /> Live Servicing Tracker</div>
                  <div className={styles.featureItem}><FiCheckCircle color="#233BFF" size={13} /> Next Service Reminder</div>
                  <div className={styles.featureItem}><FiCheckCircle color="#233BFF" size={13} /> Digital Invoices</div>
                  <div className={styles.featureItem}><FiCheckCircle color="#233BFF" size={13} /> Festival Discounts Feed</div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
