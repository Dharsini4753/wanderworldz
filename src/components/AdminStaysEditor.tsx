import { useState } from "react";
import { destinations } from "@/data/travel";
import type { StayOption } from "@/data/stays";
import {
  getStayOptions,
  resetStayOptions,
  saveStayOptions,
} from "@/lib/stays-service";

export function AdminStaysEditor({
  onSaved,
}: {
  onSaved: (message: string, kind?: "success" | "error") => void;
}) {
  const [destinationId, setDestinationId] = useState(destinations[0]?.id ?? "");
  const [options, setOptions] = useState<StayOption[]>(() => getStayOptions(destinationId));
  const destination = destinations.find((item) => item.id === destinationId);
  const field =
    "mt-1.5 w-full min-w-0 rounded-xl border border-border bg-white px-3 py-2.5 text-sm text-[#142B3B] outline-none focus:border-[#C5A46D]";
  const changeDestination = (nextId: string) => {
    setDestinationId(nextId);
    setOptions(getStayOptions(nextId));
  };
  const updateStay = (index: number, patch: Partial<StayOption>) =>
    setOptions((current) =>
      current.map((option, itemIndex) => (itemIndex === index ? { ...option, ...patch } : option)),
    );

  const save = () => {
    try {
      saveStayOptions(destinationId, options);
      onSaved(`Stay estimates saved for ${destination?.name ?? "destination"}.`);
    } catch (caught) {
      onSaved(
        caught instanceof Error ? caught.message : "Could not save stay estimates.",
        "error",
      );
    }
  };

  const reset = () => {
    resetStayOptions(destinationId);
    setOptions(getStayOptions(destinationId));
    onSaved(`Stay estimates reset for ${destination?.name ?? "destination"}.`);
  };

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-white p-5 sm:p-6">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-700">
          Package settings
        </p>
        <h2 className="mt-1 font-display text-xl font-semibold text-[#142B3B]">Stays</h2>
        <p className="mt-1 text-sm text-slate-700">
          Edit local estimated room rates. These are not live availability or hotel quotes.
        </p>
      </div>
      <label className="block max-w-sm text-xs font-semibold uppercase tracking-wide text-slate-700">
        Destination
        <select
          value={destinationId}
          onChange={(event) => changeDestination(event.target.value)}
          className={field}
        >
          {destinations.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <div className="grid gap-4 xl:grid-cols-3">
        {options.map((option, index) => (
          <fieldset
            key={option.id}
            className="min-w-0 space-y-3 rounded-xl border border-border p-4"
          >
            <legend className="px-1 text-sm font-bold text-[#142B3B]">{option.tier}</legend>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
              Name
              <input
                value={option.name}
                onChange={(event) => updateStay(index, { name: event.target.value })}
                className={field}
              />
            </label>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
              Area
              <input
                value={option.area}
                onChange={(event) => updateStay(index, { area: event.target.value })}
                className={field}
              />
            </label>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
              Description
              <textarea
                rows={2}
                value={option.description}
                onChange={(event) => updateStay(index, { description: event.target.value })}
                className={field}
              />
            </label>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
              Highlights (one per line, up to 3)
              <textarea
                rows={3}
                value={option.highlights.join("\n")}
                onChange={(event) =>
                  updateStay(index, {
                    highlights: event.target.value
                      .split("\n")
                      .map((item) => item.trim())
                      .filter(Boolean)
                      .slice(0, 3),
                  })
                }
                className={field}
              />
            </label>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
              Price per room per night (INR, rounded to 100)
              <input
                type="number"
                min={100}
                step={100}
                value={option.estimatedPricePerRoomPerNight}
                onChange={(event) =>
                  updateStay(index, { estimatedPricePerRoomPerNight: Number(event.target.value) })
                }
                className={field}
              />
            </label>
          </fieldset>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={save}
          className="rounded-xl bg-[#142B3B] px-5 py-3 text-sm font-semibold text-white hover:bg-[#203D52]"
        >
          Save stays
        </button>
        <button
          type="button"
          onClick={reset}
          className="rounded-xl border border-border px-5 py-3 text-sm font-semibold text-[#142B3B] hover:border-[#C5A46D]"
        >
          Reset to default
        </button>
      </div>
    </section>
  );
}
