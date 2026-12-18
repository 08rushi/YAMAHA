'use client';

import { useId, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { GarageReview } from '../garageTypes';
import { reviewVehicleAction } from '../garageActions';
import StaffActionForm from './StaffActionForm';
import styles from './StaffDashboard.module.css';

const decisions = {
  approve: 'Approve for booking',
  reject: 'Reject and archive',
  transfer: 'Transfer and approve',
};

function Review({ vehicle, candidates }: { vehicle: GarageReview; candidates: GarageReview[] }) {
  const id = useId();
  const [decision, setDecision] = useState<keyof typeof decisions | ''>('');
  const [source, setSource] = useState<GarageReview>();
  const selected = candidates.find(v => v.id === source?.id && v.revision === source.revision);

  return (
    <article className={styles.garageReview}>
      <div>
        <p className={styles.eyebrow}>PENDING REVIEW</p>
        <h3>{vehicle.nickname} · {vehicle.model}</h3>
        <p>{vehicle.customer_name}</p>
        <small>Account {vehicle.customer_id}</small>
        <small>Vehicle {vehicle.id}</small>
        {vehicle.duplicate && <p className={styles.garageDuplicate}>Possible duplicate on this account</p>}
      </div>
      <div>
        <div className={styles.field}>
          <label htmlFor={id}>Decision for {vehicle.nickname}</label>
          <select id={id} value={decision} onChange={event => {
            setDecision(event.target.value as keyof typeof decisions | '');
            setSource(undefined);
          }}>
            <option value="">Choose a decision</option>
            <option value="approve">Approve as a separate vehicle</option>
            <option value="reject">Reject and archive</option>
            <option value="transfer" disabled={!candidates.length}>Transfer from another account</option>
          </select>
        </div>
        {decision && (
          <StaffActionForm key={decision} action={reviewVehicleAction} submitLabel={decisions[decision]}>
            <input type="hidden" name="operation" value={decision} />
            <input type="hidden" name="vehicle_id" value={vehicle.id} />
            <input type="hidden" name="revision" value={vehicle.revision} />
            {vehicle.duplicate && (
              <label className={styles.reviewCheck}>
                <input type="checkbox" name="duplicate_checked" value="yes" required />
                I checked this account for a duplicate vehicle.
              </label>
            )}
            {decision === 'transfer' && (
              <>
                <div className={styles.field}>
                  <label htmlFor={id + '-source'}>Current approved vehicle and account</label>
                  <select id={id + '-source'} name="source_id" required value={selected?.id ?? ''}
                    onChange={event => setSource(candidates.find(v => v.id === event.target.value))}>
                    <option value="">Choose the verified source</option>
                    {candidates.map(v => (
                      <option key={v.id} value={v.id}>
                        {v.customer_name} · {v.nickname} · {v.customer_id} · {v.id}
                      </option>
                    ))}
                  </select>
                </div>
                {selected && (
                  <>
                    <input type="hidden" name="source_revision" value={selected.revision} />
                    <small>From {selected.customer_name} · {selected.customer_id}</small>
                    <small>Vehicle {selected.nickname} · {selected.id}</small>
                  </>
                )}
                <label key={selected?.id ?? 'none'} className={styles.reviewCheck}>
                  <input type="checkbox" name="transfer_checked" value="yes" required />
                  I verified the vehicle and both accounts offline. Archive the source entry and keep prior visits with the original customer.
                </label>
              </>
            )}
          </StaffActionForm>
        )}
      </div>
    </article>
  );
}

export default function GarageReviewPanel({ vehicles, error }: { vehicles: GarageReview[]; error?: string }) {
  const pending = vehicles.filter(v => v.status === 'pending');
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  return (
    <section className={styles.panel} aria-busy={refreshing}>
      <div className={styles.panelHeader}>
        <div>
          <h2>Pending vehicles{!error && ` (${pending.length})`}</h2>
          <p>Check the account and vehicle offline before approval. A matching model alone cannot identify a vehicle.</p>
        </div>
        <button type="button" className={styles.secondaryButton} disabled={refreshing}
          onClick={() => startRefresh(() => router.refresh())}>
          {refreshing ? 'Refreshing…' : 'Refresh reviews'}
        </button>
      </div>
      {error ? <p role="alert" className={styles.errorText}>{error}</p> :
        !pending.length ? <p role="status">No vehicles awaiting review.</p> :
        pending.map(vehicle => (
          <Review
            key={vehicle.id + ':' + vehicle.revision}
            vehicle={vehicle}
            candidates={vehicles.filter(v => v.status === 'approved' && v.customer_id !== vehicle.customer_id
              && v.model.trim().toLowerCase() === vehicle.model.trim().toLowerCase())}
          />
        ))}
    </section>
  );
}
