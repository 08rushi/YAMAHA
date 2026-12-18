'use client';

import { useId, type ReactNode } from 'react';
import { saveVehicleAction } from '../garageActions';
import type { GarageVehicle } from '../garageTypes';
import CustomerActionForm from './CustomerActionForm';
import styles from './UserDashboard.module.css';

const statusText = { approved: 'Approved for booking', pending: 'Awaiting review', archived: 'Archived' };

export function vehicleLabel(vehicle: GarageVehicle) {
  const archived = vehicle.status === 'archived' ? ' (archived)' : '';
  return `${vehicle.nickname} · ${vehicle.model} · ${vehicle.id.slice(0, 8)}${archived}`;
}

function VehicleFields({ vehicle }: { vehicle?: GarageVehicle }) {
  const id = useId();
  return (
    <CustomerActionForm action={saveVehicleAction} submitLabel={vehicle ? 'Save changes' : 'Submit for review'}>
      <input type="hidden" name="operation" value={vehicle ? 'edit' : 'add'} />
      {vehicle && <VehicleIdentity vehicle={vehicle} />}
      <div className={styles.field}>
        <label htmlFor={id + '-model'}>Yamaha model</label>
        <input id={id + '-model'} name="model" required maxLength={100} defaultValue={vehicle?.model} placeholder="e.g. MT-15 V2" />
      </div>
      <div className={styles.field}>
        <label htmlFor={id + '-nickname'}>Nickname</label>
        <input id={id + '-nickname'} name="nickname" required maxLength={48} defaultValue={vehicle?.nickname} placeholder="e.g. Blue commuter" />
      </div>
      <p className={styles.garageHint}>
        {vehicle ? 'Changing the model requires a new review. A nickname change keeps the current status.'
          : 'Choose a distinct nickname for each vehicle. Staff review possible duplicates. Leave out registration and chassis numbers.'}
      </p>
    </CustomerActionForm>
  );
}

function VehicleIdentity({ vehicle }: { vehicle: GarageVehicle }) {
  return (
    <>
      <input type="hidden" name="vehicle_id" value={vehicle.id} />
      <input type="hidden" name="revision" value={vehicle.revision} />
    </>
  );
}

export default function GaragePanel({ vehicles, error, refresh }: {
  vehicles: GarageVehicle[];
  error?: string;
  refresh: ReactNode;
}) {
  return (
    <section className={styles.panel} id="customer-main-content">
      <div className={styles.panelHeader}>
        <div>
          <h2>My Yamaha Garage</h2>
          <p>After staff approval, select a vehicle in Book Workshop Service under Overview &amp; Profile.</p>
        </div>
        {refresh}
      </div>
      {error ? <p role="alert" className={styles.errorText}>{error}</p> : (
        <div className={styles.garageLayout}>
          <div>
            <h3>Saved vehicles ({vehicles.length})</h3>
            {!vehicles.length && <p className={styles.garageHint}>Add your first motorcycle or scooter to track visits by vehicle.</p>}
            {vehicles.map(vehicle => (
              <article className={styles.garageRow} key={vehicle.id + ':' + vehicle.revision}>
                <div className={styles.garageHeading}>
                  <h4>{vehicle.nickname}</h4>
                  <span data-state={vehicle.status}>{statusText[vehicle.status]}</span>
                </div>
                <p>{vehicle.model} · {vehicle.id.slice(0, 8)}</p>
                {vehicle.status !== 'archived' && (
                  <>
                    <details>
                      <summary>Edit vehicle</summary>
                      <VehicleFields vehicle={vehicle} />
                    </details>
                    <details>
                      <summary>Archive vehicle</summary>
                      <CustomerActionForm action={saveVehicleAction} submitLabel="Confirm archive">
                        <input type="hidden" name="operation" value="archive" />
                        <VehicleIdentity vehicle={vehicle} />
                        <label className={styles.garageCheck}>
                          <input type="checkbox" name="archive_checked" value="yes" required />
                          Archive {vehicle.nickname} and remove it from future bookings. Past visits stay in my history.
                        </label>
                      </CustomerActionForm>
                    </details>
                  </>
                )}
              </article>
            ))}
          </div>
          <div>
            <h3>Add vehicle</h3>
            <VehicleFields />
          </div>
        </div>
      )}
    </section>
  );
}
