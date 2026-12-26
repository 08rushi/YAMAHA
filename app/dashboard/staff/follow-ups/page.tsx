import { redirect } from 'next/navigation';
import { requireRole } from '@/lib/auth/authorization';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { topics, formatTime, type FollowUp } from '../../notices';
import s from '../../notices.module.css';

async function change(lead:string,form:FormData) {
  'use server';
  await requireRole(['sales_consultant']);
  const db=await createSupabaseServerClient();
  const cancel=form.get('cancel');
  const {error}=await db.rpc('advisor_followups',{p_lead:lead,p_cancel:cancel,
    p_time:cancel?null:form.get('due')||'invalid',p_topic:cancel?null:form.get('topic')});
  redirect('/dashboard/staff/follow-ups?lead='+encodeURIComponent(lead)+'&result='+(error?'error':cancel?'cancelled':'scheduled'));
}

export default async function FollowUps({searchParams}:{searchParams:Promise<{lead?:string;result?:string}>}) {
  await requireRole(['sales_consultant']);
  const {lead='',result}=await searchParams;
  const db=await createSupabaseServerClient();
  const {data,error}=await db.rpc('advisor_followups',{p_lead:lead});
  const items:FollowUp[]=data??[];
  const action=change.bind(null,lead);
  return <main className={s.page}>
    <a href="/dashboard/staff">← Sales dashboard</a>
    <h1>Customer follow-ups</h1>
    {error||!data ? <p role="alert">Choose an open lead assigned to you with a linked customer account.</p> : <>
      {result==='error' && <p role="alert">Could not update. Check the time and current schedule.</p>}
      {result==='scheduled' && <p role="status">Follow-up scheduled.</p>}
      {result==='cancelled' && <p role="status">Follow-up cancelled.</p>}
      <p>At the selected time, the message appears in the customer’s inbox. Email requires their consent.
        Cancel any pending message before scheduling another.</p>
      {!items.some(item=>item.pending) && <form action={action}>
        <label>When · IST, within one year<br/><input type="datetime-local" required name="due"/></label>
        <label>Message<br/><select name="topic">{Object.entries(topics).map(([k,v])=>
          <option key={k} value={k}>{v}</option>)}</select></label>
        <button>Schedule follow-up</button>
      </form>}
      {items.map(item=><article key={item.id}>
        <time dateTime={item.due}>{formatTime(item.due)}</time><p>{topics[item.topic]}</p>
        {item.pending ? <form action={action}><button name="cancel" value={item.id}>Cancel follow-up</button></form> : 'Available in app'}
      </article>)}
    </>}
  </main>;
}
