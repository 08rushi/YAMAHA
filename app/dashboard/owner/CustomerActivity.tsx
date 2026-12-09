'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import ActionFeedback from '../ActionFeedback';
import { statusLabel } from '../statusLabels';
import { type ActionResultView } from '../actionResult';
import {
  getOwnerCustomerActivityAction,
  type OwnerActivityCursor,
  type OwnerCustomerActivityItem,
} from './customer-actions';
import styles from './OwnerDashboard.module.css';

const provenanceLabels: Record<OwnerCustomerActivityItem['provenance'], string> = {
  linked_request: 'Linked service request',
  authenticated_submission: 'Submitted while signed in',
  linked_appointment: 'Customer-linked appointment',
  linked_record: 'Record linked to appointment',
  unlinked_record: 'Customer record · appointment unlinked',
};

export default function CustomerActivity({ customerId, formatDate }: {
  customerId: string;
  formatDate: (value: string) => string;
}) {
  const headingId = useId();
  const requestIdRef = useRef(0);
  const [items, setItems] = useState<OwnerCustomerActivityItem[]>([]);
  const [nextCursor, setNextCursor] = useState<OwnerActivityCursor | null>(null);
  const [pending, setPending] = useState(true);
  const [feedback, setFeedback] = useState<ActionResultView>({});

  const load = useCallback(async (cursor: OwnerActivityCursor | null) => {
    const requestId = ++requestIdRef.current;
    setPending(true);
    setFeedback({});
    try {
      const result = await getOwnerCustomerActivityAction({ customerId, cursor });
      if (requestId !== requestIdRef.current) return;
      if (result.error) {
        if (result.code === 'forbidden' || result.code === 'not_found') {
          setItems([]);
          setNextCursor(null);
        }
        setFeedback(result);
        return;
      }
      setItems((previous) => cursor ? [...previous, ...result.items] : result.items);
      setNextCursor(result.nextCursor);
    } catch {
      if (requestId === requestIdRef.current) {
        setFeedback({ error: 'Customer activity is unavailable. Please try again.', code: 'unavailable' });
      }
    } finally {
      if (requestId === requestIdRef.current) setPending(false);
    }
  }, [customerId]);

  useEffect(() => {
    void load(null);
    return () => { requestIdRef.current += 1; };
  }, [load]);

  return (
    <section className={styles.activitySection} aria-labelledby={headingId}>
      <h3 id={headingId}>Customer activity</h3>
      {pending && <p className={styles.mutedNote} role="status" aria-live="polite">Loading activity…</p>}
      <div className={styles.formFeedback} role="status" aria-live="polite">
        <ActionFeedback state={feedback} classNames={{ error: styles.errorText, success: styles.successText }} />
      </div>
      {!pending && !feedback.error && items.length === 0 && (
        <p className={styles.mutedNote}>No verified customer activity yet.</p>
      )}
      {items.length > 0 && (
        <ol className={styles.activityList}>
          {items.map((item) => (
            <li className={styles.activityItem} key={`${item.event_kind}:${item.event_id}`}>
              <strong>{item.title || statusLabel(item.record_type || item.event_kind)}</strong>
              <small>{provenanceLabels[item.provenance]} · <time dateTime={item.event_at}>{formatDate(item.event_at)}</time></small>
              {item.model && <small>Model: {item.model}</small>}
              {item.service_date && <small>Service: {formatDate(item.service_date)}{item.service_slot ? ` · ${item.service_slot}` : ''}</small>}
              {item.status && <small>Status: {statusLabel(item.status)}</small>}
              {item.source && <small>Source: {statusLabel(item.source)}</small>}
            </li>
          ))}
        </ol>
      )}
      {feedback.error && feedback.code === 'unavailable' && !pending && !nextCursor && (
        <button type="button" className={styles.subtleButton} onClick={() => void load(null)}>Retry activity</button>
      )}
      {nextCursor && (
        <button type="button" className={styles.subtleButton} disabled={pending} onClick={() => void load(nextCursor)}>
          {pending ? 'Loading…' : 'Load more activity'}
        </button>
      )}
    </section>
  );
}
