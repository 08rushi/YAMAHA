import React from 'react';
import Link from 'next/link';
import { Navbar } from '@/layouts/Navbar';
import { Footer } from '@/layouts/Footer';
import { Button } from '@/components/ui/Button';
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
          <Link href="/motorcycles">
            <Button variant="primary">
              Browse Motorcycles
            </Button>
          </Link>
          <Link href="/scooters">
            <Button variant="whiteOutline">
              Browse Scooters
            </Button>
          </Link>
          <Link href="/">
            <Button variant="whiteOutline" icon={<FiArrowLeft size={16} />}>
              Back to Home
            </Button>
          </Link>
        </div>
      </section>

      <Footer />
    </main>
  );
}
