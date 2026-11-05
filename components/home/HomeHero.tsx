import React from 'react';
import Link from 'next/link';
import { FiArrowRight, FiClock, FiMapPin, FiPhone } from 'react-icons/fi';
import { BIKES, type Bike } from '@/utils/bikeData';
import { SHOWROOM_DETAILS, getPhoneLink } from '@/utils/showroomData';
import styles from './HomeHero.module.css';

interface HomeHeroProps {
  onBookRide: () => void;
}

const HERO_BIKE = BIKES.find((b) => b.id === 'yamaha-r15m') ?? BIKES[0];
const SECONDARY = ['yamaha-mt15-v2', 'yamaha-aerox155-s', 'yamaha-rayzr-125']
  .map((id) => BIKES.find((b) => b.id === id))
  .filter((b): b is Bike => Boolean(b));

export const HomeHero: React.FC<HomeHeroProps> = ({ onBookRide }) => {
  const phoneLink = getPhoneLink();
  return (
    <section className={styles.hero} aria-labelledby="home-hero-title">
      <div className={styles.inner}>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>{SHOWROOM_DETAILS.name} · Pune</p>
          <h1 id="home-hero-title" className={styles.title}>
            Ride the <span className={styles.accent}>Revs</span> of Yamaha.
          </h1>
          <p className={styles.lead}>
            Explore Yamaha motorcycles and scooters, compare models, plan your finance and book
            a test ride or service at our Katraj–Kondhwa Road showroom.
          </p>
          <div className={styles.actions}>
            <button type="button" className={styles.primaryBtn} onClick={onBookRide}>
              Book a Test Ride <FiArrowRight aria-hidden="true" />
            </button>
            <Link href="/motorcycles" className={styles.secondaryBtn}>
              Explore Motorcycles
            </Link>
          </div>
          <ul className={styles.facts} aria-label="Showroom essentials">
            <li>
              <FiClock aria-hidden="true" />
              <span>
                {SHOWROOM_DETAILS.displayHoursWeekday}
                <small>Mon–Sat · Sunday closed</small>
              </span>
            </li>
            <li>
              <FiMapPin aria-hidden="true" />
              <span>
                <a href={SHOWROOM_DETAILS.mapLink} target="_blank" rel="noopener noreferrer">
                  Katraj Kondhwa Road, Pune
                </a>
                <small>Get directions</small>
              </span>
            </li>
            <li>
              <FiPhone aria-hidden="true" />
              <span>
                {phoneLink ? <a href={phoneLink}>{SHOWROOM_DETAILS.displayPhone}</a> : SHOWROOM_DETAILS.displayPhone}
                <small>Call or WhatsApp</small>
              </span>
            </li>
          </ul>
        </div>

        <div className={styles.stage}>
          <div className={styles.stageBadge}>{HERO_BIKE.badge ?? 'Featured'}</div>
          <img
            src={HERO_BIKE.featuredImage}
            alt={`${HERO_BIKE.name} motorcycle`}
            className={styles.bikeImg}
            width={900}
            height={600}
            fetchPriority="high"
          />
          <div className={styles.stageMeta}>
            <div>
              <h2 className={styles.bikeName}>{HERO_BIKE.name}</h2>
              <p className={styles.bikeSub}>
                {HERO_BIKE.specs.displacement} · {HERO_BIKE.power}
              </p>
            </div>
            <Link href={`/bike/${HERO_BIKE.id}`} className={styles.detailsLink}>
              View details <FiArrowRight aria-hidden="true" />
            </Link>
          </div>
          <ul className={styles.thumbs} aria-label="More Yamaha models">
            {SECONDARY.map((b) => (
              <li key={b.id}>
                <Link href={`/bike/${b.id}`} className={styles.thumb}>
                  <img src={b.featuredImage} alt="" width={120} height={80} loading="lazy" />
                  <span>{b.name.replace('Yamaha ', '')}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};
