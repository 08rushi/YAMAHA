import type { Metadata } from 'next';
import './globals.css';
import { AppProvider } from '@/context/AppContext';
import { WhatsAppSticky } from '@/components/ui/WhatsAppSticky';

export const metadata: Metadata = {
  title: 'Yamaha Showroom & Service | Motorcycles & Scooters',
  description: 'Showroom portal for Yamaha motorcycles, scooters, maintenance servicing, and genuine accessories. Showroom affiliation details pending verification.',
  keywords: ['Yamaha', 'R15 V4', 'R15M', 'MT-15', 'Aerox 155', 'RayZR', 'Yamaha Dealer', 'Yamaha Showroom', 'Yamaha Service'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <AppProvider>
          {children}
          <WhatsAppSticky />
        </AppProvider>
      </body>
    </html>
  );
}
