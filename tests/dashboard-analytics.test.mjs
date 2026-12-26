import { test } from 'node:test';
import assert from 'node:assert/strict';
import { periodFor } from '../app/dashboard/owner/analytics/period.ts';

test('owner reporting compares equal inclusive periods across year and leap boundaries',()=>{
  assert.deepEqual(periodFor('2026-01-02','week'),{
    begin:'2025-12-29',end:'2026-01-02',previous:'2025-12-24',previousEnd:'2025-12-28',
  });
  assert.equal(periodFor('2024-02-29','month').previous,'2024-01-03');
  assert.equal(periodFor('2026-12-26','quarter').begin,'2026-10-01');
  assert.equal(periodFor('2026-12-26','year').begin,'2026-01-01');
  assert.equal(periodFor('2026-12-26','day').previous,'2026-12-25');
});
test('owner reporting fails closed for invalid date ranges',()=>{
  for(const [from,to] of [['2026-02-29','2026-03-01'],['2026-01-01','2025-12-31'],['2024-01-01','2025-01-01'],['','']]){
    assert.equal(periodFor('2026-12-26','custom',from,to),null);
  }
});
