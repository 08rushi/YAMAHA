import { redirect } from 'next/navigation';

// Preserved for authorized implementation:
// import UserDashboardView from './UserDashboardView';

export default function UserDashboardPage() {
  redirect('/login');
}
