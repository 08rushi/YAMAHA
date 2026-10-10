import { redirect } from 'next/navigation';

// Preserved for authorized implementation:
// import OwnerDashboardView from './OwnerDashboardView';

export default function OwnerDashboardPage() {
  redirect('/login');
}
