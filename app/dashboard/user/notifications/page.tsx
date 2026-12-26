import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth/authorization';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { topics, formatTime, type FollowUp } from '../../notices';
import ServiceNotices from '../ServiceNotices';
import s from '../../notices.module.css';

const path='/dashboard/user/notifications';
async function save(form:FormData) {
  'use server';
  await requireRole(['customer']);
  const db=await createSupabaseServerClient();
  const {error}=await db.rpc('save_notice_options',{
    p_bookings:form.has('bookings'),p_reminders:form.has('reminders'),p_sales:form.has('sales'),
  });
  revalidatePath(path);
  redirect(path+(error?'?result=error':'?result=saved'));
}

export default async function Inbox({searchParams}:{searchParams:Promise<{result?:string}>}) {
  await requireRole(['customer']);
  const db=await createSupabaseServerClient();
  const {data,error}=await db.rpc('notice_inbox');
  const {result}=await searchParams;
  const options=data?.options;
  return <main className={s.page}>
    <a href="/dashboard/user">← Customer dashboard</a>
    <h1>Notifications</h1>
    {error||!data ? <p role="alert">Notifications unavailable. Please refresh.</p> : <>
      {result==='error' && <p role="alert">Could not save. Check your choices and retry.</p>}
      {result==='saved' && <p role="status">Email preferences saved.</p>}
      <form action={save} key={JSON.stringify(options)}>
        <h2>Email preferences</h2>
        <p>Choose what to send to your verified account email. Clear a box and save to unsubscribe.
          In-app updates stay available.</p>
        {process.env.NOTICE_EMAIL_ENABLED!=='true' && <p>Email delivery is off. You can save your choices now.</p>}
        <label><input type="checkbox" name="bookings" defaultChecked={!!options?.bookings}/>Booking updates</label>
        <label><input type="checkbox" name="reminders" defaultChecked={!!options?.reminders}/>Service reminders</label>
        <label><input type="checkbox" name="sales" defaultChecked={!!options?.sales}/>Sales follow-ups</label>
        <button>Save email preferences</button>
      </form>
      <h2>Sales follow-ups · last 90 days</h2>
      {!data.followups.length && <p>No follow-ups yet.</p>}
      {data.followups.map((item:FollowUp,i:number)=><article key={i}>
        <time dateTime={item.due}>{formatTime(item.due)}</time><p>{topics[item.topic]}</p>
      </article>)}
      <h2>Service updates</h2>
      <ServiceNotices feed={data}/>
    </>}
  </main>;
}
