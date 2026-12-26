import assert from 'node:assert/strict';
import test from 'node:test';
import { formatPaise, hasInvoiceAmounts, summarizeInvoices } from '../app/dashboard/staff/invoiceAmounts.ts';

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

test('invoice and payment values must match the database precision and range', () => {
  const invoice = { status: 'issued', total_amount: '9999999999.99', payments: [] };
  assert.equal(hasInvoiceAmounts(invoice), true);
  assert.equal(hasInvoiceAmounts({ ...invoice, total_amount: 0 }), true);
  for (const amount of [null, '', '1.001', -1, '10000000000', NaN, Infinity]) {
    assert.equal(hasInvoiceAmounts({ ...invoice, total_amount: amount }), false);
    assert.equal(hasInvoiceAmounts({ ...invoice, payments: [{ amount, status: 'recorded' }] }), false);
  }
  assert.equal(hasInvoiceAmounts({ ...invoice, payments: [{ amount: 0, status: 'recorded' }] }), false);
  assert.equal(hasInvoiceAmounts({ ...invoice, payments: [{ amount: 0.01, status: 'reversed' }] }), true);
});

test('credits reduce balances without counting as payments or changing original billing', () => {
  const row = { status: 'partially_paid', total_amount: '100.20', credited: '30.10',
    payments: [{ status: 'recorded', amount: '20.05' }] };
  assert.equal(hasInvoiceAmounts(row), true);
  for (const credited of [null, -1, '0.001', '100.21']) assert.equal(hasInvoiceAmounts({...row,credited}), false);
  const totals = summarizeInvoices([row]);
  assert.deepEqual([totals.billed,totals.received,totals.outstanding],[10020,2005,5005]);
});
