import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AccountingManagerDashboard } from './helpers/operational-views.mjs';

const invoice = {
  id: 'a', invoice_number: 'TEST-1', invoice_type: 'service', customer_name: 'Fixture customer',
  status: 'issued', issue_date: '2026-12-01', total_amount: 100.25, payments: [], review_version: 1,
};
function render(invoices, loadError) {
  return renderToStaticMarkup(React.createElement(AccountingManagerDashboard, {
    profile: { email: 'accounts@example.invalid' }, invoices, loadError,
  }));
}

test('failed accounting reads never show partial invoices, zero totals or actions', () => {
  for (const rows of [[], [invoice]]) {
    const html = render(rows, 'Read failed');
    assert.match(html, /role="alert">Read failed/);
    assert.doesNotMatch(html, /Fixture customer|Outstanding|No invoices yet|Create and issue|Record payment\b|Verify account/);
  }
});

test('confirmed empty register allows issuing the first invoice', () => {
  const html = render([]);
  assert.match(html, /No invoices yet/);
  assert.match(html, /Create and issue invoice/);
  assert.match(html, /Invoice records<\/span><strong>0</);
  assert.doesNotMatch(html, /Record payment\b|role="alert"/);
});

test('partial payments preserve paise, ignore reversals and cap the payment field', () => {
  const html = render([{ ...invoice, status: 'partially_paid', payments: [
    { amount: '20.12', status: 'recorded' }, { amount: '10.10', status: 'reversed' },
  ] }]);
  assert.match(html, /Outstanding<\/span><strong>₹80\.13</);
  assert.match(html, /max="80.13"/);
  assert.match(html, /Record payment\b/);
  assert.match(html, /Completed visit ID/);
});

test('draft and cancelled invoices cannot be paid or released', () => {
  for (const status of ['draft', 'cancelled']) {
    const html = render([{ ...invoice, status }]);
    assert.match(html, /Outstanding<\/span><strong>₹0\.00</);
    assert.match(html, /Total billed<\/span><strong>₹0\.00</);
    assert.doesNotMatch(html, /Record payment\b|Verify account|Release to customer/);
  }
});

test('settled invoices allow access withdrawal without a second payment', () => {
  const html = render([{ ...invoice, status: 'paid', released_at: '2026-12-02',
    verified_account: 'account', payments: [{ amount: 100.25, status: 'recorded' }] }]);
  assert.match(html, /Withdraw access and clear verification/);
  assert.doesNotMatch(html, /Record payment\b|Release to customer/);
});

test('the 500 invoice limit is disclosed next to the totals', () => {
  const html = render(Array.from({ length: 500 }, (_, id) => ({ ...invoice, id: String(id), status: 'cancelled' })));
  assert.match(html, /500 invoices shown/);
  assert.doesNotMatch(render([invoice]), /500 invoices shown/);
});
