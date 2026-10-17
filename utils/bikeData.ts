export interface Bike {
  id: string;
  name: string;
  tagline: string;
  category: 'Motorcycles' | 'Scooters' | 'Electric';
  series: 'R-Series' | 'MT-Series' | 'FZ' | 'Touring' | 'Adventure' | 'Urban Maxi' | 'Hybrid' | 'EV Neo';
  price: number;
  formattedPrice: string;
  priceNote?: string;
  availabilityNote?: string;
  mileage: string;
  engine: string;
  power: string;
  torque: string;
  topSpeed: string;
  weight: string;
  fuelTank: string;
  featuredImage: string;
  transparentImage: string;
  colors: { name: string; hex: string; image: string }[];
  accentColor: string;
  description: string;
  badge?: string;
  specs: {
    displacement: string;
    cylinders: string;
    brakes: string;
    suspension: string;
    gearbox: string;
    seatHeight: string;
  };
}

export const BIKES: Bike[] = [
  {
    id: 'yamaha-r15m',
    name: 'Yamaha YZF-R15M',
    tagline: 'Track Heritage, Quickshifter & Color TFT Display',
    category: 'Motorcycles',
    series: 'R-Series',
    price: 197200,
    formattedPrice: '₹1,97,200',
    priceNote: 'Ex-Showroom (Indicative)',
    availabilityNote: 'Showroom allocation to be confirmed',
    mileage: '45 km/l (Approx)',
    engine: '155cc Liquid-Cooled 4-Valve SOHC VVA',
    power: '18.4 PS @ 10,000 RPM',
    torque: '14.2 Nm @ 7,500 RPM',
    topSpeed: '~140 km/h (Est.)',
    weight: '142 kg',
    fuelTank: '11 Litres',
    featuredImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/R_Series/Thumbnail/r15m-carbon.webp',
    transparentImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/R_Series/Thumbnail/r15m-carbon.webp',
    accentColor: '#233BFF',
    badge: 'R-Series Flagship',
    description: 'The YZF-R15M features M1-inspired aerodynamic bodywork, Traction Control System (TCS), Quickshifter (up-shift), Assist & Slipper Clutch, upside down front forks, and Bluetooth Y-Connect instrumentation.',
    colors: [
      { name: 'Carbon Edition', hex: '#1C2E60', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/r_series_all/r15m/color/carbon.webp' },
      { name: 'Metallic Grey', hex: '#8A959E', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/r_series_all/r15m/color/metallic-grey.webp' }
    ],
    specs: {
      displacement: '155 cc',
      cylinders: 'Single Cylinder 4-Valve VVA',
      brakes: 'Dual Channel ABS (282mm Front Disc)',
      suspension: '37mm Telescopic USD Fork',
      gearbox: '6-Speed Assist & Slipper Clutch w/ Quick Shifter',
      seatHeight: '815 mm'
    }
  },
  {
    id: 'yamaha-r15v4',
    name: 'Yamaha YZF-R15 V4',
    tagline: 'Track Ergonomics & Class-Leading Aerodynamics',
    category: 'Motorcycles',
    series: 'R-Series',
    price: 182300,
    formattedPrice: '₹1,82,300',
    priceNote: 'Ex-Showroom (Indicative)',
    availabilityNote: 'Showroom allocation to be confirmed',
    mileage: '45 km/l (Approx)',
    engine: '155cc Liquid-Cooled 4-Valve VVA',
    power: '18.4 PS @ 10,000 RPM',
    torque: '14.2 Nm @ 7,500 RPM',
    topSpeed: '~140 km/h (Est.)',
    weight: '142 kg',
    fuelTank: '11 Litres',
    featuredImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/R_Series/Thumbnail/r15v4-blue.webp',
    transparentImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/R_Series/Thumbnail/r15v4-blue.webp',
    accentColor: '#233BFF',
    badge: 'Supersport',
    description: 'Equipped with Variable Valve Actuation (VVA), upside down front forks, dual channel ABS, aluminum swingarm, and bi-functional LED headlight.',
    colors: [
      { name: 'Racing Blue', hex: '#233BFF', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/r_series_all/r15v4/color/racing_blue.webp' },
      { name: 'Dark Knight', hex: '#111111', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/r_series_all/r15v4/color/dark_knight.webp' },
      { name: 'Metallic Red', hex: '#C41E3A', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/r_series_all/r15v4/color/metallic_red.webp' },
      { name: 'Intensity White', hex: '#F5F5F5', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/r_series_all/r15v4/color/white.webp' }
    ],
    specs: {
      displacement: '155 cc',
      cylinders: 'Single Cylinder SOHC VVA',
      brakes: 'Dual Channel ABS Discs',
      suspension: '37mm Upside-Down Front Fork',
      gearbox: '6-Speed Constant Mesh w/ Assist & Slipper Clutch',
      seatHeight: '815 mm'
    }
  },
  {
    id: 'yamaha-mt15-v2',
    name: 'Yamaha MT-15 Ver 2.0',
    tagline: 'Hyper Naked Streetfighter with USD Forks',
    category: 'Motorcycles',
    series: 'MT-Series',
    price: 168200,
    formattedPrice: '₹1,68,200',
    priceNote: 'Ex-Showroom (Indicative)',
    availabilityNote: 'Showroom allocation to be confirmed',
    mileage: '48 km/l (Approx)',
    engine: '155cc Liquid-Cooled 4-Valve VVA',
    power: '18.4 PS @ 10,000 RPM',
    torque: '14.1 Nm @ 7,500 RPM',
    topSpeed: '~130 km/h (Est.)',
    weight: '141 kg',
    fuelTank: '10 Litres',
    featuredImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/MT_Series/Thumbnail/MT15.webp',
    transparentImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/MT_Series/Thumbnail/MT15.webp',
    accentColor: '#A3FF00',
    badge: 'Hyper Naked',
    description: 'Agile streetfighter equipped with Traction Control System (TCS), 37mm Gold USD Front Forks, aluminum swingarm, and bi-functional LED headlight.',
    colors: [
      { name: 'Cyber Green', hex: '#A3FF00', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/mt_series/mt15v2/color/color_06.webp' },
      { name: 'Ice Fluo-Vermillion', hex: '#FF4500', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/mt_series/mt15v2/color/ice_fluo_vermillion.webp' },
      { name: 'Metallic Black Cyan', hex: '#00E5FF', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/mt_series/mt15v2/color/silverCyan.webp' }
    ],
    specs: {
      displacement: '155 cc',
      cylinders: 'Single Cylinder 4-Valve VVA',
      brakes: 'Dual Channel ABS (282mm Front Disc)',
      suspension: '37mm Telescopic USD Fork',
      gearbox: '6-Speed Assist & Slipper Clutch',
      seatHeight: '810 mm'
    }
  },
  {
    id: 'yamaha-xsr155',
    name: 'Yamaha XSR 155',
    tagline: 'Modern Classic Sport Heritage Roadster',
    category: 'Motorcycles',
    series: 'FZ',
    price: 159990,
    formattedPrice: 'Price on enquiry',
    priceNote: 'Expected indicative ex-showroom ~₹1,59,990 (Confirm on enquiry)',
    availabilityNote: 'Showroom allocation to be confirmed',
    mileage: '46 km/l (Approx)',
    engine: '155cc Liquid-Cooled 4-Valve SOHC VVA',
    power: '18.4 PS @ 10,000 RPM',
    torque: '14.2 Nm @ 7,500 RPM',
    topSpeed: '~135 km/h (Est.)',
    weight: '134 kg',
    fuelTank: '10 Litres',
    featuredImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/X_Series/Thumbnail/xsr.webp',
    transparentImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/X_Series/Thumbnail/xsr.webp',
    accentColor: '#B87333',
    badge: 'Sport Heritage',
    description: 'Included in Yamaha India official catalogue, the XSR 155 combines classic scrambler roadster styling with modern performance: 155cc liquid-cooled VVA engine, Assist & Slipper clutch, inverted USD front forks, and circular digital instrumentation.',
    colors: [
      { name: 'Metallic Black', hex: '#111111', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/X_Series/Thumbnail/xsr.webp' },
      { name: 'Metallic Blue', hex: '#233BFF', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/X_Series/Thumbnail/xsr.webp' }
    ],
    specs: {
      displacement: '155 cc',
      cylinders: 'Single Cylinder 4-Valve SOHC VVA',
      brakes: 'Dual Channel ABS Discs',
      suspension: 'Inverted Telescopic Front Fork',
      gearbox: '6-Speed Assist & Slipper Clutch',
      seatHeight: '810 mm'
    }
  },
  {
    id: 'yamaha-fzs-fi-v4',
    name: 'Yamaha FZ-S Fi Ver 4.0 DLX',
    tagline: 'Urban Commuter with Traction Control & Bluetooth',
    category: 'Motorcycles',
    series: 'FZ',
    price: 129200,
    formattedPrice: '₹1,29,200',
    priceNote: 'Ex-Showroom (Indicative)',
    availabilityNote: 'Showroom allocation to be confirmed',
    mileage: '50 km/l (Approx)',
    engine: '149cc Air-Cooled 2-Valve SOHC Fi',
    power: '12.4 PS @ 7,250 RPM',
    torque: '13.3 Nm @ 5,500 RPM',
    topSpeed: '~115 km/h (Est.)',
    weight: '136 kg',
    fuelTank: '13 Litres',
    featuredImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/FZ_Series/Thumbnail/Fzs-fi-v4-dlx-vermillion.webp',
    transparentImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/FZ_Series/Thumbnail/Fzs-fi-v4-dlx-vermillion.webp',
    accentColor: '#FF4500',
    badge: 'Street Fighter',
    description: 'Features Traction Control System (TCS), LED flasher indicators, colored alloy wheels, Bluetooth Y-Connect features, and efficient 149cc Blue Core engine.',
    colors: [
      { name: 'Majesty Red Vermillion', hex: '#C41E3A', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/FZ_Series/Thumbnail/Fzs-fi-v4-dlx-vermillion.webp' },
      { name: 'Matte Black', hex: '#111111', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/FZ_Series/Thumbnail/fzs-fi-v4.webp' }
    ],
    specs: {
      displacement: '149 cc',
      cylinders: 'Single Cylinder SOHC 2-Valve',
      brakes: 'Single Channel ABS (282mm Front Disc)',
      suspension: 'Telescopic Front Fork & 7-Step Adjustable Monocross',
      gearbox: '5-Speed Constant Mesh',
      seatHeight: '790 mm'
    }
  },
  {
    id: 'yamaha-fzx',
    name: 'Yamaha FZ-X',
    tagline: 'Rugged Neo-Retro Crossover Motorcycle',
    category: 'Motorcycles',
    series: 'FZ',
    price: 137200,
    formattedPrice: '₹1,37,200',
    priceNote: 'Ex-Showroom (Indicative)',
    availabilityNote: 'Showroom allocation to be confirmed',
    mileage: '48 km/l (Approx)',
    engine: '149cc Air-Cooled 2-Valve SOHC Fi',
    power: '12.4 PS @ 7,250 RPM',
    torque: '13.3 Nm @ 5,500 RPM',
    topSpeed: '~115 km/h (Est.)',
    weight: '139 kg',
    fuelTank: '10 Litres',
    featuredImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/FZ_Series/Thumbnail/FZ-X.webp',
    transparentImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/FZ_Series/Thumbnail/FZ-X.webp',
    accentColor: '#FF6B00',
    badge: 'Neo Scrambler',
    description: 'Upright riding posture with bi-functional LED headlight, block-pattern dual-purpose tires, front fork gaiters, and Traction Control.',
    colors: [
      { name: 'Matte Copper', hex: '#B87333', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/FZ_Series/Thumbnail/FZ-X.webp' },
      { name: 'Dark Matte Blue', hex: '#1C2E60', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/FZ_Series/Thumbnail/FZ-X.webp' }
    ],
    specs: {
      displacement: '149 cc',
      cylinders: 'Single Cylinder 2-Valve SOHC',
      brakes: 'Single Channel ABS (282mm Front Disc)',
      suspension: 'Telescopic Fork w/ Gaiters & Monocross Rear',
      gearbox: '5-Speed Constant Mesh',
      seatHeight: '810 mm'
    }
  },
  {
    id: 'yamaha-aerox155-s',
    name: 'Yamaha Aerox 155 Version S',
    tagline: 'Performance Maxi Scooter with Smart Key',
    category: 'Scooters',
    series: 'Urban Maxi',
    price: 148800,
    formattedPrice: '₹1,48,800',
    priceNote: 'Ex-Showroom (Indicative)',
    availabilityNote: 'Showroom allocation to be confirmed',
    mileage: '42 km/l (Approx)',
    engine: '155cc Blue Core Liquid-Cooled VVA',
    power: '15 PS @ 8,000 RPM',
    torque: '13.9 Nm @ 6,500 RPM',
    topSpeed: '~120 km/h (Est.)',
    weight: '126 kg',
    fuelTank: '5.5 Litres',
    featuredImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/Maxi/Thumbnail/aerox155versions.webp',
    transparentImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/Maxi/Thumbnail/aerox155versions.webp',
    accentColor: '#233BFF',
    badge: 'Maxi Scooter',
    description: 'Powered by an R15-derived 155cc VVA engine, Aerox 155 Version S features Smart Key keyless ignition, Traction Control System, 14-inch sports alloy wheels, and 24.5L underseat storage.',
    colors: [
      { name: 'Silver Star Version S', hex: '#CCCCCC', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/Maxi/Thumbnail/aerox155versions.webp' },
      { name: 'Racing Blue', hex: '#233BFF', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/Maxi/Thumbnail/aerox155.webp' }
    ],
    specs: {
      displacement: '155 cc',
      cylinders: 'Single Cylinder 4-Valve VVA',
      brakes: 'Front Disc w/ Single Channel ABS',
      suspension: 'Telescopic Front Fork & Twin Sub-Tank Rear Shocks',
      gearbox: 'V-Belt Automatic CVT',
      seatHeight: '790 mm'
    }
  },
  {
    id: 'yamaha-rayzr-125',
    name: 'Yamaha RayZR 125 Fi Street Rally',
    tagline: 'Lightweight Armored Scooter with Hybrid Assist',
    category: 'Scooters',
    series: 'Hybrid',
    price: 85300,
    formattedPrice: '₹85,300',
    priceNote: 'Ex-Showroom (Indicative)',
    availabilityNote: 'Showroom allocation to be confirmed',
    mileage: '58 km/l (Approx)',
    engine: '125cc Air-Cooled Fi Hybrid Motor Assist',
    power: '8.2 PS @ 6,500 RPM',
    torque: '10.3 Nm @ 5,000 RPM',
    topSpeed: '~95 km/h (Est.)',
    weight: '99 kg',
    fuelTank: '5.2 Litres',
    featuredImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/Street/Thumbnail/RZ-Street-Rally.webp',
    transparentImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/Street/Thumbnail/RZ-Street-Rally.webp',
    accentColor: '#FFD700',
    badge: 'Lightweight Hybrid',
    description: 'Ultra-lightweight 99kg chassis with Smart Motor Generator (SMG) power assist for overtaking acceleration, knuckle guards, block-pattern tires, and quiet engine start.',
    colors: [
      { name: 'Matte Copper Street Rally', hex: '#B87333', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/Street/Thumbnail/RZ-Street-Rally.webp' },
      { name: 'Cyan Blue', hex: '#00E5FF', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/Street/Thumbnail/RazZR.webp' }
    ],
    specs: {
      displacement: '125 cc',
      cylinders: 'Single Cylinder 4-Stroke SOHC',
      brakes: 'Unified Braking System (UBS Front Disc)',
      suspension: 'Telescopic Front Fork',
      gearbox: 'CVT Automatic',
      seatHeight: '785 mm'
    }
  },
  {
    id: 'yamaha-fascino-125',
    name: 'Yamaha Fascino 125 Fi Hybrid',
    tagline: 'European Styling with Smart Motor Generator Assist',
    category: 'Scooters',
    series: 'Hybrid',
    price: 80700,
    formattedPrice: '₹80,700',
    priceNote: 'Ex-Showroom (Indicative)',
    availabilityNote: 'Showroom allocation to be confirmed',
    mileage: '60 km/l (Approx)',
    engine: '125cc Air-Cooled Fi Hybrid Motor Assist',
    power: '8.2 PS @ 6,500 RPM',
    torque: '10.3 Nm @ 5,000 RPM',
    topSpeed: '~90 km/h (Est.)',
    weight: '99 kg',
    fuelTank: '5.2 Litres',
    featuredImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/Fashion/Thumbnail/fascinoS_thumbnail.webp',
    transparentImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/Fashion/Thumbnail/fascinoS_thumbnail.webp',
    accentColor: '#00E5FF',
    badge: 'Fashion Hybrid',
    description: 'European retro styling with chrome accents, Smart Motor Generator (SMG) power assist, Answer Back feature via Y-Connect app, and 21L underseat storage.',
    colors: [
      { name: 'Vivid Red Special', hex: '#E50914', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/Fashion/Thumbnail/fascinoS_thumbnail.webp' },
      { name: 'Matte Blue', hex: '#1C2E60', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/Fashion/Thumbnail/fascinoS_thumbnail.webp' }
    ],
    specs: {
      displacement: '125 cc',
      cylinders: 'Single Cylinder 4-Stroke SOHC',
      brakes: 'Unified Braking System (UBS)',
      suspension: 'Telescopic Front Fork',
      gearbox: 'CVT Automatic',
      seatHeight: '780 mm'
    }
  },
  {
    id: 'yamaha-ec06',
    name: 'Yamaha EC-06 Electric Scooter',
    tagline: 'Connected Urban Electric Mobility with 4.0 kWh Battery',
    category: 'Electric',
    series: 'EV Neo',
    price: 0,
    formattedPrice: 'Price on enquiry',
    priceNote: 'Showroom price & allocation to be confirmed on enquiry',
    availabilityNote: 'Showroom allocation to be confirmed',
    mileage: '169 km (Claimed Range)',
    engine: 'High-Efficiency Electric Drive Unit',
    power: 'Practical Urban Output',
    torque: 'Direct Drive Torque',
    topSpeed: '79 km/h (Claimed)',
    weight: 'Practical Urban Chassis',
    fuelTank: '4.0 kWh Lithium-Ion Battery',
    featuredImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/ev/Thumbnail/ec06.webp',
    transparentImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/ev/Thumbnail/ec06.webp',
    accentColor: '#00E5FF',
    badge: 'Electric Scooter',
    description: 'Launched in early 2026, the Yamaha EC-06 offers a practical 4.0 kWh battery, 169 km claimed range, 79 km/h top speed, digital smart connectivity, and comfortable ergonomics for daily urban commuting.',
    colors: [
      { name: 'Electric Pearl White', hex: '#FFFFFF', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/ev/Thumbnail/ec06.webp' },
      { name: 'Cyber Stealth Cyan', hex: '#00E5FF', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/ev/Thumbnail/ec06.webp' }
    ],
    specs: {
      displacement: 'Electric Drive IPU',
      cylinders: 'Permanent Magnet AC Motor',
      brakes: 'Hydraulic Front Disc & Rear Drum',
      suspension: 'Telescopic Front Fork & Monoshock Rear',
      gearbox: 'Direct Drive Automatic',
      seatHeight: '795 mm'
    }
  },
  {
    id: 'yamaha-aerox-e',
    name: 'Yamaha Aerox-E Electric Maxi Scooter',
    tagline: 'Sport Performance All-Electric Maxi Scooter',
    category: 'Electric',
    series: 'EV Neo',
    price: 0,
    formattedPrice: 'Price on enquiry',
    priceNote: 'Showroom price & allocation to be confirmed on enquiry',
    availabilityNote: 'Showroom allocation to be confirmed',
    mileage: '117 km (Certified Range)',
    engine: 'High-Torque Synchronous Motor',
    power: 'Performance Electric Powertrain',
    torque: 'Instant Electric Drive Torque',
    topSpeed: '95.5 km/h (Claimed)',
    weight: 'Sport Maxi Chassis',
    fuelTank: 'High-Density Lithium-Ion Pack',
    featuredImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/ev/Thumbnail/aerox_e.webp',
    transparentImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/ev/Thumbnail/aerox_e.webp',
    accentColor: '#233BFF',
    badge: 'Performance EV',
    description: 'Launched in mid-2026, the Yamaha Aerox-E brings the aggressive styling and handling of the Aerox maxi-scooter to an all-electric platform delivering 95.5 km/h top speed and 117 km certified range.',
    colors: [
      { name: 'Concept Pearl & Cyan', hex: '#F5F5F5', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/ev/Thumbnail/aerox_e.webp' }
    ],
    specs: {
      displacement: 'High-Density Battery Pack',
      cylinders: 'High Torque Central PMAC Motor',
      brakes: 'Dual Channel ABS Hydraulic Discs',
      suspension: 'Telescopic Front Fork & Swingarm Rear',
      gearbox: 'Belt Drive Automatic',
      seatHeight: '754 mm'
    }
  }
];
