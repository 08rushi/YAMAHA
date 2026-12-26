import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FinanceManagerDashboard } from './helpers/operational-views.mjs';

const application = {
  id: 'a', customer_name: 'Fixture customer', vehicle_model: 'Test bike',
  requested_amount: 25000, down_payment: 5000, tenure_months: 12,
  updated_at: '2026-12-01T10:00:00.123456Z', status: 'submitted',
};
function render(applications, loadError) {
  return renderToStaticMarkup(React.createElement(FinanceManagerDashboard, {
    profile: { email: 'finance@example.invalid' }, applications, loadError,
  }));
}

test('failed finance reads hide totals, partial rows, empty messages and actions', () => {
  for (const rows of [[], [application]]) {
    const html = render(rows, 'Read failed');
    assert.match(html, /role="alert">Read failed/);
    assert.doesNotMatch(html, /Fixture customer|Requested finance|Application pipeline|No finance applications|Create application|Update application/);
  }
});

test('a confirmed empty finance list allows creating the first application', () => {
  const html = render([]);
  assert.match(html, /No finance applications yet/);
  assert.match(html, /Create application/);
  assert.match(html, /Applications<\/span><strong>0</);
  assert.doesNotMatch(html, /role="alert"|Update application/);
});

test('pipeline includes cancellations and preserves status groups and the exact edit token', () => {
  const html = render(['submitted', 'documents_pending', 'approved', 'disbursed', 'cancelled']
    .map(status => ({ ...application, id: status, status })));
  assert.match(html, /Under review<\/span><strong>2</);
  assert.match(html, /Approved<\/span><strong>2</);
  assert.match(html, /cancelled<\/span><strong>1</);
  assert.match(html, /Requested finance<\/span><strong>₹1,25,000</);
  assert.match(html, /name="expected_updated_at" value="2026-12-01T10:00:00.123456Z"/);
  assert.doesNotMatch(html, /latest 500/);
});

test('finance totals disclose the latest 500 application limit', () => {
  const html = render(Array.from({ length: 500 }, (_, id) => ({ ...application, id: String(id) })));
  assert.match(html, /latest 500 applications/);
  assert.doesNotMatch(html, /All recorded applications/);
});
