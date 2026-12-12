import { useEffect, useState } from "react";
import { useAdminSettings } from "@/lib/use-admin-settings";
import {
  ALLOWED_REMINDER_DAYS,
  saveAdminSettings,
  validateAdminSettings,
  type AdminSettings,
} from "@/lib/booking-payments";

type SettingsTab = "general" | "payment" | "notifications";

export function AdminSettingsPanel({
  theme,
  onThemeChange,
  onSaved,
}: {
  theme: "light" | "dark";
  onThemeChange: (theme: "light" | "dark") => void;
  onSaved: (message: string, kind?: "success" | "error") => void;
}) {
  const { settings, error: settingsError } = useAdminSettings();
  const [draft, setDraft] = useState<AdminSettings>(settings);
  const [tab, setTab] = useState<SettingsTab>("general");
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => setDraft(settings), [settings]);

  const update = <K extends keyof AdminSettings>(key: K, value: AdminSettings[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const save = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateAdminSettings(draft);
    setErrors(validationErrors);
    if (validationErrors.length) return;
    try {
      saveAdminSettings(draft);
      onSaved("Settings saved successfully.");
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Could not save your settings.";
      setErrors([message]);
      onSaved(message, "error");
    }
  };

  const tabs: [SettingsTab, string][] = [
    ["general", "General"],
    ["payment", "Payment"],
    ["notifications", "Notifications"],
  ];

  const input =
    "mt-1.5 w-full min-w-0 rounded-xl border border-[#E8E2D6] bg-[#FBFAF7] px-3 py-2.5 text-sm text-[#142B3B] outline-none focus:border-[#C5A46D]";
  const label = "block text-xs font-semibold uppercase tracking-wide text-slate-500";

  return (
    <section className="space-y-5">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#9A8054]">
          Workspace preferences
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold text-[#142B3B]">Settings</h1>
        <p className="mt-2 text-sm text-slate-500">
          Preferences and payment rules are saved locally in this browser.
        </p>
      </div>
      <div
        role="tablist"
        aria-label="Settings sections"
        className="flex gap-2 overflow-x-auto pb-1"
      >
        {tabs.map(([value, name]) => (
          <button
            key={value}
            id={`settings-tab-${value}`}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${
              tab === value
                ? "bg-[#142B3B] text-white"
                : "border border-[#E8E2D6] bg-white text-slate-600 hover:border-[#C5A46D]"
            }`}
          >
            {name}
          </button>
        ))}
      </div>
      {settingsError && (
        <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
          {settingsError}
        </p>
      )}
      {errors.length > 0 && (
        <ul role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}

      {tab === "general" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-[#D8CEBC] bg-[#F5F2EA] p-5">
            <h2 className="font-semibold text-[#142B3B]">Frontend demo workspace</h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              Bookings, payment records, reminders and profile settings are stored in this browser.
              Payments and refunds are handled outside the site and recorded by an admin.
            </p>
          </div>
          <section className="rounded-2xl border border-[#E8E2D6] bg-white p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#9A8054]">
                  Appearance
                </p>
                <h2 className="mt-1 font-display text-xl font-semibold text-[#142B3B]">
                  {theme === "dark" ? "Midnight luxury" : "Warm ivory"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Choose the color theme for your dashboard workspace.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-label="Dark mode"
                aria-checked={theme === "dark"}
                onClick={() => onThemeChange(theme === "dark" ? "light" : "dark")}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#C5A46D]/30 ${
                  theme === "dark" ? "bg-[#C5A46D]" : "bg-[#D8CEBC]"
                }`}
              >
                <span
                  className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    theme === "dark" ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
            <p role="status" aria-live="polite" className="mt-4 text-xs text-slate-500">
              Active theme: {theme === "dark" ? "Dark (Deep Navy)" : "Light (Warm Ivory)"}
            </p>
          </section>
        </div>
      )}

      {tab === "payment" && (
        <form
          onSubmit={save}
          className="space-y-5 rounded-2xl border border-[#E8E2D6] bg-white p-5 sm:p-6"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={label}>
              Advance percentage
              <input
                type="number"
                min={10}
                max={100}
                step={1}
                required
                value={draft.advancePercent}
                onChange={(event) => update("advancePercent", Number(event.target.value))}
                className={input}
              />
            </label>
            <label className={label}>
              UPI ID
              <input
                value={draft.upiId}
                onChange={(event) => update("upiId", event.target.value)}
                placeholder="Set your business UPI ID"
                className={input}
              />
            </label>
            <label className={label}>
              Business name for UPI
              <input
                required
                value={draft.businessName}
                onChange={(event) => update("businessName", event.target.value)}
                className={input}
              />
            </label>
            <label className={label}>
              Free-cancellation cutoff (days)
              <input
                type="number"
                min={0}
                max={30}
                step={1}
                required
                value={draft.freeCancellationCutoffDays}
                onChange={(event) =>
                  update("freeCancellationCutoffDays", Number(event.target.value))
                }
                className={input}
              />
            </label>
            <label className={label}>
              Refund percentage before cutoff
              <input
                type="number"
                min={0}
                max={100}
                step={1}
                required
                value={draft.refundPercent}
                onChange={(event) => update("refundPercent", Number(event.target.value))}
                className={input}
              />
            </label>
          </div>
          <fieldset>
            <legend className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Trip reminder days
            </legend>
            <div className="mt-2 flex flex-wrap gap-4">
              {ALLOWED_REMINDER_DAYS.map((day) => (
                <label key={day} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={draft.reminderDays.includes(day)}
                    onChange={(event) =>
                      update(
                        "reminderDays",
                        event.target.checked
                          ? [...draft.reminderDays, day].sort((a, b) => b - a)
                          : draft.reminderDays.filter((item) => item !== day),
                      )
                    }
                    className="h-4 w-4 accent-[#9A8054]"
                  />
                  {day} days
                </label>
              ))}
            </div>
          </fieldset>
          <label className={label}>
            Cancellation and refund policy
            <textarea
              required
              rows={5}
              value={draft.cancellationPolicy}
              onChange={(event) => update("cancellationPolicy", event.target.value)}
              className={input}
            />
          </label>
          <p className="text-xs leading-relaxed text-slate-500">
            Payments and refunds are completed outside this website. Admins record received amounts
            manually.
          </p>
          <button
            type="submit"
            className="rounded-xl bg-[#142B3B] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#203D52]"
          >
            Save payment settings
          </button>
        </form>
      )}

      {tab === "notifications" && (
        <form
          onSubmit={save}
          className="space-y-5 rounded-2xl border border-[#E8E2D6] bg-white p-5 sm:p-6"
        >
          <p className="text-sm leading-6 text-slate-600">
            Reminders appear inside the app and through WhatsApp links you send yourself. Automatic
            email or SMS needs a backend.
          </p>
          <div className="space-y-3">
            {(
              [
                ["newBooking", "New booking received"],
                ["advanceSubmitted", "Advance UTR submitted"],
                ["cancellationRequests", "Cancellation requested"],
                ["tripReminders", "Confirmed trip reminders"],
              ] as const
            ).map(([key, title]) => (
              <label
                key={key}
                className="flex items-start gap-3 rounded-xl border border-[#EEE9DF] p-3 text-sm"
              >
                <input
                  type="checkbox"
                  checked={draft.notifications[key]}
                  onChange={(event) =>
                    update("notifications", {
                      ...draft.notifications,
                      [key]: event.target.checked,
                    })
                  }
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#9A8054]"
                />
                <span>{title}</span>
              </label>
            ))}
          </div>
          <button
            type="submit"
            className="rounded-xl bg-[#142B3B] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#203D52]"
          >
            Save notification settings
          </button>
        </form>
      )}
    </section>
  );
}
