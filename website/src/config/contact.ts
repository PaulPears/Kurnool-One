/**
 * Centralized Kurnool One Official Contact & Support Numbers
 * Single source of truth across Website, SEO JSON-LD, Footer, Contact, and Legal pages.
 */
export const SUPPORT_CONTACT = {
  email: 'kurnoolone1@gmail.com',

  primaryMobile: {
    digits: '9032245532',
    e164: '+919032245532',
    schema: '+91-9032245532',
    display: '+91 90322 45532',
    waDigits: '919032245532',
  },
  secondMobile: {
    digits: '8555811978',
    e164: '+918555811978',
    schema: '+91-8555811978',
    display: '+91 85558 11978',
  },
  thirdMobile: {
    digits: '7780533086',
    e164: '+917780533086',
    schema: '+91-7780533086',
    display: '+91 77805 33086',
    waDigits: '917780533086',
  },

  /** Compact display string for legal & footer notices */
  allMobilesDisplay: '+91 90322 45532 / +91 85558 11978 / +91 77805 33086',
  whatsappNumbersDisplay: '+91 90322 45532 / +91 77805 33086',
} as const;

export function getPrimaryWhatsAppUrl(message?: string): string {
  const base = `https://wa.me/${SUPPORT_CONTACT.primaryMobile.waDigits}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function getSecondaryWhatsAppUrl(message?: string): string {
  const base = `https://wa.me/${SUPPORT_CONTACT.thirdMobile.waDigits}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
