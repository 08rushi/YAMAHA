export interface ShowroomInfo {
  name: string;
  brandAffiliation: string;
  tagline: string;
  displayAddress: string;
  displayCity: string;
  displayState: string;
  displayHoursWeekday: string;
  displayHoursSunday: string;
  phone: string;
  displayPhone: string;
  whatsapp: string;
  displayWhatsApp: string;
  email: string;
  displayEmail: string;
  isVerified: boolean;
  ownerName: string;
  mapLink: string;
  mapEmbed: string;
  verificationNotice: string;
}

/**
 * Showroom details supplied for the public site.
 * isVerified gates direct contact links; it does not assert Yamaha franchise authorization.
 */
export const SHOWROOM_DETAILS: ShowroomInfo = {
  name: 'Unique Yamaha (Automobiles)',
  brandAffiliation: 'Yamaha Motorcycles & Scooters — Sales, Service & Spares',
  tagline: 'Yamaha Motorcycles & Scooters — Sales, Service & Spares',
  displayAddress: 'Kamal Villa, Near Gokul Nagar, Near SBI Bank & ISKCON Temple, Katraj Kondhwa Road, Gokul Nagar Industrial Area, Pune - 411048',
  displayCity: 'Pune',
  displayState: 'Maharashtra',
  displayHoursWeekday: '10:00 AM - 7:00 PM',
  displayHoursSunday: 'Sunday: Closed',
  phone: '+919881799047',
  displayPhone: '+91 98817 99047',
  whatsapp: '+919881799047',
  displayWhatsApp: '+91 98817 99047',
  email: 'uniqueyamaha@gmail.com',
  displayEmail: 'uniqueyamaha@gmail.com',
  isVerified: true,
  ownerName: 'Vishal Magar',
  mapLink: 'https://www.google.com/maps/search/?api=1&query=18.4499428,73.8777273',
  mapEmbed: 'https://maps.google.com/maps?q=18.4499428,73.8777273&z=16&output=embed',
  verificationNotice: 'Demo preview of the Unique Yamaha (Automobiles) website. Vehicle prices, offers and sample content are illustrative and subject to confirmation by the showroom.'
};

/**
 * Safe link helpers return null if contact is unverified,
 * preventing fabricated wa.me, tel:, or mailto: links.
 */
export const getWhatsAppLink = (message?: string): string | null => {
  if (!SHOWROOM_DETAILS.isVerified || !SHOWROOM_DETAILS.whatsapp.trim()) {
    return null;
  }
  const cleanNumber = SHOWROOM_DETAILS.whatsapp.replace(/\D/g, '');
  if (!cleanNumber) return null;
  const encodedMsg = message ? encodeURIComponent(message) : '';
  return `https://wa.me/${cleanNumber}${encodedMsg ? `?text=${encodedMsg}` : ''}`;
};

export const getPhoneLink = (): string | null => {
  if (!SHOWROOM_DETAILS.isVerified || !SHOWROOM_DETAILS.phone.trim()) {
    return null;
  }
  const cleanNumber = SHOWROOM_DETAILS.phone.replace(/[^\d+]/g, '');
  return cleanNumber ? `tel:${cleanNumber}` : null;
};

export const getEmailLink = (): string | null => {
  if (!SHOWROOM_DETAILS.isVerified || !SHOWROOM_DETAILS.email.trim()) {
    return null;
  }
  return `mailto:${SHOWROOM_DETAILS.email.trim()}`;
};
