import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import { overlap } from './appointment-concurrency.mjs';

export async function verifyMaterials(sql) {
  const [env] = await sql`select current_database() as db,host(inet_server_addr()) as host`;
  assert.equal(env.db,'materials');
  assert.equal(env.host,'127.0.0.1');
  const mechanic = randomUUID(), a = randomUUID(), b = randomUUID(), part = randomUUID();
  await sql`insert into auth.users(id,email) values(${mechanic},'mechanic@example.invalid')`;
  await sql`update user_profiles set role='mechanic' where id=${mechanic}`;
  for (const id of [a,b]) await sql`insert into workshop_job_cards(id,customer_name,phone,vehicle_model,complaint,assigned_mechanic,status)
    values(${id},'Fixture','9000000000','Bike','Service',${mechanic},'in_progress')`;
  await sql`insert into spare_parts(id,name,part_code,unit_price,stock_quantity) values(${part},'Filter','QA',40,5)`;
  const work = (job,op,qty,key=randomUUID(),actor=mechanic) => async tx => {
    await tx`set local role service_role`;
    await tx`select public.record_job_work(${key},${actor},${job},${op},${part},${qty},'Fitting',50)`;
  };
  const stock = async (onHand,reserved) => {
    const [row] = await sql`select stock_quantity,reserved_quantity,
      (select coalesce(sum(units),0)::int from job_reservations where part_id=${part}) as held
      from spare_parts where id=${part}`;
    assert.deepEqual([row.stock_quantity,row.reserved_quantity,row.held],[onHand,reserved,reserved]);
  };
  await assert.rejects(sql.begin(work(a,'reserve',1,randomUUID(),randomUUID())), {code:'42501'});
  const hold = work(a,'reserve',4);
  await assert.rejects(overlap(sql,hold,work(b,'reserve',2)),{code:'P1701'});
  await sql.begin(hold);
  await stock(5,4);
  await assert.rejects(sql.begin(work(b,'issue',2)),{code:'P1701'});
  await assert.rejects(async()=>sql`update spare_parts set stock_quantity=3 where id=${part}`,{code:'23514'});
  const issue = work(a,'issue',2);
  await overlap(sql,issue,issue);
  await stock(3,2);
  await sql.begin(work(a,'release',1));
  await stock(3,1);
  await sql.begin(work(a,'labour',1.5));
  await sql`update workshop_job_cards set status='completed',completed_at=now() where id=${a}`;
  await stock(3,0);
  await assert.rejects(sql.begin(work(a,'issue',1)),{code:'22023'});
  await sql.begin(work(b,'reserve',3));
  await sql`update workshop_job_cards set status='cancelled' where id=${b}`;
  await stock(3,0);
  const changes = await sql`select event from stock_movements where item_id=${part} order by id`;
  assert.deepEqual(changes.map(r=>r.event),['Opening','reserve','issue','release','Job closed','reserve','Job closed']);
  const [report] = await sql`select * from inventory_overview`;
  assert.equal(Number(report.units),3);
  assert.equal(Number(report.reserved),0);
  console.log('Stock history, concurrent reservations, retry, release, closure and labour passed');

  const [appointment] = await sql`insert into service_appointments(customer_name,phone,model,service_date,service_slot,status)
    values ('Fixture','9000000000','Bike',current_date,'10:00-11:00','in_progress') returning id`;
  const [linked] = await sql`update workshop_job_cards set assigned_mechanic=${mechanic}
    where appointment_id=${appointment.id} returning id`;
  await sql.begin(work(linked.id,'reserve',2));
  await assert.rejects(async()=>sql`update service_appointments set status='completed' where id=${appointment.id}`,{code:'P1702'});
  await stock(3,2);
  await sql`update service_appointments set status='cancelled' where id=${appointment.id}`;
  await stock(3,0);
  await assert.rejects(sql.begin(work(linked.id,'reserve',1)),{code:'22023'});

  const actor = randomUUID();
  await sql`insert into auth.users(id,email) values(${actor},'billing@example.invalid')`;
  await sql`update user_profiles set role='accounting_manager' where id=${actor}`;
  const lines = await sql`select id,case when description='Fitting' then 10 else 5 end tax from job_charges where job_id=${a} order by id`;
  const key = randomUUID();
  const bill = (id, owner=actor, items=lines) => async tx => {
    await tx`set local role service_role`;
    const [row] = await tx`select issue_itemized_invoice(${id},${owner},${a},null,null,'service',
      current_date,null,${tx.json([...items])}) as id`;
    return row.id;
  };
  await assert.rejects(sql.begin(bill(key,mechanic)),{code:'42501'});
  await assert.rejects(sql.begin(bill(key,actor,lines.slice(0,1))),{code:'P1910'});
  const [invoice,replay] = await overlap(sql,bill(key),bill(key));
  assert.equal(invoice,replay);
  await assert.rejects(sql.begin(bill(randomUUID())),{code:'P1910'});
  const [issued] = await sql`select subtotal,tax_amount,total_amount from invoices where id=${invoice}`;
  assert.deepEqual(Object.values(issued).map(Number),[155,11.5,166.5]);
  const credit = (amount, token=randomUUID()) => async tx => {
    await tx`set local role service_role`;
    await tx`select post_invoice_credit(${token},${actor},${invoice},${amount},'Adjustment')`;
  };
  const pay = amount => async tx => {
    await tx`set local role service_role`;
    const [row] = await tx`select record_invoice_payment_once(${invoice},${amount},current_date,
      'upi','QA','',${actor},${randomUUID()}) as id`;
    return row.id;
  };
  const creditKey = randomUUID();
  await assert.rejects(overlap(sql,credit(16.5,creditKey),pay(151)),/exceeds/);
  await sql.begin(credit(16.5,creditKey));
  await assert.rejects(sql.begin(credit(1,creditKey)),{code:'P1010'});
  await assert.rejects(overlap(sql,pay(100),credit(51)),{code:'P1911'});
  const [payment] = await sql`select id from payments where invoice_id=${invoice}`;
  const match = async (id,amount) => sql`select match_receipt(${id},${actor},${amount},'QA-REF')`;
  await assert.rejects(match(payment.id,99),{code:'P1912'});
  await match(payment.id,100);
  await match(payment.id,100);
  const final = await sql.begin(pay(50));
  await assert.rejects(match(final,50),{code:'P1912'});
  await assert.rejects(sql.begin(credit(0.01)),{code:'P1911'});
  const [summary] = await sql`select * from billing_overview`;
  assert.deepEqual(['billed','tax','credits','received','reconciled','unmatched','outstanding'].map(k=>Number(summary[k])),
    [166.5,11.5,16.5,150,100,50,0]);
  const [permissions] = await sql`select has_table_privilege('authenticated','billing_overview','select')
    or has_table_privilege('authenticated','receipt_matches','select')
    or has_function_privilege('authenticated','public.post_invoice_credit(uuid,uuid,uuid,numeric,text)','execute') as unsafe`;
  assert.equal(permissions.unsafe,false);
  console.log('Job invoice, line taxes, both credit/payment races, settlement, reconciliation and reports passed');
}
