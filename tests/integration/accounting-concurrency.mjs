// Invoke with a Postgres.js pool (at least three connections) on a fresh,
// disposable local database after migrations. The winning transactions commit.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { summarizeInvoices } from '../../app/dashboard/staff/invoiceAmounts.ts';

export async function verifyAccountingConcurrency(sql) {
  const [server] = await sql`select host(inet_server_addr()) as address`;
  assert.ok(['127.0.0.1', '::1'].includes(server.address), 'Local PostgreSQL required');

  async function race(first, second) {
    let contender;
    let winner;
    await sql.begin(async tx => {
      await tx`set local role service_role`;
      const [{ pid }] = await tx`select pg_backend_pid() as pid`;
      winner = await first(tx);
      contender = sql.begin(async other => {
        await other`set local statement_timeout = '10s'`;
        await other`set local role service_role`;
        return second(other);
      }).catch(error => ({ error }));
      // Confirm genuine overlap before releasing the winning transaction.
      for (let i = 0; i < 100; i++) {
        const [wait] = await sql`select exists (
          select from pg_stat_activity where datname = current_database()
          and ${pid}::int = any(pg_blocking_pids(pid))
        ) as blocked`;
        if (wait.blocked) return;
        await new Promise(resolve => setTimeout(resolve, 25));
      }
      throw new Error('Competing transaction did not wait for the first writer');
    });
    return [winner, await contender];
  }

  const actor = randomUUID();
  await sql`insert into auth.users(id,email) values (${actor},${actor + '@example.invalid'})`;
  await sql`update public.user_profiles set role='accounting_manager' where id=${actor}`;
  const issue = key => async tx => {
    const [row] = await tx`select public.issue_numbered_invoice(
      ${key}, 'Local accounting fixture', '', 'service',
      current_date, null, 'Synthetic line', 2, 32, 25, '', ${actor}
    ) as id`;
    return row.id;
  };
  const [invoice, other] = await race(issue(randomUUID()), issue(randomUUID()));
  const numbers = await sql`select invoice_number from invoices where id in (${invoice},${other}) order by invoice_number`;
  assert.equal(numbers.length, 2);
  assert.equal(Number(numbers[1].invoice_number.slice(-6)), Number(numbers[0].invoice_number.slice(-6)) + 1);
  const same = issue(randomUUID());
  const [first, duplicate] = await race(same, same);
  assert.equal(duplicate, first);
  const [line] = await sql`select count(*)::int as n from invoice_items where invoice_id = ${invoice}`;
  assert.equal(line.n, 1);

  const pay = (key, amount) => async tx => {
    const [row] = await tx`select public.record_invoice_payment_once(
      ${invoice}, ${amount}, current_date, 'cash', 'QA', '', null, ${key}
    ) as id`;
    return row.id;
  };
  async function check(status, count, outstanding) {
    const [row] = await sql`select status,total_amount from invoices where id = ${invoice}`;
    const payments = await sql`select amount,status from payments where invoice_id = ${invoice}`;
    assert.equal(row.status, status);
    assert.equal(payments.length, count);
    const summary = summarizeInvoices([{ ...row, payments }]);
    assert.equal(summary.billed, 8000);
    assert.equal(summary.received, 8000 - outstanding);
    assert.equal(summary.outstanding, outstanding);
    assert.equal(summary.rows[0].balance, outstanding);
  }
  await check('issued', 0, 8000);
  const retry = pay(randomUUID(), 20);
  const [original, repeated] = await race(retry, retry);
  assert.equal(repeated, original);
  await check('partially_paid', 1, 6000);

  const key = randomUUID();
  const [, changed] = await race(pay(key, 20), pay(key, 21));
  assert.match(changed.error?.message, /different details/);
  await check('partially_paid', 2, 4000);

  const [, excess] = await race(pay(randomUUID(), 25), pay(randomUUID(), 25));
  assert.match(excess.error?.message, /exceeds the outstanding/);
  await check('partially_paid', 3, 1500);

  const settle = pay(randomUUID(), 15);
  const [last, replay] = await race(settle, settle);
  assert.equal(replay, last);
  await check('paid', 4, 0);
}
