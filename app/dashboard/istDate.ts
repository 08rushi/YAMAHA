/**
 * Presentation helper: today's calendar date in India Standard Time as YYYY-MM-DD.
 * Used only for form defaults and `min` attributes; servers remain the source of truth for validation.
 */
export function todayInIST(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}
