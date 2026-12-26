import styles from '@/app/route-status.module.css';

export default function Loading() {
  return (
    <main className={styles.page}>
      <section className={styles.card} aria-labelledby="loading-title">
        <h1 id="loading-title">Loading page</h1>
        <p role="status">Please wait while the page loads.</p>
      </section>
    </main>
  );
}
