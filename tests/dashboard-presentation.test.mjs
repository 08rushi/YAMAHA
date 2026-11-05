import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { statusLabel } from '../app/dashboard/statusLabels.ts';
import { todayInIST } from '../app/dashboard/istDate.ts';

describe('statusLabel', () => {
  it('renders every stored status value as a readable label', () => {
    const expected = {
      in_progress: 'In progress',
      waiting_for_parts: 'Waiting for parts',
      quality_check: 'Quality check',
      documents_pending: 'Documents pending',
      under_review: 'Under review',
      partially_paid: 'Partially paid',
      new: 'New',
      cancelled: 'Cancelled',
    };
    for (const [key, label] of Object.entries(expected)) assert.equal(statusLabel(key), label);
  });

  it('keeps acronyms and falls back safely', () => {
    assert.equal(statusLabel('upi'), 'UPI');
    assert.equal(statusLabel('bank_transfer'), 'Bank transfer');
    assert.equal(statusLabel('some_future_status'), 'Some future status');
    assert.equal(statusLabel(''), '—');
    assert.equal(statusLabel(null), '—');
  });
});

describe('todayInIST', () => {
  it('uses the India calendar date, not the UTC date', () => {
    // 2026-11-04 19:00 UTC is already 2026-11-05 00:30 in India.
    assert.equal(todayInIST(new Date('2026-11-04T19:00:00Z')), '2026-11-05');
    // 2026-11-05 18:00 UTC is 23:30 on the same day in India.
    assert.equal(todayInIST(new Date('2026-11-05T18:00:00Z')), '2026-11-05');
    assert.match(todayInIST(), /^\d{4}-\d{2}-\d{2}$/);
  });
});
