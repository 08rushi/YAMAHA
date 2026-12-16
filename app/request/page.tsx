'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { getTodayInIndia } from '@/utils/appointmentSlots';
import styles from './page.module.css';
import { createPublicRequestAction } from './actions';
type RequestType = 'Test Ride' | 'Service Booking' | 'Finance Consultation' | 'Spare Parts' | 'Accessories';
const requestTypes: RequestType[] = ['Test Ride', 'Service Booking', 'Finance Consultation', 'Spare Parts', 'Accessories'];
export default function RequestPage() {
 const [minimumDate, setMinimumDate] = useState<string>();
 const submitting = useRef(false);
 useEffect(() => { setMinimumDate(getTodayInIndia()); }, []);
 const [type,setType]=useState<RequestType>('Test Ride'),[model,setModel]=useState('Yamaha YZF-R15M'),[name,setName]=useState(''),[email,setEmail]=useState(''),[phone,setPhone]=useState(''),[date,setDate]=useState(''),[notes,setNotes]=useState(''),[reference,setReference]=useState(''),[error,setError]=useState(''),[pending,setPending]=useState(false);
 async function submit(event:React.FormEvent<HTMLFormElement>) {
  event.preventDefault();
  if (submitting.current) return;
  submitting.current = true;
  setError('');
  setPending(true);
  const fallbackError = 'We could not save your request right now. Please try again.';
  try {
   const website = String(new FormData(event.currentTarget).get('website') ?? '');
   const result = await createPublicRequestAction({type,model,name,email,phone,date,notes,website});
   if (result && 'error' in result && result.error) {
    const referenceId = 'referenceId' in result ? result.referenceId : undefined;
    setError(referenceId ? `${result.error} Reference ${referenceId}.` : result.error);
    return;
   }
   const savedReference = result && 'success' in result && result.success === true ? result.reference : undefined;
   if (typeof savedReference !== 'string' ||
       savedReference.length !== 12 || !/^YMH-[0-9A-F]{8}$/.test(savedReference)) {
    setError(fallbackError);
    return;
   }
   setReference(savedReference);
  } catch {
   setError(fallbackError);
  } finally {
   submitting.current = false;
   setPending(false);
  }
 }
 return <main className={styles.page}><header className={styles.header}><Link href="/" className={styles.brand}>YAMAHA <span>SHOWROOM</span></Link><Link href="/login?portal=customer" className={styles.loginLink}>Customer portal →</Link></header>
 <section className={styles.intro}><p>SHOWROOM REQUEST FORM</p><h1>Tell us what you need.</h1><span>Send a showroom enquiry about test rides, service bookings, finance consultations, spare parts, or accessories.</span></section>
 <section className={styles.notice}><strong>Request submission</strong><span>When you submit, we save your enquiry for showroom staff to review. A booking requires showroom confirmation.</span></section>
 {reference?<section className={styles.success}><div className={styles.check}>✓</div><p>REQUEST SUBMITTED</p><h2>Your enquiry was saved.</h2><span>Reference: <strong>{reference}</strong></span><p className={styles.small}>Keep this reference for follow-up.</p><div className={styles.actions}><Link href="/login?portal=customer" className={styles.primary}>Sign in to customer portal</Link><button type="button" onClick={()=>{setReference('');setName('');setEmail('');setPhone('');setDate('');setNotes('');}} className={styles.secondary}>Create another request</button></div></section>:<form className={styles.form} onSubmit={submit}><div className={styles.formHeader}><h2>Request details</h2><span>All required fields marked *</span></div><div className={styles.grid}>
 <label>Request type *<select value={type} onChange={e=>setType(e.target.value as RequestType)}>{requestTypes.map(item=><option key={item}>{item}</option>)}</select></label>
 <label>Motorcycle / scooter *<select value={model} onChange={e=>setModel(e.target.value)}><option>Yamaha YZF-R15M</option><option>Yamaha R15 V4</option><option>Yamaha MT-15 V2</option><option>Yamaha Aerox 155</option><option>Yamaha RayZR 125</option><option>Yamaha Fascino 125</option><option>Other / not sure</option></select></label>
 <label>Full name *<input value={name} onChange={e=>setName(e.target.value)} required maxLength={120} autoComplete="name" placeholder="Your name"/></label>
 <label>Email address *<input value={email} onChange={e=>setEmail(e.target.value)} required type="email" maxLength={254} autoComplete="email" placeholder="you@example.com"/></label>
 <label>Mobile number *<input value={phone} onChange={e=>setPhone(e.target.value)} required type="tel" pattern="[6-9][0-9]{9}" title="Enter a valid 10-digit Indian mobile number" placeholder="10-digit mobile number" autoComplete="tel"/></label>
 <label>Preferred date{type==='Service Booking'?' *':''}<input value={date} onChange={e=>setDate(e.target.value)} onFocus={() => setMinimumDate(getTodayInIndia())} type="date" min={minimumDate} required={type==='Service Booking'}/></label>
 <label className={styles.full}>Additional details<textarea value={notes} onChange={e=>setNotes(e.target.value)} maxLength={1000} rows={4} placeholder="Preferred time, variant, service symptoms, parts needed, or questions…"/></label>
 </div><input hidden name="website" type="text" autoComplete="off" tabIndex={-1} />{error&&<p className={styles.error} role="alert">{error}</p>}<button className={styles.primary} type="submit" disabled={pending}>{pending?'Submitting request…':'Submit request'} <span>→</span></button><p className={styles.small}>Showroom staff can use your contact details to follow up on this enquiry.</p></form>}
 <footer className={styles.footer}><Link href="/">← Back to showroom</Link><span>Showroom enquiry form</span></footer></main>;
}
