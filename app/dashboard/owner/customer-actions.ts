'use server';

import { requireOwnerAdminClient } from '@/lib/owner/admin';
import { failureResult, type ActionResult } from '@/lib/actions/action-result';

const PAGE_SIZE = 25;
const FIELDS = 'id,full_name,email,phone,is_active,created_at';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type OwnerCustomerSummary = {
  id: string;
  full_name: string | null;
  email: string;
  phone: string | null;
  is_active: boolean;
  created_at: string;
};

export type OwnerCustomerSearchInput = { query: string; page: number };
export type OwnerCustomerSearchResult = ActionResult & {
  items: OwnerCustomerSummary[];
  page: number;
  pageSize: number;
  totalCount: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
};
export type OwnerCustomerProfileResult = ActionResult & { customer: OwnerCustomerSummary | null };

export type OwnerActivityCursor = { at: string; kind: 'record' | 'appointment' | 'lead'; id: string };
export type OwnerCustomerActivityItem = {
  event_id: string;
  event_kind: OwnerActivityCursor['kind'];
  event_at: string;
  provenance: 'unlinked_record' | 'linked_request' | 'linked_record' | 'linked_appointment' | 'authenticated_submission';
  record_type: 'service_history' | 'invoice' | 'service_request' | 'account_notice' | null;
  title: string | null;
  appointment_id: string | null;
  model: string | null;
  service_date: string | null;
  service_slot: string | null;
  status: 'requested' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled' | 'new' | 'contacted' | 'qualified' | 'converted' | 'closed' | null;
  source: 'customer_portal' | 'walk_in' | 'phone' | 'website_lead' | 'website_request_form' | null;
};
export type OwnerCustomerActivityInput = { customerId: string; cursor?: OwnerActivityCursor | null };
export type OwnerCustomerActivityResult = ActionResult & {
  items: OwnerCustomerActivityItem[];
  nextCursor: OwnerActivityCursor | null;
  pageSize: number;
};

const EVENT_KINDS = ['record', 'appointment', 'lead'];
const PROVENANCES = ['unlinked_record', 'linked_request', 'linked_record', 'linked_appointment', 'authenticated_submission'];
const RECORD_TYPES = ['service_history', 'invoice', 'service_request', 'account_notice'];
const ACTIVITY_STATUSES = ['requested', 'confirmed', 'in_progress', 'completed', 'cancelled', 'new', 'contacted', 'qualified', 'converted', 'closed'];
const SOURCES = ['customer_portal', 'walk_in', 'phone', 'website_lead', 'website_request_form'];
const TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

function validTimestamp(value: unknown): value is string {
  return typeof value === 'string' && TIMESTAMP.test(value) && Number.isFinite(Date.parse(value));
}

function validCursor(value: unknown): value is OwnerActivityCursor {
  if (!value || typeof value !== 'object') return false;
  const cursor = value as Record<string, unknown>;
  return validTimestamp(cursor.at) && EVENT_KINDS.includes(cursor.kind as string) &&
    typeof cursor.id === 'string' && UUID.test(cursor.id);
}

function activityFrom(value: unknown): OwnerCustomerActivityItem {
  if (!value || typeof value !== 'object') throw new TypeError('Invalid customer activity result');
  const row = value as Record<string, unknown>;
  const optional = (field: string) => row[field] === null || typeof row[field] === 'string';
  if (typeof row.event_id !== 'string' || !UUID.test(row.event_id) ||
    !EVENT_KINDS.includes(row.event_kind as string) || !validTimestamp(row.event_at) ||
    !PROVENANCES.includes(row.provenance as string) ||
    (row.record_type !== null && !RECORD_TYPES.includes(row.record_type as string)) ||
    !optional('title') || !optional('appointment_id') || !optional('model') ||
    !optional('service_date') || !optional('service_slot') ||
    (row.status !== null && !ACTIVITY_STATUSES.includes(row.status as string)) ||
    (row.source !== null && !SOURCES.includes(row.source as string))) {
    throw new TypeError('Invalid customer activity result');
  }
  return {
    event_id: row.event_id, event_kind: row.event_kind, event_at: row.event_at,
    provenance: row.provenance, record_type: row.record_type, title: row.title,
    appointment_id: row.appointment_id, model: row.model, service_date: row.service_date,
    service_slot: row.service_slot, status: row.status, source: row.source,
  } as OwnerCustomerActivityItem;
}

function searchBase(page: number): OwnerCustomerSearchResult {
  return { items: [], page, pageSize: PAGE_SIZE, totalCount: 0, hasNextPage: false, hasPrevPage: false };
}

function customerFrom(value: unknown): OwnerCustomerSummary {
  if (!value || typeof value !== 'object') throw new TypeError('Invalid customer result');
  const row = value as Record<string, unknown>;
  if (typeof row.id !== 'string' || typeof row.email !== 'string' ||
    typeof row.created_at !== 'string' || typeof row.is_active !== 'boolean' ||
    (row.full_name !== null && typeof row.full_name !== 'string') ||
    (row.phone !== null && typeof row.phone !== 'string')) {
    throw new TypeError('Invalid customer result');
  }
  return {
    id: row.id, full_name: row.full_name, email: row.email, phone: row.phone,
    is_active: row.is_active, created_at: row.created_at,
  } as OwnerCustomerSummary;
}

export async function searchOwnerCustomersAction(input: OwnerCustomerSearchInput): Promise<OwnerCustomerSearchResult> {
  let page = 1;
  try {
    const { admin } = await requireOwnerAdminClient();
    if (!input || typeof input !== 'object' || typeof input.query !== 'string') {
      return { ...searchBase(page), error: 'Enter a valid customer search.', code: 'validation' };
    }
    const query = input.query.trim();
    if (Number.isSafeInteger(input.page) && input.page > 0) page = input.page;
    const offset = (page - 1) * PAGE_SIZE;
    if (query.length > 80 || page !== input.page || !Number.isSafeInteger(offset + PAGE_SIZE - 1)) {
      return { ...searchBase(page), error: 'Enter a search of up to 80 characters and a valid page.', code: 'validation' };
    }

    const { data, error } = await admin.rpc('owner_search_customers', { p_query: query, p_page: page });
    if (error) throw error;
    if (!data || typeof data !== 'object' || !Array.isArray(data.items) ||
      !Number.isSafeInteger(data.totalCount) || data.totalCount < 0 || data.items.length > PAGE_SIZE) {
      throw new TypeError('Invalid customer search result');
    }
    const items = data.items.map(customerFrom);
    return {
      items, page, pageSize: PAGE_SIZE, totalCount: data.totalCount,
      hasNextPage: offset + PAGE_SIZE < data.totalCount,
      hasPrevPage: page > 1,
    };
  } catch (error) {
    return { ...searchBase(page), ...failureResult({ action: 'owner.customer.search', error }) };
  }
}

export async function getOwnerCustomerProfileAction(customerId: string): Promise<OwnerCustomerProfileResult> {
  try {
    const { admin } = await requireOwnerAdminClient();
    if (typeof customerId !== 'string' || !UUID.test(customerId)) {
      return { customer: null, error: 'Choose a valid customer.', code: 'validation' };
    }
    const { data, error } = await admin.from('user_profiles').select(FIELDS)
      .eq('id', customerId).eq('role', 'customer').maybeSingle();
    if (error) throw error;
    if (!data) return { customer: null, error: 'Customer not found.', code: 'not_found' };
    return { customer: customerFrom(data) };
  } catch (error) {
    return { customer: null, ...failureResult({ action: 'owner.customer.profile', error }) };
  }
}

export async function getOwnerCustomerActivityAction(input: OwnerCustomerActivityInput): Promise<OwnerCustomerActivityResult> {
  const empty = (): OwnerCustomerActivityResult => ({ items: [], nextCursor: null, pageSize: PAGE_SIZE });
  try {
    const { admin } = await requireOwnerAdminClient();
    if (!input || typeof input !== 'object' || typeof input.customerId !== 'string' || !UUID.test(input.customerId) ||
      (input.cursor != null && !validCursor(input.cursor))) {
      return { ...empty(), error: 'Choose a valid customer and activity page.', code: 'validation' };
    }
    const { data: customer, error: customerError } = await admin.from('user_profiles').select('id')
      .eq('id', input.customerId).eq('role', 'customer').maybeSingle();
    if (customerError) throw customerError;
    if (!customer) return { ...empty(), error: 'Customer not found.', code: 'not_found' };

    const cursor = input.cursor ?? null;
    const { data, error } = await admin.rpc('owner_customer_activity', {
      p_customer_id: input.customerId,
      p_before_at: cursor?.at ?? null,
      p_before_kind: cursor?.kind ?? null,
      p_before_id: cursor?.id ?? null,
    });
    if (error) throw error;
    if (!Array.isArray(data) || data.length > PAGE_SIZE + 1) throw new TypeError('Invalid customer activity result');
    const items = data.slice(0, PAGE_SIZE).map(activityFrom);
    const last = items.at(-1);
    return {
      items,
      nextCursor: data.length > PAGE_SIZE && last
        ? { at: last.event_at, kind: last.event_kind, id: last.event_id }
        : null,
      pageSize: PAGE_SIZE,
    };
  } catch (error) {
    return { ...empty(), ...failureResult({ action: 'owner.customer.activity', error }) };
  }
}
