import { requireRole } from '@/lib/auth/authorization';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import UserDashboardView from './UserDashboardView';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

interface CustomerRecord {
  id: string;
  record_type: string;
  title: string;
  summary: string | null;
  occurred_at: string | null;
  created_at: string;
}

export default async function CustomerDashboardPage() {
  const profile = await requireRole(['customer']);

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('customer_records')
      .select('id,record_type,title,summary,occurred_at,created_at')
      .eq('customer_id', profile.id)
      .order('created_at', { ascending: false })
      .limit(100);

    const records = (data ?? []) as CustomerRecord[];
    const loadError = error
      ? 'Account records could not be retrieved from the server. Please try again.'
      : undefined;

    return (
      <UserDashboardView
        profile={profile}
        records={records}
        loadError={loadError}
      />
    );
  } catch {
    return (
      <UserDashboardView
        profile={profile}
        records={[]}
        loadError="Data service unavailable. Please check back later."
      />
    );
  }
}
