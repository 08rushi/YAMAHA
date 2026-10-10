'use client';

import React from 'react';
import styles from './Testimonials.module.css';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Pagination, Autoplay } from 'swiper/modules';
import { FaStar } from 'react-icons/fa';
import 'swiper/css';
import 'swiper/css/pagination';

const REVIEWS = [
  {
    id: 1,
    quote: "Riding the YZF-R15M at Buddh International Circuit was pure exhilaration. The VVA acceleration and USD forks give unbelievable cornering confidence.",
    name: "Vikramaditya S.",
    role: "Yamaha Track Day Rider",
    avatar: "https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/R_Series/Thumbnail/r15m-carbon.webp"
  },
  {
    id: 2,
    quote: "The MT-15 Ver 2.0 torque output is addictive. Yamaha Blue Square concierge made delivery seamless with white-glove custom handover.",
    name: "Karan Sharma",
    role: "Call of the Blue Club Member",
    avatar: "https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/MT_Series/Thumbnail/MT15.webp"
  },
  {
    id: 3,
    quote: "Completed the Trans-Himalayan expedition on the Aerox 155 S. High altitude passes or city sprints — the 155cc liquid-cooled engine never misses a beat.",
    name: "Ananya Roy",
    role: "Maxi Touring Rider",
    avatar: "https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/Maxi/Thumbnail/aerox155versions.webp"
  }
];

export const Testimonials: React.FC = () => {
  return (
    <section className={styles.section}>
      <div className={styles.container}>
        <SectionHeading
          badge="Rider Experiences"
          title="Voices of the Call of the Blue Community"
          subtitle="Real reviews from track riders, Call of the Blue weekend explorers, and Aerox maxi owners."
          light
        />

        <Swiper
          modules={[Pagination, Autoplay]}
          spaceBetween={24}
          slidesPerView={1}
          autoplay={{ delay: 5000, disableOnInteraction: false }}
          pagination={{ clickable: true }}
          breakpoints={{
            768: { slidesPerView: 2 },
            1024: { slidesPerView: 3 },
          }}
          style={{ paddingBottom: '3.5rem' }}
        >
          {REVIEWS.map((rev) => (
            <SwiperSlide key={rev.id}>
              <div className={styles.card}>
                <div>
                  <div className={styles.stars}>
                    {[...Array(5)].map((_, i) => (
                      <FaStar key={i} size={16} />
                    ))}
                  </div>
                  <p className={styles.quote}>"{rev.quote}"</p>
                </div>

                <div className={styles.authorRow}>
                  <img src={rev.avatar} alt={rev.name} className={styles.avatar} />
                  <div>
                    <h4 className={styles.authorName}>{rev.name}</h4>
                    <span className={styles.authorRole}>{rev.role}</span>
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
