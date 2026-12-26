import test from 'node:test';
import assert from 'node:assert/strict';
import {dispatch,run,message} from '../scripts/notice-mail.mjs';

test('off by default and rejects incomplete or insecure configuration',async()=>{
  assert.equal(await run({}),0);
  await assert.rejects(run({NOTICE_EMAIL_ENABLED:'true'}),/configuration/);
  await assert.rejects(dispatch({},'http://example.invalid','test'),/configuration/);
});
test('booking and reminder templates omit private fields',()=>{
  for (const category of ['booking','reminder']) {
    const payload=message({category,topic:'in_progress',date:'2027-01-01',slot:'10:00-11:00',notes:'private'});
    assert.match(payload.text,/10:00-11:00 IST/);
    assert.doesNotMatch(payload.text,/private/);
  }
});
test('relay retries use the stable event identifier and finish with the correct lease',async()=>{
  for (const [status,result] of [[202,'accepted'],[429,'retry'],[500,'retry'],[0,'retry'],[400,'failed']]) {
    let done=false;
    const db={rpc:async(name,args)=>{
      if(name==='claim_notice_mail') return {data:done?null:{id:'key',lease:'lease',category:'sales',topic:'visit',email:'qa@example.invalid'}};
      assert.equal(name,'finish_notice_mail');
      assert.deepEqual(args,{p_id:'key',p_lease:'lease',p_result:result});
      done=true;
      return {};
    }};
    assert.equal(await dispatch(db,'https://example.invalid','test',async(url,options)=>{
      assert.equal(options.headers['Idempotency-Key'],'key');
      assert.equal(JSON.parse(options.body).to,'qa@example.invalid');
      if (!status) throw Error('offline');
      return {status,ok:status===202};
    }),1);
  }
});
