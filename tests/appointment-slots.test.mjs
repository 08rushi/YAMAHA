import assert from 'node:assert/strict';
import test, { describe, it } from 'node:test';
import {
  CUSTOMER_SERVICE_SLOTS,
  STAFF_SERVICE_SLOTS,
  CUSTOMER_SLOT_OPTIONS,
  STAFF_SLOT_OPTIONS,
  isCustomerServiceSlot,
  isStaffServiceSlot,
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
});
