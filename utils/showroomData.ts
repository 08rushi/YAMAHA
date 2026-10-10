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
  displayAddress: 'Showroom address to be confirmed',
  displayCity: 'Showroom Location',
  displayState: 'India',
  displayHoursWeekday: 'Visiting hours to be confirmed',
  displayHoursSunday: 'Visiting hours to be confirmed',
  phone: '',
  displayPhone: 'Contact number to be confirmed',
  whatsapp: '',
  displayWhatsApp: 'WhatsApp support to be confirmed',
  email: '',
  displayEmail: 'Contact email to be confirmed',
  isVerified: false,
  verificationNotice: 'Official dealership credentials, showroom address, and contact lines are pending verification and will be published once confirmed.'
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
