'use client';

import React, { useState } from 'react';
import styles from './OwnerDashboard.module.css';
import { useApp } from '@/context/AppContext';
import { Navbar } from '@/layouts/Navbar';
import { Footer } from '@/layouts/Footer';
import {
  FiUsers,
  FiDollarSign,
  FiFileText,
  FiCheckCircle,
  FiThumbsUp
} from 'react-icons/fi';

export default function OwnerDashboardView() {
  const {
    currentUser,
    inquiries,
    updateInquiryStatus,
    financials,
    customerStats,
    addBlog
  } = useApp();

  const [blogTitle, setBlogTitle] = useState('');
  const [blogExcerpt, setBlogExcerpt] = useState('');
  const [blogContent, setBlogContent] = useState('');
  const [authorType, setAuthorType] = useState<'Dealer Owner' | 'Yamaha Official'>('Dealer Owner');
  const [blogCategory, setBlogCategory] = useState<'Official Release' | 'Maintenance Guide' | 'Showroom News'>('Showroom News');
  const [postSuccess, setPostSuccess] = useState(false);

  // Inquiries breakdowns
  const bikeInquiriesCount = inquiries.filter(i => i.type === 'Bike Buying').length;
  const testDriveCount = inquiries.filter(i => i.type === 'Test Drive').length;
  const sparePartsCount = inquiries.filter(i => i.type === 'Spare Parts').length;

  const handlePublishBlog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!blogTitle || !blogContent) return;

    addBlog({
      title: blogTitle,
      slug: blogTitle.toLowerCase().replace(/\s+/g, '-'),
      excerpt: blogExcerpt || blogContent.slice(0, 100) + '...',
      content: blogContent,
      authorName: authorType === 'Dealer Owner' ? 'Rajesh Sharma (Showroom Owner)' : 'Yamaha Official Headquarters',
      authorType: authorType,
      category: blogCategory,
      imageUrl: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=800&q=80',
      readTime: '4 min read'
    });

    setBlogTitle('');
    setBlogExcerpt('');
    setBlogContent('');
    setPostSuccess(true);
    setTimeout(() => setPostSuccess(false), 3000);
  };

  return (
    <main style={{ minHeight: '100vh', background: '#080a0f' }}>
      <Navbar />

      <div className={styles.container}>
        {/* Top Header */}
        <div className={styles.topBar}>
          <div className={styles.headerInfo}>
            <h1>👑 Franchise Owner Command Center</h1>
            <p>Real-time analytics, revenue metrics, customer satisfaction & showroom inquiry management</p>
          </div>

          <div className={styles.profilePill}>
            <img
              src={currentUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80'}
              alt="Owner"
              className={styles.avatar}
            />
            <div className={styles.profileText}>
              <h4>{currentUser?.name || 'Rajesh Sharma'}</h4>
              <span>Yamaha Franchise Owner (Blue Square Flagship)</span>
            </div>
          </div>
        </div>

        {/* 4 Metric Cards */}
        <div className={styles.metricsGrid}>
          {/* Card 1: Total Inquiries */}
          <div className={styles.metricCard}>
            <div className={styles.cardHeader}>
              <span>Monthly Inquiries</span>
              <div className={styles.metricIcon}><FiFileText size={18} /></div>
            </div>
            <h2 className={styles.val}>{inquiries.length} Inquiries</h2>
            <div className={styles.subVal}>
              🏍️ Bikes: {bikeInquiriesCount} | 🛣️ Drives: {testDriveCount} | ⚙️ Parts: {sparePartsCount}
            </div>
          </div>

          {/* Card 2: Financial Revenue */}
          <div className={styles.metricCard}>
            <div className={styles.cardHeader}>
              <span>Revenue (Aug 2026 YTD)</span>
              <div className={styles.metricIcon}><FiDollarSign size={18} /></div>
            </div>
            <h2 className={styles.val}>₹{(financials.revenue / 100000).toFixed(2)} Lakhs</h2>
            <div className={styles.subVal}>
              Expenses: ₹{(financials.expenses / 100000).toFixed(2)} L | Net Profit: ₹{(financials.netProfit / 100000).toFixed(2)} L
            </div>
          </div>

          {/* Card 3: Customers Breakdown */}
          <div className={styles.metricCard}>
            <div className={styles.cardHeader}>
              <span>Customer Segmentation</span>
              <div className={styles.metricIcon}><FiUsers size={18} /></div>
            </div>
            <h2 className={styles.val}>{customerStats.totalCustomers} Riders</h2>
            <div className={styles.subVal}>
              Regular: {customerStats.regularCustomersCount} (73%) | Occasional: {customerStats.sometimeCustomersCount} (27%)
            </div>
          </div>

          {/* Card 4: Customer Ratings & Satisfaction */}
          <div className={styles.metricCard}>
            <div className={styles.cardHeader}>
              <span>Customer Satisfaction</span>
              <div className={styles.metricIcon}><FiThumbsUp size={18} /></div>
            </div>
            <h2 className={styles.val} style={{ color: '#00E676' }}>
              {customerStats.satisfactionRate}% Happy
            </h2>
            <div className={styles.subVal}>
              😊 Happy: {customerStats.happyCustomersCount} | 🙁 Dissatisfied: {customerStats.dissatisfiedCustomersCount}
            </div>
          </div>
        </div>

        {/* Section Grid: Table of Inquiries + Analytics Bar */}
        <div className={styles.sectionGrid}>
          {/* Inquiry Management Table */}
          <div className={styles.cardBlock}>
            <div className={styles.blockTitle}>
              <span>📋 Live Customer Inquiries (Bikes, Test Rides & Spare Parts)</span>
              <span style={{ fontSize: '0.8rem', color: '#5865f2', fontWeight: 600 }}>
                {inquiries.length} Active Leads
              </span>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Customer Name</th>
                    <th>Type</th>
                    <th>Requested Model / Part</th>
                    <th>Phone</th>
                    <th>Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {inquiries.map((inq) => (
                    <tr key={inq.id}>
                      <td style={{ fontWeight: 700 }}>{inq.customerName}</td>
                      <td>
                        <span style={{
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          padding: '0.2rem 0.5rem',
                          borderRadius: '4px',
                          background: inq.type === 'Bike Buying' ? 'rgba(35,59,255,0.2)' : inq.type === 'Test Drive' ? 'rgba(0,230,118,0.2)' : 'rgba(255,171,0,0.2)',
                          color: inq.type === 'Bike Buying' ? '#5865f2' : inq.type === 'Test Drive' ? '#00E676' : '#FFAB00'
                        }}>
                          {inq.type}
                        </span>
                      </td>
                      <td style={{ maxWidth: '200px' }}>{inq.itemRequested}</td>
                      <td>{inq.customerPhone}</td>
                      <td style={{ fontSize: '0.8rem', color: '#a0aec0' }}>{inq.date}</td>
                      <td>
                        <select
                          className={styles.statusSelect}
                          value={inq.status}
                          onChange={(e) => updateInquiryStatus(inq.id, e.target.value as any)}
                        >
                          <option value="New">🟡 New</option>
                          <option value="In Progress">🔵 In Progress</option>
                          <option value="Contacted">🟣 Contacted</option>
                          <option value="Completed">🟢 Completed</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Customer Satisfaction & Financial Split */}
          <div className={styles.cardBlock}>
            <div className={styles.blockTitle}>
              <span>📊 Customer Feedback & Sentiment</span>
            </div>

            <div className={styles.barChartRow}>
              <div className={styles.barLabel}>
                <span>😊 Happy & Satisfied Customers</span>
                <span style={{ color: '#00E676' }}>{customerStats.happyCustomersCount} (96%)</span>
              </div>
              <div className={styles.barTrack}>
                <div className={styles.barFill} style={{ width: '96%', background: '#00E676' }}></div>
              </div>
            </div>

            <div className={styles.barChartRow}>
              <div className={styles.barLabel}>
                <span>🙁 Dissatisfied Feedback</span>
                <span style={{ color: '#FF5252' }}>{customerStats.dissatisfiedCustomersCount} (4%)</span>
              </div>
              <div className={styles.barTrack}>
                <div className={styles.barFill} style={{ width: '4%', background: '#FF5252' }}></div>
              </div>
            </div>

            <div className={styles.barChartRow} style={{ marginTop: '1.5rem' }}>
              <div className={styles.barLabel}>
                <span>⭐ Regular Repeat Customers</span>
                <span style={{ color: '#5865f2' }}>73%</span>
              </div>
              <div className={styles.barTrack}>
                <div className={styles.barFill} style={{ width: '73%', background: '#233BFF' }}></div>
              </div>
            </div>

            <div className={styles.barChartRow}>
              <div className={styles.barLabel}>
                <span>🔄 Occasional / Sometime Visitors</span>
                <span style={{ color: '#FFAB00' }}>27%</span>
              </div>
              <div className={styles.barTrack}>
                <div className={styles.barFill} style={{ width: '27%', background: '#FFAB00' }}></div>
              </div>
            </div>
          </div>
        </div>

        {/* Content Management System (CMS) for Adding Blogs */}
        <div className={styles.cardBlock}>
          <div className={styles.blockTitle}>
            <span>✍️ Showroom Content & Blog Publisher (Owner & Yamaha Official)</span>
          </div>

          {postSuccess && (
            <div style={{ padding: '0.85rem', background: 'rgba(0,230,118,0.15)', border: '1px solid #00E676', borderRadius: '10px', color: '#00E676', fontWeight: 700, marginBottom: '1rem' }}>
              <FiCheckCircle size={16} style={{ marginRight: '6px' }} /> Article published successfully to Yamaha Blogs Hub!
            </div>
          )}

          <form onSubmit={handlePublishBlog} className={styles.cmsForm}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#cbd5e0' }}>Publish Author Persona</label>
                <select
                  className={styles.formSelect}
                  value={authorType}
                  onChange={(e) => setAuthorType(e.target.value as any)}
                >
                  <option value="Dealer Owner">👑 Showroom Owner Post (Rajesh Sharma)</option>
                  <option value="Yamaha Official">🏢 Yamaha Official Corporate Release</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#cbd5e0' }}>Blog Category</label>
                <select
                  className={styles.formSelect}
                  value={blogCategory}
                  onChange={(e) => setBlogCategory(e.target.value as any)}
                >
                  <option value="Showroom News">Showroom News & Events</option>
                  <option value="Maintenance Guide">Dealer Maintenance Guide</option>
                  <option value="Official Release">Yamaha Official Release</option>
                </select>
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#cbd5e0' }}>Article Headline / Title</label>
              <input
                type="text"
                className={styles.formInput}
                placeholder="e.g. Complimentary Monsoon Maintenance Camp Announced at Blue Square"
                value={blogTitle}
                onChange={(e) => setBlogTitle(e.target.value)}
                required
              />
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#cbd5e0' }}>Short Excerpt</label>
              <input
                type="text"
                className={styles.formInput}
                placeholder="Brief 1-line summary for article card preview..."
                value={blogExcerpt}
                onChange={(e) => setBlogExcerpt(e.target.value)}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#cbd5e0' }}>Full Article Body</label>
              <textarea
                className={styles.formTextarea}
                placeholder="Write full article details, maintenance instructions, or official announcement..."
                value={blogContent}
                onChange={(e) => setBlogContent(e.target.value)}
                required
              />
            </div>

            <button type="submit" className={styles.publishBtn}>
              Publish Article to Showroom Blog Feed
            </button>
          </form>
        </div>
      </div>

      <Footer />
    </main>
  );
}
