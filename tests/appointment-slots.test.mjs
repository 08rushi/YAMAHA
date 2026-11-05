import assert from 'node:assert/strict';
import test, { describe, it } from 'node:test';
import {
  CUSTOMER_SERVICE_SLOTS,
  STAFF_SERVICE_SLOTS,
  CUSTOMER_SLOT_OPTIONS,
  STAFF_SLOT_OPTIONS,
  isCustomerServiceSlot,
  isStaffServiceSlot,
  getTodayInIndia,
  isValidServiceDate,
  APPOINTMENT_STATUSES,
  isAppointmentStatus,
  isValidStatusTransition,
  getAllowedTargetStatuses,
} from '../utils/appointmentSlots.ts';

describe('Appointment Slots Canonical Definition Suite', () => {
  it('1. Verifies CUSTOMER_SERVICE_SLOTS defines exactly the 6 customer slots', () => {
    assert.equal(CUSTOMER_SERVICE_SLOTS.length, 6);
    assert.deepEqual([...CUSTOMER_SERVICE_SLOTS], [
      '10:00-11:00',
      '11:00-12:00',
      '12:00-13:00',
      '14:00-15:00',
      '15:00-16:00',
      '16:00-17:00',
    ]);
  });

  it('2. Verifies STAFF_SERVICE_SLOTS defines all 8 staff/owner slots', () => {
    assert.equal(STAFF_SERVICE_SLOTS.length, 8);
    assert.deepEqual([...STAFF_SERVICE_SLOTS], [
      '10:00-11:00',
      '11:00-12:00',
      '12:00-13:00',
      '13:00-14:00',
      '14:00-15:00',
      '15:00-16:00',
      '16:00-17:00',
      '17:00-18:00',
    ]);
  });

  it('3. Confirms every customer slot is contained within staff slots', () => {
    for (const slot of CUSTOMER_SERVICE_SLOTS) {
      assert.ok(STAFF_SERVICE_SLOTS.includes(slot), `Customer slot ${slot} must exist in staff slots`);
    }
  });

  it('4. Confirms the 2 staff-only slots are exactly 13:00-14:00 and 17:00-18:00', () => {
    const staffOnlySlots = STAFF_SERVICE_SLOTS.filter(s => !CUSTOMER_SERVICE_SLOTS.includes(s));
    assert.deepEqual(staffOnlySlots, ['13:00-14:00', '17:00-18:00']);
  });

  it('5. Validates isCustomerServiceSlot guard behavior', () => {
    // Valid customer slots
    for (const slot of CUSTOMER_SERVICE_SLOTS) {
      assert.equal(isCustomerServiceSlot(slot), true);
    }
    // Staff-only slots must fail customer validation
    assert.equal(isCustomerServiceSlot('13:00-14:00'), false);
    assert.equal(isCustomerServiceSlot('17:00-18:00'), false);
    // Disallowed / invalid formats
    assert.equal(isCustomerServiceSlot('09:00-10:00'), false);
    assert.equal(isCustomerServiceSlot('invalid-slot'), false);
    assert.equal(isCustomerServiceSlot(''), false);
  });

  it('6. Validates isStaffServiceSlot guard behavior', () => {
    // All 8 staff slots must pass
    for (const slot of STAFF_SERVICE_SLOTS) {
      assert.equal(isStaffServiceSlot(slot), true);
    }
    // Out-of-hours / invalid formats must fail
    assert.equal(isStaffServiceSlot('08:00-09:00'), false);
    assert.equal(isStaffServiceSlot('18:00-19:00'), false);
    assert.equal(isStaffServiceSlot('bad-slot'), false);
  });

  it('7. Confirms select options match the canonical slot definitions', () => {
    assert.equal(CUSTOMER_SLOT_OPTIONS.length, 6);
    assert.deepEqual(CUSTOMER_SLOT_OPTIONS.map(o => o.value), [...CUSTOMER_SERVICE_SLOTS]);

    assert.equal(STAFF_SLOT_OPTIONS.length, 8);
    assert.deepEqual(STAFF_SLOT_OPTIONS.map(o => o.value), [...STAFF_SERVICE_SLOTS]);
  });

  it('8. Validates getTodayInIndia timezone calculations and India midnight boundary', () => {
    // Current runtime date returns YYYY-MM-DD format
    const today = getTodayInIndia();
    assert.match(today, /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/);

    // 1 second before India midnight: 18:29:59 UTC (+05:30 -> 23:59:59 IST)
    const beforeMidnightUtc = new Date('2026-10-31T18:29:59.000Z');
    assert.equal(getTodayInIndia(beforeMidnightUtc), '2026-10-31');

    // Exactly at India midnight: 18:30:00 UTC (+05:30 -> 00:00:00 IST on Nov 01)
    const atMidnightUtc = new Date('2026-10-31T18:30:00.000Z');
    assert.equal(getTodayInIndia(atMidnightUtc), '2026-11-01');

    // Late UTC evening: 23:00:00 UTC (still Oct 31 in UTC, but 04:30 AM Nov 01 in India)
    const lateEveningUtc = new Date('2026-10-31T23:00:00.000Z');
    assert.equal(getTodayInIndia(lateEveningUtc), '2026-11-01');
  });

  it('9. Validates isValidServiceDate against format, calendar limits, and India timezone', () => {
    const fixedNow = new Date('2026-10-31T20:00:00.000Z'); // In IST: 2026-11-01 01:30 AM

    // Malformed strings
    assert.equal(isValidServiceDate('2026/11/01', fixedNow), false);
    assert.equal(isValidServiceDate('01-11-2026', fixedNow), false);
    assert.equal(isValidServiceDate('', fixedNow), false);
    assert.equal(isValidServiceDate('not-a-date', fixedNow), false);

    // Non-existent calendar dates
    assert.equal(isValidServiceDate('2026-02-31', fixedNow), false);
    assert.equal(isValidServiceDate('2026-04-31', fixedNow), false);
    assert.equal(isValidServiceDate('2026-13-01', fixedNow), false);

    // Date that is "today" in UTC (2026-10-31) but already in the past in India:
    assert.equal(isValidServiceDate('2026-10-31', fixedNow), false);

    // Date that is today in India (2026-11-01):
    assert.equal(isValidServiceDate('2026-11-01', fixedNow), true);

    // Future dates in India:
    assert.equal(isValidServiceDate('2026-11-02', fixedNow), true);
    assert.equal(isValidServiceDate('2027-01-15', fixedNow), true);
  });

  it('10. Validates isAppointmentStatus guard against canonical status values', () => {
    assert.equal(APPOINTMENT_STATUSES.length, 5);
    for (const status of APPOINTMENT_STATUSES) {
      assert.equal(isAppointmentStatus(status), true);
    }
    assert.equal(isAppointmentStatus('pending'), false);
    assert.equal(isAppointmentStatus('done'), false);
    assert.equal(isAppointmentStatus(''), false);
    assert.equal(isAppointmentStatus('in-progress'), false); // Hyphenated is invalid (must be in_progress)
  });

  it('11. Validates isValidStatusTransition state machine graph (Task BE-11)', () => {
    // Identity transitions (same status permitted for updating notes)
    for (const status of APPOINTMENT_STATUSES) {
      assert.equal(isValidStatusTransition(status, status), true, `${status} -> ${status} must be valid`);
    }

    // Permitted forward progressions
    assert.equal(isValidStatusTransition('requested', 'confirmed'), true);
    assert.equal(isValidStatusTransition('confirmed', 'in_progress'), true);
    assert.equal(isValidStatusTransition('in_progress', 'completed'), true);

    // Permitted cancellations
    assert.equal(isValidStatusTransition('requested', 'cancelled'), true);
    assert.equal(isValidStatusTransition('confirmed', 'cancelled'), true);
    assert.equal(isValidStatusTransition('in_progress', 'cancelled'), true);

    // Invalid backwards transitions
    assert.equal(isValidStatusTransition('confirmed', 'requested'), false);
    assert.equal(isValidStatusTransition('in_progress', 'confirmed'), false);
    assert.equal(isValidStatusTransition('in_progress', 'requested'), false);

    // Invalid skipped transitions
    assert.equal(isValidStatusTransition('requested', 'in_progress'), false);
    assert.equal(isValidStatusTransition('requested', 'completed'), false);
    assert.equal(isValidStatusTransition('confirmed', 'completed'), false);

    // Terminal state violations: completed cannot transition to anything
    assert.equal(isValidStatusTransition('completed', 'requested'), false);
    assert.equal(isValidStatusTransition('completed', 'confirmed'), false);
    assert.equal(isValidStatusTransition('completed', 'in_progress'), false);
    assert.equal(isValidStatusTransition('completed', 'cancelled'), false);

    // Terminal state violations: cancelled cannot transition to anything
    assert.equal(isValidStatusTransition('cancelled', 'requested'), false);
    assert.equal(isValidStatusTransition('cancelled', 'confirmed'), false);
    assert.equal(isValidStatusTransition('cancelled', 'in_progress'), false);
    assert.equal(isValidStatusTransition('cancelled', 'completed'), false);
  });

  it('12. Validates getAllowedTargetStatuses UI option generators', () => {
    assert.deepEqual(getAllowedTargetStatuses('requested'), ['requested', 'confirmed', 'cancelled']);
    assert.deepEqual(getAllowedTargetStatuses('confirmed'), ['confirmed', 'in_progress', 'cancelled']);
    assert.deepEqual(getAllowedTargetStatuses('in_progress'), ['in_progress', 'completed', 'cancelled']);
    assert.deepEqual(getAllowedTargetStatuses('completed'), ['completed']);
    assert.deepEqual(getAllowedTargetStatuses('cancelled'), ['cancelled']);
  });
});
