import React from 'react';
import Link from 'next/link';
import { Navbar } from '@/layouts/Navbar';
import { Footer } from '@/layouts/Footer';
import buttonStyles from '@/components/ui/Button.module.css';
import { FiArrowLeft, FiSearch } from 'react-icons/fi';
import styles from './not-found.module.css';

export default function NotFound() {
  return (
    <main className={styles.notFoundMain}>
      <Navbar />

      <section className={styles.contentSection}>
        <div className={styles.searchIconWrapper}>
          <FiSearch size={32} />
        </div>

        <h1 className={styles.title}>
          Vehicle or Page Not Found
        </h1>

        <p className={styles.description}>
          The requested model or page could not be located in our current showroom inventory catalogue. Please verify the URL or explore our active vehicle lineup below.
        </p>

        <div className={styles.btnGroup}>
          <Link href="/motorcycles" className={`${buttonStyles.button} ${buttonStyles.primary}`}>
              Browse Motorcycles
          </Link>
          <Link href="/scooters" className={`${buttonStyles.button} ${buttonStyles.whiteOutline}`}>
              Browse Scooters
          </Link>
          <Link href="/" className={`${buttonStyles.button} ${buttonStyles.whiteOutline}`}>
              Back to Home
              <FiArrowLeft size={16} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <Footer />
    </main>
  );
}
