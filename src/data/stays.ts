import { destinations } from "@/data/travel";
import { supabase } from "@/lib/supabase";

export type StayTier = "Budget" | "Comfort" | "Premium";
export type StayOption = {
  id: string;
  tier: StayTier;
  name: string;
  area: string;
  description: string;
  highlights: string[];
  estimatedPricePerRoomPerNight: number;
  priceSource: "estimate";
};

const highCost = new Set(["santorini", "banff", "amalfi", "faroe", "iceland", "swaraj-dweep", "agatti"]);
const upperCost = new Set(["kyoto", "bali", "hallstatt", "cappadocia", "patagonia", "srinagar", "goa", "marrakech"]);
const lowerCost = new Set(["hampi", "araku-valley", "kaziranga", "bodh-gaya", "chitrakote-falls", "rann-of-kutch", "kurukshetra", "hundru-falls", "neermahal", "nongriat", "vantawng-falls", "dzukou-valley"]);

function ratesFor(destinationId: string): [number, number, number] {
  if (destinationId === "taj-mahal") return [1200, 2800, 6500];
  if (destinationId === "maldives") return [18000, 40000, 85000];
  if (destinationId === "swiss") return [12000, 24000, 48000];
  if (destinationId === "paris") return [9000, 18000, 38000];
  if (destinationId === "dubai") return [7000, 14000, 30000];
  if (destinationId === "kerala-backwaters") return [1800, 3800, 8500];
  if (highCost.has(destinationId)) return [6500, 13500, 28000];
  if (upperCost.has(destinationId)) return [2200, 4800, 10500];
  if (lowerCost.has(destinationId)) return [800, 1600, 3600];
  if (destinationId === "jaipur" || destinationId === "varanasi" || destinationId === "hyderabad" || destinationId === "red-fort-delhi") {
    return [1500, 3200, 7200];
  }
  return [1100, 2400, 5200];
}

function buildStayOptions(destinationId: string, destinationName: string): StayOption[] {
  const [budget, comfort, premium] = ratesFor(destinationId);
  return [
    {
      id: `${destinationId}-budget`,
      tier: "Budget",
      name: "Budget stay near the visitor area",
      area: `Near ${destinationName}`,
      description: "A simple, practical base with essential comforts.",
      highlights: ["Private room", "Essential amenities"],
      estimatedPricePerRoomPerNight: budget,
      priceSource: "estimate",
    },
    {
      id: `${destinationId}-comfort`,
      tier: "Comfort",
      name: "Comfort 3-star stay near the visitor area",
      area: `Near ${destinationName}`,
      description: "A comfortable stay with convenient access to local sights.",
      highlights: ["Private room", "Breakfast option", "Convenient location"],
      estimatedPricePerRoomPerNight: comfort,
      priceSource: "estimate",
    },
    {
      id: `${destinationId}-premium`,
      tier: "Premium",
      name: "Premium stay near the visitor area",
      area: `Near ${destinationName}`,
      description: "A higher-comfort stay with upgraded facilities and service.",
      highlights: ["Private room", "Upgraded amenities", "Enhanced service"],
      estimatedPricePerRoomPerNight: premium,
      priceSource: "estimate",
    },
  ];
}

export const stays: Record<string, StayOption[]> = Object.fromEntries(
  destinations.map((destination) => [
    destination.id,
    buildStayOptions(destination.id, destination.name),
  ]),
);

const CUSTOM_STAYS_STORAGE_KEY = "wwz_custom_stays";
export const CUSTOM_STAYS_CHANGED_EVENT = "wwz-custom-stays-change";

let cachedCustomStays: Record<string, StayOption[]> | null = null;
let staysSyncPromise: Promise<Record<string, StayOption[]>> | null = null;

function isStayTier(value: unknown): value is StayTier {
  return value === "Budget" || value === "Comfort" || value === "Premium";
}

function sanitizeCustomStays(value: unknown): Record<string, StayOption[]> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const result: Record<string, StayOption[]> = {};
  for (const [destinationId, options] of Object.entries(value as Record<string, unknown>)) {
    if (!Array.isArray(options)) continue;
    const cleanOptions = options.filter((option): option is StayOption => {
      if (!option || typeof option !== "object") return false;
      const item = option as Record<string, unknown>;
      return (
        typeof item["id"] === "string" &&
        isStayTier(item["tier"]) &&
        typeof item["name"] === "string" &&
        typeof item["area"] === "string" &&
        typeof item["description"] === "string" &&
        Array.isArray(item["highlights"]) &&
        typeof item["estimatedPricePerRoomPerNight"] === "number" &&
        Number.isFinite(item["estimatedPricePerRoomPerNight"]) &&
        item["priceSource"] === "estimate"
      );
    });
    if (cleanOptions.length > 0) {
      result[destinationId] = cleanOptions;
    }
  }
  return result;
}

function readLocalCustomStays(): Record<string, StayOption[]> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(CUSTOM_STAYS_STORAGE_KEY);
    if (!raw) return {};
    return sanitizeCustomStays(JSON.parse(raw));
  } catch {
    return {};
  }
}

function writeLocalCustomStays(customStays: Record<string, StayOption[]>, notify = true): void {
  cachedCustomStays = customStays;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CUSTOM_STAYS_STORAGE_KEY, JSON.stringify(customStays));
    if (notify) {
      window.dispatchEvent(new Event(CUSTOM_STAYS_CHANGED_EVENT));
    }
  } catch {
    // Ignore storage errors so Supabase persistence remains authoritative.
  }
}

/** Fetch custom stay overrides from Supabase `public.business_settings` (`id = 'default'`). */
export async function syncCustomStaysFromSupabase(): Promise<Record<string, StayOption[]>> {
  if (!supabase) return readLocalCustomStays();
  const { data, error } = await supabase
    .from("business_settings")
    .select("custom_stays")
    .eq("id", "default")
    .maybeSingle();
  if (error) {
    console.error("Failed to load custom stays from Supabase", error);
    return cachedCustomStays ?? readLocalCustomStays();
  }
  const remote = sanitizeCustomStays((data as { custom_stays?: unknown } | null)?.custom_stays);
  const currentSerialized = JSON.stringify(cachedCustomStays ?? readLocalCustomStays());
  const remoteSerialized = JSON.stringify(remote);
  writeLocalCustomStays(remote, currentSerialized !== remoteSerialized);
  return remote;
}

/** Read custom stays from cache/localStorage and refresh from Supabase `business_settings`. */
export function readCustomStays(): Record<string, StayOption[]> {
  const local = cachedCustomStays ?? readLocalCustomStays();
  if (supabase && typeof window !== "undefined" && !staysSyncPromise) {
    staysSyncPromise = syncCustomStaysFromSupabase().finally(() => {
      staysSyncPromise = null;
    });
  }
  return local;
}

/** Save custom stays locally and upsert into Supabase `public.business_settings` (`id = 'default'`). */
export async function saveCustomStays(
  customStays: Record<string, StayOption[]>,
): Promise<Record<string, StayOption[]>> {
  const sanitized = sanitizeCustomStays(customStays);
  writeLocalCustomStays(sanitized);

  if (supabase) {
    const { error } = await supabase
      .from("business_settings")
      .upsert({ id: "default", custom_stays: sanitized }, { onConflict: "id" });
    if (error) {
      console.error("Failed to save custom stays to Supabase", error);
      throw new Error(`Could not save custom stays: ${error.message}`);
    }
  }

  return sanitized;
}
