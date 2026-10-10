'use client';

import React, { useState } from 'react';
import styles from './UserDashboard.module.css';
import { useApp } from '@/context/AppContext';
import { Navbar } from '@/layouts/Navbar';
import { Footer } from '@/layouts/Footer';
import {
  FiCheckCircle,
  FiCheck,
  FiPrinter
} from 'react-icons/fi';
import Link from 'next/link';

const STAGES = [
  'Received',
  'Inspection',
  'Work In Progress',
  'Washing & Detailing',
  'Ready for Pickup'
];

export default function UserDashboardView() {
  const {
    currentUser,
    jobCards,
    activeOffer,
    addReview,
    addBlog
  } = useApp();

  const activeJob = jobCards[0];

  // Review form states
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewModel, setReviewModel] = useState('Yamaha YZF-R15M');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState(false);

  // Story state
  const [storyTitle, setStoryTitle] = useState('');
  const [storyContent, setStoryContent] = useState('');
  const [storySuccess, setStorySuccess] = useState(false);

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewComment) return;

    addReview({
      userName: currentUser ? currentUser.name : 'Vikram Malhotra',
      userRole: 'Verified Owner / Customer',
      rating: reviewRating,
      bikeModelOrService: reviewModel,
      comment: reviewComment
    });

    setReviewComment('');
    setReviewSuccess(true);
    setTimeout(() => setReviewSuccess(false), 3000);
  };

  const handleStorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!storyTitle || !storyContent) return;

    addBlog({
      title: storyTitle,
      slug: storyTitle.toLowerCase().replace(/\s+/g, '-'),
      excerpt: storyContent.slice(0, 100) + '...',
      content: storyContent,
      authorName: currentUser ? currentUser.name : 'Vikram Malhotra',
      authorType: 'Community Rider',
      category: 'Rider Story',
      imageUrl: 'https://images.unsplash.com/photo-1547549662-7741206132e6?auto=format&fit=crop&w=800&q=80',
      readTime: '3 min read'
    });

    setStoryTitle('');
    setStoryContent('');
    setStorySuccess(true);
    setTimeout(() => setStorySuccess(false), 3000);
  };

  const currentStageIndex = STAGES.indexOf(activeJob?.currentStage || 'Work In Progress');

  return (
    <main style={{ minHeight: '100vh', background: '#080a0f' }}>
      <Navbar />

      <div className={styles.container}>
        {/* Top Profile Bar */}
        <div className={styles.topBar}>
          <div className={styles.headerInfo}>
            <h1>👤 Customer Portal & Live Service Tracker</h1>
            <p>Track your Yamaha vehicle servicing in real-time, view invoices & upcoming reminders</p>
          </div>

          <div className={styles.profilePill}>
            <img
              src={currentUser?.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80'}
              alt="Customer Avatar"
              className={styles.avatar}
            />
            <div className={styles.profileText}>
              <h4>{currentUser?.name || 'Vikram Malhotra'}</h4>
              <span>{currentUser?.registeredBike || 'Yamaha YZF-R15M (MH-02-FE-8899)'}</span>
            </div>
          </div>
        </div>

        {/* Festival Alert Banner */}
        {activeOffer && (
          <div style={{
            background: 'linear-gradient(135deg, #1C2E60 0%, #233BFF 100%)',
            borderRadius: '16px',
            padding: '1.25rem 1.75rem',
            marginBottom: '2rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 10px 25px rgba(35,59,255,0.3)'
          }}>
            <div>
              <span style={{ fontSize: '0.75rem', fontWeight: 800, background: 'rgba(255,255,255,0.2)', padding: '0.2rem 0.6rem', borderRadius: '100px' }}>
                🎉 FESTIVAL ALERT FOR YOU
              </span>
              <h3 style={{ margin: '0.4rem 0 0.2rem 0', fontSize: '1.2rem', fontWeight: 800 }}>{activeOffer.title}</h3>
              <p style={{ margin: 0, fontSize: '0.85rem', opacity: 0.9 }}>{activeOffer.tagline}</p>
            </div>
            <Link
              href="/services#slot-checker"
              style={{
                background: '#ffffff',
                color: '#0b0e14',
                padding: '0.6rem 1.25rem',
                borderRadius: '100px',
                fontWeight: 800,
                fontSize: '0.85rem',
                textDecoration: 'none'
              }}
            >
              Book Service & Claim
            </Link>
          </div>
        )}

        <div className={styles.grid}>
          {/* Main Left: Servicing Status Tracker */}
          <div>
            {/* Live Servicing Progress Block */}
            <div className={styles.cardBlock}>
              <div className={styles.blockTitle}>
                <span>🏍️ Live Job Card: {activeJob?.ticketNo || 'YAM-2026-8891'}</span>
                <span style={{ fontSize: '0.82rem', color: '#00E676', fontWeight: 700 }}>
                  Est. Ready: {activeJob?.estimatedCompletion}
                </span>
              </div>

              {/* 5-Stage Stepper */}
              <div className={styles.timeline}>
                <div className={styles.timelineLine}>
                  <div
                    className={styles.timelineProgress}
                    style={{ width: `${((currentStageIndex + 1) / STAGES.length) * 100}%` }}
                  ></div>
                </div>

                {STAGES.map((stage, idx) => {
                  const isCompleted = idx < currentStageIndex;
                  const isActive = idx === currentStageIndex;

                  return (
                    <div
                      key={stage}
                      className={`
                        ${styles.stepNode}
                        ${isActive ? styles.activeStep : ''}
                        ${isCompleted ? styles.completedStep : ''}
                      `}
                    >
                      <div className={styles.nodeDot}>
                        {isCompleted ? <FiCheck size={16} /> : idx + 1}
                      </div>
                      <span className={styles.stepLabel}>{stage}</span>
                    </div>
                  );
                })}
              </div>

              {/* Job Metadata */}
              <div className={styles.jobMeta}>
                <div className={styles.metaItem}>
                  <p>Vehicle Registered</p>
                  <h5>{activeJob?.bikeModel}</h5>
                </div>
                <div className={styles.metaItem}>
                  <p>License Plate</p>
                  <h5>{activeJob?.licensePlate}</h5>
                </div>
                <div className={styles.metaItem}>
                  <p>Master Technician</p>
                  <h5>{activeJob?.mechanicAssigned}</h5>
                </div>
                <div className={styles.metaItem}>
                  <p>Received Time</p>
                  <h5>{activeJob?.receivedDate}</h5>
                </div>
              </div>
            </div>

            {/* Next Service Due Reminder */}
            <div className={styles.cardBlock}>
              <div className={styles.blockTitle}>
                <span>📅 Next Periodic Servicing Schedule</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>Recommended Due Date</h4>
                  <p style={{ margin: '0.2rem 0 0 0', color: '#5865f2', fontWeight: 700, fontSize: '1rem' }}>
                    {activeJob?.nextServiceDueDate || '15 Dec 2026'} ({activeJob?.nextServiceKilometers || '10,000 km'})
                  </p>
                  <p style={{ margin: '0.2rem 0 0 0', color: '#a0aec0', fontSize: '0.82rem' }}>
                    Includes complimentary VVA throttle recalibration & synthetic engine oil change.
                  </p>
                </div>
                <Link
                  href="/services#slot-checker"
                  className={styles.submitBtn}
                  style={{ width: 'auto', padding: '0.75rem 1.5rem', textDecoration: 'none' }}
                >
                  Schedule Next Service Now
                </Link>
              </div>
            </div>

            {/* Submit Reviews & Post Rider Story */}
            <div className={styles.cardBlock}>
              <div className={styles.blockTitle}>
                <span>⭐ Submit Review & Share Rider Story</span>
              </div>

              {reviewSuccess && (
                <div style={{ padding: '0.75rem', background: 'rgba(0,230,118,0.15)', color: '#00E676', borderRadius: '8px', fontWeight: 700, marginBottom: '1rem' }}>
                  <FiCheckCircle size={16} style={{ marginRight: '4px' }} /> Review saved & posted!
                </div>
              )}

              <form onSubmit={handleReviewSubmit} style={{ marginBottom: '2rem' }}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Select Rating (1 to 5 Stars)</label>
                  <select
                    className={styles.select}
                    value={reviewRating}
                    onChange={(e) => setReviewRating(Number(e.target.value))}
                  >
                    <option value={5}>⭐⭐⭐⭐⭐ 5 Stars - Exceptional World-Class</option>
                    <option value={4}>⭐⭐⭐⭐ 4 Stars - Very Good</option>
                    <option value={3}>⭐⭐⭐ 3 Stars - Average</option>
                    <option value={2}>⭐⭐ 2 Stars - Needs Improvement</option>
                    <option value={1}>⭐ 1 Star - Poor</option>
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>Review For</label>
                  <input
                    type="text"
                    className={styles.input}
                    value={reviewModel}
                    onChange={(e) => setReviewModel(e.target.value)}
                    placeholder="e.g. Yamaha R15M or Showroom Servicing"
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>Your Review & Detailed Feedback</label>
                  <textarea
                    className={styles.textarea}
                    placeholder="Share your ownership experience, track performance, or aftersales feedback..."
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    required
                  />
                </div>

                <button type="submit" className={styles.submitBtn}>
                  Post Showroom & Bike Review
                </button>
              </form>

              {/* Share Rider Story Blog */}
              <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '1.5rem' }}>
                <h4 style={{ margin: '0 0 1rem 0', fontSize: '1rem', fontWeight: 800 }}>
                  ✍️ Write Community Rider Story / Tour Blog
                </h4>

                {storySuccess && (
                  <div style={{ padding: '0.75rem', background: 'rgba(0,230,118,0.15)', color: '#00E676', borderRadius: '8px', fontWeight: 700, marginBottom: '1rem' }}>
                    <FiCheckCircle size={16} style={{ marginRight: '4px' }} /> Rider story published to Yamaha Community Blogs!
                  </div>
                )}

                <form onSubmit={handleStorySubmit}>
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Story Title</label>
                    <input
                      type="text"
                      className={styles.input}
                      placeholder="e.g. Solo Ride across Western Ghats on my Aerox 155"
                      value={storyTitle}
                      onChange={(e) => setStoryTitle(e.target.value)}
                      required
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.label}>Story Details</label>
                    <textarea
                      className={styles.textarea}
                      placeholder="Describe your tour route, mileage experience, and riding memories..."
                      value={storyContent}
                      onChange={(e) => setStoryContent(e.target.value)}
                      required
                    />
                  </div>

                  <button type="submit" className={styles.submitBtn} style={{ background: '#00E676', color: '#0b0e14' }}>
                    Publish Story to Community Blogs
                  </button>
                </form>
              </div>
            </div>
          </div>

          {/* Right Sidebar: Invoices & Service Records */}
          <div>
            <div className={styles.cardBlock}>
              <div className={styles.blockTitle}>
                <span>🧾 Service Invoice Breakdown</span>
              </div>

              <div className={styles.invoiceCard}>
                <div style={{ fontSize: '0.8rem', color: '#718096', fontWeight: 700, marginBottom: '0.5rem' }}>
                  INVOICE #: {activeJob?.invoiceId || 'INV-YAM-9921'}
                </div>

                <div className={styles.invoiceRow}>
                  <span>Service Labor Charges</span>
                  <span>₹{activeJob?.costBreakdown.serviceCharge || 1200}</span>
                </div>
                <div className={styles.invoiceRow}>
                  <span>Genuine OEM Parts & Oil</span>
                  <span>₹{activeJob?.costBreakdown.partsCost || 3450}</span>
                </div>
                <div className={styles.invoiceRow}>
                  <span>GST Tax (18%)</span>
                  <span>₹{activeJob?.costBreakdown.tax || 837}</span>
                </div>

                <div className={styles.invoiceTotal}>
                  <span>Total Amount</span>
                  <span>₹{activeJob?.costBreakdown.totalAmount || 5487}</span>
                </div>
              </div>

              <button
                className={styles.printBtn}
                onClick={() => window.print()}
              >
                <FiPrinter size={16} style={{ marginRight: '6px' }} /> Print / Save Tax Invoice PDF
              </button>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </main>
  );
}
