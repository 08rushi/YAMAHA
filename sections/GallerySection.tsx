'use client';

import React, { useState } from 'react';
import styles from './GallerySection.module.css';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { motion, AnimatePresence } from 'framer-motion';
import { FiX } from 'react-icons/fi';

const GALLERY_IMAGES = [
  {
    id: 1,
    url: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/R_Series/Thumbnail/r15m-carbon.webp',
    title: 'Yamaha YZF-R15M Carbon Edition',
    caption: 'Buddh International Circuit Track Day'
  },
  {
    id: 2,
    url: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/MT_Series/Thumbnail/MT15.webp',
    title: 'Yamaha MT-15 V2 Cyber Green',
    caption: 'Dark Side of Japan Night Ride'
  },
  {
    id: 3,
    url: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/X_Series/Thumbnail/xsr.webp',
    title: 'Yamaha XSR 155 Sport Heritage',
    caption: 'Neo Retro Scrambler Expedition'
  },
  {
    id: 4,
    url: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/Maxi/Thumbnail/aerox155versions.webp',
    title: 'Yamaha Aerox 155 Version S',
    caption: 'Performance Maxi Scooter Sprint'
  },
  {
    id: 5,
    url: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/FZ_Series/Thumbnail/Fzs-fi-v4-dlx-vermillion.webp',
    title: 'Yamaha FZ-S Fi Ver 4.0 DLX',
    caption: 'Lord of the Streets Urban Highway'
  },
  {
    id: 6,
    url: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/ev/Thumbnail/ec06.webp',
    title: 'Yamaha EC-06 EV Scooter',
    caption: 'Zero Emission Connected Mobility'
  }
];

export const GallerySection: React.FC = () => {
  const [selectedImage, setSelectedImage] = useState<typeof GALLERY_IMAGES[0] | null>(null);

  return (
    <section className={styles.section}>
      <div className={styles.bgGlow} />

      <div className={styles.container}>
        <SectionHeading
          badge="Visual Masterpieces"
          title="Yamaha Motor India Photography"
          subtitle="Explore authentic track captures, Call of the Blue weekend rides, and urban performance photography."
          light
          align="center"
        />

        {/* Photography Grid */}
        <div className={styles.galleryGrid}>
          {GALLERY_IMAGES.map((img) => (
            <motion.div
              key={img.id}
              className={styles.item}
              whileHover={{ y: -6 }}
              onClick={() => setSelectedImage(img)}
            >
              <div className={styles.imgWrapper}>
                <img src={img.url} alt={img.title} className={styles.img} />
              </div>
              <div className={styles.cardFooter}>
                <h4 className={styles.title}>{img.title}</h4>
                <span className={styles.caption}>{img.caption}</span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Lightbox Overlay */}
      <AnimatePresence>
        {selectedImage && (
          <motion.div
            className={styles.lightboxModal}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedImage(null)}
          >
            <button className={styles.closeBtn} onClick={() => setSelectedImage(null)} aria-label="Close modal">
              <FiX size={24} />
            </button>
            <img src={selectedImage.url} alt={selectedImage.title} className={styles.lightboxImg} />
            <h3 className={styles.lightboxTitle}>{selectedImage.title}</h3>
            <p className={styles.lightboxCaption}>{selectedImage.caption}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
