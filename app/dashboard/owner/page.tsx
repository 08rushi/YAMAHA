import { requireRole } from '@/lib/auth/authorization';
import { ownerAdminConfigured, requireOwnerAdminClient } from '@/lib/owner/admin';
import OwnerDashboardView, { type OwnerSection } from './OwnerDashboardView';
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
  const [leads, inventory, appointments, articles, staff, settings, roles, overview] = await Promise.allSettled([
   admin.from('sales_leads').select('id,customer_name,email,phone,interest,source,status,created_at,updated_at').order('created_at',{ascending:false}).limit(1000),
   admin.from('vehicle_inventory').select('id,model,variant,color,stock_code,quantity,indicative_price,status,updated_at',{count:'exact'}).order('model').limit(1000),
   admin.from('service_appointments').select('id,customer_name,phone,model,service_date,service_slot,status,notes,updated_at').order('service_date',{ascending:true}).limit(1000),
   admin.from('content_articles').select('id,title,slug,excerpt,content,category,status,author_name,created_at,updated_at').order('created_at',{ascending:false}).limit(1000),
   admin.from('user_profiles').select('id,email,full_name,role,is_active,created_at,updated_at').neq('role','customer').order('created_at',{ascending:false}).limit(1000),
   admin.from('showroom_settings').select('display_name,contact_email,contact_phone,address,opening_hours').eq('id',1).maybeSingle(),
   admin.from('app_roles').select('role_key,label,permissions,is_system,updated_at').order('is_system',{ascending:false}).order('label'),
   loadOwnerOverviewCounts(admin, todayInIST()),
  ]);
  const unavailable: OwnerSection[] = [];
  function rows<T extends { data: unknown; error: unknown }>(section: OwnerSection, result: PromiseSettledResult<T>) {
   if (result.status === 'fulfilled' && !result.value?.error && Array.isArray(result.value?.data)) {
    return result.value.data;
   }
   unavailable.push(section);
   return [];
  }
  // A successful maybeSingle can return null before the showroom is configured.
  const settingsReady = settings.status === 'fulfilled' && !settings.value?.error && settings.value?.data !== undefined;
  if (!settingsReady) unavailable.push('settings');
  const lists = {
   leads: rows('leads', leads),
   inventory: rows('inventory', inventory),
   appointments: rows('service', appointments),
   articles: rows('content', articles),
   staff: rows('staff', staff),
   roles: rows('roles', roles) as RoleDefinition[],
  };
  const counts = overview.status === 'fulfilled' ? overview.value : {
   newLeads: null, upcomingAppointments: null, publishedArticles: null,
  };
  const stock = inventory.status === 'fulfilled' && !unavailable.includes('inventory')
   ? summarizeOwnerInventory(inventory.value) : { units: null, complete: false };
  return <OwnerDashboardView profile={profile} configured {...lists}
   settings={settingsReady ? settings.value.data : null} unavailable={unavailable}
   permissionCatalogue={PERMISSION_CATALOGUE} overview={{...counts, inventory: stock}} />;
 } catch {
  return <OwnerDashboardView profile={profile} configured={true} leads={[]} inventory={[]} appointments={[]} articles={[]} staff={[]} settings={null} roles={[]} permissionCatalogue={PERMISSION_CATALOGUE} loadError="Management data could not be loaded. Confirm server configuration and database schema." />;
 }
}
