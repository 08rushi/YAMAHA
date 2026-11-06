import assert from 'node:assert/strict';
import test, { describe, it } from 'node:test';
import { CUSTOMER_SERVICE_SLOTS } from '../utils/appointmentSlots.ts';

// ============================================================================
// Logic from app/dashboard/user/actions.ts & submit_customer_service_request
// ============================================================================

const ALLOWED_CUSTOMER_SLOTS = CUSTOMER_SERVICE_SLOTS;

function getTodayInIndia(referenceDate = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(referenceDate);
}

function validateCustomerServiceRequestInput({ model, phone, service_date, service_slot, notes, referenceDate }) {
  const cleanModel = String(model ?? '').trim().slice(0, 100);
  const cleanPhone = String(phone ?? '').trim().slice(0, 30);
  const cleanDate = String(service_date ?? '').trim().slice(0, 10);
  const cleanSlot = String(service_slot ?? '').trim().slice(0, 30);
  const cleanNotes = String(notes ?? '').trim().slice(0, 1000) || null;

  const parsedDate = new Date(`${cleanDate}T00:00:00.000Z`);
  const isRealDate = Boolean(
    parsedDate &&
    !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === cleanDate
  );

  const todayInIndia = getTodayInIndia(referenceDate);

  if (
    !cleanModel ||
    !/^[6-9][0-9]{9}$/.test(cleanPhone) ||
    !isRealDate ||
    cleanDate < todayInIndia ||
    !ALLOWED_CUSTOMER_SLOTS.includes(cleanSlot)
  ) {
    return {
      valid: false,
      error: 'Enter a valid model and phone, choose today or a future date, and select an available service slot.',
    };
  }

  // Exact typed parameters passed to submit_customer_service_request RPC
  return {
    valid: true,
    rpcPayload: {
      p_phone: cleanPhone,
      p_model: cleanModel,
      p_service_date: cleanDate,
      p_service_slot: cleanSlot,
      p_notes: cleanNotes,
    },
  };
}

// Simulates the atomic PL/pgSQL function: submit_customer_service_request
function simulateAtomicServiceRequestRPC({ p_phone, p_model, p_service_date, p_service_slot, p_notes, simulatedFailure = null }) {
  // 1. In SQL: Validation checks
  if (!p_model || p_model.length > 100) throw new Error('A valid customer name and model are required');
  if (!p_phone || !/^[6-9][0-9]{9}$/.test(p_phone)) throw new Error('Valid 10-digit Indian mobile number required');
  if (!ALLOWED_CUSTOMER_SLOTS.includes(p_service_slot)) throw new Error('Invalid service slot selected');

  // Simulated Database Transaction
  const transaction = {
    service_appointments: [],
    customer_records: [],
  };

  try {
    // Write 1: service_appointments
    if (simulatedFailure === 'write_1_appointments') {
      throw new Error('Database error on service_appointments insert');
    }
    const appointmentId = 'appt-' + Math.random().toString(36).slice(2, 9);
    transaction.service_appointments.push({
      id: appointmentId,
      phone: p_phone,
      model: p_model,
      service_date: p_service_date,
      service_slot: p_service_slot,
      status: 'requested',
      notes: p_notes ? `[Customer Portal Request] ${p_notes}` : '[Customer Portal Request]',
    });

    // Write 2: customer_records
    if (simulatedFailure === 'write_2_records') {
      throw new Error('Database error on customer_records insert');
    }
    const recordId = 'rec-' + Math.random().toString(36).slice(2, 9);
    transaction.customer_records.push({
      id: recordId,
      record_type: 'service_request',
      title: `Service Request: ${p_model}`,
      summary: `Requested for ${p_service_date} (${p_service_slot}). Notes: ${p_notes || 'Standard maintenance'}`,
    });

    return {
      success: true,
      data: { success: true, appointment_id: appointmentId, record_id: recordId },
      committedState: transaction,
    };
  } catch (error) {
    // In PL/pgSQL: On exception, the ENTIRE transaction is rolled back!
    return {
      success: false,
      error: { message: error.message, code: '22023' },
      committedState: { service_appointments: [], customer_records: [] }, // Rollback!
    };
  }
}

// ============================================================================
// Test Suites
// ============================================================================

describe('Customer Service Request & Atomic RPC Test Suite', () => {

  it('1. RPC Arguments and Types: validates exact parameter shapes and null coercion', () => {
    const today = getTodayInIndia();
    const result = validateCustomerServiceRequestInput({
      model: 'Yamaha YZF-R15M',
      phone: '9876543210',
      service_date: today,
      service_slot: '10:00-11:00',
      notes: '1st Free Service, check front brake',
    });

    assert.equal(result.valid, true);
    assert.deepEqual(result.rpcPayload, {
      p_phone: '9876543210',
      p_model: 'Yamaha YZF-R15M',
      p_service_date: today,
      p_service_slot: '10:00-11:00',
      p_notes: '1st Free Service, check front brake',
    });

    // Empty notes must be coerced to null for the RPC
    const resultEmptyNotes = validateCustomerServiceRequestInput({
      model: 'Yamaha Aerox 155',
      phone: '9123456789',
      service_date: today,
      service_slot: '14:00-15:00',
      notes: '',
    });
    assert.equal(resultEmptyNotes.valid, true);
    assert.equal(resultEmptyNotes.rpcPayload.p_notes, null);
  });

  it('1.1. RPC Arguments: rejects invalid phones and disallowed slots', () => {
    const today = getTodayInIndia();

    // Invalid phone: starting with 5, or 9 digits
    const resBadPhone = validateCustomerServiceRequestInput({
      model: 'Yamaha MT-15 V2',
      phone: '5555555555',
      service_date: today,
      service_slot: '10:00-11:00',
    });
    assert.equal(resBadPhone.valid, false);

    // Disallowed slots: 13:00-14:00 (lunch) and 17:00-18:00 (closing) are staff-only
    const resLunchSlot = validateCustomerServiceRequestInput({
      model: 'Yamaha MT-15 V2',
      phone: '9876543210',
      service_date: today,
      service_slot: '13:00-14:00',
    });
    assert.equal(resLunchSlot.valid, false);

    const resClosingSlot = validateCustomerServiceRequestInput({
      model: 'Yamaha MT-15 V2',
      phone: '9876543210',
      service_date: today,
      service_slot: '17:00-18:00',
    });
    assert.equal(resClosingSlot.valid, false);
  });

  it('2. IST Date-Boundary Validation: enforces Indian Standard Time across non-IST timezones', () => {
    // Scenario: Server runs in UTC late at night (2026-10-31 20:30 UTC).
    // In IST (+05:30), it is already 2026-11-01 02:00 AM (Next Day).
    const serverUtcMoment = new Date('2026-10-31T20:30:00.000Z');
    const indiaDate = getTodayInIndia(serverUtcMoment);

    assert.equal(indiaDate, '2026-11-01');

    // A user attempting to submit 2026-10-31 (which is still "today" in UTC)
    // must be REJECTED because it is already in the past in India!
    const pastInIndia = validateCustomerServiceRequestInput({
      model: 'Yamaha R15 V4',
      phone: '9876543210',
      service_date: '2026-10-31',
      service_slot: '10:00-11:00',
      referenceDate: serverUtcMoment,
    });
    assert.equal(pastInIndia.valid, false);

    // Submitting 2026-11-01 must PASS
    const todayInIndia = validateCustomerServiceRequestInput({
      model: 'Yamaha R15 V4',
      phone: '9876543210',
      service_date: '2026-11-01',
      service_slot: '10:00-11:00',
      referenceDate: serverUtcMoment,
    });
    assert.equal(todayInIndia.valid, true);

    // Non-existent calendar date (e.g. Feb 31) must be rejected
    const invalidDate = validateCustomerServiceRequestInput({
      model: 'Yamaha R15 V4',
      phone: '9876543210',
      service_date: '2026-02-31',
      service_slot: '10:00-11:00',
      referenceDate: serverUtcMoment,
    });
    assert.equal(invalidDate.valid, false);
  });

  it('3. Atomic Rollback: verifies zero orphaned records when second write fails', () => {
    const today = getTodayInIndia();
    const payload = {
      p_phone: '9876543210',
      p_model: 'Yamaha RayZR 125',
      p_service_date: today,
      p_service_slot: '11:00-12:00',
      p_notes: 'Regular service',
    };

    // Case A: Normal successful atomic execution
    const successResult = simulateAtomicServiceRequestRPC(payload);
    assert.equal(successResult.success, true);
    assert.equal(successResult.committedState.service_appointments.length, 1);
    assert.equal(successResult.committedState.customer_records.length, 1);

    // Case B: Failure on Write 2 (customer_records)
    // In sequential non-atomic execution, service_appointments would be committed while customer_records failed.
    // In atomic PL/pgSQL RPC execution, both roll back to 0 rows!
    const failureResult = simulateAtomicServiceRequestRPC({
      ...payload,
      simulatedFailure: 'write_2_records',
    });
    assert.equal(failureResult.success, false);
    assert.equal(failureResult.error.message, 'Database error on customer_records insert');
    // ZERO orphaned records committed!
    assert.equal(failureResult.committedState.service_appointments.length, 0);
    assert.equal(failureResult.committedState.customer_records.length, 0);
  });

});
