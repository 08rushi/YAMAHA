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
}
