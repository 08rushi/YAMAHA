import React from 'react';
import Link from 'next/link';
import { FiArrowRight } from 'react-icons/fi';
import { BIKES, type Bike } from '@/utils/bikeData';
import styles from './HomeDiscovery.module.css';

interface HomeDiscoveryProps {
  onBookRide: (bike: Bike) => void;
}

const CATEGORIES = [
  { key: 'Motorcycles', href: '/motorcycles', blurb: 'R-Series, MT-Series and FZ street machines.' },
  { key: 'Scooters', href: '/scooters', blurb: 'Aerox, RayZR and Fascino for the city.' },
  { key: 'Electric', href: '/electric', blurb: 'Yamaha electric mobility, pricing on enquiry.' },
] as const;

const POPULAR_IDS = ['yamaha-r15v4', 'yamaha-mt15-v2', 'yamaha-fzs-fi-v4', 'yamaha-rayzr-125'];

export const HomeDiscovery: React.FC<HomeDiscoveryProps> = ({ onBookRide }) => {
  const popular = POPULAR_IDS.map((id) => BIKES.find((b) => b.id === id)).filter((b): b is Bike => Boolean(b));

  return (
    <section id="showcase" className={styles.section} aria-labelledby="discover-title">
      <div className={styles.inner}>
        <header className={styles.header}>
          <p className={styles.eyebrow}>Find your Yamaha</p>
          <h2 id="discover-title" className={styles.title}>Browse by category</h2>
        </header>

        <ul className={styles.categories}>
          {CATEGORIES.map((c) => {
            const list = BIKES.filter((b) => b.category === c.key);
            const cover = list[0];
            return (
              <li key={c.key}>
                <Link href={c.href} className={styles.catCard}>
                  {cover && <img src={cover.featuredImage} alt="" width={360} height={240} loading="lazy" />}
                  <div className={styles.catText}>
                    <h3>{c.key}</h3>
                    <p>{c.blurb}</p>
                    <span className={styles.catLink}>
                      {list.length} models <FiArrowRight aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>

        <header className={`${styles.header} ${styles.popularHeader}`}>
          <p className={styles.eyebrow}>Popular models</p>
          <h2 className={styles.title}>Featured lineup</h2>
          <p className={styles.note}>
            Prices are indicative ex-showroom figures. On-road price and stock are confirmed by the showroom.
          </p>
        </header>

        <ul className={styles.popular}>
          {popular.map((b) => (
            <li key={b.id} className={styles.card}>
              <Link href={`/bike/${b.id}`} className={styles.cardMedia} aria-label={`${b.name} details`}>
                <img src={b.featuredImage} alt={b.name} width={360} height={240} loading="lazy" />
              </Link>
              <div className={styles.cardBody}>
                <span className={styles.series}>{b.series}</span>
                <h3>{b.name}</h3>
                <p className={styles.price}>
                  {b.formattedPrice}
                  <small>{b.price > 0 ? ' Ex-showroom (indicative)' : ' Price on enquiry'}</small>
                </p>
                <div className={styles.cardActions}>
                  <Link href={`/bike/${b.id}`} className={styles.ghostBtn}>Details</Link>
                  <button type="button" className={styles.solidBtn} onClick={() => onBookRide(b)}>
                    Test ride
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
