// Provisional requests do not reserve a bay. Confirmations compete for two bays.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';

// Keep the first transaction open until the second either commits or waits for it.
// The third connection observes the two specific backend PIDs without timing guesses.
export async function overlap(sql, first, second) {
  let contender, secondPid, completed = false;
  const winner = await sql.begin(async tx => {
    const [{ pid }] = await tx`select pg_backend_pid() as pid`;
    const value = await first(tx);
    contender = sql.begin(async other => {
      await other`set local statement_timeout = '10s'`;
      const [row] = await other`select pg_backend_pid() as pid`;
      secondPid = row.pid;
      assert.notEqual(secondPid, pid);
      return second(other);
    }).then(result => ({ result }), error => ({ error })).finally(() => { completed = true; });
    for (let i = 0; i < 200; i++) {
      if (completed) return { value, blocked: false };
      if (secondPid) {
        const [row] = await sql`select ${pid}::int = any(pg_blocking_pids(${secondPid})) as blocked`;
        if (row.blocked) return { value, blocked: true };
      }
      await delay(20);
    }
    throw new Error('Could not establish transaction overlap');
  });
  const outcome = await contender;
  if (outcome.error) throw outcome.error;
  return [winner.value, outcome.result, winner.blocked];
}

export async function verifyAppointmentConcurrency(sql) {
  const [server] = await sql`select host(inet_server_addr()) as address, current_database() as db,
    not exists (select from auth.users) as empty`;
  assert.ok(server.db === 'appointments' && server.empty && ['127.0.0.1', '::1'].includes(server.address),
    'Expected the empty, disposable appointments database on loopback');

  const a = randomUUID(), b = randomUUID(), vehicle = randomUUID();
  await sql`insert into auth.users(id,email) values
    (${a}, 'first@example.invalid'), (${b}, 'second@example.invalid')`;
  await sql`insert into customer_vehicles(id,customer_id,model,nickname,status)
    values (${vehicle},${a},'Test bike','Fixture','approved')`;
  const [{ day }] = await sql`select ((now() at time zone 'Asia/Kolkata')::date + 2)::text as day`;

  const book = (customer, slot, garage = false, key = randomUUID(), notes = 'QA') => async tx => {
    await tx`set local role authenticated`;
    await tx`select set_config('request.jwt.claim.sub',${customer},true)`;
    const [row] = garage
      ? await tx`select public.submit_garage_service_request(${vehicle},1,'9000000000',${day},${slot},${notes},${key}) as receipt`
      : await tx`select public.submit_customer_service_request('9000000000','Test bike',${day},${slot},${notes},${key}) as receipt`;
    assert.equal(row.receipt.success, true);
    return row.receipt;
  };

  async function inspect(slot, receipts, garage = false) {
    const rows = await sql`select a.id, a.customer_id, a.vehicle_id, a.status, r.id as record_id,
      (select count(*)::int from workshop_job_cards where appointment_id=a.id) as jobs,
      (select count(*)::int from service_notice_events where appointment_id=a.id and event_kind='requested'
        and customer_id=a.customer_id) as notices
      from service_appointments a left join customer_records r
        on r.service_appointment_id=a.id and r.customer_id=a.customer_id and r.record_type='service_request'
      where a.service_date=${day} and a.service_slot=${slot}`;
    assert.equal(rows.length, new Set(receipts.map(r => r.appointment_id)).size);
    for (const receipt of receipts) {
      const row = rows.find(r => r.id === receipt.appointment_id);
      assert.ok(row && row.record_id && row.record_id === receipt.record_id);
      assert.equal(row.status, 'requested');
      assert.equal(row.vehicle_id, garage ? vehicle : null);
      assert.equal(row.jobs, 1);
      assert.equal(row.notices, 1);
    }
    return rows;
  }

  for (const [slot, garage] of [['10:00-11:00', false], ['11:00-12:00', true]]) {
    const key = randomUUID();
    const submit = book(a, slot, garage, key);
    const [first, second, blocked] = await overlap(sql, submit, submit);
    const concurrent = await inspect(slot, [first, second], garage);
    const replay = await sql.begin(submit);
    const all = await inspect(slot, [first, second, replay], garage);
    assert.ok(all.every(row => row.customer_id === a));
    assert.equal(blocked, true);
    assert.equal(concurrent.length, 1);
    assert.equal(all.length, 1);
    assert.deepEqual(first, second);
    assert.deepEqual(first, replay);
    await assert.rejects(sql.begin(book(a, slot, garage, key, 'Edited')), { code: 'P0811' });
    await assert.rejects(sql.begin(book(a, slot, !garage, key)), { code: 'P0811' });
    await inspect(slot, [first], garage);
    console.log(garage ? 'Garage' : 'Manual', 'one receipt, history, job and notification');
  }

  const slot = '12:00-13:00';
  const sharedKey = randomUUID();
  const [first, second] = await overlap(sql, book(a, slot, false, sharedKey), book(b, slot, false, sharedKey));
  const shared = await inspect(slot, [first, second]);
  assert.equal(shared.find(r => r.id === first.appointment_id).customer_id, a);
  assert.equal(shared.find(r => r.id === second.appointment_id).customer_id, b);
  console.log('Two customers, same slot: separate linked requests');

  // Mirror the status + updated_at predicate in the staff action. Keep microseconds.
  for (const [id, status] of [[first.appointment_id, 'requested'], [second.appointment_id, 'confirmed']]) {
    const [{ version }] = await sql`select updated_at::text as version from service_appointments where id=${id}`;
    // Bind as text so Postgres.js cannot round-trip the version through a millisecond JS Date.
    const [{ matches }] = await sql`select updated_at = ${version}::text::timestamptz as matches
      from service_appointments where id=${id}`;
    assert.equal(matches, true, 'Loaded version must match before racing the two writes');
    const edit = (next, notes) => async tx => {
      await tx`set local role service_role`;
      const changed = await tx`update service_appointments set status=${next}, notes=${notes}, updated_at=clock_timestamp()
        where id=${id} and status='requested' and updated_at=${version}::text::timestamptz returning id`;
      return changed.length;
    };
    const race = await overlap(sql, edit(status, 'First edit'), edit('cancelled', 'Stale edit'));
    assert.deepEqual(race, [1, 0, true]);
    const [saved] = await sql`select status, notes from service_appointments where id=${id}`;
    assert.equal(saved.status, status);
    assert.equal(saved.notes, 'First edit');
    console.log('Stale write rejected after first edit with status', status);
  }

  // One confirmed booking already occupies the first bay. Two different rows
  // race for the last bay, so an appointment row lock alone cannot protect it.
  const third = await sql.begin(book(a, slot));
  const change = (id, status) => async tx => {
    await tx`set local role service_role`;
    const rows = await tx`update service_appointments set status=${status}
      where id=${id} returning id`;
    assert.equal(rows.length, 1);
  };
  const count = async expected => {
    const [usage] = await sql`select reserved from workshop_slot_usage
      where service_date=${day} and service_slot=${slot}`;
    assert.equal(usage.reserved, expected);
    const [actual] = await sql`select count(*)::int as n from service_appointments
      where service_date=${day} and service_slot=${slot} and status in ('confirmed','in_progress')`;
    assert.equal(actual.n, expected);
  };
  await count(1);
  await assert.rejects(overlap(sql, change(first.appointment_id,'confirmed'),
    change(third.appointment_id,'confirmed')), { code: 'P0812' });
  await count(2);
  const [loser] = await sql`select status from service_appointments where id=${third.appointment_id}`;
  assert.equal(loser.status,'requested');
  const [notices] = await sql`select count(*)::int as n from service_notice_events
    where appointment_id=${third.appointment_id} and event_kind='confirmed'`;
  assert.equal(notices.n, 0);
  const walkIn = async () => sql`insert into service_appointments
    (customer_name,phone,model,service_date,service_slot,status)
    values ('Fixture','9000000000','Test bike',${day},${slot},'confirmed')`;
  await assert.rejects(walkIn(), { code: 'P0812' });
  await sql.begin(change(first.appointment_id,'in_progress'));
  await count(2);
  await sql.begin(change(second.appointment_id,'cancelled'));
  await count(1);
  await sql.begin(change(third.appointment_id,'confirmed'));
  await count(2);
  await sql.begin(change(first.appointment_id,'completed'));
  await count(1);
  await walkIn();
  await count(2);
  const [access] = await sql`select
    has_function_privilege('authenticated','public.submit_customer_service_request(text,text,date,text,text)','execute')
    or has_function_privilege('authenticated','public.submit_garage_service_request(uuid,integer,text,date,text,text)','execute')
    or has_table_privilege('authenticated','public.booking_receipts','select')
    or has_table_privilege('authenticated','public.workshop_slot_usage','update') as bypass`;
  assert.equal(access.bypass, false);
  console.log('Two-bay capacity, rollback, walk-ins, status changes and access restrictions passed');
}
