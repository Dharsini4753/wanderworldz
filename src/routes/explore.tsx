import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowRight, Bookmark, ExternalLink, MapPin, Search, X } from "lucide-react";
import { toast } from "sonner";
import { PageShell } from "@/components/PageShell";
import { countries } from "@/data/places";
import { destinations, getVerifiedPlacePhoto, type Destination } from "@/data/travel";
import { journeyDetails } from "@/data/journeys";
import { useTravelState } from "@/lib/travel-state";
import { recordExploreWishlistAction } from "@/lib/wishlist-ranking";
import { usePlacePhoto } from "@/lib/place-photo";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export const Route = createFileRoute("/explore")({
  head: () => ({
    meta: [
      { title: "Explore by Country & State — WanderWorld" },
      {
        name: "description",
        content: `Discover selected tourist highlights across ${countries.length} countries, organized by state and region.`,
      },
      { property: "og:title", content: "Explore by Country & State — WanderWorld" },
      {
        property: "og:description",
        content: `Selected tourist highlights across ${countries.length} countries, organized by state and region.`,
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Explore,
});

function Explore() {
  const [cid, setCid] = useState(countries[0]?.id ?? "");
  const [region, setRegion] = useState("All");
  const [q, setQ] = useState("");
  const [selectedPlace, setSelectedPlace] = useState<{
    name: string;
    note: string;
    region: string;
    country: string;
  } | null>(null);
  const selectedPlacePhoto = usePlacePhoto(
    selectedPlace?.name ?? "",
    selectedPlace?.region ?? "",
    selectedPlace?.country ?? "",
    selectedPlace?.note ?? "",
  );
  const { savedExplorePlaces, toggleExplorePlace } = useTravelState();

  const country = countries.find((c) => c.id === cid) ?? countries[0]!;
  const regions = useMemo(() => {
    const s = q.trim().toLowerCase();
    return country.regions
      .filter((r) => region === "All" || r.name === region)
      .map((r) => ({
        ...r,
        places: r.places.filter(
          (p) => !s || `${p.name} ${p.note} ${r.name}`.toLowerCase().includes(s),
        ),
      }))
      .filter((r) => r.places.length);
  }, [country, region, q]);

  const count = country.regions.reduce((n, r) => n + r.places.length, 0);
  const shown = regions.reduce((n, r) => n + r.places.length, 0);
  const orderedCountries = useMemo(
    () => [...countries].sort((a, b) => a.name.localeCompare(b.name)),
    [],
  );
  const matchingDestinations = useMemo(
    () => destinations.filter((d) => d.country.toLowerCase() === country.name.toLowerCase()),
    [country.name],
  );

  const selectCountry = (id: string) => {
    setCid(id);
    setRegion("All");
    setQ("");
  };

  const destinationForPlace = (placeName: string, placeCountry: string, placeRegion?: string): Destination => {
    const normalizedPlace = placeName.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const matchingDestination = destinations.find((destination) => {
        if (destination.country.toLowerCase() !== placeCountry.toLowerCase()) return false;
        const normalizedDestination = `${destination.id} ${destination.name}`
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, " ")
          .trim();
        return normalizedDestination.includes(normalizedPlace) || normalizedPlace.includes(normalizedDestination);
      });
    const verifiedPhoto = getVerifiedPlacePhoto(placeName, placeRegion ?? "", placeCountry);
    if (matchingDestination) return { ...matchingDestination, image: verifiedPhoto?.url ?? "" };
    return {
      id: `explore-${normalizedPlace.replace(/\s+/g, "-") || "place"}`,
      name: placeName,
      country: placeCountry,
      ...(placeRegion ? { region: placeRegion } : {}),
      category: "Culture",
      rating: 4.5,
      days: 4,
      image: verifiedPhoto?.url ?? "",
      blurb: `${placeName} in ${placeRegion ? `${placeRegion}, ` : ""}${placeCountry}`,
    };
  };

  const placeDescription = (place: NonNullable<typeof selectedPlace>) => {
    const destination = destinationForPlace(place.name, place.country, place.region);
    const journey = journeyDetails[destination.id];
    if (journey && `${journey.description} ${journey.highlights.join(" ")}`.toLowerCase().includes(place.name.toLowerCase())) {
      return journey.description;
    }
    return `${place.name} is one of the notable sights in ${place.region}, ${place.country}. ${place.note.endsWith(".") ? place.note : `${place.note}.`} Take time to enjoy the surrounding landscape, local character and nearby points of interest, and check current visitor guidance before you go.`;
  };

  const placeSearchText = selectedPlace
    ? `${selectedPlace.name}, ${selectedPlace.region}, ${selectedPlace.country}`
    : "";
  const mapSearchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(placeSearchText).replaceAll("%20", "+")}`;
  const mapEmbedUrl = `https://www.google.com/maps?q=${encodeURIComponent(placeSearchText)}&output=embed`;

  return (
    <PageShell eyebrow="Explore the world" title="Places by country & state">
      <p className="mb-6 max-w-3xl text-muted-foreground">
        Discover selected tourist highlights across {countries.length} countries. Choose a country,
        then explore its states or regions. India includes all 28 states and 8 union territories.
      </p>
      <div className="flex flex-wrap gap-3">
        {countries.slice(0, 6).map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={c.id === cid}
            onClick={() => selectCountry(c.id)}
            className={`rounded-full border px-5 py-2.5 text-sm font-medium transition hover:-translate-y-0.5 active:scale-95 ${
              c.id === cid
                ? "border-primary bg-primary text-primary-foreground shadow-elegant"
                : "border-border bg-card hover:border-accent hover:text-accent"
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="flex min-w-0 flex-col gap-2 text-sm font-medium">
          Country
          <select
            aria-label="Country"
            value={cid}
            onChange={(e) => selectCountry(e.target.value)}
            className="w-full min-w-0 rounded-xl border border-border bg-card px-4 py-3 outline-hidden transition focus:border-accent"
          >
            {orderedCountries.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-0 flex-col gap-2 text-sm font-medium">
          {country.id === "india" ? "State / Union territory" : country.regionLabel}
          <select
            aria-label={country.regionLabel}
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            className="rounded-xl border border-border bg-card px-4 py-3 outline-hidden transition focus:border-accent"
          >
            <option value="All">
              {country.id === "india"
                ? "All states & union territories"
                : `All ${country.regionLabel.toLowerCase()}s`}
            </option>
            {[...country.regions]
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((r) => (
                <option key={r.name}>{r.name}</option>
              ))}
          </select>
        </label>
        <label className="flex min-w-0 flex-col gap-2 text-sm font-medium">
          Tourist place
          <span className="flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 transition focus-within:border-accent">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search places"
              aria-label="Search places"
              className="min-w-0 w-full bg-transparent outline-hidden"
            />
            {q && (
              <button
                type="button"
                aria-label="Clear place search"
                onClick={() => setQ("")}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </span>
        </label>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p aria-live="polite" className="text-sm text-muted-foreground">
          {country.name}: {country.regions.length}{" "}
          {country.id === "india"
            ? "states & union territories"
            : `${country.regionLabel.toLowerCase()}s`}{" "}
          · Showing {shown} of {count} places
        </p>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          {(q || region !== "All") && (
            <button
              type="button"
              onClick={() => {
                setQ("");
                setRegion("All");
              }}
              className="font-semibold text-accent hover:underline"
            >
              Reset filters
            </button>
          )}
          {matchingDestinations.length > 0 && (
            <Link
              to="/destinations"
              search={{ country: matchingDestinations[0]!.country }}
              className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
            >
              {matchingDestinations.length} curated {country.name} journeys{" "}
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </div>

      <p className="mt-2 text-xs text-muted-foreground">
        A curated sightseeing directory, not every attraction or administrative region. Country
        coverage follows 193 UN members plus Palestine and Vatican City. Check current official
        travel advice, entry rules and site access before visiting.
      </p>

      <div className="mt-8 space-y-10">
        {regions.length === 0 && (
          <div className="rounded-3xl border border-dashed border-border p-12 text-center text-muted-foreground">
            <p>No places match your search.</p>
            <button
              type="button"
              onClick={() => {
                setQ("");
                setRegion("All");
              }}
              className="mt-3 text-sm font-semibold text-accent hover:underline"
            >
              Show all places in {country.name}
            </button>
          </div>
        )}
        {regions.map((r) => (
          <section key={r.name} className="animate-fade-slide">
            <h2 className="font-display text-3xl">{r.name}</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {r.places.map((p) => {
                const isSaved = savedExplorePlaces.some(
                  (item) => item.countryName === country.name && item.placeName === p.name,
                );
                return (
                  <article
                    key={p.name}
                    className="group relative flex items-start justify-between gap-3 rounded-2xl border border-border bg-white p-5 shadow-card transition duration-300 hover:-translate-y-1 hover:border-accent hover:shadow-elegant"
                  >
                    <button
                      type="button"
                      aria-label={`View location details for ${p.name}, ${r.name}, ${country.name}`}
                      aria-haspopup="dialog"
                      onClick={() => setSelectedPlace({ name: p.name, note: p.note, region: r.name, country: country.name })}
                      className="absolute inset-0 z-0 cursor-pointer rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <span className="sr-only">View location</span>
                    </button>
                    <div className="pointer-events-none relative z-0 flex min-w-0 items-start gap-4">
                      <span className="shrink-0 rounded-full bg-accent/15 p-2.5 text-accent transition group-hover:bg-accent group-hover:text-accent-foreground">
                        <MapPin className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-semibold">{p.name}</h3>
                        <p className="text-sm text-muted-foreground">{p.note}</p>
                        <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-primary group-hover:text-accent">
                          View Location <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={`${isSaved ? "Remove" : "Bookmark"} ${p.name}`}
                      onClick={() => {
                        const place = {
                          countryName: country.name,
                          regionName: r.name,
                          placeName: p.name,
                          note: p.note,
                        };
                        const added = toggleExplorePlace(place);
                        recordExploreWishlistAction(place, added);
                        if (added) {
                          toast.success(`Bookmarked ${p.name} to your wishlist`);
                        } else {
                          toast.info(`Removed ${p.name} from wishlist`);
                        }
                      }}
                      className={`relative z-10 shrink-0 rounded-full p-2 transition hover:bg-muted active:scale-90 ${
                        isSaved ? "text-accent" : "text-muted-foreground hover:text-accent"
                      }`}
                    >
                      <Bookmark className="h-4 w-4" fill={isSaved ? "currentColor" : "none"} />
                    </button>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>
      <Dialog open={Boolean(selectedPlace)} onOpenChange={(open) => { if (!open) setSelectedPlace(null); }}>
        {selectedPlace && (
          <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto border-slate-200 bg-white p-0 text-slate-950 shadow-2xl">
            <div className="p-6 pb-4 sm:p-8 sm:pb-5">
              <DialogHeader className="pr-8 text-left">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">Place details</p>
                <DialogTitle className="mt-2 font-display text-3xl text-slate-950">{selectedPlace.name}</DialogTitle>
                <DialogDescription className="font-semibold text-slate-700">
                  {selectedPlace.region}, {selectedPlace.country}
                </DialogDescription>
              </DialogHeader>
              <div className="px-6 sm:px-8">
                <img
                  src={selectedPlacePhoto.url}
                  alt={`${selectedPlace.name} photograph`}
                  onError={(event) => {
                    const image = event.currentTarget;
                    if (image.src !== selectedPlacePhoto.fallbackUrl) image.src = selectedPlacePhoto.fallbackUrl;
                    else image.remove();
                  }}
                  className="h-56 w-full rounded-2xl object-cover sm:h-72"
                />
                {selectedPlacePhoto.sourcePage && (
                  <p className="mt-2 text-right text-[10px] text-slate-600">
                    Photo source: <a className="underline" href={selectedPlacePhoto.sourcePage} target="_blank" rel="noreferrer">Wikimedia / Wikipedia</a>
                  </p>
                )}
              </div>
              <p className="mt-4 leading-7 text-slate-800">{placeDescription(selectedPlace)}</p>
            </div>
            <div className="px-6 sm:px-8">
              <div className="overflow-hidden rounded-2xl border border-slate-300 bg-slate-100">
                <iframe
                  title={`Interactive map showing ${placeSearchText}`}
                  src={mapEmbedUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="h-64 w-full border-0 sm:h-80"
                />
              </div>
              <p className="mt-2 text-xs font-medium text-slate-700">Map search for {placeSearchText}</p>
            </div>
            <div className="flex flex-col gap-3 p-6 pt-5 sm:flex-row sm:justify-end sm:px-8 sm:pb-8">
              <a
                href={mapSearchUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-400 bg-white px-4 py-3 text-sm font-bold text-slate-900 transition hover:border-primary hover:bg-slate-50"
              >
                Open in Google Maps <ExternalLink className="h-4 w-4" />
              </a>
              <Link
                to="/plan"
                search={{
                  destination: destinationForPlace(selectedPlace.name, selectedPlace.country, selectedPlace.region).id,
                  to: `${selectedPlace.name}, ${selectedPlace.region}`,
                  place: selectedPlace.name,
                  state: selectedPlace.region,
                  country: selectedPlace.country,
                }}
                onClick={() => setSelectedPlace(null)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground transition hover:bg-primary/90"
              >
                Plan a Trip Here <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </PageShell>
  );
}
