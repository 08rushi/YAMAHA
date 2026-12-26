import assert from 'node:assert/strict';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import * as appointments from '../app/dashboard/user/appointmentSelection.ts';
import * as availability from '../app/dashboard/featureAvailability.ts';
import { createFakeAppointmentClient } from './helpers/appointment-client.mjs';
import { compileDashboard } from './helpers/compile-dashboard.mjs';

const code = await compileDashboard('user/page.tsx');
const visit = {
  id: 'visit', customer_id: 'me', model: 'Fixture bike', status: 'confirmed',
  service_date: '2026-12-28', service_slot: '10:00-11:00', created_at: '2026-12-26',
};
const history = { id: 'history', record_type: 'service_history', service_appointment_id: 'visit' };
const failure = new Error('PRIVATE_DETAIL');

async function load({ records = { data: [history] }, failQuery, failRpc } = {}) {
  const reads = [];
  const visits = createFakeAppointmentClient([visit, { ...visit, id: 'other', customer_id: 'someone-else' }]);
  let queryIndex = 0;
  const client = {
    from(table) {
      if (table === 'service_appointments') {
        const index = queryIndex++;
        return { select(columns) {
          const query = visits.from(table).select(columns);
          const response = failQuery?.(index);
          if (response) query.then = (resolve, reject) => response instanceof Error ? reject(response) : resolve(response);
          return query;
        } };
      }
      return {
        select() { return this; },
        eq(column, value) { reads.push([table, column, value]); return this; },
        order() { return this; },
        async limit(n) {
          reads.push(n);
          if (records instanceof Error) throw records;
          return records;
        },
      };
    },
    async rpc(name) {
      if (name === failRpc) throw failure;
      return { data: name === 'customer_released_invoices' ? [{ invoice_number: 'INV-1' }]
        : { enabled: true, reminders: [], events: [] } };
    },
  };
  const imports = {
    'react/jsx-runtime': { jsx: (_, props) => props },
    '@/lib/auth/authorization': { requireRole: async roles => {
      assert.equal(roles.join(','), 'customer');
      return { id: 'me' };
    } },
    '@/lib/supabase/server': { createSupabaseServerClient: async () => client },
    './UserDashboardView': { __esModule: true, default: null },
    './appointmentSelection': appointments,
    '../featureAvailability': availability,
    '../istDate': { todayInIST: () => '2026-12-26' },
    '@/app/dashboard/garageReads': { customerGarage: async (id, ids) => {
      reads.push([id, ...ids]);
      return { vehicles: [{ id: 'bike' }], links: new Map([['visit', 'bike']]) };
    } },
  };
  const exports = {};
  runInNewContext(code, { exports, require: id => imports[id] });
  const props = await exports.default();
  assert.deepEqual(reads, [['customer_records', 'customer_id', 'me'], 100, props.loadError || !records.data?.length ? ['me'] : ['me', 'visit']]);
  assert.doesNotMatch(JSON.stringify(props), /PRIVATE_DETAIL|someone-else/);
  assert.equal(props.vehicles[0].id, 'bike');
  return props;
}

for (const [kind, records] of [
  ['rejected', failure], ['missing', { data: null }],
  ['partial', { data: [history], error: failure }],
]) {
  test(kind + ' account history preserves scoped bookings, invoices, Garage and notices', async () => {
    const props = await load({ records });
    assert.ok(props.loadError);
    assert.equal(props.records.length, 0);
    assert.deepEqual(props.appointments.map(row => row.id), ['visit']);
    assert.equal(props.releasedInvoices[0].invoice_number, 'INV-1');
    assert.equal(props.serviceNotices.enabled, true);
  });
}

test('failed history query retains the independent appointment candidate', async () => {
  const props = await load({ failQuery: i => i === 0 && failure });
  assert.equal(props.appointments.length, 0);
  assert.equal(props.overviewAppointment.id, 'visit');
  assert.ok(props.appointmentsLoadError);
});

test('a rejected appointment candidate preserves live history and the linked bike', async () => {
  const props = await load({ failQuery: i => i === 3 && failure });
  assert.equal(props.appointments[0].id, 'visit');
  assert.equal(props.records[0].vehicle_id, 'bike');
  assert.ok(props.appointmentsLoadError);
});

test('missing appointment payloads cannot confirm an empty schedule', async () => {
  const props = await load({ failQuery: () => ({ data: null, error: null }) });
  assert.ok(props.appointmentsLoadError);
  assert.equal(props.records[0].id, 'history');
  assert.equal(props.releasedInvoices.length, 1);
  assert.equal(props.serviceNotices.enabled, true);
});

test('invoice and notice failures are isolated from one another', async () => {
  const billing = await load({ failRpc: 'customer_released_invoices' });
  assert.equal(billing.releasedInvoices, null);
  assert.equal(billing.serviceNotices.enabled, true);
  const notices = await load({ failRpc: 'customer_service_notices' });
  assert.equal(notices.serviceNotices, null);
  assert.equal(notices.releasedInvoices.length, 1);
});

test('confirmed empty records and appointments do not raise an outage warning', async () => {
  const props = await load({ records: { data: [] }, failQuery: () => ({ data: [], error: null }) });
  assert.equal(props.loadError, undefined);
  assert.equal(props.appointmentsLoadError, undefined);
  assert.equal(props.records.length, 0);
  assert.equal(props.appointments.length, 0);
});

test('appointment rows paired with errors never enter the list or tracker', async () => {
  const props = await load({ failQuery: () => ({ data: [visit], error: failure }) });
  assert.ok(props.appointmentsLoadError);
  assert.equal(props.appointments.length, 0);
  assert.equal(props.overviewAppointment, undefined);
  assert.equal(props.records[0].vehicle_id, 'bike');
});
