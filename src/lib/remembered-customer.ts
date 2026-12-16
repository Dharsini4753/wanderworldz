const STORAGE_KEY = "wwz_last_customer_details";

export type RememberedCustomerDetails = {
  name: string;
  email: string;
  phone: string;
  phoneCountryCode: string;
};

export function readRememberedCustomerDetails(): RememberedCustomerDetails | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    const details = value as Partial<RememberedCustomerDetails>;
    if (typeof details.email !== "string" || !details.email.trim()) return null;
    return {
      name: typeof details.name === "string" ? details.name : "",
      email: details.email,
      phone: typeof details.phone === "string" ? details.phone : "",
      phoneCountryCode:
        typeof details.phoneCountryCode === "string" && details.phoneCountryCode
          ? details.phoneCountryCode
          : "IN",
    };
  } catch {
    return null;
  }
}

export function saveRememberedCustomerDetails(
  details: Partial<RememberedCustomerDetails>,
): void {
  if (typeof window === "undefined") return;
  const email = details.email?.trim();
  if (!email) return;

  const previous = readRememberedCustomerDetails();
  const sameCustomer = previous?.email.toLowerCase() === email.toLowerCase();
  const name = details.name?.trim() || (sameCustomer ? previous.name : "");
  const phone = details.phone?.trim() || (sameCustomer ? previous.phone : "");
  const phoneCountryCode =
    details.phoneCountryCode || (sameCustomer ? previous.phoneCountryCode : "IN");

  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ name, email, phone, phoneCountryCode }),
    );
  } catch {
    // Remembering details is optional; storage restrictions must not block booking.
  }
}
