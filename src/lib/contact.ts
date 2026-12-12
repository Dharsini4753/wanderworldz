import { COMPANY_LOCATION } from "@/data/company-location";

export const CONTACT_INFO = {
  phoneDisplay: "+91 90423 97935",
  telHref: "tel:+919042397935",
  whatsappNumber: "919042397935",
  whatsappUrl: "https://wa.me/919042397935",
  location: COMPANY_LOCATION.address,
  hours: "Mon – Sat · 9:00 AM – 8:00 PM IST",
} as const;

export function buildWhatsAppUrl(message?: string) {
  if (!message) return CONTACT_INFO.whatsappUrl;
  return `${CONTACT_INFO.whatsappUrl}?text=${encodeURIComponent(message)}`;
}
