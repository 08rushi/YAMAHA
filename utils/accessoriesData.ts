export interface Accessory {
  id: string;
  name: string;
  category: 'Riding Gear' | 'Performance Parts' | 'Apparel' | 'Tech Gadgets';
  price: number;
  formattedPrice: string;
  image: string;
  rating: number;
  badge?: string;
}

export const ACCESSORIES: Accessory[] = [
  {
    id: 'helmet-monster-motogp',
    name: 'Yamaha Monster Energy MotoGP Full Face Helmet',
    category: 'Riding Gear',
    price: 9490,
    formattedPrice: '₹9,490',
    image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/R_Series/Thumbnail/r15m-carbon.webp',
    rating: 4.9,
    badge: 'Official MotoGP Edition'
  },
  {
    id: 'yamalube-full-synthetic',
    name: 'Yamalube RS4GP 10W-40 Full Synthetic Racing Oil',
    category: 'Performance Parts',
    price: 1450,
    formattedPrice: '₹1,450',
    image: 'https://www.yamaha-motor-india.com/theme/v4/images/header-footer/services.webp',
    rating: 5.0,
    badge: 'Factory Track Spec'
  },
  {
    id: 'jacket-r-series-armored',
    name: 'Yamaha Call of the Blue Riding Jacket',
    category: 'Apparel',
    price: 7950,
    formattedPrice: '₹7,950',
    image: 'https://www.yamaha-motor-india.com/theme/v4/images/header-footer/buyersguide.webp',
    rating: 4.8,
    badge: 'CE Level 2 Protection'
  },
  {
    id: 'tpms-bluetooth-yconnect',
    name: 'Yamaha Smart Y-Connect Bluetooth Module',
    category: 'Tech Gadgets',
    price: 3490,
    formattedPrice: '₹3,490',
    image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/FZ_Series/Thumbnail/Fzs-fi-v4-dlx-vermillion.webp',
    rating: 4.7,
    badge: 'Y-Connect Telematics'
  },
  {
    id: 'lever-guard-racing',
    name: 'GYTR Anodized Brake & Clutch Lever Protector Kit',
    category: 'Performance Parts',
    price: 2600,
    formattedPrice: '₹2,600',
    image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/R_Series/Thumbnail/r15v4-blue.webp',
    rating: 4.9,
    badge: 'Precision CNC'
  },
  {
    id: 'tank-pad-carbon-r15',
    name: 'Yamaha Genuine Carbon Pattern Tank Pad',
    category: 'Riding Gear',
    price: 850,
    formattedPrice: '₹850',
    image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/X_Series/Thumbnail/xsr.webp',
    rating: 4.8,
    badge: 'Scratch Resistant'
  }
];
