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
