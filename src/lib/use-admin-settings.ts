import { useEffect, useState } from "react";
import {
  DEFAULT_ADMIN_SETTINGS,
  readAdminSettings,
  SETTINGS_CHANGED_EVENT,
  type AdminSettings,
} from "@/lib/booking-payments";

export function useAdminSettings() {
  const [settings, setSettings] = useState<AdminSettings>(DEFAULT_ADMIN_SETTINGS);
  const [error, setError] = useState("");

  useEffect(() => {
    const refresh = () => {
      try {
        setSettings(readAdminSettings());
        setError("");
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Could not read saved settings.");
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === "wwz_admin_settings") refresh();
    };
    refresh();
    window.addEventListener(SETTINGS_CHANGED_EVENT, refresh);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(SETTINGS_CHANGED_EVENT, refresh);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return { settings, error };
}
