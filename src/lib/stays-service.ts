import { stays, type StayOption } from "@/data/stays";
import { supabase } from "@/lib/supabase";

export const STAYS_STORAGE_KEY = "wwz_stay_overrides";
export const STAYS_CHANGED_EVENT = "wwz-stays-change";

let initialSupabaseSyncStarted = false;

function persistOverridesToSupabase(overrides: Record<string, StayOption[]>): void {
  if (!supabase) return;
  void supabase
    .from("business_settings")
    .upsert({ id: "default", custom_stays: overrides }, { onConflict: "id" })
    .then(({ error }) => {
      if (error) {
        console.error("Failed to sync stay overrides to Supabase", error);
      }
    });
}

export async function syncStayOverridesFromSupabase(): Promise<Record<string, StayOption[]>> {
  if (!supabase || typeof window === "undefined") {
    try {
      return readOverrides();
    } catch {
      return {};
    }
  }
  const { data, error } = await supabase
    .from("business_settings")
    .select("custom_stays")
    .eq("id", "default")
    .maybeSingle();
  if (error) {
    console.error("Failed to load stay overrides from Supabase", error);
    try {
      return readOverrides();
    } catch {
      return {};
    }
  }
  const remoteRaw = (data as { custom_stays?: unknown } | null)?.custom_stays;
  if (!remoteRaw || typeof remoteRaw !== "object" || Array.isArray(remoteRaw)) {
    try {
      return readOverrides();
    } catch {
      return {};
    }
  }
  const remote = remoteRaw as Record<string, StayOption[]>;
  const nextJson = JSON.stringify(remote);
  const currentJson = window.localStorage.getItem(STAYS_STORAGE_KEY);
  if (currentJson !== nextJson) {
    window.localStorage.setItem(STAYS_STORAGE_KEY, nextJson);
    window.dispatchEvent(new Event(STAYS_CHANGED_EVENT));
  }
  return remote;
}

function readOverrides(): Record<string, StayOption[]> {
  if (typeof window === "undefined") return {};
  if (supabase && !initialSupabaseSyncStarted) {
    initialSupabaseSyncStarted = true;
    void syncStayOverridesFromSupabase();
  }
  const raw = window.localStorage.getItem(STAYS_STORAGE_KEY);
  if (!raw) return {};
  const value: unknown = JSON.parse(raw);
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Saved stay overrides must be an object.");
  }
  return value as Record<string, StayOption[]>;
}

export function getStayOptions(destinationId: string): StayOption[] {
  const defaults = stays[destinationId] ?? [];
  const overrides = readOverrides()[destinationId];
  if (!overrides) return defaults;
  return defaults.map((stay) => {
    const override = overrides.find((item) => item.id === stay.id);
    return override ? { ...stay, ...override } : stay;
  });
}

export function saveStayOptions(destinationId: string, options: StayOption[]): void {
  if (options.length !== 3 || new Set(options.map((option) => option.tier)).size !== 3) {
    throw new Error("Exactly one Budget, Comfort, and Premium stay is required.");
  }
  for (const option of options) {
    if (
      !option.name.trim() ||
      !option.area.trim() ||
      !option.description.trim() ||
      !Number.isInteger(option.estimatedPricePerRoomPerNight) ||
      option.estimatedPricePerRoomPerNight <= 0 ||
      option.estimatedPricePerRoomPerNight % 100 !== 0 ||
      !Array.isArray(option.highlights) ||
      option.highlights.length > 3
    ) {
      throw new Error("Stay details must be complete and prices positive, rounded to 100.");
    }
  }
  const ordered = (["Budget", "Comfort", "Premium"] as const).map(
    (tier) => options.find((option) => option.tier === tier)!,
  );
  const [budget, comfort, premium] = ordered;
  if (
    !budget ||
    !comfort ||
    !premium ||
    budget.estimatedPricePerRoomPerNight >= comfort.estimatedPricePerRoomPerNight ||
    comfort.estimatedPricePerRoomPerNight >= premium.estimatedPricePerRoomPerNight
  ) {
    throw new Error("Stay prices must increase from Budget to Premium.");
  }
  const overrides = readOverrides();
  const nextOverrides = { ...overrides, [destinationId]: ordered };

  window.localStorage.setItem(
    STAYS_STORAGE_KEY,
    JSON.stringify(nextOverrides),
  );
  window.dispatchEvent(new Event(STAYS_CHANGED_EVENT));
  persistOverridesToSupabase(nextOverrides);
}

export function resetStayOptions(destinationId: string): void {
  const overrides = readOverrides();
  delete overrides[destinationId];
  window.localStorage.setItem(STAYS_STORAGE_KEY, JSON.stringify(overrides));
  window.dispatchEvent(new Event(STAYS_CHANGED_EVENT));
  persistOverridesToSupabase(overrides);
}
