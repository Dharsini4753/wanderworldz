import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Heart, MapPin, Search, SlidersHorizontal, Star } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { PageShell } from "@/components/PageShell";
import { categories, destinations } from "@/data/travel";

type DestinationSearch = { q?: string; category?: string; country?: string };

export const Route = createFileRoute("/destinations/")({
  validateSearch: (search: Record<string, unknown>): DestinationSearch => ({
    ...(typeof search["q"] === "string" ? { q: search["q"] } : {}),
    ...(typeof search["category"] === "string" ? { category: search["category"] } : {}),
    ...(typeof search["country"] === "string" ? { country: search["country"] } : {}),
  }),
  head: () => ({ meta: [
    { title: "Worldwide Destinations — WanderWorld" },
    { name: "description", content: "Search and filter premium worldwide destinations with photos, ratings and trip lengths." },
    { property: "og:title", content: "Worldwide Destinations — WanderWorld" },
    { property: "og:description", content: "Find your next beach, mountain, city, culture or adventure journey." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Destinations,
});

function Destinations() {
  const search = Route.useSearch();
  const [query, setQuery] = useState(search.q ?? "");
  const [category, setCategory] = useState(search.category ?? "All");
  const [country, setCountry] = useState(search.country ?? "All");
  const [budget, setBudget] = useState("All");
  const [favourites, setFavourites] = useState<string[]>([]);

  useEffect(() => {
    setQuery(search.q ?? "");
    setCategory(search.category ?? "All");
    setCountry(search.country ?? "All");
  }, [search.q, search.category, search.country]);

  const countryList = useMemo(() => [...new Set(destinations.map((destination) => destination.country))].sort(), []);
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    const [minDays, maxDays] = budget === "All" ? [0, Infinity] : budget.split("-").map(Number) as [number, number];
    return destinations.filter((destination) =>
      (!term || `${destination.name} ${destination.country} ${destination.blurb}`.toLowerCase().includes(term)) &&
      (category === "All" || destination.category === category) &&
      (country === "All" || destination.country === country) && destination.days >= minDays && destination.days <= maxDays,
    );
  }, [query, category, country, budget]);

  const clear = () => { setQuery(""); setCategory("All"); setCountry("All"); setBudget("All"); };
  const input = "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-hidden focus:border-accent";

  return (
    <PageShell eyebrow="The world, curated" title="Find your next destination">
      <div className="rounded-3xl bg-card p-6 shadow-card">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))]">
          <label className="flex items-center gap-3 rounded-xl border border-border bg-background px-4 py-3">
            <Search className="h-4 w-4 shrink-0 text-accent" />
            <input aria-label="Search destinations" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search place or country" className="min-w-0 w-full bg-transparent text-sm outline-hidden" />
          </label>
          <label><span className="sr-only">Travel category</span><select aria-label="Travel category" value={category} onChange={(event) => setCategory(event.target.value)} className={input}>
            {categories.map((item) => <option key={item}>{item === "All" ? "All travel styles" : item}</option>)}
          </select></label>
          <label><span className="sr-only">Country filter</span><select aria-label="Country filter" value={country} onChange={(event) => setCountry(event.target.value)} className={input}>
            <option value="All">All countries</option>{countryList.map((item) => <option key={item}>{item}</option>)}
          </select></label>
          <label><span className="sr-only">Trip length</span><select aria-label="Trip length" value={budget} onChange={(event) => setBudget(event.target.value)} className={input}>
            <option value="All">Any trip length</option><option value="1-5">Up to 5 days</option><option value="6-8">6 to 8 days</option><option value="9-99">9 days or more</option>
          </select></label>
        </div>
        <div className="mt-4 flex items-center justify-between gap-4 text-sm text-muted-foreground">
          <p aria-live="polite"><SlidersHorizontal className="mr-2 inline h-4 w-4 text-accent" />{filtered.length} curated {filtered.length === 1 ? "journey" : "journeys"}</p>
          <button onClick={clear} className="font-semibold text-accent hover:underline">Clear filters</button>
        </div>
      </div>

      {filtered.length === 0 ? <div className="mt-10 rounded-3xl border border-dashed border-border p-16 text-center"><h2 className="font-display text-3xl">No journeys match yet</h2><p className="mt-2 text-muted-foreground">Try a different country, style or budget.</p><button onClick={clear} className="mt-5 rounded-full bg-primary px-5 py-2.5 text-primary-foreground">Show all journeys</button></div> : (
        <div className="mt-10 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((destination) => (
            <article key={destination.id} className="group overflow-hidden rounded-3xl bg-card shadow-card transition duration-500 hover:-translate-y-2 hover:shadow-elegant animate-in fade-in">
              <div className="relative aspect-[4/3] overflow-hidden">
                <img src={destination.image} alt={`${destination.name}, ${destination.country}`} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-card" />
                <button aria-label={`${favourites.includes(destination.id) ? "Remove" : "Save"} ${destination.name}`} onClick={() => setFavourites((items) => items.includes(destination.id) ? items.filter((id) => id !== destination.id) : [...items, destination.id])} className="glass absolute right-4 top-4 rounded-full p-2.5 text-hero-foreground transition hover:scale-110"><Heart className={`h-4 w-4 ${favourites.includes(destination.id) ? "text-accent" : ""}`} fill={favourites.includes(destination.id) ? "currentColor" : "none"} /></button>
                <div className="absolute inset-x-5 bottom-4 text-hero-foreground"><p className="flex items-center gap-1 text-xs text-hero-foreground/80"><MapPin className="h-3 w-3" />{destination.country}</p><h2 className="mt-1 font-display text-3xl">{destination.name}</h2></div>
              </div>
              <div className="p-5">
                <div className="flex items-center justify-between text-sm"><span className="rounded-full bg-muted px-3 py-1">{destination.category} · {destination.days} days</span><span className="flex items-center gap-1"><Star className="h-4 w-4 text-accent" fill="currentColor" />{destination.rating}</span></div>
                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{destination.blurb}</p>
                <div className="mt-5 flex items-end justify-between border-t border-border pt-4"><Link to="/plan" search={{ destination: destination.id }} className="text-sm font-semibold text-accent hover:underline">Calculate travel cost</Link><Link to="/destinations/$id" params={{ id: destination.id }} className="inline-flex items-center gap-2 text-sm font-semibold transition hover:text-accent">View details <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></Link></div>
              </div>
            </article>
          ))}
        </div>
      )}
      <p className="mt-8 text-xs text-muted-foreground">Ratings are sample data. Travel cost is estimated in the trip planner from your starting city, the distance and the transport you choose.</p>
    </PageShell>
  );
}
