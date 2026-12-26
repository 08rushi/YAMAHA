import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { InventoryManagerDashboard } from './helpers/operational-views.mjs';

const vehicles = [
  { id: 'a', model: 'Test bike', quantity: 4, status: 'available', updated_at: 'version-a' },
  { id: 'b', model: 'Reserved bike', quantity: 2, status: 'reserved', updated_at: 'version-b' },
];
const parts = [{ id: 'c', name: 'Test filter', stock_quantity: 2, reorder_level: 2, updated_at: 'version-c' }];

function render(vehicles, parts) {
  return renderToStaticMarkup(React.createElement(InventoryManagerDashboard, {
    profile: { email: 'inventory@example.invalid' }, vehicles, parts,
    loadError: vehicles && parts ? undefined : 'Read failed',
  }));
}

test('inventory keeps vehicle units and edit controls when parts fail', () => {
  const html = render(vehicles, null);
  assert.match(html, /Vehicle stock units<\/span><strong>6</);
  assert.match(html, /Available vehicles<\/span><strong>4</);
  assert.match(html, /Add vehicle stock/);
  assert.match(html, /value="version-a"/);
  assert.doesNotMatch(html, /Spare part SKUs|Low stock alerts|No spare parts|Add spare part/);
});

test('inventory keeps reorder alerts and parts controls when vehicles fail', () => {
  const html = render(null, parts);
  assert.match(html, /Low stock alerts<\/span><strong>1</);
  assert.match(html, /Test filter/);
  assert.match(html, /Add spare part/);
  assert.match(html, /value="version-c"/);
  assert.doesNotMatch(html, /Vehicle stock units|Available vehicles|No vehicle stock|Add vehicle stock/);
});

test('inventory suppresses both sets of metrics and actions during an outage', () => {
  const html = render(null, null);
  assert.match(html, /role="alert">Read failed/);
  assert.doesNotMatch(html, /<table|<article|No vehicle stock|No spare parts|Add spare part|Add vehicle stock/);
});

test('confirmed empty inventory allows first entries and displays real zeros', () => {
  const html = render([], []);
  assert.match(html, /No vehicle stock records/);
  assert.match(html, /No spare parts have been registered/);
  assert.match(html, /Add spare part/);
  assert.match(html, /Add vehicle stock/);
  assert.equal(html.match(/<strong>0<\/strong>/g)?.length, 4);
  assert.doesNotMatch(html, /role="alert"/);
});

test('inventory discloses when the query limit may truncate totals', () => {
  const rows = Array.from({ length: 500 }, (_, id) => ({ ...parts[0], id: String(id) }));
  assert.match(render(null, rows), /Each list displays up to 500 records/);
  assert.doesNotMatch(render(vehicles, parts), /Each list displays up to 500 records/);
});
