import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_ADMIN_SETTINGS,
  readAdminSettings,
  SETTINGS_CHANGED_EVENT,
  type AdminSettings,
} from "@/lib/booking-payments";
import { supabase } from "@/lib/supabase";

export const DEFAULT_CANCELLATION_POLICY = "Free cancellation up to 3 days before departure; 50% refund thereafter.";

export interface CustomDestinationSetting {
  id: string;
  name: string;
  region?: string;
  country: string;
  category: string;
  price?: string;
  image: string;
  blurb: string;
  desc?: string;
  rating: number;
  days: number;
  tag?: string;
  description?: string;
}

export type ExtendedAdminSettings = AdminSettings & {
  adminName?: string;
  companyPhone?: string;
  contactPhone?: string;
  companyEmail?: string;
  contactEmail?: string;
  customDestinations?: CustomDestinationSetting[];
};

function withDefaults(raw: Partial<ExtendedAdminSettings>): ExtendedAdminSettings {
  return {
    ...DEFAULT_ADMIN_SETTINGS,
    ...raw,
    cancellationPolicy: raw.cancellationPolicy?.trim() || DEFAULT_ADMIN_SETTINGS.cancellationPolicy?.trim() || DEFAULT_CANCELLATION_POLICY,
    customDestinations: Array.isArray(raw.customDestinations) ? raw.customDestinations : [],
  };
}

export function useAdminSettings() {
  const [settings, setSettings] = useState<ExtendedAdminSettings>(() => withDefaults({}));
  const [error, setError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [loading, setLoading] = useState(false);
  const localRef = useRef(false);

  const applyLocal = useCallback((next: ExtendedAdminSettings) => {
    localRef.current = true;
    setSettings(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("wwz_admin_settings", JSON.stringify(next));
      window.dispatchEvent(new Event(SETTINGS_CHANGED_EVENT));
    }
    setTimeout(() => { localRef.current = false; }, 0);
  }, []);

  useEffect(() => {
    try {
      setSettings(withDefaults(readAdminSettings() as Partial<ExtendedAdminSettings>));
    } catch {
      setSettings(withDefaults({}));
    }
    if (!supabase) return;
    setLoading(true);
    supabase.from("business_settings").select("*").eq("id", true).maybeSingle().then(({ data }) => {
      setLoading(false);
      if (!data) return;
      const r = data as Record<string, unknown>;
      applyLocal(withDefaults({
        ...readAdminSettings(),
        ...(typeof r['upi_id'] === "string" ? { upiId: r['upi_id'] } : {}),
        ...(typeof r['advance_percent'] === "number" ? { advancePercent: r['advance_percent'] } : {}),
        ...(typeof r['cancellation_policy'] === "string" && r['cancellation_policy'].trim() ? { cancellationPolicy: r['cancellation_policy'] } : {}),
        ...(typeof r['free_cancellation_cutoff_days'] === "number" ? { freeCancellationCutoffDays: r['free_cancellation_cutoff_days'] } : {}),
        ...(typeof r['company_phone'] === "string" ? { companyPhone: r['company_phone'], contactPhone: r['company_phone'] } : {}),
        ...(typeof r['company_email'] === "string" ? { companyEmail: r['company_email'], contactEmail: r['company_email'] } : {}),
        ...(typeof r['admin_name'] === "string" ? { adminName: r['admin_name'] } : {}),
        ...(Array.isArray(r['custom_destinations']) ? { customDestinations: r['custom_destinations'] as CustomDestinationSetting[] } : {}),
      }));
    });
  }, [applyLocal]);

  const saveSettings = useCallback(async (patch: Partial<ExtendedAdminSettings>): Promise<boolean> => {
    const next = withDefaults({ ...settings, ...patch });
    applyLocal(next);
    setSaveError("");
    if (!supabase) return true;
    const payload: Record<string, unknown> = {
      id: true,
      upi_id: next.upiId,
      advance_percent: next.advancePercent,
      cancellation_policy: next.cancellationPolicy || DEFAULT_CANCELLATION_POLICY,
      free_cancellation_cutoff_days: next.freeCancellationCutoffDays,
      ...(next.companyPhone !== undefined ? { company_phone: next.companyPhone } : {}),
      ...(next.companyEmail !== undefined ? { company_email: next.companyEmail } : {}),
      ...(next.adminName !== undefined ? { admin_name: next.adminName } : {}),
      ...(next.customDestinations !== undefined ? { custom_destinations: next.customDestinations } : {}),
    };
    const { error: err } = await supabase.from("business_settings").upsert(payload, { onConflict: "id" });
    if (err) {
      setSaveError(err.message);
      return false;
    }
    return true;
  }, [settings, applyLocal]);

  return { settings, error, saveError, loading, saveSettings };
}
