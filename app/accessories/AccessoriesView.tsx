'use client';

import React, { useState } from 'react';
import { Navbar } from '@/layouts/Navbar';
import { Footer } from '@/layouts/Footer';
import { CustomCursor } from '@/components/ui/CustomCursor';
import { PageHeroHeader } from '@/components/ui/PageHeroHeader';
import { AccessoriesCarousel } from '@/sections/AccessoriesCarousel';
import { ACCESSORIES, Accessory } from '@/utils/accessoriesData';
import { Modal } from '@/components/ui/Modal';
import { useLenis } from '@/hooks/useLenis';
import { FiInfo, FiX } from 'react-icons/fi';
import styles from './page.module.css';

// Swiper imports
import { Swiper, SwiperSlide } from 'swiper/react';
import { Pagination, Navigation, Autoplay } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/navigation';

export default function AccessoriesView() {
  useLenis();
  const [modalOpen, setModalOpen] = useState(false);
  const [activeAccessory, setActiveAccessory] = useState<Accessory | null>(null);

  return (
    <main className={styles.accessoriesMain}>
      <CustomCursor />
      <Navbar onOpenTestRide={() => setModalOpen(true)} />

      {/* Hero Header */}
      <PageHeroHeader
        badgeText="Illustrative Gear & Merchandise"
        title="Accessories & Riding Gear Reference"
        subtitle="Illustrative catalogue of riding gear, consumables, and motorcycle protection accessories. Specifications and prices are unverified."
        badgeColor="#233BFF"
      />

      {/* Demonstration Notice Banner */}
      <div className={styles.noticeContainer}>
        <div className={styles.noticeBox} role="region" aria-label="Demonstration Notice">
          <FiInfo size={22} className={styles.noticeIcon} />
          <div>
            <strong className={styles.noticeTitle}>
              Front-End Demonstration Mode
            </strong>
            Accessory items, images, and prices are displayed as illustrative front-end previews. Pictured items are illustrative representations and do not represent verified official Yamaha merchandise. E-commerce checkout, shopping cart storage, and online ordering are not available. Physical stock, official merchandise lines, and verified pricing must be confirmed directly at the dealership counter once credentials and operations are confirmed.
          </div>
        </div>
      </div>

      {/* Accessories Featured Carousel */}
      <AccessoriesCarousel />

      {/* Full Catalog Section */}
      <section className={styles.catalogSection}>
        <h2 className={styles.catalogTitle}>
          Complete Accessories & Gear Catalogue
        </h2>

        <Swiper
          modules={[Pagination, Navigation, Autoplay]}
          spaceBetween={30}
          slidesPerView={1}
          autoplay={{ delay: 4500, disableOnInteraction: false }}
          pagination={{ clickable: true }}
          navigation={true}
          breakpoints={{
            640: { slidesPerView: 1.5 },
            768: { slidesPerView: 2 },
            1200: { slidesPerView: 3 },
          }}
          className={styles.swiperCustom}
        >
          {ACCESSORIES.map((acc) => (
            <SwiperSlide key={acc.id} className={styles.slideCustom}>
              <div className={styles.accessoryCard}>
                <div>
                  <div className={styles.imageContainer}>
                    <span className={styles.sampleBadge}>
                      Illustrative Sample
                    </span>
                    <img
                      src={acc.image}
                      alt={acc.name}
                      className={styles.accessoryImage}
                      loading="lazy"
                    />
                  </div>
                  <div className={styles.cardBody}>
                    <span className={styles.categoryTag}>
                      {acc.category} {acc.badge ? `• ${acc.badge}` : ''}
                    </span>
                    <h3 className={styles.accessoryName}>
                      {acc.name}
                    </h3>
                  </div>
                </div>

                <div className={styles.cardFooter}>
                  <div>
                    <span className={styles.priceVal}>
                      {acc.formattedPrice}*
                    </span>
                    <span className={styles.priceNotice}>
                      Indicative / Unverified
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveAccessory(acc)}
                    className={styles.enquireBtn}
                    aria-label={`Enquire about ${acc.name}`}
                  >
                    Enquire Item
                  </button>
                </div>
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </section>

      {/* Accessory Enquiry Demo Dialog */}
      {activeAccessory && (
        <div
          className={styles.dialogOverlay}
          onClick={() => setActiveAccessory(null)}
        >
          <div
            className={styles.dialogBox}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.dialogHeader}>
              <span className={styles.dialogBadge}>
                Accessory Enquiry Preview (Illustrative)
              </span>
              <button
                type="button"
                onClick={() => setActiveAccessory(null)}
                className={styles.dialogCloseBtn}
                aria-label="Close dialog"
              >
                <FiX size={20} />
              </button>
            </div>

            <h3 className={styles.dialogTitle}>
              {activeAccessory.name}
            </h3>
            <p className={styles.dialogSub}>
              Category: <strong>{activeAccessory.category}</strong> | Indicative Price: <strong>{activeAccessory.formattedPrice} (Unverified)</strong>
            </p>

            <div className={styles.dialogWarning}>
              <strong className={styles.dialogWarningTitle}>
                Front-End Demonstration Mode
              </strong>
              [Demonstration Mode: This is an enquiry preview for "{activeAccessory.name}". Pictured items and pricing are illustrative representations and are not verified official Yamaha products. Online checkout, cart persistence, and online ordering are not active. Physical stock, official gear lines, and verified pricing must be confirmed directly at the dealership counter once credentials and operations are confirmed.]
            </div>

            <button
              type="button"
              onClick={() => setActiveAccessory(null)}
              className={styles.dialogActionBtn}
            >
              Close Preview
            </button>
          </div>
        </div>
      )}

      <Footer />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </main>
  );
}
