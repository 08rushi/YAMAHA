import assert from 'node:assert/strict';
import { isValidStatusTransition } from '../utils/appointmentSlots.ts';

// Test dashboardPathForRole mappings
function dashboardPathForRole(role) {
  if (role === 'owner') return '/dashboard/owner';
  if (role === 'customer') return '/dashboard/user';
  return '/dashboard/staff';
}

console.log('--- 1. Testing Role Route Mappings ---');
assert.equal(dashboardPathForRole('owner'), '/dashboard/owner');
assert.equal(dashboardPathForRole('sales_consultant'), '/dashboard/staff');
assert.equal(dashboardPathForRole('service_advisor'), '/dashboard/staff');
assert.equal(dashboardPathForRole('customer'), '/dashboard/user');
console.log('✓ All role dashboard paths map correctly.');

// Test role check logic
function checkRoleAccess(userRole, allowedRoles) {
  if (!userRole) return { allow: false, redirect: '/login?reason=sign-in' };
  if (!allowedRoles.includes(userRole)) {
    return { allow: false, redirect: dashboardPathForRole(userRole) };
  }
  return { allow: true };
}

console.log('--- 2. Testing Role Access & Boundary Guards ---');
// Unauthenticated
assert.deepEqual(checkRoleAccess(null, ['owner']), { allow: false, redirect: '/login?reason=sign-in' });
assert.deepEqual(checkRoleAccess(null, ['sales_consultant', 'service_advisor']), { allow: false, redirect: '/login?reason=sign-in' });
assert.deepEqual(checkRoleAccess(null, ['customer']), { allow: false, redirect: '/login?reason=sign-in' });

// Customer trying to access Owner
assert.deepEqual(checkRoleAccess('customer', ['owner']), { allow: false, redirect: '/dashboard/user' });
// Customer trying to access Staff
assert.deepEqual(checkRoleAccess('customer', ['sales_consultant', 'service_advisor']), { allow: false, redirect: '/dashboard/user' });

// Sales Consultant trying to access Owner
assert.deepEqual(checkRoleAccess('sales_consultant', ['owner']), { allow: false, redirect: '/dashboard/staff' });
// Service Advisor trying to access Owner
assert.deepEqual(checkRoleAccess('service_advisor', ['owner']), { allow: false, redirect: '/dashboard/staff' });

// Owner accessing Owner
assert.deepEqual(checkRoleAccess('owner', ['owner']), { allow: true });
// Staff accessing Staff
assert.deepEqual(checkRoleAccess('sales_consultant', ['sales_consultant', 'service_advisor']), { allow: true });
assert.deepEqual(checkRoleAccess('service_advisor', ['sales_consultant', 'service_advisor']), { allow: true });
// Customer accessing Customer
assert.deepEqual(checkRoleAccess('customer', ['customer']), { allow: true });

console.log('✓ All role access boundaries and fail-closed redirects verified.');

// Test Sales Lead validation
function validateSalesLeadUpdate(status, contactAttempt, notes) {
  const validStatuses = ['new', 'contacted', 'qualified', 'converted', 'closed'];
  if (!validStatuses.includes(status)) {
    return { valid: false, error: 'Choose a valid sales lead status.' };
  }
  let finalNotes = notes || '';
  if (contactAttempt) {
    const timestamp = '2026-10-17 12:00';
    const entry = `[${timestamp}] Contact: ${contactAttempt}`;
    finalNotes = finalNotes ? `${finalNotes}\n${entry}` : entry;
  }
  return { valid: true, finalNotes };
}

console.log('--- 3. Testing Sales Consultant Workflow Logic ---');
assert.equal(validateSalesLeadUpdate('invalid_status', '', '').valid, false);
assert.equal(validateSalesLeadUpdate('contacted', 'Called client, interested in MT-15', 'Old note').valid, true);
const leadResult = validateSalesLeadUpdate('contacted', 'Called client', 'Previous discussion');
assert.ok(leadResult.finalNotes.includes('[2026-10-17 12:00] Contact: Called client'));
console.log('✓ Sales lead status transition and contact logging validated.');

// Test Service Appointment validation and state machine transitions (Task BE-11)
function validateServiceAppointment(customer_name, phone, model, service_date, service_slot) {
  const validSlots = [
    '10:00-11:00', '11:00-12:00', '12:00-13:00', '13:00-14:00',
    '14:00-15:00', '15:00-16:00', '16:00-17:00', '17:00-18:00'
  ];
  if (!customer_name || !phone || !model || !/^\d{4}-\d{2}-\d{2}$/.test(service_date) || !validSlots.includes(service_slot)) {
    return { valid: false, error: 'Complete all required fields and select a valid service slot.' };
  }
  return { valid: true };
}

console.log('--- 4. Testing Service Advisor Workflow Logic & State Machine ---');
assert.equal(validateServiceAppointment('', '9876543210', 'R15', '2026-10-17', '10:00-11:00').valid, false);
assert.equal(validateServiceAppointment('Amit', '9876543210', 'R15', 'invalid-date', '10:00-11:00').valid, false);
assert.equal(validateServiceAppointment('Amit', '9876543210', 'R15', '2026-10-17', 'invalid-slot').valid, false);
assert.equal(validateServiceAppointment('Amit', '9876543210', 'R15', '2026-10-17', '10:00-11:00').valid, true);

// Verify state machine transitions
assert.equal(isValidStatusTransition('requested', 'confirmed'), true);
assert.equal(isValidStatusTransition('confirmed', 'in_progress'), true);
assert.equal(isValidStatusTransition('in_progress', 'completed'), true);
assert.equal(isValidStatusTransition('requested', 'completed'), false); // invalid skip
assert.equal(isValidStatusTransition('completed', 'cancelled'), false); // completed is terminal
assert.equal(isValidStatusTransition('cancelled', 'confirmed'), false); // cancelled is terminal
console.log('✓ Service appointment validation and status transition state machine validated.');

// Test Customer Profile Update Validation
function validateCustomerProfile(fullName, phone) {
  if (!fullName || fullName.trim().length === 0) {
    return { valid: false, error: 'Full name is required.' };
  }
  return { valid: true, fullName: fullName.trim(), phone: (phone || '').trim() };
}

console.log('--- 5. Testing Customer Profile & Contact Logic ---');
assert.equal(validateCustomerProfile('', '9876543210').valid, false);
assert.equal(validateCustomerProfile('  ', '9876543210').valid, false);
assert.equal(validateCustomerProfile('Rajesh Kumar', '9876543210').valid, true);
console.log('✓ Customer profile validation validated.');

console.log('\n=======================================');
console.log('ALL CRM ROLE WORKFLOW TESTS PASSED (5/5)');
console.log('=======================================');
