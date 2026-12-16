import assert from 'node:assert/strict';
import test from 'node:test';
import { formatPaise, summarizeInvoices } from '../app/dashboard/staff/invoiceAmounts.ts';

test('invoice balances keep paise and ignore reversed payments', () => {
  const summary = summarizeInvoices([{
    status: 'partially_paid', total_amount: '0.30', payments: [
      { status: 'recorded', amount: '0.10' },
      { status: 'reversed', amount: '0.15' },
    ],
  }]);

  assert.deepEqual([summary.billed, summary.received, summary.outstanding], [30, 10, 20]);
  assert.equal(summary.rows[0].balance, 20);
  assert.match(formatPaise(summary.outstanding), /0\.20$/);
});

test('cancelled invoices and overpayments do not reduce another invoice balance', () => {
  const summary = summarizeInvoices([
    { status: 'cancelled', total_amount: 200, payments: [{ status: 'recorded', amount: 50 }] },
    { status: 'paid', total_amount: 50, payments: [{ status: 'recorded', amount: 60 }] },
    { status: 'issued', total_amount: 100, payments: [] },
  ]);

  assert.deepEqual(summary.rows.map(({ balance }) => balance), [0, 0, 10_000]);
  assert.deepEqual([summary.billed, summary.received, summary.outstanding], [15_000, 11_000, 10_000]);
});
