import type { SupabaseClient } from '@supabase/supabase-js';

function confirmedCount(result: PromiseSettledResult<{ count: number | null; error: unknown }>) {
  if (result.status === 'rejected' || result.value?.error) return null;
  const value = result.value?.count;
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

export async function loadOwnerOverviewCounts(admin: SupabaseClient, today: string) {
  const count = { count: 'exact', head: true } as const;
  const [leads, appointments, articles] = await Promise.allSettled([
    admin.from('sales_leads').select('id', count).eq('status', 'new'),
    admin.from('service_appointments').select('id', count)
      .gte('service_date', today).not('status', 'in', '("completed","cancelled")'),
    admin.from('content_articles').select('id', count).eq('status', 'published'),
  ]);

  return {
    newLeads: confirmedCount(leads),
    upcomingAppointments: confirmedCount(appointments),
    publishedArticles: confirmedCount(articles),
  };
}

export function summarizeOwnerInventory(result: {
  data: readonly { status: string; quantity: number }[] | null;
  count: number | null;
  error: unknown;
}) {
  if (result.error || !result.data) return { units: null, complete: false };
  const units = result.data.reduce((sum, row) => row.status === 'available' ? sum + row.quantity : sum, 0);
  return { units, complete: result.count === result.data.length };
}

export type OwnerOverviewMetrics = Awaited<ReturnType<typeof loadOwnerOverviewCounts>> & {
  inventory: ReturnType<typeof summarizeOwnerInventory>;
};
