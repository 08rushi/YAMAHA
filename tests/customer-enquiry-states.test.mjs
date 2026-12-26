import assert from 'node:assert/strict';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import * as React from 'react';
import * as runtime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import { compileDashboard } from './helpers/compile-dashboard.mjs';

const code = await compileDashboard('user/UserDashboardView.tsx');
const receipt = {
  category: 'Test Ride', reference: 'YMH-12345678',
  submitted: '2026-12-23T20:00:00Z', status: 'Received',
};

function portal() {
  // Retain state and refs across renders and resolve each read in a controlled order.
  const hooks = [];
  const reads = [];
  const buttons = new Map();
  let index;
  const stub = { __esModule: true, default: () => null };
  const imports = {
    react: {
      ...React,
      useState(initial) {
        const i = index++;
        if (!(i in hooks)) hooks[i] = initial;
        return [hooks[i], value => { hooks[i] = value; }];
      },
      useRef(initial) {
        return hooks[index++] ??= { current: initial };
      },
    },
    'react/jsx-runtime': {
      ...runtime,
      jsx(type, props, key) {
        if (type === 'button') buttons.set(props.children, props);
        return runtime.jsx(type, props, key);
      },
    },
    './enquiries': {
      readCustomerEnquiries: () => new Promise((resolve, reject) => reads.push({ resolve, reject })),
    },
    './actions': { submitServiceRequestCustomerAction() { assert.fail('Unexpected submission'); } },
    'next/navigation': { useRouter: () => ({ refresh() { assert.fail('Unexpected route refresh'); } }) },
    './appointmentSelection': { selectMostRelevantAppointment: () => undefined },
    '../ServiceDateField': { ...stub, useTodayInIST: () => '2026-12-24' },
    './UserDashboard.module.css': { __esModule: true, default: {} },
    './CustomerActionForm': stub, './ServiceNotices': stub, './GaragePanel': stub, 'next/link': stub,
    '@/app/login/actions': { signOutAction() {} },
    'react-icons/fi': {}, '../statusLabels': {}, '@/utils/appointmentSlots': {},
  };
  const exports = {};
  runInNewContext(code, { exports, require: id => imports[id] });
  function render() {
    index = 0;
    buttons.clear();
    return renderToStaticMarkup(React.createElement(exports.default, {
      profile: { email: 'customer@example.test' }, records: [],
    }));
  }
  render();
  return { reads, buttons, render, click: label => buttons.get(label).onClick() };
}

function checkStatus(html, message) {
  assert.equal(html.match(/role="status"/g)?.length, 1);
  assert.match(html.match(/role="status" aria-atomic="true">(.+?)<\/div>/)?.[1] ?? '', message);
}

test('reads on demand and blocks repeated activation without removing keyboard focusability', async () => {
  const view = portal();
  assert.equal(view.reads.length, 0);
  const pending = view.click('My Enquiries');
  void view.click('My Enquiries');
  const html = view.render();
  checkStatus(html, /Loading enquiries/);
  assert.doesNotMatch(html, /No linked enquiries|Unable to load/);
  for (const label of ['My Enquiries', 'Refreshing…']) {
    const button = view.buttons.get(label);
    assert.equal(button['aria-disabled'], true);
    assert.ok(!button.disabled);
    void view.click(label);
  }
  assert.equal(view.reads.length, 1);
  view.reads[0].resolve([]);
  await pending;
  checkStatus(view.render(), /No linked enquiries in the last 90 days/);
});

for (const failure of ['null', 'rejection']) {
  test(failure + ' offers a single read-only retry and announces recovery', async () => {
    const view = portal();
    const pending = view.click('My Enquiries');
    if (failure === 'null') view.reads[0].resolve(null);
    else view.reads[0].reject(new Error('private error'));
    await pending;
    const html = view.render();
    checkStatus(html, /Unable to load enquiries/);
    assert.doesNotMatch(html, /private error|No linked enquiries/);
    assert.equal(view.buttons.get('Try again').type, 'button');
    const retry = view.click('Try again');
    void view.click('Try again');
    assert.equal(view.reads.length, 2);
    checkStatus(view.render(), /Loading enquiries/);
    view.reads[1].resolve([receipt]);
    await retry;
    const recovered = view.render();
    checkStatus(recovered, /1 enquiry loaded/);
    assert.match(recovered, /Received.*Test Ride.*YMH-12345678.*24 Dec 2026/);
    assert.equal(view.buttons.get('Refresh')['aria-disabled'], false);
  });
}

for (const late of [true, false]) {
  test('stale read ignored ' + (late ? 'after' : 'before') + ' the new result', async () => {
    const view = portal();
    const old = view.click('My Enquiries');
    view.render();
    view.click('My Yamaha Garage');
    assert.doesNotMatch(view.render(), /Loading enquiries/);
    const current = view.click('My Enquiries');
    async function finishOld() {
      view.reads[0].resolve([{ ...receipt, reference: 'STALE' }]);
      await old;
    }
    if (!late) {
      await finishOld();
      checkStatus(view.render(), /Loading enquiries/);
      void view.click('Refreshing…');
      assert.equal(view.reads.length, 2);
    }
    view.reads[1].resolve([receipt, { ...receipt, reference: 'YMH-87654321' }]);
    await current;
    if (late) await finishOld();
    const html = view.render();
    checkStatus(html, /2 enquiries loaded/);
    assert.doesNotMatch(html, /STALE/);
  });
}

test('refresh replaces old receipts with a confirmed empty result', async () => {
  const view = portal();
  const initial = view.click('My Enquiries');
  view.reads[0].resolve([receipt]);
  await initial;
  assert.match(view.render(), /YMH-12345678/);
  const refresh = view.click('Refresh');
  const loading = view.render();
  checkStatus(loading, /Loading enquiries/);
  assert.doesNotMatch(loading, /YMH-12345678/);
  view.reads[1].resolve([]);
  await refresh;
  const empty = view.render();
  checkStatus(empty, /No linked enquiries/);
  assert.doesNotMatch(empty, /YMH-12345678/);
  assert.equal(view.reads.length, 2);
});
