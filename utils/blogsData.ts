export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  authorName: string;
  authorType: 'Editorial Team' | 'Dealer Owner' | 'Community Rider';
  publishDate: string;
  category: 'Maintenance Guide' | 'Riding Guide' | 'Showroom News' | 'Official Release';
  imageUrl: string;
  readTime: string;
  likes: number;
}

export const INITIAL_BLOGS: BlogPost[] = [
  {
    id: 'blog-01',
    title: 'Understanding Variable Valve Actuation on the Yamaha R15',
    slug: 'understanding-vva-technology-r15',
    excerpt: 'A plain-language introduction to how Variable Valve Actuation is designed to support performance across different engine speeds.',
    content: 'Variable Valve Actuation (VVA) is designed to help an engine balance useful low- and mid-range response with performance at higher engine speeds. Exact operating characteristics and specifications can vary by model year and market, so consult the current manufacturer specifications and owner documentation for the motorcycle you are considering.',
    authorName: 'Editorial Team',
    authorType: 'Editorial Team',
    publishDate: 'Aug 05, 2026',
    category: 'Riding Guide',
    imageUrl: 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=800&q=80',
    readTime: '4 min read',
    likes: 0
  },
  {
    id: 'blog-02',
    title: 'Monsoon Care Guide for Your Motorcycle',
    slug: 'monsoon-care-guide-yamaha-motorcycle',
    excerpt: 'Practical reminders for chain care, visibility, tyres, and post-ride checks during wet weather.',
    content: 'Wet-weather riding calls for extra care. Clean and lubricate the drive chain according to the owner manual, inspect tyre tread and condition, check lights and brakes, and clean the motorcycle after exposure to mud or road salt. Use the tyre pressures specified for your model and load rather than a generic value. Never apply lubricant or cleaning products to brake discs or tyres. If you are unsure about maintenance, ask a qualified service technician.',
    authorName: 'Editorial Team',
    authorType: 'Editorial Team',
    publishDate: 'Jul 28, 2026',
    category: 'Maintenance Guide',
    imageUrl: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=800&q=80',
    readTime: '6 min read',
    likes: 0
  },
  {
    id: 'blog-03',
    title: 'Planning a Weekend Ride on a Maxi Scooter',
    slug: 'planning-weekend-ride-maxi-scooter',
    excerpt: 'Consider route conditions, luggage, weather, comfort, and maintenance before taking a scooter beyond your usual commute.',
    content: 'A longer ride is easier to plan when you check the route, weather, fuel stops, and road conditions in advance. Keep luggage within the vehicle manufacturer’s limits, wear suitable protective gear, and take breaks when needed. Before departure, check tyre condition, lights, brakes, and fluid or battery status as applicable. Actual range, comfort, and performance depend on the model, load, traffic, and riding conditions. This is a general editorial guide, not a first-person customer testimonial.',
    authorName: 'Editorial Team',
    authorType: 'Editorial Team',
    publishDate: 'Jul 15, 2026',
    category: 'Riding Guide',
    imageUrl: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/Maxi/Thumbnail/aerox155versions.webp',
    readTime: '5 min read',
    likes: 0
  }
];
