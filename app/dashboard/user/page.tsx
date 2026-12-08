import { requireRole } from '@/lib/auth/authorization';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import UserDashboardView from './UserDashboardView';
import { queryCustomerAppointments } from './appointmentSelection';
import { loadMessage } from '../featureAvailability';
import { todayInIST } from '../istDate';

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
    const todayIST = todayInIST();
    const [recordsRes, appointmentResult] = await Promise.all([
      supabase
        .from('customer_records')
        .select('id,record_type,title,summary,occurred_at,created_at')
        .eq('customer_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(100),
      queryCustomerAppointments(supabase, profile.id, todayIST),
    ]);

    const records = (recordsRes.data ?? []) as CustomerRecord[];
    // Defense-in-depth: query filter + database RLS enforce customer isolation.
    // If appointment queries fail, preserve historical customer records rather than failing whole page.
    const { appointments, overviewAppointment, errors: appointmentErrors } = appointmentResult;

    const loadError = recordsRes.error
      ? 'Account records could not be retrieved from the server. Please try again.'
      : undefined;

    // If this environment does not have the appointment-to-customer link yet, the live panel is simply not
    // offered (the customer's request history below still works). Any other failure is still reported.
    const appointmentsLoadError = loadMessage(
      appointmentErrors,
      '',
      'Live workshop appointments could not be retrieved at this time. Please try again later.',
    ) || undefined;

    return (
      <UserDashboardView
        profile={profile}
        records={records}
        appointments={appointments}
        overviewAppointment={overviewAppointment}
        loadError={loadError}
        appointmentsLoadError={appointmentsLoadError}
      />
    );
  } catch {
    return (
      <UserDashboardView
        profile={profile}
        records={[]}
        appointments={[]}
        loadError="Data service unavailable. Please check back later."
        appointmentsLoadError="Data service unavailable. Please check back later."
      />
    );
  }
}
