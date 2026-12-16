import assert from 'node:assert/strict';
import test from 'node:test';
import { loadOwnerOverviewCounts, summarizeOwnerInventory } from '../app/dashboard/owner/overviewMetrics.ts';

test('Owner overview counts matching records without loading dashboard lists', async () => {
  const filters = {};
  const results = {
    sales_leads: { count: 1201, error: null },
    service_appointments: { count: 8, error: null },
    content_articles: { count: null, error: { code: 'Unavailable' } },
  };
  const admin = {
    from(table) {
      filters[table] = [];
      const query = {
        select(column, options) { assert.equal(column, 'id'); assert.deepEqual(options, { count: 'exact', head: true }); return query; },
        eq(...args) { filters[table].push(['eq', ...args]); return query; },
        gte(...args) { filters[table].push(['gte', ...args]); return query; },
        not(...args) { filters[table].push(['not', ...args]); return query; },
        then(resolve) { resolve(results[table]); },
      };
      return query;
    },
  };

  assert.deepEqual(await loadOwnerOverviewCounts(admin, '2026-12-16'), {
    newLeads: 1201, upcomingAppointments: 8, publishedArticles: null,
  });
  assert.deepEqual(filters, {
    sales_leads: [['eq', 'status', 'new']],
    service_appointments: [['gte', 'service_date', '2026-12-16'], ['not', 'status', 'in', '("completed","cancelled")']],
    content_articles: [['eq', 'status', 'published']],
  });
});

test('Owner inventory distinguishes a subtotal from complete or unavailable stock', () => {
  const data = [{ status: 'available', quantity: 3 }, { status: 'reserved', quantity: 2 }];
  assert.deepEqual(summarizeOwnerInventory({ data, count: 2, error: null }), { units: 3, complete: true });
  assert.deepEqual(summarizeOwnerInventory({ data, count: 1001, error: null }), { units: 3, complete: false });
  assert.deepEqual(summarizeOwnerInventory({ data: [], count: 0, error: null }), { units: 0, complete: true });
  assert.deepEqual(summarizeOwnerInventory({ data: null, count: null, error: 'Unavailable' }), { units: null, complete: false });
});
