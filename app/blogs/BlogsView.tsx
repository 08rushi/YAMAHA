'use client';

import React, { useState } from 'react';
import styles from './BlogsPage.module.css';
import { useApp } from '@/context/AppContext';
import { Navbar } from '@/layouts/Navbar';
import { Footer } from '@/layouts/Footer';
import { BlogCard } from '@/components/blogs/BlogCard';
import { ReviewCard } from '@/components/reviews/ReviewCard';

// Swiper imports
import { Swiper, SwiperSlide } from 'swiper/react';
import { Pagination, Navigation, Autoplay } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/navigation';

export default function BlogsView() {
  const { blogs, reviews, likeBlog } = useApp();
  const [activeTab, setActiveTab] = useState<'blogs' | 'reviews'>('blogs');

  return (
    <main style={{ minHeight: '100vh', background: '#080a0f' }}>
      <Navbar />

      <div className={styles.container}>
        <div className={styles.header}>
          <h1>Yamaha Official & Showroom Articles & Reviews</h1>
          <p>Read official releases, owner maintenance guides, rider stories & verified customer reviews</p>
        </div>

        <div className={styles.tabsRow}>
          <button
            className={`${styles.tabBtn} ${activeTab === 'blogs' ? styles.activeTab : ''}`}
            onClick={() => setActiveTab('blogs')}
          >
            📰 Articles & Blogs ({blogs.length})
          </button>
          <button
            className={`${styles.tabBtn} ${activeTab === 'reviews' ? styles.activeTab : ''}`}
            onClick={() => setActiveTab('reviews')}
          >
            ⭐ Customer Reviews & Ratings ({reviews.length})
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
            {reviews.map((rev) => (
              <SwiperSlide key={rev.id} style={{ height: 'auto', display: 'flex' }}>
                <div style={{ width: '100%', display: 'flex' }}>
                  <ReviewCard review={rev} />
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
        )}
      </div>

      <Footer />
    </main>
  );
}
