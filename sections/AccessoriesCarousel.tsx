'use client';

import React, { useRef } from 'react';
import Link from 'next/link';
import styles from './AccessoriesCarousel.module.css';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ACCESSORIES } from '@/utils/accessoriesData';
import { Button } from '@/components/ui/Button';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';

// Swiper React imports
import { Swiper, SwiperSlide } from 'swiper/react';
import { Pagination, Autoplay, Navigation } from 'swiper/modules';
import type { Swiper as SwiperType } from 'swiper';
import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/navigation';

export const AccessoriesCarousel: React.FC = () => {
  const swiperRef = useRef<SwiperType | null>(null);

  return (
    <section id="accessories" className={styles.section}>
      <div className={styles.bgGlow} />

      <div className={styles.container}>
        <SectionHeading
          badge="Illustrative Gear & Merchandise"
          title="Riding Gear & Accessories Reference"
          subtitle="Illustrative gear and accessories overview. Displayed items and prices are unverified samples."
          light
          align="center"
        />

        <div className={styles.sliderWrapper}>
          {/* Left Arrow Button */}
          <button
            type="button"
            className={`${styles.arrowBtn} ${styles.arrowPrev}`}
            onClick={() => swiperRef.current?.slidePrev()}
            aria-label="Previous slide"
          >
            <FiChevronLeft size={22} />
          </button>

          {/* Right Arrow Button */}
          <button
            type="button"
            className={`${styles.arrowBtn} ${styles.arrowNext}`}
            onClick={() => swiperRef.current?.slideNext()}
            aria-label="Next slide"
          >
            <FiChevronRight size={22} />
          </button>

          <Swiper
            onBeforeInit={(swiper) => {
              swiperRef.current = swiper;
            }}
            modules={[Pagination, Autoplay, Navigation]}
            spaceBetween={24}
            slidesPerView={1}
            autoplay={{ delay: 4000, disableOnInteraction: false }}
            pagination={{ clickable: true }}
            breakpoints={{
              640: { slidesPerView: 2 },
              1024: { slidesPerView: 3 },
            }}
            className={styles.swiperContainer}
          >
            {ACCESSORIES.map((acc) => (
              <SwiperSlide key={acc.id}>
                <div className={styles.card}>
                  <div className={styles.imgWrapper}>
                    <img src={acc.image} alt={acc.name} className={styles.img} />
                    {acc.badge && <span className={styles.badge}>{acc.badge}</span>}
                  </div>

                  <div className={styles.body}>
                    <div>
                      <span className={styles.cat}>{acc.category}</span>
                      <h3 className={styles.name}>{acc.name}</h3>
                    </div>

                    <div className={styles.footer}>
                      <span className={styles.price}>{acc.formattedPrice}*</span>
                      <Link href="/accessories" className={styles.enquireLink}>
                        <Button variant="primary">
                          Enquire Item
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      </div>
    </section>
  );
};
