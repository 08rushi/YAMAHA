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

export default function BlogsView({ articles = [] }: { articles?: BlogPost[] }) {
  const [blogs, setBlogs] = useState<BlogPost[]>([...articles, ...INITIAL_BLOGS]);
  const likeBlog = (id: string) => {
    setBlogs((prev) => prev.map((b) => (b.id === id ? { ...b, likes: b.likes + 1 } : b)));
  };
  const [activeTab, setActiveTab] = useState<'blogs' | 'reviews'>('blogs');

  return (
    <main className={styles.main}>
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
            className={styles.swiperWrapper}
          >
            {blogs.map((blog) => (
              <SwiperSlide key={blog.id} className={styles.swiperSlideWrapper}>
                <div className={styles.slideCardContainer}>
                  <BlogCard blog={blog} onLike={likeBlog} />
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
        ) : (
          <div className={styles.reviewNoticeCard}>
            <div className={styles.reviewNoticeIconWrapper}>
              <FiInfo size={30} />
            </div>

            <h3 className={styles.reviewNoticeTitle}>
              Customer Review Publishing Notice
            </h3>

            <p className={styles.reviewNoticeText}>
              Verified customer feedback and delivery ratings will be collected and published here following showroom handovers and periodic workshop servicing.
            </p>

            <div className={styles.reviewNoticePill}>
              Zero unverified reviews or synthetic ratings displayed.
            </div>
          </div>
        )}
      </div>

      <Footer />
    </main>
  );
}
