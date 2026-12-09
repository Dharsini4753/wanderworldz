import { createFileRoute, Link, ClientOnly } from "@tanstack/react-router";
import { CalendarClock, CheckCircle2, MapPin, Navigation, RotateCcw } from "lucide-react";
import { lazy, Suspense, useMemo, useState } from "react";
import { PageShell } from "@/components/PageShell";
import { destinations } from "@/data/travel";
import { getJourneyDetail } from "@/data/journeys";
import { type TripStatus } from "@/data/trips";
import type { MapPlace } from "@/components/TravelMap";
import { useTravelState } from "@/lib/travel-state";

const TravelMap = lazy(() => import("@/components/TravelMap"));

export const Route = createFileRoute("/map")({
  head: () => ({
    meta: [
      { title: "Interactive Travel Map — WanderWorld" },
      { name: "description", content: "Explore visited and upcoming WanderWorld trips on an interactive world map." },
      { property: "og:title", content: "Interactive Travel Map — WanderWorld" },
      { property: "og:description", content: "See where you have been and where your next journeys will take you." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TravelMapPage,
});

function TravelMapPage() {
  const [filter, setFilter] = useState<"all" | TripStatus>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { trips } = useTravelState();

  const places = useMemo(
    () =>
      trips.flatMap((trip): MapPlace[] => {
        const destination = destinations.find((item) => item.id === trip.destinationId);
        if (!destination) return [];
        return [
          {
            id: trip.id,
            destinationId: destination.id,
            name: destination.name,
            country: destination.country,
            coordinates: getJourneyDetail(destination).coordinates,
            status: trip.status,
            date: trip.startDate,
          },
        ];
      }),
    [trips],
  );

  const visible = places.filter((place) => filter === "all" || place.status === filter);
  const selected = places.find((place) => place.id === selectedId);
  const mapFallback = (
    <div className="flex h-full items-center justify-center bg-muted text-sm text-muted-foreground">
      Loading your world map…
    </div>
  );

  return (
    <PageShell eyebrow="Your travel footprint" title="Visited & upcoming map">
      <div className="mb-7 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-3">
          {([
            ["all", "All journeys"],
            ["visited", "Visited"],
            ["upcoming", "Upcoming"],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => {
                setFilter(value);
                setSelectedId(null);
              }}
              className={`rounded-full border px-5 py-2.5 text-sm font-semibold transition hover:-translate-y-0.5 active:scale-95 ${
                filter === value
                  ? "border-primary bg-primary text-primary-foreground shadow-elegant"
                  : "border-border bg-card hover:border-accent hover:text-accent"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-5 text-sm text-muted-foreground">
          <span className="flex items-center gap-2">
            <i className="travel-map-dot travel-map-dot--visited inline-block" />
            {places.filter((place) => place.status === "visited").length} visited
          </span>
          <span className="flex items-center gap-2">
            <i className="travel-map-dot travel-map-dot--upcoming inline-block" />
            {places.filter((place) => place.status === "upcoming").length} upcoming
          </span>
          {selectedId && (
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset selection
            </button>
          )}
        </div>
      </div>

      <div className="grid overflow-hidden rounded-[2rem] bg-card shadow-elegant lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="h-[440px] min-w-0 sm:h-[560px]">
          <ClientOnly fallback={mapFallback}>
            <Suspense fallback={mapFallback}>
              <TravelMap places={visible} selectedId={selectedId} onSelect={setSelectedId} />
            </Suspense>
          </ClientOnly>
        </div>
        <aside className="max-h-[560px] overflow-y-auto border-t border-border p-5 lg:border-l lg:border-t-0">
          <h2 className="font-display text-2xl">Your journeys</h2>
          <p className="mt-1 text-sm text-muted-foreground">Select a place to fly to it on the map.</p>
          <div className="mt-5 space-y-3">
            {visible.map((place) => (
              <button
                key={place.id}
                type="button"
                onClick={() => setSelectedId(place.id)}
                className={`w-full rounded-2xl border p-4 text-left transition active:scale-[0.99] ${
                  selectedId === place.id
                    ? "border-accent bg-accent/10 shadow-card"
                    : "border-border hover:border-accent"
                }`}
              >
                <span className="flex items-start gap-3">
                  {place.status === "visited" ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />
                  ) : (
                    <CalendarClock className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
                  )}
                  <span>
                    <strong className="block">{place.name}</strong>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {place.country} ·{" "}
                      {new Date(`${place.date}T00:00:00`).toLocaleDateString("en-GB", {
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </span>
                </span>
              </button>
            ))}
          </div>
          {selected && (
            <div className="mt-5 rounded-2xl bg-hero p-5 text-hero-foreground animate-in fade-in">
              <Navigation className="h-5 w-5 text-accent" />
              <h3 className="mt-3 font-display text-xl">{selected.name}</h3>
              <p className="mt-1 text-xs text-hero-foreground/60">
                {selected.coordinates[0].toFixed(2)}°, {selected.coordinates[1].toFixed(2)}°
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <Link
                  to="/destinations/$id"
                  params={{ id: selected.destinationId }}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline"
                >
                  <MapPin className="h-4 w-4" />
                  View destination
                </Link>
                <Link
                  to="/plan"
                  search={{ destination: selected.destinationId }}
                  className="text-xs font-semibold text-hero-foreground/80 transition hover:text-accent"
                >
                  Plan cost
                </Link>
              </div>
            </div>
          )}
        </aside>
      </div>
      <p className="mt-5 text-xs text-muted-foreground">
        Sample trips and approximate destination coordinates. Map © OpenStreetMap contributors. Zoom with the map controls or scroll while pointing at the map.
      </p>
    </PageShell>
  );
}
