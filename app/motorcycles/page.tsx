import type { Metadata } from 'next';
import MotorcyclesView from './MotorcyclesView';

export const metadata: Metadata = {
  title: 'Yamaha Motorcycles | Unique Yamaha (Automobiles), Pune',
  description: 'Browse Yamaha R-Series, MT-Series and FZ motorcycles. Compare specifications and book a test ride at Unique Yamaha (Automobiles), Pune.',
};

export default function Page() {
  return <MotorcyclesView />;
}
