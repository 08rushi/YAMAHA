/**
 * Canonical Service Appointment Slots for Yamaha Dealer Management System.
 *
 * Tier 1 (Customer Portal): 6 customer-facing slots.
 * Tier 2 (Staff & Owner): 8 total slots (Tier 1 + lunch buffer '13:00-14:00' + closing buffer '17:00-18:00').
 */

export const CUSTOMER_SERVICE_SLOTS = [
  '10:00-11:00',
  '11:00-12:00',
  '12:00-13:00',
  '14:00-15:00',
  '15:00-16:00',
  '16:00-17:00',
] as const;

export type CustomerServiceSlot = (typeof CUSTOMER_SERVICE_SLOTS)[number];

export const STAFF_SERVICE_SLOTS = [
  '10:00-11:00',
  '11:00-12:00',
  '12:00-13:00',
  '13:00-14:00',
  '14:00-15:00',
  '15:00-16:00',
  '16:00-17:00',
  '17:00-18:00',
] as const;

export type StaffServiceSlot = (typeof STAFF_SERVICE_SLOTS)[number];

export function isCustomerServiceSlot(slot: string): slot is CustomerServiceSlot {
  return (CUSTOMER_SERVICE_SLOTS as readonly string[]).includes(slot);
}

export function isStaffServiceSlot(slot: string): slot is StaffServiceSlot {
  return (STAFF_SERVICE_SLOTS as readonly string[]).includes(slot);
}

export const CUSTOMER_SLOT_OPTIONS: readonly { value: CustomerServiceSlot; label: string }[] = [
  { value: '10:00-11:00', label: '10:00 AM – 11:00 AM' },
  { value: '11:00-12:00', label: '11:00 AM – 12:00 PM' },
  { value: '12:00-13:00', label: '12:00 PM – 01:00 PM' },
  { value: '14:00-15:00', label: '02:00 PM – 03:00 PM' },
  { value: '15:00-16:00', label: '03:00 PM – 04:00 PM' },
  { value: '16:00-17:00', label: '04:00 PM – 05:00 PM' },
];

export const STAFF_SLOT_OPTIONS: readonly { value: StaffServiceSlot; label: string }[] = [
  { value: '10:00-11:00', label: '10:00 AM – 11:00 AM (Morning Session)' },
  { value: '11:00-12:00', label: '11:00 AM – 12:00 PM' },
  { value: '12:00-13:00', label: '12:00 PM – 01:00 PM' },
  { value: '13:00-14:00', label: '01:00 PM – 02:00 PM (Afternoon Session)' },
  { value: '14:00-15:00', label: '02:00 PM – 03:00 PM' },
  { value: '15:00-16:00', label: '03:00 PM – 04:00 PM' },
  { value: '16:00-17:00', label: '04:00 PM – 05:00 PM (Evening Session)' },
  { value: '17:00-18:00', label: '05:00 PM – 06:00 PM' },
];

/**
 * Returns today's date formatted as YYYY-MM-DD in India Standard Time (Asia/Kolkata).
 * Accepts an optional referenceDate for deterministic testing around midnight boundaries.
 */
export function getTodayInIndia(referenceDate: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(referenceDate);
}

/**
 * Validates whether an appointment date string:
 * 1. Matches YYYY-MM-DD format.
 * 2. Represents a valid calendar date (e.g. rejects 2026-02-31).
 * 3. Is not in the past relative to today in India (Asia/Kolkata).
 *
 * Accepts an optional referenceDate for deterministic testing.
 */
export function isValidServiceDate(value: string, referenceDate?: Date): boolean {
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    return false;
  }
  const todayInIndia = getTodayInIndia(referenceDate);
  return value >= todayInIndia;
}
