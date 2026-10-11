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
    excerpt: 'Showroom technicians outline essential chain lubrication, electrical waterproofing, and tire pressure adjustments for heavy rain riding.',
    content: 'Riding during heavy monsoon rains requires special attention to your machine. 1. Clean and lube your O-ring drive chain every 300 km with hydrophobic lube. 2. Apply dielectric grease to electrical connectors. 3. Check tread depth and maintain front/rear pressure at recommended 29/33 PSI. 4. Visit service center for complimentary 15-point monsoon inspection.',
    authorName: 'Showroom Technical Staff',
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
