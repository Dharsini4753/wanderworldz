import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowRight, Bookmark, MapPin, Search, X } from "lucide-react";
import { toast } from "sonner";
import { PageShell } from "@/components/PageShell";
import { countries } from "@/data/places";
import { destinations } from "@/data/travel";
import { useTravelState } from "@/lib/travel-state";
import { recordExploreWishlistAction } from "@/lib/wishlist-ranking";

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
                  <div
                    key={p.name}
                    className="group flex items-start justify-between gap-3 rounded-2xl bg-card p-5 shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-elegant"
                  >
                    <div className="flex min-w-0 items-start gap-4">
                      <span className="shrink-0 rounded-full bg-accent/15 p-2.5 text-accent transition group-hover:bg-accent group-hover:text-accent-foreground">
                        <MapPin className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-semibold">{p.name}</h3>
                        <p className="text-sm text-muted-foreground">{p.note}</p>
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
                      className={`shrink-0 rounded-full p-2 transition hover:bg-muted active:scale-90 ${
                        isSaved ? "text-accent" : "text-muted-foreground hover:text-accent"
                      }`}
                    >
                      <Bookmark className="h-4 w-4" fill={isSaved ? "currentColor" : "none"} />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </PageShell>
  );
}
