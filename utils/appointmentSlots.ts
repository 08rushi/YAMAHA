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
