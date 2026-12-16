import { TRAVEL_VIBES } from "@/lib/travel-vibe";

export function TravelVibeField({
  idPrefix,
  selectedVibes,
  onToggleVibe,
  note,
  onNoteChange,
}: {
  idPrefix: string;
  selectedVibes: string[];
  onToggleVibe: (vibe: string) => void;
  note: string;
  onNoteChange: (note: string) => void;
}) {
  return (
    <div className="rounded-2xl border border-border bg-muted/30 p-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-foreground">
        Your Travel Vibe
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        Select your preferred trip styles so we can tailor destination ideas for you.
      </p>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Preferred trip styles">
        {TRAVEL_VIBES.map((vibe) => {
          const active = selectedVibes.includes(vibe);
          return (
            <button
              key={vibe}
              type="button"
              aria-pressed={active}
              onClick={() => onToggleVibe(vibe)}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                active
                  ? "border-accent bg-accent text-accent-foreground"
                  : "border-border bg-white text-foreground hover:border-accent"
              }`}
            >
              {vibe}
            </button>
          );
        })}
      </div>
      <label className="mt-3 block text-xs font-semibold text-foreground" htmlFor={`${idPrefix}-vibe-note`}>
        Short travel note (optional)
        <input
          id={`${idPrefix}-vibe-note`}
          type="text"
          maxLength={140}
          value={note}
          onChange={(event) => onNoteChange(event.target.value)}
          placeholder="e.g., waterfalls, quiet beaches, family-friendly"
          className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-xs font-normal text-foreground outline-hidden focus:border-accent"
        />
      </label>
    </div>
  );
}
