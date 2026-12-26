import { requireRole } from '@/lib/auth/authorization';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import UserDashboardView from './UserDashboardView';
import { queryCustomerAppointments } from './appointmentSelection';
import { loadMessage } from '../featureAvailability';
import { todayInIST } from '../istDate';
import { customerGarage } from '@/app/dashboard/garageReads';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

interface CustomerRecord {
  id: string;
  service_appointment_id: string | null;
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
    // Read failures must stay local to the panel that requested the data.
    async function readRecords(): Promise<CustomerRecord[] | null> {
      const { data, error } = await supabase
        .from('customer_records')
        .select('id,record_type,title,summary,occurred_at,created_at,service_appointment_id')
        .eq('customer_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(100);
      return !error && Array.isArray(data) ? data as CustomerRecord[] : null;
    }

    const [recordRows, appointmentResult, billing, notices] = await Promise.all([
      readRecords().catch(() => null),
      queryCustomerAppointments(supabase, profile.id, todayIST).catch(() => ({
        appointments: [], overviewAppointment: undefined, errors: [new Error('Appointments unavailable')],
      })),
      Promise.resolve().then(() => supabase.rpc('customer_released_invoices')).catch(() => null),
      Promise.resolve().then(() => supabase.rpc('customer_service_notices')).catch(() => null),
    ]);

    const records: CustomerRecord[] = recordRows ?? [];
    const garage = await customerGarage(profile.id, records.flatMap(record =>
      record.record_type === 'service_history' && record.service_appointment_id ? [record.service_appointment_id] : []
    ));
    // Defense-in-depth: query filter + database RLS enforce customer isolation.
    // If appointment queries fail, preserve historical customer records rather than failing whole page.
    const { appointments, overviewAppointment, errors: appointmentErrors } = appointmentResult;

    const loadError = recordRows === null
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
        serviceNotices={notices && !notices.error && typeof notices.data?.enabled === 'boolean' &&
          Array.isArray(notices.data.events) && Array.isArray(notices.data.reminders) ? notices.data : null}
        releasedInvoices={billing && !billing.error && Array.isArray(billing.data) ? billing.data : null}
        vehicles={garage.vehicles}
        garageError={garage.garageError}
        records={records.map(({ service_appointment_id, ...record }) => ({
          ...record, vehicle_id: service_appointment_id ? garage.links.get(service_appointment_id) ?? null : null,
        }))}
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
        garageError="Garage unavailable. Please refresh and try again."
        appointments={[]}
        loadError="Data service unavailable. Please check back later."
        appointmentsLoadError="Data service unavailable. Please check back later."
      />
    );
  }
}
