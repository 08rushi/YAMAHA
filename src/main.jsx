import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Bike,
  CalendarCheck,
  Check,
  ChevronRight,
  CircleDollarSign,
  ClipboardCheck,
  Clock,
  Contact,
  CreditCard,
  FileText,
  Gauge,
  Heart,
  Home,
  Image as ImageIcon,
  KeyRound,
  LockKeyhole,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Newspaper,
  Package,
  PlayCircle,
  ReceiptText,
  Search,
  Settings,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trophy,
  User,
  UserPlus,
  Users,
  Wrench,
  X
} from 'lucide-react';
import './styles.css';

const img = {
  hero: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=1800&q=80',
  road: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1800&q=80',
  service: 'https://images.unsplash.com/photo-1487754180451-c456f719a1fc?auto=format&fit=crop&w=1600&q=80',
  racing: 'https://images.unsplash.com/photo-1519752594763-2633d8d4ea29?auto=format&fit=crop&w=1600&q=80',
  gallery: 'https://images.unsplash.com/photo-1503736334956-4c8f8e92946d?auto=format&fit=crop&w=1600&q=80'
};

const bikes = [
  {
    id: 'r15m',
    name: 'Yamaha R15M',
    short: 'R15M',
    tag: 'The Ultimate Racing Machine',
    price: '2,10,000',
    status: 'In Stock',
    finance: 'DMS Finance',
    color: 'Metallic Blue',
    images: [
      'https://shop.yamaha-motor-india.com/cdn/shop/files/r15m_motoGP.webp?v=1757050338',
      'https://shop.yamaha-motor-india.com/cdn/shop/files/metallic_grey.webp?v=1757050338',
      'https://shop.yamaha-motor-india.com/cdn/shop/files/r15m_carbon.png?v=1757050338'
    ],
    specs: { Engine: '155cc', Power: '18.4 PS', Torque: '14.2 Nm', Mileage: '48 kmpl', Transmission: '6 Speed', Weight: '141 kg', Tank: '11 L' },
    highlights: ['155cc liquid cooled engine', 'Variable Valve Actuation', 'Quick shifter', 'Dual channel ABS', 'Traction control system', 'Assist and slipper clutch', 'LED headlamp and tail lamp'],
    overview: 'Built for riders who want track precision with daily usability. R15M brings aerodynamic bodywork, connected ownership and predictable control into a sharp supersport package.'
  },
  {
    id: 'mt15',
    name: 'Yamaha MT-15',
    short: 'MT-15',
    tag: 'The Dark Warrior',
    price: '1,68,400',
    status: 'In Stock',
    images: [
      'https://shop.yamaha-motor-india.com/cdn/shop/files/ICE_STORM_DLX.webp?v=1754026443',
      'https://shop.yamaha-motor-india.com/cdn/shop/products/METALLICBLACK_312f6ed1-ab19-478d-b7b5-ac97de82d66b.webp?v=1754026443'
    ],
    specs: { Engine: '155cc', Power: '18.4 PS', Torque: '14.1 Nm', Mileage: '49 kmpl' },
    highlights: ['LED projector headlamp', 'Upside-down fork', 'Assist and slipper clutch', 'Y-Connect enabled']
  },
  {
    id: 'fzx',
    name: 'Yamaha FZ-X',
    short: 'FZ-X',
    tag: 'Ride Free. Ride Proud.',
    price: '1,36,800',
    status: 'Low Stock',
    images: [
      'https://shop.yamaha-motor-india.com/cdn/shop/files/METALLICBLACK.png?v=1752470821',
      'https://shop.yamaha-motor-india.com/cdn/shop/files/YamahaFZXTitanium3Qtr01107.png?v=1752170477'
    ],
    specs: { Engine: '149cc', Power: '12.4 PS', Torque: '13.3 Nm', Mileage: '48 kmpl' },
    highlights: ['Neo-retro design', 'Bluetooth console', 'LED headlamp', 'Upright comfort']
  },
  {
    id: 'rayzr',
    name: 'Yamaha RayZR 125',
    short: 'RayZR 125',
    tag: 'The Street Rally Spirit',
    price: '86,730',
    status: 'In Stock',
    images: [
      'https://shop.yamaha-motor-india.com/cdn/shop/files/matte_grey.webp?v=1755149351',
      'https://shop.yamaha-motor-india.com/cdn/shop/files/rayzr-green.webp?v=1755149351'
    ],
    specs: { Engine: '125cc', Power: '8.2 PS', Torque: '10.3 Nm', Mileage: '58 kmpl' },
    highlights: ['Hybrid assist', 'Smart motor generator', 'Unified braking', 'Lightweight body']
  }
];

const parts = [
  { name: 'Oil Filter', model: 'For R15M', price: '450', status: 'In Stock', tone: 'green', action: 'Buy Now', kind: 'oil' },
  { name: 'Brake Pad (Front)', model: 'For R15M', price: '850', status: 'Coming in 2 Days', tone: 'blue', action: 'Pre-Order', kind: 'brake' },
  { name: 'Chain Kit', model: 'For MT-15', price: '2,150', status: 'Coming in 5 Days', tone: 'amber', action: 'Pre-Order', kind: 'chain' },
  { name: 'Air Filter', model: 'For FZ-X', price: '520', status: 'Out of Stock', tone: 'red', action: 'Notify Me', kind: 'filter' },
  { name: 'Spark Plug', model: 'For All Models', price: '180', status: 'Ordered from Yamaha', tone: 'violet', action: 'Track Order', kind: 'plug' }
];

const pageMeta = {
  '/splash': ['Splash Screen', Sparkles, 'Brand-first loading moment that confirms the Yamaha showroom app is starting.', 'Auto routes into Home after brand animation and bike reveal.', 'Continue to Home, Login, or Explore Models.', 'Logo glow, bike float, progress rail and soft glass shimmer.'],
  '/login': ['Login', LockKeyhole, 'Secure returning customer entry point.', 'Customer enters phone or email, then moves to OTP or dashboard.', 'Login, forgot password, create account.', 'Focused card lift, field glow, role buttons fade upward.'],
  '/register': ['Register', UserPlus, 'New customer onboarding for bookings, invoices and service history.', 'User adds profile, vehicle interest and contact details before OTP.', 'Create account, verify OTP, switch to login.', 'Step card slides and success pulse.'],
  '/forgot-password': ['Forgot Password', KeyRound, 'Account recovery without calling the dealership.', 'User requests reset code, verifies OTP, then sets a new password.', 'Send OTP, back to login.', 'Input highlight and confirmation toast motion.'],
  '/otp-verification': ['OTP Verification', ShieldCheck, 'Confirms identity for login, registration and payment-sensitive actions.', 'User enters 6 digit code, can resend, then continues.', 'Verify OTP, resend code.', 'Digit boxes pulse and progress ring completes.'],
  '/': ['Home', Home, 'Premium landing page for model discovery, service and genuine parts.', 'User scans hero, opens model cards, books test ride or service.', 'Explore models, book test ride, book service, buy parts.', 'Hero image depth, bike float, glass cards reveal on scroll.'],
  '/bike-listing': ['Bike Listing', Bike, 'Catalogue view for all Yamaha models with filters and comparison.', 'Filter by segment, price, mileage or availability, then open details.', 'Filter, compare, view details, wishlist.', 'Cards stagger in and hover with lift.'],
  '/bike-details': ['Bike Details', Gauge, 'Full model description page matching the provided model details card.', 'User reviews images, colors, highlights and specs, then books.', 'Book test ride, view EMI, book now, download brochure.', 'Shimmer card, color selection glow.'],
  '/compare-bikes': ['Compare Bikes', SlidersHorizontal, 'Side-by-side decision support for two to four bikes.', 'Customer selects models and compares price, engine, power and features.', 'Add bike, swap, book preferred model.', 'Column transitions and highlighted spec differences.'],
  '/spare-parts': ['Spare Parts', Package, 'Genuine parts catalogue with availability status examples.', 'Search or filter by model/category, add available items or pre-order.', 'Search, filter, buy, pre-order, track order.', 'Status pills pulse, part cards lift, cart buttons glow.'],
  '/part-details': ['Part Details', Package, 'Detailed view for a specific genuine Yamaha part.', 'User checks compatibility, fitment, price and availability before buying.', 'Buy now, add to cart, check dealer stock.', 'Image zoom, compatibility chips animate in.'],
  '/service-booking': ['Service Booking', Wrench, 'Guided workshop booking screen inspired by the reference flow.', 'Pick service, choose slot, enter details and continue to payment.', 'Select service, choose slot, continue.', 'Step tracker, calendar selection, slot highlight.'],
  '/slot-selection': ['Slot Selection', Clock, 'Focused date and technician availability picker.', 'User selects preferred dealer, date, time and service advisor.', 'Confirm slot, change dealer.', 'Calendar dates ripple and available slots slide in.'],
  '/payment': ['Payment', CreditCard, 'Checkout for booking amounts, spare parts and service estimates.', 'Customer reviews amount, selects method and pays securely.', 'Pay now, apply coupon, view invoice.', 'Card scan sheen and success check transition.'],
  '/booking-success': ['Booking Success', Check, 'Confirmation screen after booking, payment or appointment.', 'User receives reference number and next steps.', 'Download receipt, track booking, go home.', 'Checkmark burst, reference card glow.'],
  '/test-ride-booking': ['Test Ride Booking', CalendarCheck, 'Dedicated test ride appointment flow.', 'Select model, dealer, riding slot and rider documents.', 'Book test ride, call dealer.', 'Bike preview floats with step progress.'],
  '/appointment-booking': ['Appointment Booking', MapPin, 'Showroom visit appointment for sales consultation.', 'Customer picks purpose, dealer, executive and time.', 'Book appointment, get directions.', 'Dealer card and map pin animate.'],
  '/customer-dashboard': ['Customer Dashboard', User, 'Personal ownership cockpit for bookings, service and offers.', 'User checks active bikes, upcoming visits, invoices and rewards.', 'Track service, view invoice, reorder parts.', 'Metric tiles count up and activity feed slides.'],
  '/service-history': ['Service History', ClipboardCheck, 'Timeline of completed and upcoming maintenance.', 'User opens job cards, invoices and technician notes.', 'View job card, download invoice, book repeat service.', 'Timeline markers illuminate on entry.'],
  '/invoices': ['Invoices', ReceiptText, 'Payments and tax invoice library.', 'User filters by booking, service or parts and downloads receipts.', 'Download PDF, pay due, email invoice.', 'Rows highlight and amount cards settle in.'],
  '/notifications': ['Notifications', Bell, 'Central alert feed for bookings, offers and service reminders.', 'User reviews alerts and marks important ones as read.', 'Mark read, open detail, manage alerts.', 'Notification cards cascade with unread pulse.'],
  '/blogs': ['Blogs', Newspaper, 'Yamaha stories, technology explainers and riding inspiration.', 'User filters categories, opens posts and related videos.', 'Read article, save, share.', 'Feature story pans and category tabs slide.'],
  '/community': ['Community', Users, 'Rider community feed for events, meetups and owner stories.', 'Customer joins rides, comments and follows local Yamaha groups.', 'Join ride, post story, follow group.', 'Story cards flip gently and counters animate.'],
  '/riding-videos': ['Riding Videos', PlayCircle, 'Video hub for rider experiences and Yamaha experiments.', 'User watches featured videos and saves training clips.', 'Watch video, save, share.', 'Play overlay pulse and video cards scale on hover.'],
  '/profile': ['Profile', User, 'Customer identity, vehicles and preferred dealer settings.', 'User edits personal details and saved Yamaha vehicles.', 'Edit profile, add vehicle, update dealer.', 'Avatar ring and form sections fade in.'],
  '/wishlist': ['Wishlist', Heart, 'Saved bikes, accessories and spare parts.', 'User compares saved items or moves products to cart.', 'Compare, remove, book, add to cart.', 'Heart states pop and saved cards reorder smoothly.'],
  '/settings': ['Settings', Settings, 'Preferences for account, privacy, theme and communication.', 'User configures notifications, security and app appearance.', 'Save preferences, change password.', 'Toggle switches glide and save state pulses.'],
  '/contact': ['Contact', Contact, 'Dealer contact and support escalation surface.', 'User finds phone, WhatsApp, email, location and support form.', 'Call, message, get directions, submit ticket.', 'Map marker glow and support card reveal.'],
  '/about': ['About', ShieldCheck, 'Brand and dealer trust page.', 'User learns about dealership values, Yamaha promise and services.', 'Explore models, contact dealer.', 'Milestones slide and counters count up.'],
  '/gallery': ['Gallery', ImageIcon, 'Visual showroom of bikes, events, deliveries and service facilities.', 'User browses albums and opens large image previews.', 'Open image, filter album, share.', 'Masonry cards scale with soft parallax.']
};

const navPages = ['/', '/bike-listing', '/bike-details', '/spare-parts', '/service-booking', '/blogs', '/contact'];
const allRoutes = Object.keys(pageMeta);

const pageStories = {
  '/splash': {
    intro: 'A splash screen should feel short and premium, like the showroom lights coming on before the bike rolls forward. It reassures the customer that the Yamaha experience is loading, then gets out of the way quickly.',
    highlights: ['Animated Yamaha mark with rev pulse', 'Skip option for returning users', 'Preload home, model and booking assets'],
    guide: ['Show the brand for 1.5 seconds', 'Detect saved login state', 'Route to Home or Dashboard'],
    recommendations: ['Keep it fast on mobile networks', 'Use the same loading style before payment confirmation', 'Avoid long intro videos for repeat visits']
  },
  '/login': {
    intro: 'The login page should feel calm, not like a form dumped on the user. A rider may be opening it to check a service update, download an invoice or track a part order, so the copy explains why signing in is useful.',
    highlights: ['Phone or email login', 'OTP-ready flow', 'Quick links for register and forgot password'],
    guide: ['Enter phone or email', 'Verify with password or OTP', 'Land directly on the customer dashboard'],
    recommendations: ['Remember preferred dealer after login', 'Show recent booking hint for returning users', 'Offer WhatsApp support if OTP is delayed']
  },
  '/register': {
    intro: 'Registration is written like a quick showroom introduction. The customer adds contact details, the Yamaha they are interested in, and the nearest dealer so later bookings feel personal.',
    highlights: ['Vehicle interest capture', 'Preferred Blue Square dealer', 'Consent and communication preferences'],
    guide: ['Add your name and phone', 'Pick a model or scooter family', 'Verify OTP and continue'],
    recommendations: ['Ask only what is needed first', 'Let users add vehicles later', 'Use soft validation instead of harsh error states']
  },
  '/forgot-password': {
    intro: 'This page helps the customer recover access without anxiety. The tone stays simple: enter the registered phone or email and the system will send a secure verification code.',
    highlights: ['Phone or email recovery', 'Masked account preview', 'Back-to-login shortcut'],
    guide: ['Request reset code', 'Verify OTP', 'Set the new password'],
    recommendations: ['Show resend timer clearly', 'Explain that dealer staff cannot see passwords', 'Keep support contact visible']
  },
  '/otp-verification': {
    intro: 'OTP verification is used at important moments like login, profile changes and payments. It should feel secure but lightweight, with a clear resend path and a visible next step.',
    highlights: ['Six digit code entry', 'Resend countdown', 'Device trust option'],
    guide: ['Check SMS or email', 'Enter the code', 'Continue to the requested page'],
    recommendations: ['Auto-focus the next digit', 'Support paste from clipboard', 'Show which phone/email received the OTP']
  },
  '/bike-listing': {
    intro: 'This is the real discovery floor. Instead of only showing cards, customers get segment filters, everyday riding notes, finance hints and a compare tray similar to large manufacturer sites.',
    highlights: ['R Series, MT, FZ and Scooter filters', 'Add up to three bikes to compare', 'Price, mileage and availability at a glance'],
    guide: ['Start with how you ride', 'Shortlist two or three models', 'Open details or book a test ride'],
    recommendations: ['Show “best for city” and “best for highway” tags', 'Keep compare tray sticky', 'Add Blue Square availability per city']
  },
  '/compare-bikes': {
    intro: 'Comparison should help a customer make a relaxed decision. It explains which bike fits which type of rider instead of presenting only numbers.',
    highlights: ['Spec-by-spec table', 'Riding personality notes', 'Recommended model callout'],
    guide: ['Pick two or three Yamaha models', 'Compare performance, comfort and price', 'Book the one that feels right'],
    recommendations: ['Highlight meaningful differences', 'Keep brochure links next to each model', 'Show estimated EMI under each price']
  },
  '/part-details': {
    intro: 'Part details should educate the owner. Customers often ask why genuine parts matter, so the page explains fitment, life, warranty confidence and when the part usually needs attention.',
    highlights: ['Compatibility by model', 'Dealer stock and ETA', 'Genuine part quality notes'],
    guide: ['Confirm your model', 'Check availability', 'Buy, pre-order or ask dealer to fit it'],
    recommendations: ['Add fitment warning for incompatible models', 'Show installation labor estimate', 'Include related consumables like Yamalube']
  },
  '/slot-selection': {
    intro: 'Slot selection is where convenience matters most. The customer sees real workshop rhythm: morning slots for quick jobs, afternoon slots for bigger checks and advisor availability.',
    highlights: ['Date picker', 'Live workshop slots', 'Dealer and technician preference'],
    guide: ['Choose dealer', 'Select date', 'Reserve the most convenient slot'],
    recommendations: ['Show expected service duration', 'Indicate pick-up/drop availability', 'Mention holiday closures early']
  },
  '/payment': {
    intro: 'The payment page should feel trustworthy and tidy. It shows what the customer is paying for, what happens after payment, and where the invoice will be stored.',
    highlights: ['Booking amount summary', 'UPI/card/netbanking options', 'Coupon and wallet area'],
    guide: ['Review amount', 'Choose payment method', 'Confirm and save invoice'],
    recommendations: ['Keep taxes and fees transparent', 'Show refund policy for bookings', 'Never hide payment failure recovery']
  },
  '/booking-success': {
    intro: 'Success screens should give closure. The customer should immediately know the reference number, dealer contact, date, next step and where to track everything later.',
    highlights: ['Booking ID', 'Dealer phone and map', 'Calendar and invoice shortcuts'],
    guide: ['Save confirmation', 'Add to calendar', 'Track from dashboard'],
    recommendations: ['Show what documents to carry', 'Offer WhatsApp confirmation', 'Suggest related accessories or service tips softly']
  },
  '/test-ride-booking': {
    intro: 'A test ride is usually the moment a buyer becomes serious. This page sets expectations: bring a valid license, arrive ten minutes early, and tell the advisor what kind of riding you normally do.',
    highlights: ['Model and dealer selector', 'License reminder', 'Riding slot preference'],
    guide: ['Choose model', 'Pick dealer and time', 'Confirm test ride'],
    recommendations: ['Ask about preferred riding style', 'Offer comparison after ride', 'Show safety instructions before confirmation']
  },
  '/appointment-booking': {
    intro: 'This is for customers who want a showroom conversation before deciding. It lets them choose whether they need finance help, exchange valuation, accessories or delivery planning.',
    highlights: ['Purpose of visit', 'Sales executive assignment', 'Blue Square location'],
    guide: ['Select visit reason', 'Choose dealer', 'Meet the assigned advisor'],
    recommendations: ['Show parking and directions', 'Allow family visit notes', 'Offer video consultation option']
  },
  '/customer-dashboard': {
    intro: 'The dashboard is the customer’s Yamaha garage. It should feel useful every time they return: bookings, service history, invoices, saved bikes and parts orders in one place.',
    highlights: ['Upcoming bookings', 'Owned and interested vehicles', 'Invoices and reminders'],
    guide: ['Review current status', 'Track service or parts', 'Take next action'],
    recommendations: ['Use friendly reminders', 'Show service due by date and kilometres', 'Surface expiring offers carefully']
  },
  '/service-history': {
    intro: 'Service history is not just an archive. It gives confidence that the bike is cared for properly and helps the owner remember what was done last time.',
    highlights: ['Job card timeline', 'Parts replaced', 'Advisor notes and invoices'],
    guide: ['Open a service visit', 'Read technician summary', 'Download invoice or book follow-up'],
    recommendations: ['Show next recommended service', 'Allow feedback after each visit', 'Attach photos for major repairs']
  },
  '/invoices': {
    intro: 'Invoices should be easy to find months later. Customers can filter by bike purchase, service, spare parts or accessories and quickly send a copy to email.',
    highlights: ['Paid and due status', 'PDF download', 'Tax and payment method details'],
    guide: ['Filter invoice type', 'Open invoice', 'Download or pay due amount'],
    recommendations: ['Add invoice search by booking ID', 'Show dealer GST details', 'Keep refund receipts together']
  },
  '/notifications': {
    intro: 'Notifications should not feel noisy. The feed groups important updates like service reminders, payment status, delivery milestones and genuine-part availability.',
    highlights: ['Unread priority cards', 'Booking and stock alerts', 'Offer reminders'],
    guide: ['Scan the latest alert', 'Open the related booking or order', 'Mark it done'],
    recommendations: ['Separate urgent and promotional alerts', 'Let users mute categories', 'Keep WhatsApp and app messages consistent']
  },
  '/blogs': {
    intro: 'The blog page should read like a Yamaha magazine: technology explained in plain language, rider stories, MotoGP learning and simple ownership advice.',
    highlights: ['Technology, Racing and Lifestyle tabs', 'Recommended reads', 'Video companion cards'],
    guide: ['Pick a topic', 'Read the story', 'Save or share it'],
    recommendations: ['Use strong photography', 'Keep articles practical', 'Link relevant bikes and service pages']
  },
  '/community': {
    intro: 'Community gives the website a human side. Riders can find breakfast rides, track days, owner meetups and stories from people using the same machines every day.',
    highlights: ['Local ride calendar', 'Owner posts', 'Rider safety reminders'],
    guide: ['Choose a city group', 'Join an event', 'Share your ride story'],
    recommendations: ['Moderate posts before publishing', 'Show ride difficulty level', 'Include helmet and document reminders']
  },
  '/riding-videos': {
    intro: 'Video content is for customers who want to feel the machine before visiting. It can explain riding posture, braking confidence, feature demos and professional rider experiences.',
    highlights: ['Featured rider video', 'Technology clips', 'Short service explainers'],
    guide: ['Watch featured video', 'Open related bike', 'Book a test ride'],
    recommendations: ['Use captions for mobile viewing', 'Group videos by rider skill level', 'Add service DIY clips carefully']
  },
  '/profile': {
    intro: 'Profile is where the ownership experience becomes personal: contact details, preferred dealer, saved vehicles, communication choices and documents.',
    highlights: ['Personal details', 'Saved Yamaha vehicles', 'Preferred dealer and documents'],
    guide: ['Update contact details', 'Add your current bike', 'Save preferences'],
    recommendations: ['Keep document uploads optional', 'Show data privacy note', 'Make dealer switching simple']
  },
  '/wishlist': {
    intro: 'Wishlist is a soft decision area. A customer can save bikes, parts, accessories and blog stories while they are still comparing options.',
    highlights: ['Saved bikes and parts', 'Compare from wishlist', 'Price and stock reminders'],
    guide: ['Save anything interesting', 'Review later', 'Move to booking or cart'],
    recommendations: ['Notify on price or stock changes', 'Group by model', 'Let users share wishlist with family']
  },
  '/settings': {
    intro: 'Settings should be plain and predictable. It controls alerts, theme, privacy, password, language and service reminder preferences.',
    highlights: ['Notification preferences', 'Security settings', 'Language and theme'],
    guide: ['Choose alert categories', 'Update security', 'Save preferences'],
    recommendations: ['Use toggles with clear labels', 'Confirm sensitive changes with OTP', 'Keep defaults sensible']
  },
  '/contact': {
    intro: 'Contact should feel like a dealer desk, not a dead form. Customers need phone, WhatsApp, email, map, opening hours and a simple reason picker.',
    highlights: ['Dealer contact cards', 'Map and directions', 'Support ticket form'],
    guide: ['Choose the topic', 'Select preferred contact method', 'Send or call directly'],
    recommendations: ['Show response time', 'Route urgent service issues quickly', 'Keep toll-free and dealer numbers visible']
  },
  '/about': {
    intro: 'About builds trust in the dealership and the Yamaha promise. It can talk about Blue Square experience, trained technicians, genuine parts and customer-first service.',
    highlights: ['Dealer story', 'Blue Square experience', 'Service and genuine-parts promise'],
    guide: ['Learn about the showroom', 'Explore services', 'Contact the team'],
    recommendations: ['Use real showroom photography', 'Mention awards and milestones', 'Introduce leadership and service advisors']
  },
  '/gallery': {
    intro: 'Gallery should be more than random images. It shows models, delivery moments, riding events, service bays, accessories and Blue Square atmosphere.',
    highlights: ['Model photography', 'Owner deliveries', 'Service and event albums'],
    guide: ['Browse by album', 'Open detail image', 'Share or save inspiration'],
    recommendations: ['Use consistent image ratios', 'Add captions with context', 'Keep event albums fresh']
  }
};

const defaultStory = {
  intro: 'This screen now behaves like a proper website page: a short friendly explanation, supporting details, next steps and useful recommendations rather than a plain list of key points.',
  highlights: ['Clear customer context', 'Helpful microcopy', 'Next-step actions'],
  guide: ['Understand the screen', 'Review the details', 'Continue with the next action'],
  recommendations: ['Keep copy human and specific', 'Use images where decisions need confidence', 'Make primary actions obvious']
};

const buyerGuideTiles = [
  ['Performance', 'For riders who care about acceleration, braking feel and confident highway overtakes.', img.racing],
  ['Style', 'For customers choosing a bike that matches personality, city presence and everyday comfort.', img.road],
  ['Reliability', 'For owners who want predictable service, genuine parts and long-term peace of mind.', img.service],
  ['Technology', 'For riders comparing connected consoles, ABS, traction control and smart service reminders.', img.gallery]
];

function Button({ children, to, ghost = false, icon: Icon, ...props }) {
  const cls = ghost ? 'btn ghost' : 'btn';
  const content = <>{Icon && <Icon size={17} />}<span>{children}</span></>;
  return to ? <Link className={cls} to={to} {...props}>{content}</Link> : <button className={cls} {...props}>{content}</button>;
}

function TopNav() {
  const [open, setOpen] = React.useState(false);
  return (
    <header className="top-nav">
      <Link to="/" className="brand"><span className="yamaha-mark">Y</span><b>YAMAHA</b></Link>
      <button className="icon-btn nav-menu" onClick={() => setOpen(!open)} aria-label="Open menu">{open ? <X /> : <Menu />}</button>
      <nav className={open ? 'open' : ''}>
        {navPages.map((path) => {
          const [label] = pageMeta[path];
          return <NavLink key={path} to={path} onClick={() => setOpen(false)}>{label === 'Home' ? 'Home' : label.replace('Bike ', '')}</NavLink>;
        })}
      </nav>
      <div className="nav-actions"><Search size={18} /><User size={18} /><ShoppingCart size={18} /></div>
    </header>
  );
}

function Shell({ children }) {
  return (
    <>
      <TopNav />
      <main className="page">{children}</main>
      <MobileDock />
    </>
  );
}

function MobileDock() {
  return (
    <nav className="mobile-dock">
      {['/', '/bike-listing', '/service-booking', '/spare-parts', '/profile'].map((path) => {
        const [label, Icon] = pageMeta[path];
        return <NavLink key={path} to={path}><Icon size={17} /><span>{label.split(' ')[0]}</span></NavLink>;
      })}
    </nav>
  );
}

function Glass({ children, className = '' }) {
  return <section className={`glass ${className}`}>{children}</section>;
}

function ScreenFrame({ path, children, heroImage }) {
  const [title, Icon, purpose, flow, actions, animation] = pageMeta[path];
  return (
    <Shell>
      <div className="screen-head glass">
        <div>
          <p className="eyebrow">Phase 1 - Customer Website</p>
          <h1>{title}</h1>
          <p>{purpose}</p>
        </div>
        <div className="screen-icon"><Icon size={34} /></div>
      </div>
      <div className="screen-grid">
        <div className="screen-main">
          {children || <GenericScreen path={path} image={heroImage} />}
          <RichPageDetails path={path} />
        </div>
        {/* <Callouts purpose={purpose} flow={flow} actions={actions} animation={animation} /> */}
      </div>
    </Shell>
  );
}

/*
function Callouts({ purpose, flow, actions, animation }) {
  const rows = [['Purpose', purpose], ['User Flow', flow], ['Primary Actions', actions], ['Animation', animation]];
  return (
    <aside className="callouts glass">
      <h3>Screen Notes</h3>
      {rows.map(([label, text]) => <div className="callout" key={label}><b>{label}</b><p>{text}</p></div>)}
    </aside>
  );
}
*/

function BikeImage({ bike = bikes[0], large = false }) {
  return (
    <div className={`bike-image ${large ? 'large' : ''}`}>
      <img src={bike.images[0]} alt={bike.name} />
    </div>
  );
}

function HomePage() {
  return (
    <Shell>
      <Glass className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Yamaha Blue Square Experience</p>
          <h1>LIVE IN THE <span>RACING SPIRIT</span></h1>
          <p>Explore Yamaha models, genuine parts, service bookings, rider stories and dealership support from one polished customer website.</p>
          <div className="actions"><Button to="/bike-listing" icon={Bike}>Explore Models</Button><Button to="/test-ride-booking" ghost icon={CalendarCheck}>Book Test Ride</Button></div>
        </div>
        <BikeImage bike={bikes[0]} large />
        <div className="hero-metrics">
          <Metric label="R15M" value="18.4 PS" />
          <Metric label="Service" value="4 Slots" />
          <Metric label="Parts" value="Live Stock" />
          <Metric label="Rating" value="4.8" />
        </div>
      </Glass>
      <QuickActions />
      <BuyerGuideBand />
      <SectionTitle title="Explore Our Top Models" to="/bike-listing" />
      <div className="bike-grid">{bikes.map((bike) => <BikeCard bike={bike} key={bike.id} />)}</div>
      <OwnershipSection />
      <div className="home-showcase">
        <StoryCard title="Yamaha Blogs" copy="Technology stories, MotoGP learning and ownership guides." image={img.racing} to="/blogs" />
        <StoryCard title="Rider Experiences" copy="Professional riders, track sessions, long rides and community meetups." image={img.road} to="/riding-videos" />
        {/* <Glass className="mini-panel"><h3>Screen Notes</h3><CalloutMini path="/" /></Glass> */}
      </div>
      <RichPageDetails path="/" />
    </Shell>
  );
}

function BuyerGuideBand() {
  return (
    <section className="buyer-guide">
      {buyerGuideTiles.map(([title, copy, image]) => (
        <Link to="/compare-bikes" className="guide-tile" key={title} style={{ backgroundImage: `url(${image})` }}>
          <span>{title}</span>
          <p>{copy}</p>
        </Link>
      ))}
    </section>
  );
}

function OwnershipSection() {
  return (
    <section className="ownership-grid">
      <Glass className="editorial-card">
        <p className="eyebrow">Getting Started</p>
        <h2>Choose the Yamaha that fits your normal day, not only your dream ride.</h2>
        <p>Start with where you ride most: office traffic, weekend highways, college runs or long Sunday rides. Then compare comfort, engine character, mileage, seat height, service cost and how soon the dealer can deliver your color.</p>
        <div className="actions"><Button to="/compare-bikes">Compare Now</Button><Button to="/appointment-booking" ghost>Talk to Advisor</Button></div>
      </Glass>
      <Glass className="support-card">
        <h3>Recommended Content</h3>
        {['Blue Square showroom experience', 'Virtual store walk-through', 'Owner manual and brochure downloads', 'Yamalube and genuine parts guide'].map((item) => <p key={item}><Check size={15} />{item}</p>)}
      </Glass>
    </section>
  );
}

function Metric({ label, value }) {
  return <div className="metric"><small>{label}</small><b>{value}</b></div>;
}

function QuickActions() {
  const actions = [
    ['/test-ride-booking', CalendarCheck, 'Book Test Ride'],
    ['/service-booking', Wrench, 'Book Service'],
    ['/payment', CreditCard, 'EMI Calculator'],
    ['/spare-parts', Package, 'Spare Parts'],
    ['/appointment-booking', MapPin, 'Contact Us']
  ];
  return <div className="quick-actions">{actions.map(([to, Icon, label]) => <Link className="quick glass" to={to} key={label}><Icon /><span>{label}</span></Link>)}</div>;
}

function SectionTitle({ title, to }) {
  return <div className="section-title"><h2>{title}</h2>{to && <Link to={to}>View All</Link>}</div>;
}

function BikeCard({ bike }) {
  return (
    <Glass className="bike-card">
      <BikeImage bike={bike} />
      <div className="card-copy">
        <h3>{bike.short}</h3>
        <p>{bike.tag}</p>
        <strong>Starting from Rs {bike.price}*</strong>
      </div>
      <div className="mini-specs">{Object.entries(bike.specs).slice(0, 3).map(([k, v]) => <span key={k}><small>{k}</small>{v}</span>)}</div>
      <Button to="/bike-details">View Details</Button>
    </Glass>
  );
}

function StoryCard({ title, copy, image, to }) {
  return (
    <Link to={to} className="story-card glass">
      <img src={image} alt={title} />
      <div><p className="eyebrow">Yamaha</p><h3>{title}</h3><p>{copy}</p></div>
      <ChevronRight />
    </Link>
  );
}

function CalloutMini({ path }) {
  const [, , purpose, flow, actions, animation] = pageMeta[path];
  return <div className="mini-notes"><p><b>Purpose:</b> {purpose}</p><p><b>Flow:</b> {flow}</p><p><b>Actions:</b> {actions}</p><p><b>Animation:</b> {animation}</p></div>;
}

function BikeDetailsPage() {
  const bike = bikes[0];
  const [, , purpose, flow, actions, animation] = pageMeta['/bike-details'];
  return (
    <Shell>
      <div className="model-title">MODEL DETAILS CARD</div>
      <div className="model-card glass">
        <div className="model-left">
          <div className="model-header">
            <div>
              <h1>{bike.name}</h1>
              <p>{bike.tag}</p>
              <h2>Rs {bike.price}*</h2>
              <div className="status-line"><span className="pill green">{bike.status}</span><span className="pill amber">{bike.finance}</span></div>
            </div>
            <div className="model-tools"><Gauge /><Bike /><Wrench /><Users /></div>
          </div>
          <BikeImage bike={bike} large />
          <div className="thumb-row">{bike.images.map((src) => <img src={src} alt="R15M thumbnail" key={src} />)}</div>
          <p className="color-label">Color: <b>{bike.color}</b></p>
          <div className="color-row"><span /><span /><span /><span /><span /><span /></div>
          <div className="actions"><Button to="/test-ride-booking">Book Test Ride</Button><Button to="/payment" ghost>View EMI Options</Button></div>
          <Glass className="overview-box"><h3>Overview</h3><p>{bike.overview}</p><Button to="/payment">Book Now</Button></Glass>
        </div>
        <aside className="model-side">
          <Glass className="side-card"><h3>Key Highlights</h3>{bike.highlights.map((h) => <p key={h}><Check size={15} />{h}</p>)}</Glass>
          <Glass className="side-card"><h3>Specifications</h3>{Object.entries(bike.specs).map(([k, v]) => <p key={k}><span>{k}</span><b>{v}</b></p>)}</Glass>
          <Button ghost to="/gallery">Download Brochure</Button>
        </aside>
      </div>
      <ModelDetailsExtra />
      <Callouts purpose={purpose} flow={flow} actions={actions} animation={animation} />
    </Shell>
  );
}

function ModelDetailsExtra() {
  return (
    <div className="rich-details model-extra">
      <Glass className="detail-copy-card">
        <p className="eyebrow">Rider Notes</p>
        <h2>Not just specs: what the R15M feels like in daily ownership</h2>
        <p>The R15M is for riders who enjoy a committed, sporty feel. It is sharp in corners, stable under braking and happiest when the rider wants a connected, track-inspired posture. For city use, the assist and slipper clutch, predictable throttle and Yamaha service support make it easier to live with than the aggressive design suggests.</p>
      </Glass>
      <Glass className="info-list-card">
        <h3>Best For</h3>
        {['College and office riders who still want weekend excitement', 'Riders upgrading from 125cc or 150cc commuters', 'Customers who care about design, control and technology'].map((item) => <p key={item}><Check size={15} />{item}</p>)}
      </Glass>
      <Glass className="info-list-card">
        <h3>Ask The Dealer</h3>
        {['On-road price and finance plan for your city', 'Available colors and delivery timeline', 'First service date, Yamalube grade and warranty coverage'].map((item, index) => <p key={item}><span>{index + 1}</span>{item}</p>)}
      </Glass>
      <Glass className="info-list-card wide">
        <h3>Before You Book</h3>
        {['Take a test ride to confirm riding posture', 'Compare R15M with MT-15 if comfort is a priority', 'Save brochure and EMI estimate for family discussion'].map((item) => <p key={item}><Sparkles size={15} />{item}</p>)}
      </Glass>
    </div>
  );
}

function SparePartsPage() {
  const [, , purpose, flow, actions, animation] = pageMeta['/spare-parts'];
  return (
    <Shell>
      <div className="parts-layout">
        <div>
          <div className="model-title">SPARE PART - AVAILABILITY STATUS EXAMPLES</div>
          <Glass className="parts-board">
            <div className="parts-toolbar">
              <label className="search-field"><Search size={18} /><input placeholder="Search genuine parts..." /></label>
              <select><option>Category</option><option>Engine</option><option>Brake</option><option>Body Parts</option></select>
              <select><option>Bike Model</option><option>R15M</option><option>MT-15</option><option>FZ-X</option></select>
              <select><option>Availability</option><option>In Stock</option><option>Pre Order</option></select>
            </div>
            <div className="part-grid">{parts.map((part) => <PartCard part={part} key={part.name} />)}</div>
          </Glass>
          <Glass className="quick-strip">
            <h3>QUICK ACTIONS <span>(Glass Cards)</span></h3>
            <QuickActions />
          </Glass>
          <PartsEducation />
        </div>
        <Callouts purpose={purpose} flow={flow} actions={actions} animation={animation} />
      </div>
    </Shell>
  );
}

function PartsEducation() {
  return (
    <div className="parts-education">
      <Glass className="detail-copy-card">
        <p className="eyebrow">Genuine Parts Guide</p>
        <h2>Small parts make a big difference when they fit exactly right.</h2>
        <p>Genuine Yamaha consumables are built around the bike’s engine, braking and filtration requirements. The page explains availability in normal language so a customer knows whether to buy today, pre-order, ask for a dealer fitment or simply track an incoming part.</p>
      </Glass>
      {[
        ['Oil Filter', 'Usually checked during periodic service. A fresh filter helps keep the oil circuit clean and protects engine life.'],
        ['Brake Pad', 'Replace when bite feels weak, noise increases or the service advisor confirms the pad has reached its wear limit.'],
        ['Air Filter', 'Dusty riding can clog filters early. A genuine filter helps maintain air flow, mileage and throttle response.']
      ].map(([title, copy]) => <Glass className="education-card" key={title}><h3>{title}</h3><p>{copy}</p></Glass>)}
    </div>
  );
}

function PartCard({ part }) {
  return (
    <div className="part-card">
      <div><h3>{part.name}</h3><p>{part.model}</p></div>
      <PartVisual kind={part.kind} />
      <strong>Rs {part.price}</strong>
      <span className={`availability ${part.tone}`}>{part.status}</span>
      <Button ghost to="/part-details">{part.action}</Button>
    </div>
  );
}

function PartVisual({ kind }) {
  return <div className={`part-visual ${kind}`} aria-label={`${kind} illustration`}><i /><i /><i /></div>;
}

function ServiceBookingPage() {
  return (
    <ScreenFrame path="/service-booking">
      <div className="service-grid">
        <Glass className="service-card">
          <Stepper labels={['Select Service', 'Choose Slot', 'Your Details', 'Payment']} />
          <div className="service-cols">
            <div><h3>Select Service</h3>{['General Service Rs 550', 'Full Service Rs 1,100', 'Engine Checkup Rs 840', 'Brake Service Rs 690'].map((s, i) => <button className={i === 0 ? 'choice active' : 'choice'} key={s}>{s}</button>)}</div>
            <div><h3>Select Date & Time</h3><CalendarMock /><SlotGrid /></div>
          </div>
          <div className="booking-bar"><span><b>General Service</b><small>May 21, 2026 at 11:00 AM</small></span><Button to="/payment">Continue</Button></div>
        </Glass>
      </div>
    </ScreenFrame>
  );
}

function Stepper({ labels }) {
  return <div className="stepper">{labels.map((label, i) => <span className={i === 0 ? 'active' : ''} key={label}><b>{i + 1}</b><small>{label}</small></span>)}</div>;
}

function CalendarMock() {
  return <div className="calendar">{Array.from({ length: 28 }, (_, i) => <button className={i === 22 ? 'selected' : ''} key={i}>{i + 1}</button>)}</div>;
}

function SlotGrid() {
  return <div className="slot-grid">{['09:00 AM', '11:00 AM', '01:00 PM', '03:00 PM', '05:00 PM'].map((s, i) => <button className={i === 1 ? 'active' : ''} key={s}>{s}</button>)}</div>;
}

function GenericScreen({ path, image }) {
  const [title, Icon] = pageMeta[path];
  const selectedBike = title.includes('Compare') ? bikes[1] : bikes[0];
  const story = pageStories[path] || defaultStory;
  return (
    <div className="content-grid">
      <Glass className="feature-panel">
        <div className="feature-media" style={{ backgroundImage: `url(${image || img.road})` }}><Icon size={42} /></div>
        <div className="feature-copy"><p className="eyebrow">Yamaha Customer Flow</p><h2>{title}</h2><p>{story.intro}</p></div>
        <div className="actions"><Button to="/bike-details">Open Details</Button><Button to="/spare-parts" ghost>Genuine Parts</Button></div>
      </Glass>
      <Glass className="interactive-panel">
        <h3>Live Preview</h3>
        <BikeImage bike={selectedBike} />
        <DataRows title={title} />
      </Glass>
      <Glass className="timeline-panel">
        <h3>Customer Journey</h3>
        {['Discover', 'Select', 'Confirm', 'Track'].map((step, i) => <p className="timeline-row" key={step}><span>{i + 1}</span><b>{step}</b><small>{title}</small></p>)}
      </Glass>
    </div>
  );
}

function RichPageDetails({ path }) {
  const story = pageStories[path] || defaultStory;
  return (
    <div className="rich-details">
      <Glass className="detail-copy-card">
        <p className="eyebrow">More Information</p>
        <h2>What this page should help the customer feel</h2>
        <p>{story.intro}</p>
        <p>Real two-wheeler websites do this well when they mix practical decisions with a little lifestyle: compare the machine, understand ownership, find nearby help, then continue without feeling pushed.</p>
      </Glass>
      <Glass className="info-list-card">
        <h3>Useful Details</h3>
        {story.highlights.map((item) => <p key={item}><Check size={15} />{item}</p>)}
      </Glass>
      <Glass className="info-list-card">
        <h3>How It Usually Goes</h3>
        {story.guide.map((item, index) => <p key={item}><span>{index + 1}</span>{item}</p>)}
      </Glass>
      <Glass className="info-list-card wide">
        <h3>Professional Touches To Keep</h3>
        {story.recommendations.map((item) => <p key={item}><Sparkles size={15} />{item}</p>)}
      </Glass>
    </div>
  );
}

function DataRows({ title }) {
  const rows = title.includes('Invoice') ? ['INV-2048 Rs 2,370 Paid', 'INV-2091 Rs 850 Due', 'INV-2114 Rs 450 Paid'] : ['R15M Metallic Blue In Stock', 'MT-15 Ice Fluo Ready', 'FZ-X Matte Copper Low Stock'];
  return <div className="data-rows">{rows.map((r) => <p key={r}><span>{r}</span><ChevronRight size={16} /></p>)}</div>;
}

function AuthScreen({ path }) {
  const navigate = useNavigate();
  const [title, Icon] = pageMeta[path];
  const isOtp = path.includes('otp');
  return (
    <ScreenFrame path={path}>
      <Glass className="auth-card">
        <div className="auth-icon"><Icon /></div>
        <h2>{title}</h2>
        <p>{pageMeta[path][2]}</p>
        {isOtp ? <div className="otp-row">{[1, 2, 3, 4, 5, 6].map((n) => <input key={n} maxLength="1" defaultValue={n < 4 ? n : ''} />)}</div> : <><label>Email or Phone<input placeholder="rahul@example.com" /></label><label>Password<input placeholder="••••••••" type="password" /></label></>}
        <div className="actions"><Button icon={Check} onClick={() => navigate('/customer-dashboard')}>Continue</Button><Button to="/" ghost>Back Home</Button></div>
      </Glass>
    </ScreenFrame>
  );
}

function App() {
  const location = useLocation();
  return (
    <Routes location={location}>
      <Route path="/" element={<HomePage />} />
      <Route path="/bike-details" element={<BikeDetailsPage />} />
      <Route path="/spare-parts" element={<SparePartsPage />} />
      <Route path="/service-booking" element={<ServiceBookingPage />} />
      {['/login', '/register', '/forgot-password', '/otp-verification'].map((path) => <Route key={path} path={path} element={<AuthScreen path={path} />} />)}
      {allRoutes.filter((path) => !['/', '/bike-details', '/spare-parts', '/service-booking', '/login', '/register', '/forgot-password', '/otp-verification'].includes(path)).map((path) => <Route key={path} path={path} element={<ScreenFrame path={path} heroImage={path.includes('gallery') ? img.gallery : path.includes('service') ? img.service : img.road} />} />)}
      <Route path="/products" element={<Navigate to="/bike-listing" replace />} />
      <Route path="/book-service" element={<Navigate to="/service-booking" replace />} />
      <Route path="/book-test-ride" element={<Navigate to="/test-ride-booking" replace />} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}

createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>);
