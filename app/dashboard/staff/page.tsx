import { requireRole } from '@/lib/auth/authorization';
import DemoDashboard from '../DemoDashboard';

export const dynamic = 'force-dynamic';
export default async function StaffDashboardPage() {
  const profile = await requireRole(['sales_consultant', 'service_advisor']);
  return <DemoDashboard profile={profile} />;
}
