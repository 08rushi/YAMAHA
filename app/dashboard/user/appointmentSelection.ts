import type { SupabaseClient } from '@supabase/supabase-js';

export const CUSTOMER_APPOINTMENT_COLUMNS =
  'id,model,service_date,service_slot,status,created_at' as const;

export const CUSTOMER_APPOINTMENT_HISTORY_LIMIT = 20;
export const CUSTOMER_OVERVIEW_CANDIDATE_LIMIT = 1;

export type CustomerAppointmentStatus =
  | 'requested'
  | 'confirmed'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

/**
 * Customer-facing appointment fields only.
 * Internal workshop/staff fields such as `notes` and `phone` are intentionally excluded.
 */
export interface CustomerAppointment {
  id: string;
  model: string;
  service_date: string;
  service_slot: string;
  status: CustomerAppointmentStatus;
  created_at: string;
}

const ACTIVE_STATUS_RANK: Record<string, number> = {
  in_progress: 0,
  confirmed: 1,
  requested: 2,
};

const TERMINAL_STATUS_RANK: Record<string, number> = {
  completed: 0,
  cancelled: 1,
};

function compareRelevance(
  a: CustomerAppointment,
  b: CustomerAppointment,
  todayIST: string
): number {
  const bucket = (appt: CustomerAppointment): number => {
    if (appt.status === 'in_progress') return 0;
    if (appt.status === 'confirmed' || appt.status === 'requested') {
      return appt.service_date >= todayIST ? 1 : 2;
    }
    return 3;
  };

  const bucketA = bucket(a);
  const bucketB = bucket(b);
  if (bucketA !== bucketB) return bucketA - bucketB;

  if (bucketA === 1) {
    // Upcoming active bookings: soonest date first, then confirmed before requested, then earliest slot.
    if (a.service_date !== b.service_date) return a.service_date.localeCompare(b.service_date);
    const rankDiff = (ACTIVE_STATUS_RANK[a.status] ?? 9) - (ACTIVE_STATUS_RANK[b.status] ?? 9);
    if (rankDiff !== 0) return rankDiff;
    if (a.service_slot !== b.service_slot) return a.service_slot.localeCompare(b.service_slot);
    return b.created_at.localeCompare(a.created_at);
  }

  if (bucketA === 0) {
    // Active workshop work: current/today or upcoming before overdue, then earliest upcoming or latest date.
    const aUpcoming = a.service_date >= todayIST ? 0 : 1;
    const bUpcoming = b.service_date >= todayIST ? 0 : 1;
    if (aUpcoming !== bUpcoming) return aUpcoming - bUpcoming;
    if (a.service_date !== b.service_date) {
      return aUpcoming === 0
        ? a.service_date.localeCompare(b.service_date)
        : b.service_date.localeCompare(a.service_date);
    }
    if (a.service_slot !== b.service_slot) return a.service_slot.localeCompare(b.service_slot);
    return b.created_at.localeCompare(a.created_at);
  }

  // Overdue open or terminal bookings: most recent date first.
  // Overdue active bookings break same-date/status ties by earliest slot; terminal history keeps latest slot first.
  if (a.service_date !== b.service_date) return b.service_date.localeCompare(a.service_date);
  const rankMap = bucketA === 2 ? ACTIVE_STATUS_RANK : TERMINAL_STATUS_RANK;
  const rankDiff = (rankMap[a.status] ?? 9) - (rankMap[b.status] ?? 9);
  if (rankDiff !== 0) return rankDiff;
  if (a.service_slot !== b.service_slot) {
    return bucketA === 2
      ? a.service_slot.localeCompare(b.service_slot)
      : b.service_slot.localeCompare(a.service_slot);
  }
  return b.created_at.localeCompare(a.created_at);
}

/**
 * Selects the single most relevant booking for the Overview tracker:
 * in_progress -> soonest upcoming confirmed/requested -> latest overdue active -> latest completed/cancelled.
 */
export function selectMostRelevantAppointment(
  appointments: readonly CustomerAppointment[],
  todayIST: string
): CustomerAppointment | undefined {
  if (appointments.length === 0) return undefined;
  let best = appointments[0];
  for (let i = 1; i < appointments.length; i++) {
    if (compareRelevance(appointments[i], best, todayIST) < 0) {
      best = appointments[i];
    }
  }
  return best;
}

export interface AppointmentQueryResult {
  data: unknown[] | null;
  error: unknown;
}

export interface AppointmentFilterChain extends PromiseLike<AppointmentQueryResult> {
  eq(column: string, value: string): AppointmentFilterChain;
  in(column: string, values: readonly string[]): AppointmentFilterChain;
  gte(column: string, value: string): AppointmentFilterChain;
  lt(column: string, value: string): AppointmentFilterChain;
  order(column: string, options?: { ascending?: boolean }): AppointmentFilterChain;
  limit(count: number): AppointmentFilterChain;
}

export interface AppointmentQueryClient {
  from(relation: 'service_appointments'): {
    select(columns: typeof CUSTOMER_APPOINTMENT_COLUMNS): AppointmentFilterChain;
  };
}

export interface CustomerAppointmentsQueryResult {
  appointments: CustomerAppointment[];
  overviewAppointment: CustomerAppointment | undefined;
  errors: unknown[];
}

interface CandidateQuerySpec {
  statuses: readonly CustomerAppointmentStatus[];
  dateOp: 'gte' | 'lt';
  dateAscending: boolean;
}

const OVERVIEW_CANDIDATE_QUERIES: readonly CandidateQuerySpec[] = [
  // Each active candidate bucket matches compareRelevance (date direction, status ASC, earliest slot, latest created_at) so limit(1) returns its exact winner.
  { statuses: ['in_progress'], dateOp: 'gte', dateAscending: true },
  { statuses: ['in_progress'], dateOp: 'lt', dateAscending: false },
  { statuses: ['confirmed', 'requested'], dateOp: 'gte', dateAscending: true },
  { statuses: ['confirmed', 'requested'], dateOp: 'lt', dateAscending: false },
];

function baseAppointmentQuery(
  supabase: SupabaseClient | AppointmentQueryClient,
  customerId: string
): AppointmentFilterChain {
  return (supabase as AppointmentQueryClient)
    .from('service_appointments')
    .select(CUSTOMER_APPOINTMENT_COLUMNS)
    .eq('customer_id', customerId);
}

function buildCandidateQuery(
  supabase: SupabaseClient | AppointmentQueryClient,
  customerId: string,
  todayIST: string,
  spec: CandidateQuerySpec
): AppointmentFilterChain {
  const base = baseAppointmentQuery(supabase, customerId);
  const byStatus =
    spec.statuses.length === 1
      ? base.eq('status', spec.statuses[0])
      : base.in('status', spec.statuses);
  const byDate =
    spec.dateOp === 'gte'
      ? byStatus.gte('service_date', todayIST)
      : byStatus.lt('service_date', todayIST);
  return byDate
    .order('service_date', { ascending: spec.dateAscending })
    .order('status', { ascending: true })
    .order('service_slot', { ascending: true })
    .order('created_at', { ascending: false })
    .limit(CUSTOMER_OVERVIEW_CANDIDATE_LIMIT);
}

/**
 * Fetches the bounded 20-row history list plus independent bounded candidate
 * queries so Overview selection cannot miss an older in-progress booking or
 * the soonest upcoming open booking outside the newest 20 rows.
 */
export async function queryCustomerAppointments(
  supabase: SupabaseClient | AppointmentQueryClient,
  customerId: string,
  todayIST: string
): Promise<CustomerAppointmentsQueryResult> {
  // Each bounded read can contribute independently. Never use rows paired with an error.
  const results = await Promise.allSettled([
    baseAppointmentQuery(supabase, customerId)
      .order('service_date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(CUSTOMER_APPOINTMENT_HISTORY_LIMIT),
    ...OVERVIEW_CANDIDATE_QUERIES.map((spec) =>
      buildCandidateQuery(supabase, customerId, todayIST, spec)
    ),
  ]);

  const errors: unknown[] = [];
  const responses = results.map((result): CustomerAppointment[] => {
    if (result.status === 'rejected') {
      errors.push(result.reason || new Error('Appointment read failed'));
      return [];
    }
    const response = result.value;
    if (response?.error || !Array.isArray(response?.data)) {
      errors.push(response?.error || new Error('Missing appointment data'));
      return [];
    }
    return response.data as CustomerAppointment[];
  });
  const appointments = responses[0];

  const candidatesById = new Map<string, CustomerAppointment>();
  for (const rows of responses) {
    for (const row of rows) {
      candidatesById.set(row.id, row);
    }
  }

  const overviewAppointment = selectMostRelevantAppointment(
    Array.from(candidatesById.values()),
    todayIST
  );

  return {
    appointments,
    overviewAppointment,
    errors,
  };
}
