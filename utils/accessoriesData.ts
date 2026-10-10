export interface Accessory {
  id: string;
  name: string;
  category: 'Riding Gear' | 'Performance Parts' | 'Apparel' | 'Tech Gadgets';
  price: number;
  formattedPrice: string;
  image: string;
  badge?: string;
}

export const ACCESSORIES: Accessory[] = [
  {
    id: 'helmet-full-face',
    name: 'Full Face Aerodynamic Motorcycle Helmet',
    category: 'Riding Gear',
    price: 9490,
    formattedPrice: '₹9,490',
    image: 'https://images.unsplash.com/photo-1583912736562-6086dedde74b?auto=format&fit=crop&w=600&q=80',
    badge: 'Illustrative Sample'
  },
  {
    id: 'yamalube-full-synthetic',
    name: '4T 10W-40 Synthetic Motorcycle Engine Oil',
    category: 'Performance Parts',
    price: 1450,
    formattedPrice: '₹1,450',
    image: 'https://images.unsplash.com/photo-1746014995174-4cad395e151f?auto=format&fit=crop&w=600&q=80',
    badge: 'Illustrative Sample'
  },
  {
    id: 'jacket-r-series-armored',
    name: 'All-Weather Armored Textile Riding Jacket',
    category: 'Apparel',
    price: 7950,
    formattedPrice: '₹7,950',
    image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=600&q=80',
    badge: 'Illustrative Sample'
  },
  {
    id: 'tpms-bluetooth-yconnect',
    name: 'Smart Bluetooth Telemetry Module',
    category: 'Tech Gadgets',
    price: 3490,
    formattedPrice: '₹3,490',
    image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=600&q=80',
    badge: 'Illustrative Sample'
  },
  {
    id: 'lever-guard-racing',
    name: 'CNC Anodized Brake & Clutch Lever Protector Kit',
    category: 'Performance Parts',
    price: 2600,
    formattedPrice: '₹2,600',
    image: 'https://images.unsplash.com/photo-1769537754906-768648ce2d1e?auto=format&fit=crop&w=600&q=80',
    badge: 'Illustrative Sample'
  },
  {
    id: 'tank-pad-carbon-r15',
    name: 'Textured Carbon Pattern Tank Pad & Knee Grip',
    category: 'Riding Gear',
    price: 850,
    formattedPrice: '₹850',
    image: 'https://images.unsplash.com/photo-1776963638301-513cbd37eadd?auto=format&fit=crop&w=600&q=80',
    badge: 'Illustrative Sample'
  }
];
