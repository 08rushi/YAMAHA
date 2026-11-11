/**
 * Presentation-only helper that turns stored status / option keys into readable labels.
 *
 * The stored values come from the database check constraints and are never changed here:
 *  - leads: new, contacted, qualified, converted, closed
 *  - vehicle stock: available, reserved, sold, inactive
 *  - service appointments: requested, confirmed, in_progress, completed, cancelled
 *  - job cards: queued, diagnosing, waiting_for_parts, in_progress, quality_check, completed, cancelled
 *  - finance applications: new, documents_pending, submitted, under_review, approved, rejected, disbursed, cancelled
 *  - invoices: draft, issued, partially_paid, paid, overdue, cancelled
 *  - payments: recorded, reversed
 * Unknown keys fall back to sentence case so a new database value never renders blank or as a raw key.
 */
const OVERRIDES: Record<string, string> = {
  upi: 'UPI',
};

export function statusLabel(value: string | null | undefined): string {
  if (!value) return '—';
  if (OVERRIDES[value]) return OVERRIDES[value];
  const spaced = value.replaceAll('_', ' ').trim().toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}
