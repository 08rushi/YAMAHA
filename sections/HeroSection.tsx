'use client';

import React, { useState, useEffect } from 'react';
import styles from './HeroSection.module.css';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/Button';
import { FiArrowRight, FiZap } from 'react-icons/fi';
import Link from 'next/link';
import clsx from 'clsx';
import { BIKES } from '@/utils/bikeData';

interface HeroSectionProps {
  onExploreClick?: () => void;
  onBookRideClick?: () => void;
}

const HERO_SLIDES = [
  {
    id: 'yamaha-r15m',
    bike: BIKES[0],
    bgImage: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=1920&q=80',
    heroImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/R_Series/Thumbnail/r15m-carbon.webp',
    tag: 'THE CALL OF THE BLUE • YAMAHA MOTOR INDIA',
    title: 'MotoGP Track Victory',
    subtitle: 'YZF-R15M Carbon Edition',
    desc: 'Engineering inspired by track victory. M1-inspired carbon pattern fairings, Traction Control System, Assist & Slipper Clutch, and VVA telemetry.',
    power: '18.4 PS',
    topSpeed: '~140 km/h (Est.)',
    engine: '155cc VVA'
  },
  {
    id: 'yamaha-mt15-v2',
    bike: BIKES[2] || BIKES[0],
    bgImage: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=1920&q=80',
    heroImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/MT_Series/Thumbnail/MT15.webp',
    tag: 'RAW INITIAL TORQUE • HYPER NAKED',
    title: 'Dark Side of Japan',
    subtitle: 'MT-15 V2 Cyber City',
    desc: 'Agile street fighter powered by liquid-cooled 155cc 4-valve VVA engine, 37mm Gold USD front forks, and aggressive LED projector headlamp.',
    power: '18.4 PS',
    topSpeed: '~130 km/h (Est.)',
    engine: '155cc SOHC'
  },
  {
    id: 'yamaha-aerox155',
    bike: BIKES.find(b => b.id === 'yamaha-aerox155-s') || BIKES[1],
    bgImage: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=1920&q=80',
    heroImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/Maxi/Thumbnail/aerox155versions.webp',
    tag: 'AEROX 155 VERSION S • SMART KEY',
    title: 'Maxi Performance',
    subtitle: 'Aerox 155 Maxi Scooter',
    desc: 'Liquid-cooled 155cc VVA engine delivering 15 PS power assist, 14-inch wide wheels, smart key proximity ignition, and 24.5L storage.',
    power: '15.0 PS',
    topSpeed: '~120 km/h (Est.)',
    engine: '155cc Liquid'
  },
  {
    id: 'yamaha-r15v4',
    bike: BIKES[1] || BIKES[0],
    bgImage: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=1920&q=80',
    heroImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/R_Series/Thumbnail/r15v4-blue.webp',
    tag: 'SUPERSPORT LEGEND • RACING BLUE',
    title: 'Aerodynamic Surge',
    subtitle: 'YZF-R15 V4 Racing Blue',
    desc: 'Dual Channel ABS, Upside-Down front forks, bi-functional LED headlight, and Bluetooth Y-Connect smartphone telemetry.',
    power: '18.4 PS',
    topSpeed: '~140 km/h (Est.)',
    engine: '155cc VVA'
  }
];

export const HeroSection: React.FC<HeroSectionProps> = ({ onExploreClick, onBookRideClick }) => {
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  const slide = HERO_SLIDES[currentSlide];

  return (
    <section className={styles.heroContainer}>
      {/* Background imagery layer */}
      <div className={styles.bgWrapper}>
        {HERO_SLIDES.map((s, idx) => (
          <img
            key={s.bgImage + idx}
            src={s.bgImage}
            alt={s.title}
            className={clsx(styles.bgImage, idx === currentSlide && styles.activeBgImage)}
          />
        ))}
        <div className={styles.gradientOverlay} />
      </div>

      {/* Main 2-Column Hero Content */}
      <div className={styles.container}>
        {/* Left Column: Animated Text Content */}
        <div className={styles.textCol}>
          <AnimatePresence mode="wait">
            <motion.div
              key={`slide-text-${currentSlide}`}
              initial={{ opacity: 0, y: 25 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className={styles.badge}>
                <FiZap color="#00e5ff" size={14} />
                <span>{slide.tag}</span>
              </div>

              <h1 className={styles.title}>
                <span>{slide.title}</span> <br />
                <span className={styles.titleAccent}>{slide.subtitle}</span>
              </h1>

              <p className={styles.subheading}>{slide.desc}</p>

              <div className={styles.buttonGroup}>
                <Button
                  variant="racing"
                  icon={<FiArrowRight size={18} />}
                  onClick={onExploreClick}
                >
                  Explore Models
                </Button>
                <Link href={`/bike/${slide.bike.id}`}>
                  <Button variant="whiteOutline">Model Specs</Button>
                </Link>
                {onBookRideClick && (
                  <Button
                    variant="outline"
                    onClick={onBookRideClick}
                    className={styles.testRideHeroBtn}
                  >
                    Book Test Ride
                  </Button>
                )}
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Carousel Control Dash Indicators */}
          <div className={styles.carouselIndicators}>
            {HERO_SLIDES.map((_, idx) => (
              <button
                key={idx}
                className={clsx(styles.indicatorDot, idx === currentSlide && styles.activeDot)}
                onClick={() => setCurrentSlide(idx)}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>
        </div>

        {/* Right Column: Uncropped Hero Vehicle Stage */}
        <div className={styles.imgCol}>
          <div className={styles.stageGlow} />
          <AnimatePresence mode="wait">
            <motion.div
              key={`slide-img-${currentSlide}`}
              initial={{ opacity: 0, scale: 0.94, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: -15 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className={styles.stageContainer}
            >
              <div className={styles.bikeImgWrapper}>
                <img
                  src={slide.heroImage}
                  alt={slide.subtitle}
                  className={styles.bikeShowcaseImg}
                />
                <div className={styles.floorShadow} />
              </div>

              {/* Floating Low-Profile Telemetry Capsule */}
              <div className={styles.telemetryCapsule}>
                <div className={styles.telemetryItem}>
                  <span className={styles.statVal}>{slide.power}</span>
                  <span className={styles.statLbl}>Power</span>
                </div>
                <div className={styles.telemetryDivider} />
                <div className={styles.telemetryItem}>
                  <span className={styles.statVal}>{slide.topSpeed}</span>
                  <span className={styles.statLbl}>Top Speed (Est.)</span>
                </div>
                <div className={styles.telemetryDivider} />
                <div className={styles.telemetryItem}>
                  <span className={styles.statVal}>{slide.engine}</span>
                  <span className={styles.statLbl}>Engine</span>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
};
