'use client';

import React, { useState } from 'react';
import styles from './BlogsPage.module.css';
import { INITIAL_BLOGS, BlogPost } from '@/utils/blogsData';
import { Navbar } from '@/layouts/Navbar';
import { Footer } from '@/layouts/Footer';
import { BlogCard } from '@/components/blogs/BlogCard';
import { FiInfo } from 'react-icons/fi';

// Swiper imports
import { Swiper, SwiperSlide } from 'swiper/react';
import { Pagination, Navigation, Autoplay } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/navigation';

export default function BlogsView() {
  const [blogs, setBlogs] = useState<BlogPost[]>(INITIAL_BLOGS);
  const likeBlog = (id: string) => {
    setBlogs((prev) => prev.map((b) => (b.id === id ? { ...b, likes: b.likes + 1 } : b)));
  };
  const [activeTab, setActiveTab] = useState<'blogs' | 'reviews'>('blogs');

  return (
    <main style={{ minHeight: '100vh', background: '#080a0f' }}>
      <Navbar />

      <div className={styles.container}>
        <div className={styles.header}>
          <h1>Showroom Articles & Community Updates</h1>
          <p>Maintenance advice, community rider stories, and motorcycle ownership insights</p>
        </div>

        <div className={styles.tabsRow}>
          <button
            className={`${styles.tabBtn} ${activeTab === 'blogs' ? styles.activeTab : ''}`}
            onClick={() => setActiveTab('blogs')}
          >
            📰 Articles & Guides ({blogs.length})
          </button>
          <button
            className={`${styles.tabBtn} ${activeTab === 'reviews' ? styles.activeTab : ''}`}
            onClick={() => setActiveTab('reviews')}
          >
            ⭐ Customer Reviews
          </button>
        </div>

        {activeTab === 'blogs' ? (
          <Swiper
            modules={[Pagination, Navigation, Autoplay]}
            spaceBetween={30}
            slidesPerView={1}
            autoplay={{ delay: 5000, disableOnInteraction: false }}
            pagination={{ clickable: true }}
            navigation={true}
            breakpoints={{
              640: { slidesPerView: 1.5 },
              768: { slidesPerView: 2 },
              1200: { slidesPerView: 3 },
            }}
            style={{ paddingBottom: '3.5rem' }}
          >
            {blogs.map((blog) => (
              <SwiperSlide key={blog.id} style={{ height: 'auto', display: 'flex' }}>
                <div style={{ width: '100%', display: 'flex' }}>
                  <BlogCard blog={blog} onLike={likeBlog} />
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
        ) : (
          <div
            style={{
              backgroundColor: '#0f121a',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '16px',
              padding: '3.5rem 2rem',
              textAlign: 'center',
              maxWidth: '680px',
              margin: '1rem auto 4rem auto',
              color: '#ffffff'
            }}
          >
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                backgroundColor: 'rgba(35, 59, 255, 0.12)',
                color: '#5865f2',
                marginBottom: '1.25rem'
              }}
            >
              <FiInfo size={30} />
            </div>

            <h3 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '0.75rem', color: '#ffffff' }}>
              Customer Review Publishing Notice
            </h3>

            <p style={{ color: '#a0aec0', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '1.25rem' }}>
              Verified customer feedback and delivery ratings will be collected and published here following showroom handovers and periodic workshop servicing.
            </p>

            <div
              style={{
                display: 'inline-block',
                padding: '0.5rem 1rem',
                backgroundColor: 'rgba(255, 255, 255, 0.04)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '8px',
                color: '#718096',
                fontSize: '0.8rem'
              }}
            >
              Zero unverified reviews or synthetic ratings displayed.
            </div>
          </div>
        )}
      </div>

      <Footer />
    </main>
  );
}
