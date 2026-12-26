import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import { planPendingMigrations } from '../scripts/plan-migrations.mjs';

const migrations = readdirSync(new URL('../supabase/migrations/', import.meta.url))
  .filter(filename => filename.endsWith('.sql') && filename.slice(0, 14) <= '20261226140200');
const historical = [
  '20261016223741', '20261016224754', '20261017033834', '20261029110125',
  '20261206085638', '20261206095114', '20261206095356', '20261206100945',
  '20261209020727', '20261216054221', '20261216065917', '20261216165727',
  '20261218104521', '20261218104529', '20261218104538', '20261218104547',
];
const pending = [
  '20261226120100_booking_receipts.sql',
  '20261226120200_workshop_slot_capacity.sql',
  '20261226130100_stock_history.sql',
  '20261226130200_job_materials.sql',
  '20261226130300_itemized_billing.sql',
  '20261226130400_close_cancelled_workshop.sql',
  '20261226140100_owner_analytics.sql',
  '20261226140200_notifications.sql',
];
const ledger = (versions = historical) => ({ migrations: versions.map(version => ({ version })) });

test('skips all sixteen applied migrations, including eight timestamp aliases', () => {
  assert.deepEqual(planPendingMigrations([...migrations].reverse(), ledger()), pending);
});

test('resumes after a contiguous prefix of new migrations and gives an empty plan after completion', () => {
  const versions = pending.map(filename => filename.slice(0, 14));
  assert.deepEqual(planPendingMigrations(migrations, ledger([...historical, versions[0]])), pending.slice(1));
  assert.deepEqual(planPendingMigrations(migrations, ledger([...historical, ...versions])), []);
  const future = '20270101000000_future-migration.sql';
  assert.deepEqual(planPendingMigrations([...migrations, future], ledger([...historical, ...versions])), [future]);
});

test('refuses missing history, an out-of-order application, or an extra alias', () => {
  assert.throws(() => planPendingMigrations(migrations, ledger(historical.slice(1))), /Missing historical hosted migration/);
  assert.throws(() => planPendingMigrations(migrations, ledger([...historical, '20261226120200'])), /skips a source version/);
  assert.throws(() => planPendingMigrations(migrations, ledger([...historical, '20261016225023'])), /Unmapped hosted ledger/);
});

test('refuses malformed sources and ledgers', () => {
  assert.throws(() => planPendingMigrations(migrations, []), /migrations array/);
  assert.throws(() => planPendingMigrations(migrations, ledger([...historical, historical[0]])), /duplicate version/);
  assert.throws(() => planPendingMigrations([...migrations, '20261017000000_unreviewed.sql'], ledger()), /Unmapped historical source/);
  assert.throws(() => planPendingMigrations([...migrations, pending[0]], ledger()), /duplicate migration filename/);
});
