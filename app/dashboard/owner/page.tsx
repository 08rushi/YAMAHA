import { requireRole } from '@/lib/auth/authorization';
import { ownerAdminConfigured, requireOwnerAdminClient } from '@/lib/owner/admin';
import OwnerDashboardView from './OwnerDashboardView';
import type { RoleDefinition } from './RoleManager';
import { PERMISSION_CATALOGUE } from '@/lib/auth/permissions';
import { todayInIST } from '../istDate';
import { loadOwnerOverviewCounts, summarizeOwnerInventory } from './overviewMetrics';
export const dynamic = 'force-dynamic';
export const revalidate = 0;
export default async function OwnerDashboardPage() {
 const profile = await requireRole(['owner']);
 const configured = ownerAdminConfigured();
 if (!configured) return <OwnerDashboardView profile={profile} configured={false} leads={[]} inventory={[]} appointments={[]} articles={[]} staff={[]} settings={null} roles={[]} permissionCatalogue={PERMISSION_CATALOGUE}/>;
 try {
  const { admin } = await requireOwnerAdminClient();
  const [leads,inventory,appointments,articles,staff,settings,roles,overview] = await Promise.all([
   admin.from('sales_leads').select('id,customer_name,email,phone,interest,source,status,created_at,updated_at').order('created_at',{ascending:false}).limit(1000),
   admin.from('vehicle_inventory').select('id,model,variant,color,stock_code,quantity,indicative_price,status,updated_at',{count:'exact'}).order('model').limit(1000),
   admin.from('service_appointments').select('id,customer_name,phone,model,service_date,service_slot,status,notes,updated_at').order('service_date',{ascending:true}).limit(1000),
   admin.from('content_articles').select('id,title,slug,excerpt,content,category,status,author_name,created_at,updated_at').order('created_at',{ascending:false}).limit(1000),
   admin.from('user_profiles').select('id,email,full_name,role,is_active,created_at,updated_at').neq('role','customer').order('created_at',{ascending:false}).limit(1000),
   admin.from('showroom_settings').select('display_name,contact_email,contact_phone,address,opening_hours').eq('id',1).maybeSingle(),
   admin.from('app_roles').select('role_key,label,permissions,is_system,updated_at').order('is_system',{ascending:false}).order('label'),
   loadOwnerOverviewCounts(admin, todayInIST()),
  ]);
  const failures=[leads,inventory,appointments,articles,staff,settings,roles].filter(x=>x.error);
  return <OwnerDashboardView profile={profile} configured={true} leads={leads.data??[]} inventory={inventory.data??[]} appointments={appointments.data??[]} articles={articles.data??[]} staff={staff.data??[]} settings={settings.data??null} roles={(roles.data??[]) as RoleDefinition[]} permissionCatalogue={PERMISSION_CATALOGUE} overview={{...overview, inventory:summarizeOwnerInventory(inventory)}} loadError={failures.length?'Some management tables are unavailable. Check the migration and server configuration.':undefined}/>;
 } catch {
  return <OwnerDashboardView profile={profile} configured={true} leads={[]} inventory={[]} appointments={[]} articles={[]} staff={[]} settings={null} roles={[]} permissionCatalogue={PERMISSION_CATALOGUE} loadError="Management data could not be loaded. Confirm server configuration and database schema." />;
 }
}
