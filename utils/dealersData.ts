export interface Dealer {
  id: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  email: string;
  rating: number;
  isFlagship: boolean;
  hours: string;
}

export const DEALERS: Dealer[] = [
  {
    id: 'd-1',
    name: 'Yamaha Blue Square Flagship - Bandra',
    city: 'Mumbai',
    address: 'Linking Road, Bandra West, Mumbai, Maharashtra 400050',
    phone: '+91 98200 12345',
    email: 'bandra@yamahabluesquare.com',
    rating: 4.9,
    isFlagship: true,
    hours: '10:00 AM - 8:30 PM (Mon-Sun)'
  },
  {
    id: 'd-2',
    name: 'Yamaha Apex Motorrad - Connaught Place',
    city: 'Delhi',
    address: 'Outer Circle, Connaught Place, New Delhi 110001',
    phone: '+91 98110 56789',
    email: 'cp.delhi@yamahaapex.in',
    rating: 4.8,
    isFlagship: true,
    hours: '09:30 AM - 8:00 PM (Mon-Sat)'
  },
  {
    id: 'd-3',
    name: 'Yamaha Blue Square Premium - Indiranagar',
    city: 'Bengaluru',
    address: '100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038',
    phone: '+91 99000 87654',
    email: 'indiranagar@yamahablue.in',
    rating: 4.9,
    isFlagship: true,
    hours: '09:00 AM - 9:00 PM (Mon-Sun)'
  },
  {
    id: 'd-4',
    name: 'Yamaha Velocity Motors - Senapati Bapat Road',
    city: 'Pune',
    address: 'ICC Tech Park Rd, Shivaji Nagar, Pune, Maharashtra 411016',
    phone: '+91 98220 44332',
    email: 'pune.velocity@yamahamotors.in',
    rating: 4.7,
    isFlagship: false,
    hours: '10:00 AM - 8:00 PM (Mon-Sat)'
  },
  {
    id: 'd-5',
    name: 'Yamaha Blue Square - Anna Salai',
    city: 'Chennai',
    address: 'Mount Road, Anna Salai, Chennai, Tamil Nadu 600002',
    phone: '+91 98400 99887',
    email: 'annasalai@yamahacheknnai.com',
    rating: 4.8,
    isFlagship: true,
    hours: '09:30 AM - 8:30 PM (Mon-Sun)'
  },
  {
    id: 'd-6',
    name: 'Yamaha Quantum Power - Jubilee Hills',
    city: 'Hyderabad',
    address: 'Road No. 36, Jubilee Hills, Hyderabad, Telangana 500033',
    phone: '+91 98490 11223',
    email: 'jubilee@yamahaquantum.in',
    rating: 4.9,
    isFlagship: true,
    hours: '10:00 AM - 8:30 PM (Mon-Sun)'
  }
];
