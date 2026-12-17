import { PHONE_COUNTRIES, getPhoneCountry } from "@/lib/phone";
import { supabase } from "@/lib/supabase";

export interface CustomerProfileDetails {
  fullName: string;
  phone?: string | null | undefined;
  phoneCountryCode?: string | null | undefined;
  bio?: string | null | undefined;
}

export interface CustomerProfileRow {
  id: string;
  full_name: string;
  phone: string | null;
  phone_country_code: string | null;
  bio: string;
}

/** Convert the selector's ISO value (IN) to the stored calling-code format (+91). */
export function storedPhoneCountryCode(countryCode?: string | null, phone?: string | null) {
  const selected = countryCode?.trim() ?? "";
  if (selected.startsWith("+")) return selected;
  if (selected) {
    const dialCode = getPhoneCountry(selected).dialCode;
    if (dialCode) return `+${dialCode}`;
  }

  const trimmedPhone = (phone ?? "").trim();
  const digits = trimmedPhone.replace(/\D/g, "");
  const match = [...PHONE_COUNTRIES]
    .sort((first, second) => second.dialCode.length - first.dialCode.length)
    .find((country) => country.dialCode && digits.startsWith(country.dialCode));
  if (match) return `+${match.dialCode}`;

  const delimitedPrefix = trimmedPhone.match(/^\+(\d{1,3})[\s-]/);
  return delimitedPrefix?.[1] ? `+${delimitedPrefix[1]}` : null;
}

/** Convert a stored calling code back to the ISO value used by PhoneInput. */
export function phoneSelectorCountryCode(storedCode?: string | null, phone = "") {
  const stored = storedCode?.trim() ?? "";
  if (stored && !stored.startsWith("+")) return getPhoneCountry(stored).isoCode;
  const dialCode = stored.replace(/^\+/, "") || storedPhoneCountryCode(undefined, phone)?.slice(1) || "";
  return [...PHONE_COUNTRIES]
    .sort((first, second) => second.dialCode.length - first.dialCode.length)
    .find((country) => country.dialCode === dialCode)?.isoCode ?? "IN";
}

export interface CustomerProfilePayload {
  full_name: string;
  phone?: string | null;
  phone_country_code?: string | null;
  bio?: string;
}

export function buildCustomerProfilePayload(
  details: CustomerProfileDetails,
): CustomerProfilePayload {
  const hasPhoneUpdate = details.phone !== undefined || details.phoneCountryCode !== undefined;
  return {
    full_name: details.fullName.trim(),
    ...(hasPhoneUpdate
      ? {
          phone: details.phone?.trim() || null,
          phone_country_code: storedPhoneCountryCode(details.phoneCountryCode, details.phone),
        }
      : {}),
    ...(details.bio !== undefined ? { bio: details.bio?.trim() ?? "" } : {}),
  };
}

function requireSupabase() {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
}

export async function loadCustomerProfile(userId: string) {
  const client = requireSupabase();
  const { data, error } = await client
    .from("profiles")
    .select("id, full_name, phone, phone_country_code, bio")
    .eq("id", userId)
    .maybeSingle();
  if (error) {
    console.error("Supabase profile load failed", error);
    throw new Error(`Could not load your profile: ${error.message}`);
  }
  return data as CustomerProfileRow | null;
}

/**
 * Save the profile row. A customer who has just signed up can reach this before
 * the signup trigger has created the row, so the row is upserted on its primary
 * key instead of failing when nothing was there to update.
 */
export async function saveCustomerProfile(userId: string, details: CustomerProfileDetails) {
  const client = requireSupabase();
  const payload = buildCustomerProfilePayload(details);

  // The account email only belongs on the row when it is the caller's own.
  const { data: authData } = await client.auth.getUser();
  const sessionUser = authData.user;
  const email = sessionUser && sessionUser.id === userId ? (sessionUser.email ?? null) : null;

  const { data, error } = await client
    .from("profiles")
    .upsert(
      {
        id: userId,
        ...(email ? { email } : {}),
        ...payload,
      },
      { onConflict: "id" },
    )
    .select("id, full_name, phone, phone_country_code, bio")
    .maybeSingle();
  if (error) {
    console.error("Supabase profile save failed", error);
    throw new Error(`Could not save your profile: ${error.message}`);
  }
  if (data) return data as CustomerProfileRow;

  // The upsert succeeded but the row was not returned, which happens when the
  // read-back is filtered by row level security.
  return {
    id: userId,
    full_name: payload.full_name,
    phone: payload.phone ?? null,
    phone_country_code: payload.phone_country_code ?? null,
    bio: payload.bio ?? "",
  };
}
