import type { Metadata } from 'next';
import './globals.css';
import { AppProvider } from '@/context/AppContext';
import { AuthModal } from '@/components/ui/AuthModal';
import { WhatsAppSticky } from '@/components/ui/WhatsAppSticky';

export const metadata: Metadata = {
  title: 'Yamaha Motorcycles | Franchise Showroom & Customer Management Portal',
  description: 'Experience India’s most advanced motorcycles, aftersales servicing status tracker, spare parts catalog, and owner analytics dashboard.',
  keywords: ['Yamaha', 'YZF-R1M', 'R15M', 'MT-15', 'Aerox 155', 'Motorcycles', 'Yamaha Dealer', 'Yamaha Showroom'],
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
          <AuthModal />
          <WhatsAppSticky />
        </AppProvider>
      </body>
    </html>
  );
}
