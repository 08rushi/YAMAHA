import type { SupabaseClient } from '@supabase/supabase-js';

export async function loadOwnerOverviewCounts(admin: SupabaseClient, today: string) {
  const count = { count: 'exact', head: true } as const;
  const [leads, appointments, articles] = await Promise.all([
    admin.from('sales_leads').select('id', count).eq('status', 'new'),
    admin.from('service_appointments').select('id', count)
      .gte('service_date', today).not('status', 'in', '("completed","cancelled")'),
    admin.from('content_articles').select('id', count).eq('status', 'published'),
  ]);

  return {
    newLeads: leads.error ? null : leads.count,
    upcomingAppointments: appointments.error ? null : appointments.count,
    publishedArticles: articles.error ? null : articles.count,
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
