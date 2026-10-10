export interface Bike {
  id: string;
  name: string;
  tagline: string;
  category: 'Motorcycles' | 'Scooters' | 'Electric';
  series: 'R-Series' | 'MT-Series' | 'FZ' | 'Touring' | 'Adventure' | 'Urban Maxi' | 'Hybrid' | 'EV Neo';
  price: number;
  formattedPrice: string;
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
    name: 'Yamaha YZF-R15M Carbon Edition',
    tagline: 'MotoGP Aero Fairings & Bluetooth Y-Connect Telemetry',
    category: 'Motorcycles',
    series: 'R-Series',
    price: 197200,
    formattedPrice: '₹1,97,200',
    mileage: '45 km/l',
    engine: '155cc Liquid-Cooled 4-Valve SOHC VVA',
    power: '18.4 PS @ 10,000 RPM',
    torque: '14.2 Nm @ 7,500 RPM',
    topSpeed: '140 km/h',
    weight: '142 kg',
    fuelTank: '11 Litres',
    featuredImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/R_Series/Thumbnail/r15m-carbon.webp',
    transparentImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/R_Series/Thumbnail/r15m-carbon.webp',
    accentColor: '#233BFF',
    badge: 'Flagship R-Series',
    description: 'The YZF-R15M incorporates M1-inspired carbon pattern fairings, Traction Control System (TCS), Quickshifter, Assist & Slipper Clutch, gold 37mm USD forks, and Color TFT instrument console.',
    colors: [
      { name: 'Carbon Edition', hex: '#1C2E60', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/R_Series/Thumbnail/r15m-carbon.webp' },
      { name: 'Icon Performance Blue', hex: '#233BFF', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/R_Series/Thumbnail/r15v4-blue.webp' },
      { name: 'Dark Knight Matte', hex: '#111111', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/R_Series/Thumbnail/r15s-black.webp' }
    ],
    specs: {
      displacement: '155 cc',
      cylinders: 'Single Cylinder 4-Valve VVA',
      brakes: 'Dual Channel ABS (282mm Front Disc)',
      suspension: '37mm Gold Telescopic USD Fork',
      gearbox: '6-Speed Assist & Slipper Clutch w/ Quick Shifter',
      seatHeight: '815 mm'
    }
  },
  {
    id: 'yamaha-r15v4',
    name: 'Yamaha YZF-R15 V4 Racing Blue',
    tagline: 'Track Heritage & Class-Leading Aerodynamics',
    category: 'Motorcycles',
    series: 'R-Series',
    price: 182300,
    formattedPrice: '₹1,82,300',
    mileage: '45 km/l',
    engine: '155cc Liquid-Cooled 4-Valve VVA',
    power: '18.4 PS @ 10,000 RPM',
    torque: '14.2 Nm @ 7,500 RPM',
    topSpeed: '140 km/h',
    weight: '142 kg',
    fuelTank: '11 Litres',
    featuredImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/R_Series/Thumbnail/r15v4-blue.webp',
    transparentImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/R_Series/Thumbnail/r15v4-blue.webp',
    accentColor: '#233BFF',
    badge: 'Supersport Legend',
    description: 'Featuring Variable Valve Actuation (VVA) for low-end punch and high-rpm surge, upside down front forks, dual channel ABS, and bi-functional LED headlight.',
    colors: [
      { name: 'Racing Blue', hex: '#233BFF', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/R_Series/Thumbnail/r15v4-blue.webp' },
      { name: 'Intensity White', hex: '#FFFFFF', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/R_Series/Thumbnail/r15m-carbon.webp' },
      { name: 'Dark Knight', hex: '#111111', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/R_Series/Thumbnail/r15s-black.webp' }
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
    tagline: 'The Dark Warrior Street Fighter',
    category: 'Motorcycles',
    series: 'MT-Series',
    price: 168200,
    formattedPrice: '₹1,68,200',
    mileage: '48 km/l',
    engine: '155cc Liquid-Cooled 4-Valve VVA',
    power: '18.4 PS @ 10,000 RPM',
    torque: '14.1 Nm @ 7,500 RPM',
    topSpeed: '130 km/h',
    weight: '141 kg',
    fuelTank: '10 Litres',
    featuredImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/MT_Series/Thumbnail/MT15.webp',
    transparentImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/MT_Series/Thumbnail/MT15.webp',
    accentColor: '#A3FF00',
    badge: 'Hyper Naked',
    description: 'Agile street fighter equipped with Traction Control System (TCS), 37mm Gold USD Front Forks, aluminum swingarm, and aggressive bi-functional LED headlight.',
    colors: [
      { name: 'Cyber Green', hex: '#A3FF00', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/MT_Series/Thumbnail/MT15.webp' },
      { name: 'Ice Fluo-Vermillion', hex: '#FF4500', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/MT_Series/Thumbnail/MT15.webp' }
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
    name: 'Yamaha XSR 155 Sport Heritage',
    tagline: 'Born Like No Other • Neo Retro Scrambler',
    category: 'Motorcycles',
    series: 'FZ',
    price: 149900,
    formattedPrice: '₹1,49,900',
    mileage: '46 km/l',
    engine: '155cc Liquid-Cooled 4-Valve VVA',
    power: '18.4 PS @ 10,000 RPM',
    torque: '14.2 Nm @ 7,500 RPM',
    topSpeed: '135 km/h',
    weight: '134 kg',
    fuelTank: '10 Litres',
    featuredImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/X_Series/Thumbnail/xsr.webp',
    transparentImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/X_Series/Thumbnail/xsr.webp',
    accentColor: '#B87333',
    badge: 'Sport Heritage',
    description: 'Timeless retro scrambler styling with circular LED headlamp, dual-purpose block-pattern tires, teardrop fuel tank, and high-performance Delta box frame.',
    colors: [
      { name: 'Matte Dark Silver', hex: '#777777', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/X_Series/Thumbnail/xsr.webp' },
      { name: 'Heritage Black', hex: '#111111', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/X_Series/Thumbnail/xsr.webp' }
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
    tagline: 'Lord of the Streets with Traction Control & Bluetooth',
    category: 'Motorcycles',
    series: 'FZ',
    price: 129200,
    formattedPrice: '₹1,29,200',
    mileage: '50 km/l',
    engine: '149cc Air-Cooled 2-Valve SOHC Fi',
    power: '12.4 PS @ 7,250 RPM',
    torque: '13.3 Nm @ 5,500 RPM',
    topSpeed: '115 km/h',
    weight: '136 kg',
    fuelTank: '13 Litres',
    featuredImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/FZ_Series/Thumbnail/Fzs-fi-v4-dlx-vermillion.webp',
    transparentImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/FZ_Series/Thumbnail/Fzs-fi-v4-dlx-vermillion.webp',
    accentColor: '#FF4500',
    badge: 'Street Fighter',
    description: 'Features Traction Control System (TCS), LED flasher indicators, colored alloy wheels, Bluetooth Y-Connect features, and refined 149cc Blue Core engine.',
    colors: [
      { name: 'Majesty Red', hex: '#C41E3A', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/FZ_Series/Thumbnail/Fzs-fi-v4-dlx-vermillion.webp' },
      { name: 'Metallic Black', hex: '#111111', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/FZ_Series/Thumbnail/Fzs-fi-v4-dlx-vermillion.webp' }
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
    name: 'Yamaha FZ-X Scrambler',
    tagline: 'Ride Free • Rugged Neo-Retro Scrambler',
    category: 'Motorcycles',
    series: 'FZ',
    price: 137200,
    formattedPrice: '₹1,37,200',
    mileage: '48 km/l',
    engine: '149cc Air-Cooled 2-Valve SOHC Fi',
    power: '12.4 PS @ 7,250 RPM',
    torque: '13.3 Nm @ 5,500 RPM',
    topSpeed: '115 km/h',
    weight: '139 kg',
    fuelTank: '10 Litres',
    featuredImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/FZ_Series/Thumbnail/FZ-X.webp',
    transparentImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/FZ_Series/Thumbnail/FZ-X.webp',
    accentColor: '#FF6B00',
    badge: 'Neo Scrambler',
    description: 'Scrambler riding posture with bi-functional LED headlight, metallic tank shrouds, block-pattern dual-purpose tires, front fork boots, and Traction Control.',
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
    tagline: 'The Ultimate Performance Maxi Scooter w/ Smart Key',
    category: 'Scooters',
    series: 'Urban Maxi',
    price: 148800,
    formattedPrice: '₹1,48,800',
    mileage: '42 km/l',
    engine: '155cc Blue Core Liquid-Cooled VVA',
    power: '15 PS @ 8,000 RPM',
    torque: '13.9 Nm @ 6,500 RPM',
    topSpeed: '120 km/h',
    weight: '126 kg',
    fuelTank: '5.5 Litres',
    featuredImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/Maxi/Thumbnail/aerox155versions.webp',
    transparentImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/Maxi/Thumbnail/aerox155versions.webp',
    accentColor: '#233BFF',
    badge: 'Maxi Sport',
    description: 'Powered by R15-derived 155cc VVA engine, Aerox 155 Version S features Smart Key keyless ignition, Traction Control System, 14-inch sports wheels, and 24.5L storage.',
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
    tagline: 'The Armored Hybrid Scooter w/ SMG Boost',
    category: 'Scooters',
    series: 'Hybrid',
    price: 85300,
    formattedPrice: '₹85,300',
    mileage: '58 km/l',
    engine: '125cc Air-Cooled Fi Hybrid Motor Assist',
    power: '8.2 PS @ 6,500 RPM',
    torque: '10.3 Nm @ 5,000 RPM',
    topSpeed: '95 km/h',
    weight: '99 kg',
    fuelTank: '5.2 Litres',
    featuredImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/Street/Thumbnail/RZ-Street-Rally.webp',
    transparentImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/Street/Thumbnail/RZ-Street-Rally.webp',
    accentColor: '#FFD700',
    badge: 'Lightweight Hybrid',
    description: 'Ultra-lightweight 99kg chassis with SMG Smart Motor Generator power assist for quick overtaking boost, hand guards, block pattern tires, and quiet engine start.',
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
    tagline: 'Classic Luxury Elegance w/ Smart Motor Assist',
    category: 'Scooters',
    series: 'Hybrid',
    price: 80700,
    formattedPrice: '₹80,700',
    mileage: '60 km/l',
    engine: '125cc Air-Cooled Fi Hybrid Motor Assist',
    power: '8.2 PS @ 6,500 RPM',
    torque: '10.3 Nm @ 5,000 RPM',
    topSpeed: '90 km/h',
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
    name: 'Yamaha EC-06 EV Scooter',
    tagline: 'Zero Emission Smart Connected Electric Mobility',
    category: 'Electric',
    series: 'EV Neo',
    price: 115000,
    formattedPrice: '₹1,15,000',
    mileage: '85 km / single charge',
    engine: 'Yamaha IPU Brushless Electric Hub Motor',
    power: '2.5 kW Nominal Output',
    torque: '136 Nm Direct Motor Torque',
    topSpeed: '65 km/h',
    weight: '98 kg',
    fuelTank: 'Dual Swappable 50.4V Lithium-Ion Battery Packs',
    featuredImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/ev/Thumbnail/ec06.webp',
    transparentImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/ev/Thumbnail/ec06.webp',
    accentColor: '#00E5FF',
    badge: 'Next-Gen EV',
    description: 'Yamaha EC-06 electric scooter features swappable dual lithium-ion battery packs, Smart Key keyless start, regenerative braking, digital LCD telemetry, and Eco ride mode.',
    colors: [
      { name: 'Electric Pearl White', hex: '#FFFFFF', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/ev/Thumbnail/ec06.webp' },
      { name: 'Cyber Stealth Cyan', hex: '#00E5FF', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/ev/Thumbnail/ec06.webp' }
    ],
    specs: {
      displacement: 'Electric Drive IPU',
      cylinders: 'Zero Emissions PMAC Motor',
      brakes: 'Hydraulic Front Disc & Rear Drum',
      suspension: 'Telescopic Fork & Single Swingarm Monoshock',
      gearbox: 'Direct Drive Transmission',
      seatHeight: '795 mm'
    }
  },
  {
    id: 'yamaha-aerox-e',
    name: 'Yamaha Aerox E Performance Concept',
    tagline: 'High Speed Electric Maxi Scooter Concept',
    category: 'Electric',
    series: 'EV Neo',
    price: 210000,
    formattedPrice: '₹2,10,000',
    mileage: '104 km / single charge',
    engine: '8.1 kW Synchronous Electric Motor',
    power: '11 PS Peak Power',
    torque: '85 Nm Instant Torque',
    topSpeed: '105 km/h',
    weight: '158 kg',
    fuelTank: '4.9 kWh High-Density Lithium-Ion Pack',
    featuredImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/ev/Thumbnail/aerox_e.webp',
    transparentImage: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/ev/Thumbnail/aerox_e.webp',
    accentColor: '#233BFF',
    badge: 'Flagship EV Concept',
    description: 'Fast charger fills 0-80% in 1 hour. Features 3 Riding Modes (Power, Standard, Eco), Regenerative Braking, Reverse Assist Mode, and 4G SIM cloud telemetry.',
    colors: [
      { name: 'Concept Pearl & Cyan', hex: '#F5F5F5', image: 'https://www.yamaha-motor-india.com/theme/v4/images/webp_images/home/select_your_bike/ev/Thumbnail/aerox_e.webp' }
    ],
    specs: {
      displacement: 'Electric 4.9 kWh Pack',
      cylinders: 'High Torque Central PMAC Motor',
      brakes: 'Dual Channel ABS Hydraulic Discs',
      suspension: 'Telescopic Front Fork & Swingarm Rear',
      gearbox: 'Belt Drive Automatic',
      seatHeight: '754 mm'
    }
  }
];
