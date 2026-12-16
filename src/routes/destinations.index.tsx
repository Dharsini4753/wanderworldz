import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Heart, MapPin, Search, SlidersHorizontal, Star, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { PageShell } from "@/components/PageShell";
import { DestinationPhoto } from "@/components/DestinationPhoto";
import { BestTimeBadges } from "@/components/BestTime";
import { categories, destinations, type Destination } from "@/data/travel";
import { filterDestinations, type DestinationSortOption } from "@/lib/destination-filters";
import { useTravelState } from "@/lib/travel-state";
import { recordDestinationWishlistAction } from "@/lib/wishlist-ranking";

type DestinationSearch = { q?: string; category?: string; country?: string };

function DestinationCardPhoto({ destination }: { destination: Destination }) {
  return (
    <DestinationPhoto
      destination={destination}
      loading="eager"
      className="relative z-0 block h-full w-full object-cover opacity-100 transition duration-700 group-hover:scale-110"
    />
  );
}

export const Route = createFileRoute("/destinations/")({
  validateSearch: (search: Record<string, unknown>): DestinationSearch => ({
    ...(typeof search["q"] === "string" ? { q: search["q"] } : {}),
    ...(typeof search["category"] === "string" ? { category: search["category"] } : {}),
    ...(typeof search["country"] === "string" ? { country: search["country"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Worldwide Destinations — WanderWorld" },
      {
        name: "description",
        content:
          "Search and filter premium worldwide destinations with photos, ratings and trip lengths.",
      },
      { property: "og:title", content: "Worldwide Destinations — WanderWorld" },
      {
        property: "og:description",
        content: "Find your next beach, mountain, city, culture or adventure journey.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Destinations,
});

function Destinations() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [query, setQuery] = useState(search.q ?? "");
  const [category, setCategory] = useState(search.category ?? "All");
  const [country, setCountry] = useState(search.country ?? "All");
  const [budget, setBudget] = useState("All");
  const [sortBy, setSortBy] = useState<DestinationSortOption>("featured");
  const [savedOnly, setSavedOnly] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [isFiltering, setIsFiltering] = useState(false);
  const [poppingId, setPoppingId] = useState<string | null>(null);
  const { favourites, toggleFavourite } = useTravelState();

  useEffect(() => {
    setQuery(search.q ?? "");
    setCategory(search.category ?? "All");
    setCountry(search.country ?? "All");
  }, [search.q, search.category, search.country]);

  const triggerFilterShimmer = () => {
    setIsFiltering(true);
    setTimeout(() => setIsFiltering(false), 200);
  };

  const countryList = useMemo(
    () => [...new Set(destinations.map((destination) => destination.country))].sort(),
    [],
  );

  const filtered = useMemo(() => {
    const [minDays, maxDays] =
      budget === "All" ? [0, Infinity] : (budget.split("-").map(Number) as [number, number]);
    return filterDestinations(destinations, {
      query,
      category,
      country,
      minDays,
      maxDays,
      sortBy,
      savedOnly,
      favourites,
    });
  }, [query, category, country, budget, sortBy, savedOnly, favourites]);

  const clear = () => {
    setQuery("");
    setCategory("All");
    setCountry("All");
    setBudget("All");
    setSortBy("featured");
    setSavedOnly(false);
    setFiltersOpen(false);
    if (search.q || search.category || search.country) {
      void navigate({ to: "/destinations", search: {} });
    }
    triggerFilterShimmer();
  };

  const handleToggleFav = (id: string, name: string) => {
    const added = toggleFavourite(id);
    recordDestinationWishlistAction(id, added);
    setPoppingId(id);
    setTimeout(() => setPoppingId((prev) => (prev === id ? null : prev)), 350);
    if (added) {
      toast.success(`Saved ${name} to your wishlist`);
    } else {
      toast.info(`Removed ${name} from your wishlist`);
    }
  };

  const input =
    "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-hidden transition focus:border-accent";

  return (
    <PageShell eyebrow="The world, curated" title="Find your next destination">
      <div className="sticky top-0 z-30 rounded-3xl border border-border bg-card/95 p-4 shadow-card backdrop-blur sm:p-6">
        <div className="flex items-center gap-3">
          <label className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-border bg-background px-4 py-3 transition focus-within:border-accent">
            <Search className="h-4 w-4 shrink-0 text-accent" />
            <input
              aria-label="Search destinations"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search destination or country"
              className="min-w-0 w-full bg-transparent text-sm outline-hidden"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search text"
                onClick={() => setQuery("")}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </label>
          <button
            type="button"
            aria-controls="destination-filter-options"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen((open) => !open)}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-border bg-background px-3 py-3 text-sm font-semibold md:hidden"
          >
            <SlidersHorizontal className="h-4 w-4 text-accent" />
            Filters
          </button>
        </div>

        <div
          id="destination-filter-options"
          className={`${filtersOpen ? "block" : "hidden"} mt-4 md:block`}
        >
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
            {categories.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={category === item}
                onClick={() => {
                  setCategory(item);
                  triggerFilterShimmer();
                }}
                className={`rounded-full border px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                  category === item
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-foreground hover:border-accent hover:text-accent"
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label>
              <span className="sr-only">Country filter</span>
              <select
                aria-label="Country filter"
                value={country}
                onChange={(event) => {
                  setCountry(event.target.value);
                  triggerFilterShimmer();
                }}
                className={input}
              >
                <option value="All">All countries</option>
                {countryList.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="sr-only">Trip length</span>
              <select
                aria-label="Trip length"
                value={budget}
                onChange={(event) => {
                  setBudget(event.target.value);
                  triggerFilterShimmer();
                }}
                className={input}
              >
                <option value="All">Any trip length</option>
                <option value="1-5">Up to 5 days</option>
                <option value="6-8">6 to 8 days</option>
                <option value="9-99">9 days or more</option>
              </select>
            </label>
            <label>
              <span className="sr-only">Sort destinations</span>
              <select
                aria-label="Sort destinations"
                value={sortBy}
                onChange={(event) => {
                  setSortBy(event.target.value as DestinationSortOption);
                  triggerFilterShimmer();
                }}
                className={input}
              >
                <option value="featured">Sort: Featured</option>
                <option value="rating">Rating (high to low)</option>
                <option value="shortest">Days (short to long)</option>
                <option value="name">Name (A-Z)</option>
                <option value="longest">Sort: Longest trip</option>
              </select>
            </label>
            <button
              type="button"
              aria-pressed={savedOnly}
              onClick={() => setSavedOnly((prev) => !prev)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-3 text-sm font-semibold transition ${
                savedOnly
                  ? "border-accent bg-accent text-accent-foreground"
                  : "border-border bg-background text-foreground hover:border-accent hover:text-accent"
              }`}
            >
              <Heart className="h-3.5 w-3.5" fill={savedOnly ? "currentColor" : "none"} />
              Saved only ({favourites.length})
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 text-sm text-muted-foreground">
          <p aria-live="polite">
            Showing {filtered.length} of {destinations.length}{" "}
            {destinations.length === 1 ? "destination" : "destinations"}
          </p>
          <button
            type="button"
            onClick={clear}
            className="font-semibold text-accent hover:underline"
          >
            Clear filters
          </button>
        </div>
      </div>

      {isFiltering ? (
        <div className="mt-10 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="overflow-hidden rounded-3xl bg-card shadow-card animate-pulse"
            >
              <div className="aspect-[4/3] bg-muted" />
              <div className="space-y-3 p-5">
                <div className="h-5 w-32 rounded bg-muted" />
                <div className="h-4 w-full rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-dashed border-border p-16 text-center animate-in fade-in">
          <h2 className="font-display text-3xl">No destinations found</h2>
          <p className="mt-2 text-muted-foreground">
            {savedOnly && favourites.length === 0
              ? "You haven't saved any destinations yet. Tap the heart icon on any card to save it."
              : "Try a different destination, country, category or trip length."}
          </p>
          <button
            type="button"
            onClick={clear}
            className="mt-5 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:scale-105"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="mt-10 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((destination) => {
            const saved = favourites.includes(destination.id);
            return (
              <article
                key={destination.id}
                className="group overflow-hidden rounded-3xl bg-card shadow-card transition duration-500 hover:-translate-y-2 hover:shadow-elegant"
              >
                <div className="relative aspect-[4/3] overflow-hidden">
                  <Link
                    to="/destinations/$id"
                    params={{ id: destination.id }}
                    className="block h-full w-full"
                  >
                    <DestinationCardPhoto destination={destination} />
                    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-2/3 bg-gradient-to-t from-slate-950/80 via-slate-950/25 to-transparent" />
                    <BestTimeBadges
                      destinationId={destination.id}
                      className="absolute left-4 top-4 z-10"
                    />
                  </Link>
                  <button
                    type="button"
                    aria-label={`${saved ? "Remove" : "Save"} ${destination.name}`}
                    onClick={() => handleToggleFav(destination.id, destination.name)}
                    className={`glass absolute right-4 top-4 rounded-full p-2.5 text-hero-foreground transition hover:scale-110 active:scale-95 ${
                      poppingId === destination.id ? "animate-heart-pop" : ""
                    }`}
                  >
                    <Heart
                      className={`h-4 w-4 ${saved ? "text-accent" : ""}`}
                      fill={saved ? "currentColor" : "none"}
                    />
                  </button>
                  <Link
                    to="/destinations/$id"
                    params={{ id: destination.id }}
                    className="absolute inset-x-5 bottom-4 z-10 text-hero-foreground"
                  >
                    <p className="flex items-center gap-1 text-xs text-hero-foreground">
                      <MapPin className="h-3 w-3" />
                      {destination.country}
                    </p>
                    <h2 className="mt-1 font-display text-3xl">{destination.name}</h2>
                  </Link>
                </div>
                <div className="p-5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="rounded-full bg-muted px-3 py-1">
                      {destination.category} · {destination.days} days
                    </span>
                    <span className="flex items-center gap-1">
                      <Star className="h-4 w-4 text-accent" fill="currentColor" />
                      {destination.rating}
                    </span>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                    {destination.blurb}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                    <Link
                      to="/plan"
                      search={{ destination: destination.id }}
                      className="text-sm font-semibold text-accent hover:underline"
                    >
                      Calculate travel cost
                    </Link>
                    <div className="flex items-center gap-3">
                      <Link
                        to="/destinations/$id"
                        params={{ id: destination.id }}
                        className="inline-flex items-center gap-2 text-sm font-semibold transition hover:text-accent"
                      >
                        View details
                      </Link>
                      <Link
                        to="/plan"
                        search={{ destination: destination.id, book: true }}
                        className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-2 text-xs font-semibold text-accent-foreground transition hover:scale-105"
                      >
                        Book Now <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <p className="mt-8 text-xs text-muted-foreground">
        Ratings are sample data. Travel cost is estimated in the trip planner from your starting
        city, the distance and the transport you choose.
      </p>
    </PageShell>
  );
}
