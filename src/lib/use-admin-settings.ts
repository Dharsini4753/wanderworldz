import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_ADMIN_SETTINGS,
  readAdminSettings,
  SETTINGS_CHANGED_EVENT,
  type AdminSettings,
} from "@/lib/booking-payments";
import { supabase } from "@/lib/supabase";

/**
 * Business settings are stored in `public.business_settings` as a single row and
 * mirrored into the existing browser cache, so the many synchronous readers of
 * `readAdminSettings()` keep working without a round trip.
 */
const SETTINGS_TABLE = "business_settings";
const SETTINGS_ROW_ID = true;
const SETTINGS_STORAGE_KEY = "wwz_admin_settings";
export const DEFAULT_CANCELLATION_POLICY =
  "Free cancellation up to 3 days before departure; 50% refund thereafter.";

export type CustomDestinationSetting = {
  id: string;
  name: string;
  country: string;
  region?: string;
  category: string;
  rating: number;
  days: number;
  image: string;
  blurb: string;
};

export type LiveAdminSettings = AdminSettings & {
  businessName?: string;
  refundPercent?: number;
  adminName?: string;
  companyPhone?: string;
  companyEmail?: string;
  contactPhone?: string;
  contactEmail?: string;
  customDestinations?: CustomDestinationSetting[];
};

type SettingsRow = Record<string, unknown>;

function withDefaultSettings(patch?: Partial<LiveAdminSettings>): LiveAdminSettings {
  const merged = { ...DEFAULT_ADMIN_SETTINGS, ...patch } as LiveAdminSettings;
  if (!merged.cancellationPolicy?.trim()) {
    merged.cancellationPolicy = DEFAULT_CANCELLATION_POLICY;
  }
  return merged;
}

const toSnakeKey = (key: string) => key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

const toCamelKey = (key: string) => key.replace(/_([a-z0-9])/g, (_, letter: string) => letter.toUpperCase());

/** camelCase settings → snake_case columns. */
function settingsToRow(settings: LiveAdminSettings): SettingsRow {
  const row: SettingsRow = { id: SETTINGS_ROW_ID };
  for (const [key, value] of Object.entries(settings)) {
    if (value !== undefined) row[toSnakeKey(key)] = value;
  }
  return row;
}

/** snake_case columns → partial camelCase settings, ignoring bookkeeping columns. */
function rowToSettings(row: SettingsRow): Partial<LiveAdminSettings> {
  const patch: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    if (key === "id" || key === "created_at" || key === "updated_at") continue;
    patch[toCamelKey(key)] = value;
  }
  return patch as Partial<LiveAdminSettings>;
}

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage?.getItem === "function";
}

function writeSettingsCache(settings: AdminSettings) {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // A full or blocked storage must not stop the settings from applying.
  }
}

async function fetchRemoteSettings(): Promise<Partial<LiveAdminSettings> | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from(SETTINGS_TABLE)
    .select("*")
    .eq("id", SETTINGS_ROW_ID)
    .maybeSingle();
  if (error) {
    console.error("Could not load business settings from Supabase", error);
    return null;
  }
  return data ? rowToSettings(data as SettingsRow) : null;
}

async function pushRemoteSettings(settings: LiveAdminSettings): Promise<string> {
  if (!supabase) return "Supabase is not configured, so the settings were only saved in this browser.";
  const { error } = await supabase
    .from(SETTINGS_TABLE)
    .upsert(settingsToRow(settings), { onConflict: "id" });
  if (!error) return "";
  console.error("Could not save business settings to Supabase", error);
  return error.message;
}

export function useAdminSettings() {
  const [settings, setSettings] = useState<LiveAdminSettings>(() => withDefaultSettings());
  const [error, setError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [loading, setLoading] = useState(false);
  // Set while this hook writes the cache itself, so its own event is not echoed
  // straight back to Supabase.
  const applyingLocallyRef = useRef(false);

  const readLocalSettings = useCallback((): LiveAdminSettings | null => {
    try {
      const next = withDefaultSettings(readAdminSettings());
      setError("");
      return next;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not read saved settings.");
      return null;
    }
  }, []);

  /** Caches and announces settings without sending them back to Supabase. */
  const applySettingsLocally = useCallback((next: LiveAdminSettings) => {
    setSettings(next);
    applyingLocallyRef.current = true;
    writeSettingsCache(next);
    if (typeof window !== "undefined") window.dispatchEvent(new Event(SETTINGS_CHANGED_EVENT));
    // Declared after the dispatch so the handler above sees the flag.
    queueMicrotask(() => {
      applyingLocallyRef.current = false;
    });
  }, []);

  useEffect(() => {
    const cached = readLocalSettings();
    if (cached) setSettings(cached);

    let active = true;
    const loadRemote = async () => {
      if (!supabase) return;
      setLoading(true);
      try {
        const remote = await fetchRemoteSettings();
        if (!active || !remote) return;
        const merged = withDefaultSettings(remote);
        applySettingsLocally(merged);
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadRemote();

    // A save made anywhere in the app updates the cache first, then lands here;
    // pushing it keeps Supabase in step without editing those call sites.
    const handleSaved = () => {
      const next = readLocalSettings();
      if (!next || applyingLocallyRef.current) return;
      setSaveError("");
      void pushRemoteSettings(next).then((message) => {
        if (message) setSaveError(message);
      });
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== SETTINGS_STORAGE_KEY) return;
      const next = readLocalSettings();
      if (next) setSettings(next);
    };

    window.addEventListener(SETTINGS_CHANGED_EVENT, handleSaved);
    window.addEventListener("storage", handleStorage);
    return () => {
      active = false;
      window.removeEventListener(SETTINGS_CHANGED_EVENT, handleSaved);
      window.removeEventListener("storage", handleStorage);
    };
  }, [applySettingsLocally, readLocalSettings]);

  /**
   * Saves a partial change. The cache is updated immediately and the row is
   * written to Supabase; a remote failure is reported through `saveError` but
   * does not undo the local change.
   */
  const saveSettings = useCallback(
    async (patch: Partial<LiveAdminSettings>): Promise<boolean> => {
      const next = withDefaultSettings({ ...settings, ...patch });
      setSaveError("");
      applySettingsLocally(next);
      const message = await pushRemoteSettings(next);
      if (message) setSaveError(message);
      return message === "";
    },
    [applySettingsLocally, settings],
  );

  return { settings, error, saveError, loading, saveSettings };
}
