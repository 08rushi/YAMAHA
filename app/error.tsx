'use client';

import Link from 'next/link';
import styles from './route-status.module.css';

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className={styles.page}>
      <section className={styles.card} aria-labelledby="route-error-title">
        <h1 id="route-error-title">This page could not be loaded</h1>
        <p>Please try again. If you were submitting a request, check its status before submitting it again.</p>
        <button type="button" onClick={retry}>Try again</button>
        <Link href="/">Return to the showroom</Link>
      </section>
    </main>
  );
}
