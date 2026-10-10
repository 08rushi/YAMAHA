'use client';

import React from 'react';
import styles from './AccessoriesCarousel.module.css';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ACCESSORIES } from '@/utils/accessoriesData';
import { Button } from '@/components/ui/Button';
import { motion } from 'framer-motion';
import { FiShoppingBag } from 'react-icons/fi';

// Swiper React imports
import { Swiper, SwiperSlide } from 'swiper/react';
import { Pagination, Autoplay } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/pagination';

export const AccessoriesCarousel: React.FC = () => {
  return (
    <section id="accessories" className={styles.section}>
      <div className={styles.container}>
        <SectionHeading
          badge="Official Performance Gear"
          title="Yamaha Factory Gear & Accessories"
          subtitle="Precision carbon helmets, titanium Akrapovič exhaust systems, and CE Level-2 armored jackets."
        />

        <Swiper
          modules={[Pagination, Autoplay]}
          spaceBetween={24}
          slidesPerView={1}
          autoplay={{ delay: 4000, disableOnInteraction: false }}
          pagination={{ clickable: true }}
          breakpoints={{
            640: { slidesPerView: 2 },
            1024: { slidesPerView: 3 },
          }}
          style={{ paddingBottom: '3.5rem' }}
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
                    <span className={styles.price}>{acc.formattedPrice}</span>
                    <Button variant="primary" icon={<FiShoppingBag size={16} />}>
                      Add to Cart
                    </Button>
                  </div>
                </div>
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    </section>
  );
};
