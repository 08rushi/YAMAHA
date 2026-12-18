import { createFakeAppointmentClient } from './helpers/appointment-client.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { statusLabel } from '../app/dashboard/statusLabels.ts';
import { todayInIST } from '../app/dashboard/istDate.ts';
import {
  CUSTOMER_APPOINTMENT_COLUMNS,
  CUSTOMER_APPOINTMENT_HISTORY_LIMIT,
  CUSTOMER_OVERVIEW_CANDIDATE_LIMIT,
  queryCustomerAppointments,
  selectMostRelevantAppointment,
} from '../app/dashboard/user/appointmentSelection.ts';

it('distinguishes recent account summaries from issued billing documents', () => {
  const view = readFileSync(new URL('../app/dashboard/user/UserDashboardView.tsx', import.meta.url), 'utf8');
  const panel = view.slice(view.indexOf("{activeTab === 'invoices' &&"), view.indexOf("{activeTab === 'service_requests' &&"));
  assert.match(panel, /!loadError && invoices.length === 0/);
  assert.match(panel, /No invoice summaries in your recent records/);
  assert.match(panel, /Record date:/);
  assert.doesNotMatch(panel, /Tax Invoice|Issued:|No invoices generated|will appear here once issued/i);
});

it('reports only loaded notices and avoids unverified delivery or unread claims', () => {
  const view = readFileSync(new URL('../app/dashboard/user/UserDashboardView.tsx', import.meta.url), 'utf8');
  const notices = view.slice(view.indexOf("{activeTab === 'notices' &&"));
  assert.ok(view.includes('Account Notices{!loadError && serviceNotices && ` (${notices.length + serviceNotices.events.length + serviceNotices.reminders.length} shown)`}'));
  assert.match(notices, /No notices in your recent account records/);
  assert.match(notices, /timeZone: 'Asia\/Kolkata'/);
  assert.doesNotMatch(view, /SMS\/Call service reminders|No new notices|pending showroom notices/);
});

describe('statusLabel', () => {
  it('renders every stored status value as a readable label', () => {
    const expected = {
      in_progress: 'In progress',
      waiting_for_parts: 'Waiting for parts',
      quality_check: 'Quality check',
      documents_pending: 'Documents pending',
      under_review: 'Under review',
      partially_paid: 'Partially paid',
      new: 'New',
      cancelled: 'Cancelled',
    };
    for (const [key, label] of Object.entries(expected)) assert.equal(statusLabel(key), label);
  });

  it('keeps acronyms and falls back safely', () => {
    assert.equal(statusLabel('upi'), 'UPI');
    assert.equal(statusLabel('bank_transfer'), 'Bank transfer');
    assert.equal(statusLabel('some_future_status'), 'Some future status');
    assert.equal(statusLabel(''), '—');
    assert.equal(statusLabel(null), '—');
  });
});

describe('todayInIST', () => {
  it('uses the India calendar date, not the UTC date', () => {
    // 2026-11-04 19:00 UTC is already 2026-11-05 00:30 in India.
    assert.equal(todayInIST(new Date('2026-11-04T19:00:00Z')), '2026-11-05');
    // 2026-11-05 18:00 UTC is 23:30 on the same day in India.
    assert.equal(todayInIST(new Date('2026-11-05T18:00:00Z')), '2026-11-05');
    assert.match(todayInIST(), /^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('selectMostRelevantAppointment', () => {
  const mk = (id, status, service_date, service_slot = '10:00-11:00', created_at = '2026-12-01T00:00:00Z') => ({
    id,
    model: `Yamaha ${id}`,
    service_date,
    service_slot,
    status,
    created_at,
  });

  it('returns undefined when no appointments exist', () => {
    assert.equal(selectMostRelevantAppointment([], '2026-12-06'), undefined);
  });

  it('prefers an in-progress booking ahead of later requested, confirmed, or cancelled bookings', () => {
    const list = [
      mk('future-cancel', 'cancelled', '2026-12-12'),
      mk('future-confirm', 'confirmed', '2026-12-08'),
      mk('live-bay', 'in_progress', '2026-12-05'),
    ];
    assert.equal(selectMostRelevantAppointment(list, '2026-12-06')?.id, 'live-bay');
  });

  it('prefers the soonest upcoming active booking over later bookings or terminal statuses', () => {
    const list = [
      mk('later-cancelled', 'cancelled', '2026-12-20'),
      mk('later-completed', 'completed', '2026-12-15'),
      mk('later-request', 'requested', '2026-12-10'),
      mk('today-pm-req', 'requested', '2026-12-06', '14:00-15:00'),
      mk('today-am-conf', 'confirmed', '2026-12-06', '11:00-12:00'),
    ];
    assert.equal(selectMostRelevantAppointment(list, '2026-12-06')?.id, 'today-am-conf');
  });

  it('falls back to overdue active bookings before terminal history, then latest completed over cancelled', () => {
    const overdue = [
      mk('done', 'completed', '2026-12-05'),
      mk('old-open', 'confirmed', '2026-12-04'),
      mk('older-open', 'requested', '2026-12-03'),
    ];
    assert.equal(selectMostRelevantAppointment(overdue, '2026-12-06')?.id, 'old-open');

    const terminal = [
      mk('cancelled-same-day', 'cancelled', '2026-12-05'),
      mk('completed-early-slot', 'completed', '2026-12-05', '10:00-11:00'),
      mk('completed-same-day', 'completed', '2026-12-05', '14:00-15:00'),
      mk('older-completed', 'completed', '2026-12-01'),
    ];
    assert.equal(selectMostRelevantAppointment(terminal, '2026-12-06')?.id, 'completed-same-day');
  });
});

describe('customer appointment privacy & refresh wiring', () => {
  const pageSource = readFileSync(new URL('../app/dashboard/user/page.tsx', import.meta.url), 'utf8');
  const viewSource = readFileSync(new URL('../app/dashboard/user/UserDashboardView.tsx', import.meta.url), 'utf8');
  const typeSource = readFileSync(new URL('../app/dashboard/user/appointmentSelection.ts', import.meta.url), 'utf8');

  it('excludes internal appointment notes from query, type, and tracker', () => {
    assert.equal(CUSTOMER_APPOINTMENT_COLUMNS, 'id,model,service_date,service_slot,status,created_at');
    assert.match(typeSource, /from\('service_appointments'\)[\s\S]*?\.select\(CUSTOMER_APPOINTMENT_COLUMNS\)/);
    const ifaceMatch = typeSource.match(/interface CustomerAppointment\s*\{([^}]+)\}/);
    assert.ok(ifaceMatch && !/\bnotes\b/.test(ifaceMatch[1]), 'CustomerAppointment type must not expose notes');
    assert.ok(!/trackerNotesBox|appointment\.notes/.test(viewSource), 'tracker must not render appointment notes');
  });

  it('suppresses empty customer record states during a read failure and offers refresh', () => {
    assert.match(viewSource, /\{loadError && \([\s\S]*?Records temporarily unavailable[\s\S]*?\{refreshButton\}/);
    for (const records of ['serviceHistory', 'invoices', 'notices']) {
      assert.ok(viewSource.includes('{!loadError && ' + records + '.length === 0 && ('));
      assert.ok(viewSource.includes('{' + records + '.length > 0 && ('));
    }
    assert.match(viewSource, /!loadError && !appointmentsLoadError && appointments\.length === 0 && serviceRequests\.length === 0/);
  });

  it('preserves customer_records history, uses independent Overview selector, and wires router.refresh()', () => {
    assert.match(pageSource, /\.from\('customer_records'\)/);
    assert.match(pageSource, /queryCustomerAppointments\(/);
    assert.match(pageSource, /overviewAppointment=\{overviewAppointment\}/);
    assert.match(viewSource, /overviewAppointment \?\? selectMostRelevantAppointment\(/);
    assert.match(viewSource, /router\.refresh\(\)/);
    assert.match(viewSource, /Activity History/);
  });
});

describe('queryCustomerAppointments overview selection beyond history limit', () => {
  const customerId = 'cust-1';
  const todayIST = '2026-12-06';
  const mkRow = (id, status, service_date, service_slot = '10:00-11:00', created_at = '2026-12-01T00:00:00Z') => ({
    id,
    customer_id: customerId,
    model: `Yamaha ${id}`,
    service_date,
    service_slot,
    status,
    created_at,
  });

  it('finds an older in-progress booking outside the 20-row history list using bounded queries', async () => {
    const rows = [
      // 20 newest-date bookings occupy the entire history list.
      ...Array.from({ length: 20 }, (_, i) =>
        mkRow(`future-${String(i + 1).padStart(2, '0')}`, 'confirmed', `2026-12-${String(10 + i).padStart(2, '0')}`)
      ),
      mkRow('live-outside-history', 'in_progress', '2026-12-02'),
      mkRow('other-customer', 'in_progress', '2026-12-05'),
    ];
    rows[rows.length - 1].customer_id = 'cust-2';

    const client = createFakeAppointmentClient(rows);
    const res = await queryCustomerAppointments(client, customerId, todayIST);

    assert.equal(res.appointments.length, CUSTOMER_APPOINTMENT_HISTORY_LIMIT);
    assert.equal(res.appointments.some((appt) => appt.id === 'live-outside-history'), false);
    assert.equal(res.overviewAppointment?.id, 'live-outside-history');
    assert.deepEqual(res.errors, []);
    assert.deepEqual(client.limitsObserved, [
      CUSTOMER_APPOINTMENT_HISTORY_LIMIT,
      CUSTOMER_OVERVIEW_CANDIDATE_LIMIT,
      CUSTOMER_OVERVIEW_CANDIDATE_LIMIT,
      CUSTOMER_OVERVIEW_CANDIDATE_LIMIT,
      CUSTOMER_OVERVIEW_CANDIDATE_LIMIT,
    ]);
    assert.equal(CUSTOMER_OVERVIEW_CANDIDATE_LIMIT, 1);
  });

  it('finds the nearest upcoming active booking outside the 20-row history list', async () => {
    const rows = [
      // 20 far-future bookings in Jan 2027 push December bookings outside the 20-row history window.
      ...Array.from({ length: 20 }, (_, i) =>
        mkRow(`jan-2027-${String(i + 1).padStart(2, '0')}`, 'requested', `2027-01-${String(10 + i).padStart(2, '0')}`)
      ),
      mkRow('nearest-confirmed', 'confirmed', '2026-12-08'),
      mkRow('same-day-requested', 'requested', '2026-12-08', '09:00-10:00'),
    ];

    const client = createFakeAppointmentClient(rows);
    const res = await queryCustomerAppointments(client, customerId, todayIST);

    assert.equal(res.appointments.length, CUSTOMER_APPOINTMENT_HISTORY_LIMIT);
    assert.equal(res.appointments.some((appt) => appt.id === 'nearest-confirmed'), false);
    assert.equal(res.overviewAppointment?.id, 'nearest-confirmed');
    assert.deepEqual(res.errors, []);
    assert.deepEqual(client.limitsObserved, [
      CUSTOMER_APPOINTMENT_HISTORY_LIMIT,
      CUSTOMER_OVERVIEW_CANDIDATE_LIMIT,
      CUSTOMER_OVERVIEW_CANDIDATE_LIMIT,
      CUSTOMER_OVERVIEW_CANDIDATE_LIMIT,
      CUSTOMER_OVERVIEW_CANDIDATE_LIMIT,
    ]);
  });

  it('aligns overdue single-row bucket ordering with earliest-slot preference outside history', async () => {
    const rows = [
      // 20 far-future cancelled rows fill the history limit so all overdue active bookings fall outside history.
      ...Array.from({ length: 20 }, (_, i) =>
        mkRow(`cancelled-${String(i + 1).padStart(2, '0')}`, 'cancelled', `2027-02-${String(1 + i).padStart(2, '0')}`)
      ),
      mkRow('overdue-later-slot', 'confirmed', '2026-12-04', '16:00-17:00', '2026-12-03T12:00:00Z'),
      mkRow('overdue-earliest-slot', 'confirmed', '2026-12-04', '10:00-11:00', '2026-12-03T08:00:00Z'),
      mkRow('overdue-older-date', 'confirmed', '2026-12-02', '10:00-11:00'),
    ];

    const client = createFakeAppointmentClient(rows);
    const res = await queryCustomerAppointments(client, customerId, todayIST);

    assert.equal(res.overviewAppointment?.id, 'overdue-earliest-slot');
    assert.equal(res.overviewAppointment?.id, selectMostRelevantAppointment(rows, todayIST)?.id);
    assert.deepEqual(client.limitsObserved, [
      CUSTOMER_APPOINTMENT_HISTORY_LIMIT,
      1,
      1,
      1,
      1,
    ]);
  });
});
