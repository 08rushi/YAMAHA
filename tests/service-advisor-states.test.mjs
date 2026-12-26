import assert from 'node:assert/strict';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import * as React from 'react';
import * as slots from '../utils/appointmentSlots.ts';
import * as runtime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import { compileDashboard } from './helpers/compile-dashboard.mjs';

const code = await compileDashboard('staff/ServiceAdvisorView.tsx');
const dateField = await compileDashboard('ServiceDateField.tsx');
const today = '2026-12-24';
const job = {
  id: 'job', customer_name: 'Test rider', phone: '000', model: 'R15',
  service_date: today, service_slot: '10:00-11:00', status: 'requested',
};

// Render the real view with a fixed clock and no network or write actions.
function fixture(props = {}, { tab = 'today', query = '', refreshing = false, day = today, selected = null } = {}) {
  let reads = 0;
  let focused = false;
  const controls = new Map();
  const state = [tab, query, selected];
  let index = 0;
  function capture(type, props) {
    if (type === 'button' && typeof props.children === 'string') controls.set(props.children, props);
    if (type === 'input' && props.type === 'search') props.ref.current = { focus() { focused = true; } };
  }
  const field = {};
  runInNewContext(dateField, { exports: field, require: id => ({
    react: React, 'react/jsx-runtime': runtime, './istDate': { todayInIST: () => day },
  })[id] });
  const imports = {
    react: {
      ...React,
      useState() {
        const i = index++;
        return [state[i], value => { state[i] = value; }];
      },
      useTransition: () => [refreshing, fn => fn()],
    },
    'react/jsx-runtime': {
      ...runtime,
      jsx(type, props, key) { capture(type, props); return runtime.jsx(type, props, key); },
      jsxs(type, props, key) { capture(type, props); return runtime.jsxs(type, props, key); },
    },
    'next/navigation': { useRouter: () => ({ refresh() { reads++; } }) },
    '@/app/login/actions': { signOutAction() {} },
    './GarageReviewPanel': { __esModule: true, default: ({ vehicles, error }) => error || 'Reviews: ' + vehicles.length },
    './StaffDashboard.module.css': { __esModule: true, default: {} },
    '../ServiceDateField': { __esModule: true, default: field.default, useTodayInIST: () => day },
    '../statusLabels': { statusLabel: value => value },
    './actions': {}, './StaffActionForm': { __esModule: true, default: ({ children }) => children },
    '../versionKey': { versionedKey: id => id }, '@/utils/appointmentSlots': slots,
  };
  const exports = {};
  runInNewContext(code, { exports, require: id => imports[id] });
  const html = renderToStaticMarkup(React.createElement(exports.default, {
    configured: true, appointments: [], profile: { email: 'advisor@example.test' }, ...props,
  }));
  return { html, controls, state, reads: () => reads, focused: () => focused };
}

for (const tab of ['today', 'all']) {
  test(tab + ' failed read suppresses counts and retries without resetting the search', () => {
    const view = fixture({ loadError: 'Read failed' }, { tab, query: 'r15' });
    assert.match(view.html, /role="alert".*Read failed/);
    assert.doesNotMatch(view.html, /Appointments \(0\)|Jobs \(0\)|In-Bay Progress|Filter appointments|No appointments|No service appointments/);
    const retry = view.controls.get('Retry appointments');
    assert.equal(retry.type, 'button');
    retry.onClick();
    assert.equal(view.reads(), 1);
    assert.deepEqual(view.state, [tab, 'r15', null]);
  });
}

test('pending retry is disabled and announced', () => {
  const view = fixture({ loadError: 'Read failed' }, { refreshing: true });
  assert.equal(view.controls.get('Refreshing…').disabled, true);
  assert.match(view.html, /role="status"[^>]*>Refreshing appointments/);
});

test('unconfigured workspace offers no retry or empty schedule', () => {
  const { html } = fixture({ configured: false });
  assert.match(html, /require configuration/);
  assert.doesNotMatch(html, /Retry appointments|Jobs \(0\)|In-Bay Progress|Filter appointments|No appointments/);
});

test('an empty day differs from an empty database and a filtered-out job', () => {
  const tomorrow = { ...job, service_date: '2026-12-25' };
  assert.match(fixture({ appointments: [tomorrow] }).html, /No appointments scheduled for today/);
  assert.match(fixture({}, { tab: 'all' }).html, /No service appointments scheduled/);
  const view = fixture({ appointments: [job] }, { query: 'missing' });
  assert.match(view.html, /No appointments match your search/);
  assert.doesNotMatch(view.html, /scheduled for today/);
  view.controls.get('Clear search').onClick();
  assert.equal(view.state[1], '');
  assert.equal(view.focused(), true);
  assert.equal(view.reads(), 0);
});

test('loaded appointments remain searchable when Garage fails', () => {
  const { html } = fixture({ appointments: [job], garageError: 'Garage failed' }, { query: ' r15 ' });
  assert.match(html, /Test rider/);
  assert.match(html, /Update Job/);
  assert.doesNotMatch(html, /Garage reviews \(0\)/);
});

test('Garage distinguishes unavailable data from an independently loaded queue', () => {
  const garage = vehicles => fixture({ loadError: 'Read failed', vehicles }, { tab: 'garage' }).html;
  assert.match(garage(undefined), /Garage review is unavailable/);
  assert.match(garage([]), /Reviews: 0/);
  const loaded = garage([{ status: 'pending' }]);
  assert.match(loaded, /Reviews: 1/);
  assert.doesNotMatch(loaded, /Read failed|Retry appointments/);
});

test('India midnight changes the schedule while retaining the open job and edit version', () => {
  const next = { ...job, id: 'next', customer_name: 'Next rider', service_date: '2026-12-25' };
  const original = { ...job, updated_at: '2026-12-24T09:10:11.123456Z', notes: 'Fixture note' };
  const props = { appointments: [original, next] };
  const before = fixture(props, { selected: job.id });
  assert.doesNotMatch(before.html, /Next rider|outside today/);
  const after = fixture(props, { day: next.service_date, selected: job.id, query: 'r15' });
  assert.match(after.html, /Next rider/);
  assert.match(after.html, /Update Job: Test rider/);
  assert.match(after.html, /24 Dec 2026 \(IST\)/);
  assert.match(after.html, /outside today’s schedule/);
  assert.match(after.html, /value="2026-12-24T09:10:11.123456Z"/);
  assert.match(after.html, /Fixture note/);
  assert.equal(after.reads(), 0);
});

test('walk-in scheduling uses the current India date for its default and minimum', () => {
  const { html } = fixture({}, { tab: 'create', day: '2027-01-01' });
  assert.match(html, /Service Date \(IST\)/);
  assert.match(html, /min="2027-01-01"/);
  assert.match(html, /value="2027-01-01"/);
});
