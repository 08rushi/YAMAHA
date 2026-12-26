import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MechanicDashboard } from './helpers/operational-views.mjs';

const job = { id: 'job', assigned_mechanic: 'me', vehicle_model: 'Fixture bike',
  updated_at: '2026-12-01T10:00:00.123456Z', status: 'waiting_for_parts' };
const part = { id: 'part', name: 'Filter', stock_quantity: 3 };
function render(jobs, parts) {
  return renderToStaticMarkup(React.createElement(MechanicDashboard, {
    profile: { id: 'me', email: 'tech@example.invalid' }, jobs, parts,
    loadError: jobs && parts ? undefined : 'Read failed',
  }));
}

test('parts outage preserves claims and job progress without suggesting zero stock', () => {
  const html = render([job, { ...job, id: 'open', assigned_mechanic: null }], null);
  assert.match(html, /Claim job/);
  assert.match(html, /Save job progress/);
  assert.match(html, /2026-12-01T10:00:00.123456Z/);
  assert.match(html, /Awaiting parts<\/span><strong>1</);
  assert.doesNotMatch(html, /Issue part|No spare parts|spare_part_id/);
});

test('unavailable job queue offers no counts, empty states or writes', () => {
  for (const parts of [null, [part]]) {
    const html = render(null, parts);
    assert.match(html, /role="alert">Read failed/);
    assert.doesNotMatch(html, /Active jobs|No unassigned|No job cards|Claim job|Save job progress|Issue part/);
  }
});

test('closed jobs count as completed without implying no assignment history', () => {
  const html = render([{ ...job, status: 'completed' }], [part]);
  assert.match(html, /Completed<\/span><strong>1</);
  assert.match(html, /No active job cards/);
  assert.doesNotMatch(html, /Save job progress|Issue part|No job cards are assigned/);
});

test('confirmed empty jobs and parts retain their distinct messages', () => {
  assert.match(render([], []), /No unassigned job cards/);
  assert.match(render([job], []), /No spare parts are currently in stock/);
});

test('only in-stock parts are offered on the signed-in mechanic’s active jobs', () => {
  const html = render([job, { ...job, assigned_mechanic: 'other', vehicle_model: 'Private bike' }],
    [part, { id: 'empty', name: 'Unavailable part', stock_quantity: 0 }]);
  assert.match(html, /Filter \(3 in stock\)/);
  assert.match(html, /Issue part/);
  assert.doesNotMatch(html, /Unavailable part|Private bike/);
});

test('the job limit is disclosed even when all loaded jobs are closed', () => {
  const closed = Array.from({ length: 200 }, (_, id) => ({ ...job, id: String(id), status: 'completed' }));
  assert.match(render(closed, []), /first 200 job cards loaded/);
  assert.doesNotMatch(render([job], []), /first 200 job cards loaded/);
});
