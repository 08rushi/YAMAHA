import type { Metadata } from 'next';
import HomeView from './HomeView';

export const metadata: Metadata = {
  title: 'Unique Yamaha (Automobiles) | Yamaha Showroom in Pune',
  description: 'Explore Yamaha motorcycles and scooters, compare models, plan EMI and book a test ride or service at Unique Yamaha (Automobiles), Katraj Kondhwa Road, Pune.',
};

export default function Page() {
  return <HomeView />;
}
