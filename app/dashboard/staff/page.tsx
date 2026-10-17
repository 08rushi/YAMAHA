import { requireRole } from '@/lib/auth/authorization';
import { requireStaffAdminClient, staffAdminConfigured } from '@/lib/staff/admin';
import SalesConsultantView from './SalesConsultantView';
import ServiceAdvisorView from './ServiceAdvisorView';
import RoleWorkspace from './RoleWorkspace';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function StaffDashboardPage() {
  const profile = await requireRole(['sales_consultant', 'service_advisor', 'store_inventory_manager', 'mechanic', 'finance_manager', 'accounting_manager']);
  if (!['sales_consultant', 'service_advisor'].includes(profile.role)) return <RoleWorkspace />;
  const configured = staffAdminConfigured();

  if (profile.role === 'sales_consultant') {
    if (!configured) {
      return (
        <SalesConsultantView
          profile={profile}
          configured={false}
          leads={[]}
          inventory={[]}
        />
      );
    }

    try {
      const { admin } = await requireStaffAdminClient(['sales_consultant']);
      const [leadsRes, inventoryRes] = await Promise.all([
        // Consultant can view leads assigned to them or currently unassigned
        admin
          .from('sales_leads')
          .select('id,customer_name,email,phone,interest,source,status,notes,assigned_to,created_at')
          .or(`assigned_to.eq.${profile.id},assigned_to.is.null`)
          .order('created_at', { ascending: false })
          .limit(500),
        // Consultant can reference available stock
        admin
          .from('vehicle_inventory')
          .select('id,model,variant,color,stock_code,quantity,indicative_price,status')
          .order('model')
          .limit(500),
      ]);

      const loadError =
        leadsRes.error || inventoryRes.error
          ? 'Some sales records could not be loaded from the database.'
          : undefined;

      return (
        <SalesConsultantView
          profile={profile}
          configured={true}
          leads={leadsRes.data ?? []}
          inventory={inventoryRes.data ?? []}
          loadError={loadError}
        />
      );
    } catch {
      return (
        <SalesConsultantView
          profile={profile}
          configured={true}
          leads={[]}
          inventory={[]}
          loadError="Unable to connect to the CRM data service. Verify server environment configuration."
        />
      );
    }
  }

  // Otherwise: Service Advisor
  if (!configured) {
    return (
      <ServiceAdvisorView
        profile={profile}
        configured={false}
        appointments={[]}
      />
    );
  }

  try {
    const { admin } = await requireStaffAdminClient(['service_advisor']);
    const appointmentsRes = await admin
      .from('service_appointments')
      .select('id,customer_name,phone,model,service_date,service_slot,status,notes,created_at')
      .order('service_date', { ascending: true })
      .limit(500);

    const loadError = appointmentsRes.error
      ? 'Service appointments could not be loaded from the database.'
      : undefined;

    return (
      <ServiceAdvisorView
        profile={profile}
        configured={true}
        appointments={appointmentsRes.data ?? []}
        loadError={loadError}
      />
    );
  } catch {
    return (
      <ServiceAdvisorView
        profile={profile}
        configured={true}
        appointments={[]}
        loadError="Unable to connect to the workshop data service. Verify server environment configuration."
      />
    );
  }
}
