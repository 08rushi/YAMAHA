// Server-side scheduled command. Never import into browser code.
import { pathToFileURL } from 'node:url';

const followups = {
  enquiry:'Your consultant is available to discuss your enquiry.',
  ride:'Contact the showroom if you would like to arrange a test ride.',
  visit:'Contact the showroom to choose a time for your visit.',
};

export function message(job) {
  const subject = {booking:'Service booking update',reminder:'Upcoming service visit',sales:'Sales follow-up'}[job.category];
  const body = job.category==='sales' ? followups[job.topic] :
    (job.category==='reminder'?'Your confirmed visit is coming up.':'Booking status — '+job.topic.replaceAll('_',' ')+'.')+
    ' '+job.date+' · '+job.slot+' IST.';
  if (!subject || !body) throw Error('Unsupported notice');
  return {to:job.email,subject,text:body+'\n\nManage email preferences under Notifications in your customer dashboard.'};
}

export async function dispatch(db,relay,token,send=fetch) {
  const url=new URL(relay);
  if (url.protocol!=='https:' || url.username || url.password || !token) throw Error('Invalid relay configuration');
  for (let count=0;count<50;count++) {
    const {data:job,error}=await db.rpc('claim_notice_mail');
    if (error) throw Error('Claim unavailable');
    if (!job) return count;
    const body=JSON.stringify(message(job));
    let result='retry';
    try {
      const response=await send(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),
        headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','Idempotency-Key':job.id},body});
      if (response.ok) result='accepted';
      else if (response.status<500 && ![408,429].includes(response.status)) result='failed';
    } catch { /* A timeout can follow acceptance. The relay deduplicates retries. */ }
    const saved=await db.rpc('finish_notice_mail',{p_id:job.id,p_lease:job.lease,p_result:result});
    if (saved.error) throw Error('Acknowledgement unavailable');
  }
  return 50;
}

export async function run(env) {
  if (env.NOTICE_EMAIL_ENABLED!=='true') return 0;
  if (!env.NOTICE_RELAY_URL || !env.NOTICE_RELAY_TOKEN || !env.SUPABASE_SERVICE_ROLE_KEY ||
      !env.NEXT_PUBLIC_SUPABASE_URL?.startsWith('https://')) throw Error('Missing configuration');
  const {createClient}=await import('@supabase/supabase-js');
  const db=createClient(env.NEXT_PUBLIC_SUPABASE_URL,env.SUPABASE_SERVICE_ROLE_KEY,
    {auth:{persistSession:false,autoRefreshToken:false}});
  return dispatch(db,env.NOTICE_RELAY_URL,env.NOTICE_RELAY_TOKEN);
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  run(process.env).then(n=>console.log('Notice attempts',n)).catch(()=>{
    console.error('Notice dispatch failed. Check configuration and queue availability.');
    process.exitCode=1;
  });
}
