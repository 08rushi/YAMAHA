export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: 'owner' | 'user';
  phone?: string;
  avatar?: string;
  showroomBranch?: string;
  joinedDate?: string;
  registeredBike?: string;
}

export interface Inquiry {
  id: string;
  customerName: string;
  customerPhone: string;
  type: 'Bike Buying' | 'Test Drive' | 'Spare Parts';
  itemRequested: string;
  date: string;
  month: string;
  year: number;
  status: 'New' | 'In Progress' | 'Contacted' | 'Completed';
  notes?: string;
}

export interface FinancialMetric {
  period: string; // e.g. "Aug 2026", "2026"
  revenue: number;
  expenses: number;
  netProfit: number;
  bikeSalesRevenue: number;
  serviceRevenue: number;
  sparePartsRevenue: number;
}

export interface CustomerStats {
  totalCustomers: number;
  newCustomersThisMonth: number;
  regularCustomersCount: number;
  sometimeCustomersCount: number;
  happyCustomersCount: number;
  dissatisfiedCustomersCount: number;
  satisfactionRate: number; // e.g. 96%
}

export interface ServiceJobCard {
  id: string;
  ticketNo: string;
  customerName: string;
  bikeModel: string;
  licensePlate: string;
  currentStage: 'Received' | 'Inspection' | 'Work In Progress' | 'Washing & Detailing' | 'Ready for Pickup' | 'Delivered';
  stageProgress: number; // 0 to 100
  mechanicAssigned: string;
  receivedDate: string;
  estimatedCompletion: string;
  nextServiceDueDate: string;
  nextServiceKilometers: string;
  costBreakdown: {
    serviceCharge: number;
    partsCost: number;
    tax: number;
    totalAmount: number;
  };
  invoiceId: string;
}

export interface SparePart {
  id: string;
  partNumber: string;
  name: string;
  category: 'Engine' | 'Braking' | 'Transmission' | 'Electrical' | 'Body & Accessories';
  compatibleModels: string[];
  price: number;
  formattedPrice: string;
  stockStatus: 'In Stock' | 'Low Stock' | 'Pre-Order Only';
  stockQuantity: number;
  description: string;
  image: string;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  authorName: string;
  authorType: 'Yamaha Official' | 'Dealer Owner' | 'Community Rider';
  publishDate: string;
  category: 'Official Release' | 'Maintenance Guide' | 'Rider Story' | 'Showroom News';
  imageUrl: string;
  readTime: string;
  likes: number;
}

export interface Review {
  id: string;
  userName: string;
  userRole: string;
  rating: number; // 1 to 5
  bikeModelOrService: string;
  comment: string;
  date: string;
  verified: boolean;
}

export interface FestivalOffer {
  id: string;
  title: string;
  code: string;
  tagline: string;
  description: string;
  discountValue: string;
  validUntil: string;
  bannerColor: string;
  active: boolean;
}

// Initial Mock Datasets
export const INITIAL_USER_PROFILES: Record<'owner' | 'user', UserProfile> = {
  owner: {
    id: 'usr-owner-001',
    name: 'Rajesh Sharma',
    email: 'rajesh.sharma@yamahabluesquare.com',
    role: 'owner',
    phone: '+91 98765 43210',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    showroomBranch: 'Yamaha Blue Square Flagship - Central Metropolis',
    joinedDate: 'Jan 2018',
  },
  user: {
    id: 'usr-cust-102',
    name: 'Vikram Malhotra',
    email: 'vikram.m@gmail.com',
    role: 'user',
    phone: '+91 91234 56789',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    showroomBranch: 'Yamaha Blue Square Flagship',
    joinedDate: 'March 2024',
    registeredBike: 'Yamaha YZF-R15M Carbon Edition (MH-02-FE-8899)'
  }
};

export const INITIAL_INQUIRIES: Inquiry[] = [
  {
    id: 'inq-101',
    customerName: 'Aarav Mehta',
    customerPhone: '+91 98210 11223',
    type: 'Test Drive',
    itemRequested: 'Yamaha YZF-R15M Carbon Edition',
    date: '2026-08-10',
    month: 'Aug',
    year: 2026,
    status: 'New',
    notes: 'Requested weekend morning test drive at Metropolis showroom.'
  },
  {
    id: 'inq-102',
    customerName: 'Priya Sharma',
    customerPhone: '+91 97112 44335',
    type: 'Bike Buying',
    itemRequested: 'Yamaha Aerox 155 Monster Energy Edition',
    date: '2026-08-08',
    month: 'Aug',
    year: 2026,
    status: 'In Progress',
    notes: 'Inquired about loan EMI approval with HDFC Bank.'
  },
  {
    id: 'inq-103',
    customerName: 'Rohan Verma',
    customerPhone: '+91 96500 88990',
    type: 'Spare Parts',
    itemRequested: 'R15 V4 Gold USD Fork Seal Kit & GYTR Air Filter',
    date: '2026-08-05',
    month: 'Aug',
    year: 2026,
    status: 'Completed',
    notes: 'Parts reserved at counter for pick up.'
  },
  {
    id: 'inq-104',
    customerName: 'Karan Johar',
    customerPhone: '+91 98990 77665',
    type: 'Test Drive',
    itemRequested: 'Yamaha MT-15 V2 Cyber City',
    date: '2026-08-02',
    month: 'Aug',
    year: 2026,
    status: 'Contacted',
    notes: 'Scheduled for 15th August.'
  },
  {
    id: 'inq-105',
    customerName: 'Sneha Patel',
    customerPhone: '+91 94221 33221',
    type: 'Bike Buying',
    itemRequested: 'Yamaha Fascino 125 Fi Hybrid',
    date: '2026-07-28',
    month: 'Jul',
    year: 2026,
    status: 'Completed',
    notes: 'Purchased with exchange bonus.'
  }
];

export const INITIAL_FINANCIALS: FinancialMetric = {
  period: 'August 2026 (YTD)',
  revenue: 4850000,
  expenses: 3120000,
  netProfit: 1730000,
  bikeSalesRevenue: 3600000,
  serviceRevenue: 850000,
  sparePartsRevenue: 400000
};

export const INITIAL_CUSTOMER_STATS: CustomerStats = {
  totalCustomers: 1420,
  newCustomersThisMonth: 84,
  regularCustomersCount: 1040,
  sometimeCustomersCount: 380,
  happyCustomersCount: 1362,
  dissatisfiedCustomersCount: 58,
  satisfactionRate: 96
};

export const INITIAL_JOB_CARDS: ServiceJobCard[] = [
  {
    id: 'job-01',
    ticketNo: 'YAM-2026-8891',
    customerName: 'Vikram Malhotra',
    bikeModel: 'Yamaha YZF-R15M Carbon Edition',
    licensePlate: 'MH-02-FE-8899',
    currentStage: 'Work In Progress',
    stageProgress: 65,
    mechanicAssigned: 'Suresh Kumar (Master Technician)',
    receivedDate: '12 Aug 2026, 09:30 AM',
    estimatedCompletion: '13 Aug 2026, 04:00 PM',
    nextServiceDueDate: '15 Dec 2026',
    nextServiceKilometers: '10,000 km',
    costBreakdown: {
      serviceCharge: 1200,
      partsCost: 3450,
      tax: 837,
      totalAmount: 5487
    },
    invoiceId: 'INV-YAM-9921'
  }
];

export const INITIAL_SPARE_PARTS: SparePart[] = [
  {
    id: 'part-01',
    partNumber: '2FB-E2111-00',
    name: 'Yamaha Genuine VVA Intake Valve Set',
    category: 'Engine',
    compatibleModels: ['YZF-R15 V4', 'YZF-R15M', 'MT-15 V2'],
    price: 1850,
    formattedPrice: '₹1,850',
    stockStatus: 'In Stock',
    stockQuantity: 42,
    description: 'High-precision forged titanium valve set for VVA actuation engine head.',
    image: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=400&q=80'
  },
  {
    id: 'part-02',
    partNumber: 'B90-F5805-00',
    name: 'Brembo / Yamaha Sintered Front Brake Pads',
    category: 'Braking',
    compatibleModels: ['YZF-R15M', 'YZF-R3', 'MT-03'],
    price: 2400,
    formattedPrice: '₹2,400',
    stockStatus: 'In Stock',
    stockQuantity: 18,
    description: 'Track-ready high friction sintered pad set for maximum bite and heat resistance.',
    image: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=400&q=80'
  },
  {
    id: 'part-03',
    partNumber: 'GYTR-AIR-155',
    name: 'GYTR High-Flow Performance Air Filter Element',
    category: 'Engine',
    compatibleModels: ['Aerox 155', 'YZF-R15 V4', 'MT-15 V2'],
    price: 3200,
    formattedPrice: '₹3,200',
    stockStatus: 'Low Stock',
    stockQuantity: 4,
    description: 'Washable cotton gauze high volume air filter engineered by GYTR racing division.',
    image: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=400&q=80'
  },
  {
    id: 'part-04',
    partNumber: 'YAM-Y-CONN-ECU',
    name: 'Yamaha Y-Connect Telemetry Bluetooth Module',
    category: 'Electrical',
    compatibleModels: ['FZ-S V4', 'Aerox 155', 'Fascino 125'],
    price: 4500,
    formattedPrice: '₹4,500',
    stockStatus: 'Pre-Order Only',
    stockQuantity: 0,
    description: 'Plug-and-play CCU unit enabling smartphone app telemetry, fuel tracking & rider logs.',
    image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=400&q=80'
  }
];

export const INITIAL_BLOGS: BlogPost[] = [
  {
    id: 'blog-01',
    title: 'Unleashing VVA Technology: The Science Behind Yamaha R15M Variable Valve Actuation',
    slug: 'unleashing-vva-technology-r15m',
    excerpt: 'Discover how Yamaha engineering seamlessly swaps cam profiles at 7,400 RPM to deliver low-end tractability and blistering top-end revs.',
    content: 'Yamaha Variable Valve Actuation (VVA) system is a game-changer in the 155cc supersport segment. By employing two intake valve cams—one optimized for low to mid-range rpm and another for high rpm performance—the R15M transitions effortlessly at 7,400 RPM. This results in consistent power delivery across the entire rev band without sacrificing fuel economy.',
    authorName: 'Yamaha Global Engineering',
    authorType: 'Yamaha Official',
    publishDate: 'Aug 05, 2026',
    category: 'Official Release',
    imageUrl: 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=800&q=80',
    readTime: '4 min read',
    likes: 342
  },
  {
    id: 'blog-02',
    title: 'Monsoon Care Guide for Your Yamaha Motorcycle: 5 Essential Showroom Tips',
    slug: 'monsoon-care-guide-yamaha-motorcycle',
    excerpt: 'Master Technician Rajesh Sharma outlines essential chain lubrication, electrical waterproofing, and tire pressure adjustments for heavy rain riding.',
    content: 'Riding during heavy monsoon rains requires special attention to your machine. 1. Clean and lube your O-ring drive chain every 300 km with hydrophobic lube. 2. Apply dielectric grease to electrical connectors. 3. Check tread depth and maintain front/rear pressure at recommended 29/33 PSI. 4. Visit Blue Square service center for complimentary 15-point monsoon inspection.',
    authorName: 'Rajesh Sharma (Showroom Manager)',
    authorType: 'Dealer Owner',
    publishDate: 'Jul 28, 2026',
    category: 'Maintenance Guide',
    imageUrl: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=800&q=80',
    readTime: '6 min read',
    likes: 189
  },
  {
    id: 'blog-03',
    title: 'My 5,000 KM Coastal Ride with Yamaha Aerox 155: The Maxi Scooter Revolution',
    slug: 'my-coastal-ride-yamaha-aerox-155',
    excerpt: 'Rider Community member Sameer shares his exhilarating solo journey across Western Ghats onboard the Aerox 155 liquid-cooled scooter.',
    content: 'When people told me scooters are not built for touring, I knew they had not ridden the Yamaha Aerox 155. With 15 PS on tap, 14-inch wheels, and stiff chassis tuning, cornering through misty Ghats was pure joy. The 24.5L underseat storage easily swallowed my full-face helmet and rain gear!',
    authorName: 'Sameer Joshi (Yamaha Club Rider)',
    authorType: 'Community Rider',
    publishDate: 'Jul 15, 2026',
    category: 'Rider Story',
    imageUrl: 'https://images.unsplash.com/photo-1547549662-7741206132e6?auto=format&fit=crop&w=800&q=80',
    readTime: '5 min read',
    likes: 275
  }
];

export const INITIAL_REVIEWS: Review[] = [
  {
    id: 'rev-01',
    userName: 'Anish Deshmukh',
    userRole: 'Verified R15M Owner',
    rating: 5,
    bikeModelOrService: 'Yamaha YZF-R15M',
    comment: 'The track feedback, USD forks stability, and quickshifter make every weekend ride feel like MotoGP! White-glove delivery at Blue Square Metropolis was outstanding.',
    date: 'Aug 09, 2026',
    verified: true
  },
  {
    id: 'rev-02',
    userName: 'Kavita Nair',
    userRole: 'Verified Service Customer',
    rating: 5,
    bikeModelOrService: 'Showroom Servicing & Detailing',
    comment: 'Booked my 2nd free periodic service through the customer portal. Vehicle was picked up on time in an enclosed trailer and returned sparkling clean with job card report.',
    date: 'Aug 04, 2026',
    verified: true
  },
  {
    id: 'rev-03',
    userName: 'Manish Pandey',
    userRole: 'MT-15 V2 Owner',
    rating: 4,
    bikeModelOrService: 'Yamaha MT-15 V2',
    comment: 'Naked hyper styling and raw initial torque is unbeatable. Fuel efficiency is around 48 km/l in city traffic.',
    date: 'Jul 29, 2026',
    verified: true
  }
];

export const INITIAL_FESTIVAL_OFFERS: FestivalOffer[] = [
  {
    id: 'fest-01',
    title: '🎆 Festive Freedom Mega Celebration',
    code: 'YAMAHA-FESTIVE-2026',
    tagline: 'Up to ₹7,500 Cash Savings + Complimentary Certified Helmet & 3-Year Maintenance Shield!',
    description: 'Book any Yamaha Motorcycle or Maxi Scooter this festive season and enjoy zero processing fee financing, instant exchange bonus up to ₹4,000, and free 1st year RSA.',
    discountValue: '₹7,500 CASH + FREE HELMET',
    validUntil: '31st August 2026',
    bannerColor: 'linear-gradient(135deg, #1C2E60 0%, #001233 50%, #233BFF 100%)',
    active: true
  }
];
