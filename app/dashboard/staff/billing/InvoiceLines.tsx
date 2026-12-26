'use client';

import { useRef, useState } from 'react';
import StaffActionForm from '../StaffActionForm';
import { issueItemizedAction } from '../operational-actions';
import styles from '../StaffOperationalViews.module.css';

export type Charge = { id: string; description: string; quantity: number; unit_price: number };
export default function InvoiceLines({ today, job, charges }: { today: string; job?: string; charges?: Charge[] }) {
  const [rows, setRows] = useState([0]);
  const next = useRef(1);
  return <StaffActionForm operationRequest action={issueItemizedAction} submitLabel="Issue itemized invoice" className={styles.form}>
    {job ? <input type="hidden" name="job_id" value={job} /> : <>
      <label className={styles.field}>Customer name<input name="customer_name" required maxLength={120} /></label>
      <label className={styles.field}>Phone<input name="phone" type="tel" maxLength={30} /></label>
      <label className={styles.field}>Invoice type<select name="invoice_type">
        {['service','vehicle','parts','other'].map(k => <option key={k}>{k}</option>)}
      </select></label>
    </>}
    <label className={styles.field}>Issue date<input name="issue_date" type="date" required defaultValue={today} /></label>
    <label className={styles.field}>Due date<input name="due_date" type="date" /></label>
    {(charges ?? rows).map((item,i) => <fieldset className={styles.line} key={typeof item === 'number' ? item : item.id}>
      <legend>Item {i+1}</legend>
      {typeof item === 'number' ? <>
        <label className={styles.field}>Description<input required name="line_description" maxLength={200} /></label>
        <label className={styles.field}>Units<input required name="line_quantity" type="number" defaultValue={1} min="0.01" step="0.01" /></label>
        <label className={styles.field}>Unit price (₹)<input required name="line_price" type="number" min="0" step="0.01" /></label>
      </> : <>
        <input type="hidden" name="charge_id" value={item.id} />
        <p>{item.description} · {item.quantity} × ₹{Number(item.unit_price).toFixed(2)}</p>
      </>}
      <label className={styles.field}>Tax (%)<input required name="line_tax" type="number" min="0" max="100" step="0.01" /></label>
      {typeof item === 'number' && rows.length>1 && <button type="button" onClick={() => setRows(rows.filter(id=>id!==item))}>Remove item {i+1}</button>}
    </fieldset>)}
    {!job && rows.length < 250 && <button className={styles.primaryButton} type="button"
      onClick={() => setRows([...rows,next.current++])}>Add item</button>}
  </StaffActionForm>;
}
