import assert from 'node:assert/strict';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import * as React from 'react';
import * as runtime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import { compileDashboard } from './helpers/compile-dashboard.mjs';

const code = await compileDashboard('staff/SalesConsultantView.tsx');
const lead = { id: 'a', assigned_to: 'sales', customer_name: 'Fixture rider', status: 'new' };
const stock = { id: 'b', model: 'Fixture model', quantity: 3, status: 'available' };
const failure = { leads: null, inventory: null };
const misleading = /Active Leads|Available Inventory|Unassigned Pool \(0\)|My Assigned Leads \(0\)|No assigned leads|No unassigned leads|No stock records/;

function render(tab, props = {}, query = '', refreshing = false) {
  const state = [tab, query, null];
  const buttons = new Map();
  let i = 0;
  let reads = 0;
  let focused = false;
  const imports = {
    react: {
      ...React,
      useState() {
        const key = i++;
        return [state[key], value => { state[key] = value; }];
      },
      useTransition: () => [refreshing, fn => fn()],
    },
    'react/jsx-runtime': {
      ...runtime,
      jsx(type, props, key) {
        if (type === 'button') buttons.set(props.children, props);
        if (type === 'input' && props.type === 'search') props.ref.current = { focus() { focused = true; } };
        return runtime.jsx(type, props, key);
      },
    },
    'next/navigation': { useRouter: () => ({ refresh() { reads++; } }) },
    '@/app/login/actions': { signOutAction() {} },
    './StaffDashboard.module.css': { __esModule: true, default: {} },
    '../statusLabels': { statusLabel: value => value },
    './StaffActionForm': { __esModule: true, default: ({ submitLabel }) => submitLabel },
    './actions': {},
  };
  const exports = {};
  runInNewContext(code, { exports, require: id => imports[id] });
  const html = renderToStaticMarkup(React.createElement(exports.default, {
    profile: { id: 'sales', email: 'sales@example.test' }, configured: true, leads: [], inventory: [], ...props,
  }));
  return { html, state, buttons, reads: () => reads, focused: () => focused };
}

test('failed lead read keeps returned stock searchable', () => {
  const props = { ...failure, inventory: [stock] };
  assert.match(render('inventory', props, ' MODEL ').html, /Fixture model/);
  for (const tab of ['assigned', 'unassigned']) {
    const { html } = render(tab, props);
    assert.match(html, /Leads in this view could not be confirmed/);
    assert.match(html, /Available Inventory.*?<strong>3<\/strong>/);
    assert.doesNotMatch(html, /Active Leads|Converted Clients|My Assigned Leads \(0\)|No assigned leads|No unassigned leads/);
  }
});

test('failed inventory read keeps assigned and claimable leads visible', () => {
  const props = { ...failure, leads: [lead, { ...lead, id: 'c', assigned_to: null }] };
  assert.match(render('assigned', props).html, /Fixture rider/);
  assert.match(render('unassigned', props).html, /Claim Lead/);
  const { html } = render('inventory', props);
  assert.match(html, /Stock levels could not be confirmed/);
  assert.match(html, /Active Leads.*?<strong>1<\/strong>/);
  assert.match(html, /Unassigned Pool \(1\)/);
  assert.doesNotMatch(html, /Available Inventory|No stock records/);
});

test('both reads fail without presenting empty results or resetting the current filter on retry', () => {
  const view = render('inventory', failure, 'bike');
  assert.match(view.html, /role="alert".*Sales records unavailable/);
  assert.doesNotMatch(view.html, misleading);
  assert.doesNotMatch(view.html, /type="search"/);
  const retry = view.buttons.get('Retry sales records');
  assert.equal(retry.type, 'button');
  retry.onClick();
  assert.equal(view.reads(), 1);
  assert.deepEqual(view.state, ['inventory', 'bike', null]);
  const busy = render('inventory', failure, 'bike', true);
  assert.equal(busy.buttons.get('Refreshing…').disabled, true);
  assert.match(busy.html, /role="status">Refreshing sales records/);
});

test('missing configuration does not offer retry or show counts', () => {
  const { html } = render('assigned', { configured: false });
  assert.match(html, /require configuration/);
  assert.doesNotMatch(html, misleading);
  assert.doesNotMatch(html, /Retry sales records|Filter current view/);
});

for (const [tab, empty] of [
  ['assigned', /No assigned leads found/],
  ['unassigned', /No unassigned leads in queue/],
  ['inventory', /No stock records found/],
]) {
  test(tab + ' distinguishes a successful empty response from a filter with no matches', () => {
    const { html } = render(tab);
    assert.match(html, empty);
    assert.match(html, /Available Inventory/);
    const view = render(tab, { inventory: [stock], leads: [{ ...lead, assigned_to: tab === 'assigned' ? 'sales' : null }] }, 'missing');
    assert.doesNotMatch(view.html, empty);
    assert.match(view.html, /No matching records/);
    view.buttons.get('Clear search').onClick();
    assert.equal(view.state[1], '');
    assert.ok(view.focused());
  });
}

test('confirmed empty lists still show zero counts when the other read fails', () => {
  const leads = render('assigned', { inventory: null }).html;
  assert.match(leads, /My Assigned Leads \(0\)/);
  assert.match(leads, /No assigned leads found/);
  assert.doesNotMatch(leads, /Available Inventory/);
  const stock = render('inventory', { leads: null }).html;
  assert.match(stock, /Available Inventory.*?<strong>0<\/strong>/);
  assert.match(stock, /No stock records found/);
  assert.doesNotMatch(stock, /Active Leads/);
});
