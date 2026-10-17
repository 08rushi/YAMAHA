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
  verificationNotice: string;
}

/**
 * Showroom metadata with unverified status.
 * Unverified fields use clean neutral fallback text (no raw bracketed placeholders).
 * isVerified is set to false until exact dealer credentials and contact are verified.
 */
export const SHOWROOM_DETAILS: ShowroomInfo = {
  name: 'Yamaha Showroom & Service',
  brandAffiliation: 'Showroom Affiliation Pending Verification',
  tagline: 'Yamaha Motorcycles & Scooters — Sales, Service & Spares',
  displayAddress: 'Unique Automobiles Yamaha, Katraj - Kondhwa Rd, near ISKCON NVCC, Gokul Nagar Industrial Area, Kondhwa Budruk, Pune, Maharashtra 411048',
  displayCity: 'Pune',
  displayState: 'Maharashtra',
  displayHoursWeekday: '10:00 AM - 6:00 PM',
  displayHoursSunday: 'Sunday: Closed',
  phone: '+919881799047',
  displayPhone: '+919881799047',
  whatsapp: '+919881799047',
  displayWhatsApp: 'WhatsApp support on +919881799047',
  email: 'uniqueyamaha@gmail.com',
  displayEmail: 'uniqueyamaha@gmail.com',
  isVerified: true,
  verificationNotice: 'Showroom premises, visiting hours, and direct customer contact lines are verified for Unique Automobiles (Pune). Official Yamaha authorization status is not independently asserted by this website.'
};

/**
 * Safe link helpers that return null if contact is unverified,
 * preventing any fabricated wa.me, tel:, or mailto: links.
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
