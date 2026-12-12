import { bestTimeByDestination } from "@/data/best-time";
import { formatBestMonths } from "@/lib/best-time";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export function BestTimeBadges({
  destinationId,
  className = "",
}: {
  destinationId: string;
  className?: string;
}) {
  const entry = bestTimeByDestination[destinationId];
  if (!entry) return null;

  const currentMonth = new Date().getMonth() + 1;
  const monthRange = formatBestMonths(entry.months);

  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      <span
        title={entry.note}
        className="rounded-full bg-hero/80 px-2 py-1 text-[10px] font-semibold leading-none text-hero-foreground shadow-sm"
      >
        Best: {monthRange}
      </span>
      {entry.months.includes(currentMonth) && (
        <span className="rounded-full bg-accent px-2 py-1 text-[10px] font-semibold leading-none text-accent-foreground shadow-sm">
          Good to go now
        </span>
      )}
    </div>
  );
}

export function BestTimeStrip({ destinationId }: { destinationId: string }) {
  const entry = bestTimeByDestination[destinationId];
  if (!entry) return null;

  return (
    <div className="mt-2">
      <div className="grid grid-cols-12 gap-1" role="group" aria-label="Best months to visit">
        {MONTHS.map((month, index) => {
          const isBestMonth = entry.months.includes(index + 1);
          return (
            <span
              key={month}
              aria-label={`${month}${isBestMonth ? ", recommended" : ""}`}
              className={`rounded px-0.5 py-1 text-center text-[9px] font-semibold leading-none sm:text-[10px] ${
                isBestMonth
                  ? "bg-accent text-accent-foreground"
                  : "bg-hero-foreground/10 text-hero-foreground/65"
              }`}
            >
              {month}
            </span>
          );
        })}
      </div>
      <p className="mt-2 text-xs font-normal leading-snug text-hero-foreground/75">{entry.note}</p>
    </div>
  );
}
