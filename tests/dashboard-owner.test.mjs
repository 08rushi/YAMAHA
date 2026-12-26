import assert from 'node:assert/strict';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import * as React from 'react';
import * as runtime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import * as metrics from '../app/dashboard/owner/overviewMetrics.ts';
import { compileDashboard } from './helpers/compile-dashboard.mjs';

const pageCode = await compileDashboard('owner/page.tsx');
const viewCode = await compileDashboard('owner/OwnerDashboardView.tsx');
const profile = { id: 'owner', email: 'owner@example.invalid', role: 'owner' };
const clock = { todayInIST: () => '2026-12-26' };

async function load(overrides = {}, configured = true) {
  const admin = { from(table) {
    let head = false;
    const query = {
      select(_, options) { head = Boolean(options?.head); return query; },
      eq() { return query; }, neq() { return query; }, gte() { return query; },
      not() { return query; }, order() { return query; }, limit() { return query; },
      maybeSingle() { return query; },
      then(resolve, reject) {
        const key = table + (head ? ':count' : '');
        const result = overrides[key] ?? { data: table === 'showroom_settings' ? null : [], count: 0, error: null };
        if (result instanceof Error) reject(result);
        else resolve(result);
      },
    };
    return query;
  } };
  const imports = {
    'react/jsx-runtime': { jsx: (_, props) => props },
    '@/lib/auth/authorization': { requireRole: async roles => {
      assert.equal(roles.join(','), 'owner');
      return profile;
    } },
    '@/lib/owner/admin': { ownerAdminConfigured: () => configured, requireOwnerAdminClient: async () => ({ admin }) },
    './OwnerDashboardView': { __esModule: true, default: null },
    '@/lib/auth/permissions': { PERMISSION_CATALOGUE: [] },
    '../istDate': clock, './overviewMetrics': metrics,
  };
  const exports = {};
  runInNewContext(pageCode, { exports, require: id => imports[id] });
  return exports.default();
}

function render(props, section = 'overview') {
  const stub = { __esModule: true, default: () => null };
  const imports = {
    react: { ...React, useState: initial => React.useState(initial === 'overview' ? section : initial) },
    'react/jsx-runtime': runtime, '../istDate': clock,
    './OwnerDashboard.module.css': { __esModule: true, default: {} },
    '../statusLabels': { statusLabel: value => value }, '../versionKey': { versionedKey: id => id },
    '@/app/login/actions': {}, './actions': {}, '@/utils/appointmentSlots': {},
  };
  const exports = {};
  runInNewContext(viewCode, { exports, require: id => imports[id] ?? stub });
  return renderToStaticMarkup(React.createElement(exports.default, props));
}

test('a rejected count preserves the other counts, lists and real zero values', async () => {
  const props = await load({
    'sales_leads:count': new Error('PRIVATE_DETAIL'),
    'content_articles:count': { count: 7 },
    vehicle_inventory: { data: [{ status: 'available', quantity: 3 }], count: 1 },
  });
  assert.equal(props.overview.newLeads, null);
  assert.equal(props.overview.upcomingAppointments, 0);
  assert.equal(props.overview.publishedArticles, 7);
  assert.equal(props.overview.inventory.units, 3);
  assert.match(render(props), /No sales leads yet/);
  assert.doesNotMatch(JSON.stringify(props), /PRIVATE_DETAIL/);
});

test('failed lists discard partial rows without hiding a valid count or another section', async () => {
  const props = await load({
    sales_leads: { data: [{ customer_name: 'PRIVATE_DETAIL' }], error: { code: 'failed' } },
    'sales_leads:count': { count: 5 },
    vehicle_inventory: new Error('PRIVATE_DETAIL'),
  });
  assert.equal(props.overview.newLeads, 5);
  assert.equal(props.overview.inventory.units, null);
  assert.doesNotMatch(JSON.stringify(props), /PRIVATE_DETAIL/);
  assert.doesNotMatch(render(props), /No sales leads yet|0 stock records shown/);
  assert.match(render(props, 'content'), /No articles saved/);
  assert.doesNotMatch(render(props, 'inventory'), /Add stock|No stock records/);
  assert.match(render(props, 'leads'), /role="alert"/);
});

test('missing role data blocks staff changes while unrelated settings remain accessible', async () => {
  const props = await load({ app_roles: { data: null, error: null } });
  const staff = render(props, 'staff');
  assert.match(staff, /Staff roles could not be loaded/);
  assert.doesNotMatch(staff, /Invite staff|No staff accounts/);
  assert.match(render(props, 'settings'), /Showroom profile/);
});

test('a rejected settings read cannot present defaults for editing', async () => {
  const props = await load({ showroom_settings: new Error('failed') });
  assert.doesNotMatch(render(props, 'settings'), /Showroom profile/);
  assert.match(render(props, 'settings'), /role="alert"/);
  assert.match(render(props, 'service'), /No service appointments/);
});

test('unconfigured owner workspace does not report empty lists or offer creation', async () => {
  const props = await load({}, false);
  assert.match(render(props), /need configuration/);
  assert.doesNotMatch(render(props), /No sales leads yet|0 stock records shown/);
  assert.doesNotMatch(render(props, 'service'), /New appointment|No service appointments/);
});
