export const ADMIN_TAB_IDS = [
  "dashboard",
  "explore",
  "packages",
  "bookings",
  "customer-details",
  "customers",
  "wishlist",
  "reviews",
  "feedback",
  "profile",
  "settings",
] as const;

export type AdminTab = (typeof ADMIN_TAB_IDS)[number];

export const isAdminTab = (tab: string): tab is AdminTab => ADMIN_TAB_IDS.some((id) => id === tab);
