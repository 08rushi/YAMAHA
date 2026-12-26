import { requireStaffDashboardProfile } from '@/lib/auth/authorization';
import { requireStaffAdminClient, staffAdminConfigured } from '@/lib/staff/admin';
import SalesConsultantView from './SalesConsultantView';
import ServiceAdvisorView from './ServiceAdvisorView';
import {
  AccountingManagerDashboard,
  FinanceManagerDashboard,
  InventoryManagerDashboard,
  MechanicDashboard,
} from './StaffOperationalViews';
import RoleWorkspace from './RoleWorkspace';
import { hasInvoiceAmounts } from '@/app/dashboard/staff/invoiceAmounts';
import { loadMessage } from '../featureAvailability';
import { PERMISSION_CATALOGUE } from '@/lib/auth/permissions';
import { advisorGarage } from '@/app/dashboard/garageReads';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function StaffDashboardPage() {
  const profile = await requireStaffDashboardProfile();
  const configured = staffAdminConfigured();

  if (['store_inventory_manager', 'mechanic', 'finance_manager', 'accounting_manager'].includes(profile.role)) {
    if (!configured) {
      const message = 'Staff data services are not configured. Ask the owner to configure the server environment.';
      if (profile.role === 'store_inventory_manager') return <InventoryManagerDashboard profile={profile} vehicles={null} parts={null} loadError={message} />;
      if (profile.role === 'mechanic') return <MechanicDashboard profile={profile} jobs={null} parts={null} loadError={message} />;
      if (profile.role === 'finance_manager') return <FinanceManagerDashboard profile={profile} applications={[]} loadError={message} />;
      return <AccountingManagerDashboard profile={profile} invoices={[]} loadError={message} />;
    }

    try {
      const { admin } = await requireStaffAdminClient([profile.role as 'store_inventory_manager' | 'mechanic' | 'finance_manager' | 'accounting_manager']);
      if (profile.role === 'store_inventory_manager') {
        const [vehicleRead, partRead] = await Promise.allSettled([
          admin.from('vehicle_inventory').select('id,model,variant,color,stock_code,quantity,indicative_price,status,updated_at').order('model').limit(500),
          admin.from('spare_parts').select('id,part_code,name,category,unit_price,stock_quantity,reserved_quantity,reorder_level,updated_at').eq('is_active', true).order('name').limit(500),
        ]);
        const vehicles = vehicleRead.status === 'fulfilled' && !vehicleRead.value.error
          && Array.isArray(vehicleRead.value.data) ? vehicleRead.value.data : null;
        const parts = partRead.status === 'fulfilled' && !partRead.value.error
          && Array.isArray(partRead.value.data) ? partRead.value.data : null;
        const messages = [];
        if (vehicles === null) {
          const error = vehicleRead.status === 'rejected' ? vehicleRead.reason : vehicleRead.value.error;
          const fallback = 'Vehicle stock could not be loaded. Refresh to try again.';
          messages.push(loadMessage([error], 'Vehicle stock is not enabled yet.', fallback) ?? fallback);
        }
        if (parts === null) {
          const error = partRead.status === 'rejected' ? partRead.reason : partRead.value.error;
          const fallback = 'Spare parts could not be loaded. Refresh to try again.';
          messages.push(loadMessage([error], 'Spare-parts stock is not enabled yet.', fallback) ?? fallback);
        }
        return <InventoryManagerDashboard profile={profile} vehicles={vehicles} parts={parts}
          loadError={messages.join(' ') || undefined} />;
      }
      if (profile.role === 'mechanic') {
        const [jobRead, partRead] = await Promise.allSettled([
          admin.from('workshop_job_cards').select('id,customer_name,phone,vehicle_model,registration_number,complaint,diagnosis,status,priority,scheduled_for,mechanic_notes,assigned_mechanic,updated_at,job_reservations(part_id,units),job_labour(id,description,units,rate),job_card_parts(id,spare_part_id,quantity,unit_price)').or(`assigned_mechanic.eq.${profile.id},assigned_mechanic.is.null`).order('scheduled_for', { ascending: true }).limit(200),
          admin.from('spare_parts').select('id,part_code,name,category,unit_price,stock_quantity,reserved_quantity,reorder_level,updated_at').eq('is_active', true).gt('stock_quantity', 0).order('name').limit(300),
        ]);
        const jobs = jobRead.status === 'fulfilled' && !jobRead.value.error
          && Array.isArray(jobRead.value.data) ? jobRead.value.data : null;
        const parts = partRead.status === 'fulfilled' && !partRead.value.error
          && Array.isArray(partRead.value.data) ? partRead.value.data : null;
        let loadError: string | undefined;
        if (jobs === null) {
          const error = jobRead.status === 'rejected' ? jobRead.reason : jobRead.value.error;
          const fallback = 'Job cards could not be loaded. Refresh to try again.';
          loadError = loadMessage([error], 'The workshop job-card workspace is not enabled yet.', fallback) ?? fallback;
        } else if (parts === null) {
          const error = partRead.status === 'rejected' ? partRead.reason : partRead.value.error;
          const fallback = 'Spare parts could not be loaded. You can still update job progress.';
          loadError = loadMessage([error], 'Spare-parts stock is not enabled yet.', fallback) ?? fallback;
        }
        return <MechanicDashboard profile={profile} jobs={jobs} parts={parts} loadError={loadError} />;
      }
      if (profile.role === 'finance_manager') {
        const { data, error } = await admin.from('finance_applications')
          .select('id,customer_name,phone,vehicle_model,lender_name,requested_amount,down_payment,tenure_months,status,notes,created_at,updated_at')
          .order('created_at', { ascending: false }).limit(500);
        if (error || !Array.isArray(data)) {
          const fallback = 'Finance applications could not be loaded. Refresh to try again.';
          const message = loadMessage([error], 'The finance applications workspace is not enabled yet.', fallback);
          return <FinanceManagerDashboard profile={profile} applications={[]} loadError={message ?? fallback} />;
        }
        return <FinanceManagerDashboard profile={profile} applications={data} />;
      }
      const { data, error } = await admin.from('invoices')
        .select('id,review_version,verified_account,verified_visit,released_at,invoice_number,customer_name,phone,invoice_type,status,issue_date,due_date,subtotal,tax_amount,total_amount,credited,payments(id,amount,payment_date,method,status)')
        .order('issue_date', { ascending: false }).limit(500);
      if (error || !Array.isArray(data) || !data.every(hasInvoiceAmounts)) {
        const fallback = 'Invoice and payment details could not be confirmed. Refresh to try again.';
        const message = loadMessage([error], 'The invoicing workspace is not enabled yet.', fallback);
        return <AccountingManagerDashboard profile={profile} invoices={[]} loadError={message ?? fallback} />;
      }
      return <AccountingManagerDashboard profile={profile} invoices={data} />;
    } catch {
      const message = 'Unable to load this dashboard. Please try again, or contact the showroom owner if it continues.';
      if (profile.role === 'store_inventory_manager') return <InventoryManagerDashboard profile={profile} vehicles={null} parts={null} loadError={message} />;
      if (profile.role === 'mechanic') return <MechanicDashboard profile={profile} jobs={null} parts={null} loadError={message} />;
      if (profile.role === 'finance_manager') return <FinanceManagerDashboard profile={profile} applications={[]} loadError={message} />;
      return <AccountingManagerDashboard profile={profile} invoices={[]} loadError={message} />;
    }
  }

  if (profile.role === 'sales_consultant') {
    if (!configured) return <SalesConsultantView profile={profile} configured={false} leads={[]} inventory={[]} />;
    try {
      const { admin } = await requireStaffAdminClient(['sales_consultant']);
      const [leads, inventory] = await Promise.allSettled([
        admin.from('sales_leads').select('id,customer_name,email,phone,interest,source,status,notes,assigned_to,created_at').or(`assigned_to.eq.${profile.id},assigned_to.is.null`).order('created_at', { ascending: false }).limit(500),
        admin.from('vehicle_inventory').select('id,model,variant,color,stock_code,quantity,indicative_price,status,updated_at').order('model').limit(500),
      ]);
      // Only a successful read can confirm an empty list.
      return (
        <SalesConsultantView
          profile={profile}
          configured
          leads={leads.status === 'fulfilled' && !leads.value.error ? leads.value.data ?? null : null}
          inventory={inventory.status === 'fulfilled' && !inventory.value.error ? inventory.value.data ?? null : null}
        />
      );
    } catch {
      return <SalesConsultantView profile={profile} configured leads={null} inventory={null} />;
    }
  }

  if (profile.role === 'service_advisor') {
    if (!configured) return <ServiceAdvisorView profile={profile} configured={false} appointments={[]} />;
    try {
      const { admin } = await requireStaffAdminClient(['service_advisor']);
      // Keep a failed schedule read independent of the cookie-authorized review queue.
      async function readAppointments() {
        try {
          const { data, error } = await admin.from('service_appointments')
            .select('id,customer_name,phone,model,service_date,service_slot,status,notes,created_at,updated_at')
            .order('service_date', { ascending: true }).limit(500);
          return !error && Array.isArray(data) ? data : null;
        } catch {
          return null;
        }
      }

      const [appointments, garage] = await Promise.all([readAppointments(), advisorGarage()]);
      return (
        <ServiceAdvisorView
          profile={profile}
          configured
          {...garage}
          appointments={appointments ?? []}
          loadError={appointments === null ? 'Service appointments could not be loaded. Please try again.' : undefined}
        />
      );
    } catch {
      return <ServiceAdvisorView profile={profile} configured={true} appointments={[]} loadError="Unable to connect to the workshop data service. Verify server environment configuration." />;
    }
  }

  return <RoleWorkspace
    displayName={profile.full_name ?? ''}
    email={profile.email}
    roleLabel={profile.roleLabel || profile.role.replaceAll('_', ' ')}
    permissions={profile.permissions}
    permissionCatalogue={PERMISSION_CATALOGUE}
  />;
}
