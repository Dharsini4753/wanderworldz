import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  MapPin,
  Star,
  Heart,
  Menu,
  X,
  Calendar,
  Users,
  ArrowRight,
  Flame,
  Compass,
  Sparkles,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { categories, destinations, featuredDestinations, trending, gems, destinationCatalog, type Destination } from "@/data/travel";
import { countries } from "@/data/places";
import { BestTimeBadges } from "@/components/BestTime";
import { CurrencySelect } from "@/components/CurrencySelect";
import { MoreMenu } from "@/components/MoreMenu";
import { SiteFooter } from "@/components/SiteFooter";
import { TravelVibeField } from "@/components/TravelVibeField";
import { useTravelState } from "@/lib/travel-state";
import { useWander } from "@/context/WanderContext";
import { buildTravelVibeBio, matchDestinationsForVibe } from "@/lib/travel-vibe";
import { recordDestinationWishlistAction } from "@/lib/wishlist-ranking";

export const homeHead = () => ({
  meta: [
    { title: "WanderWorld — Luxury Travel, Curated" },
    {
      name: "description",
      content:
        "Discover breathtaking destinations, trending places and hidden gems with WanderWorld.",
    },
    { property: "og:title", content: "WanderWorld — Luxury Travel, Curated" },
    {
      property: "og:description",
      content: "Discover breathtaking destinations, trending places and hidden gems.",
    },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ],
});

const HERO =
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=2000&q=80";
const links = [
  ["Home", "/"],
  ["Destinations", "/destinations"],
  ["Explore", "/explore"],
  ["Plan & Cost", "/plan"],
  ["My Trips", "/trips"],
  ["Reviews", "/reviews"],
] as const;

/**
 * Travel vibe is written by CustomerBookingModal and by the picker on this page,
 * so the recommendation strip stays personalised across pages. Key and shape are
 * kept in sync with CustomerBookingModal.tsx.
 */
const TRAVEL_VIBE_STORAGE_KEY = "wwz_travel_vibe";

type StoredTravelVibe = { vibes: string[]; note: string; bio: string };

function readStoredTravelVibe(): StoredTravelVibe | null {
  if (typeof window === "undefined" || typeof window.localStorage?.getItem !== "function") {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(TRAVEL_VIBE_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const record = parsed as Record<string, unknown>;
    return {
      vibes: Array.isArray(record["vibes"])
        ? record["vibes"].filter((item): item is string => typeof item === "string")
        : [],
      note: typeof record["note"] === "string" ? record["note"] : "",
      bio: typeof record["bio"] === "string" ? record["bio"] : "",
    };
  } catch {
    return null;
  }
}

function writeStoredTravelVibe(value: StoredTravelVibe) {
  if (typeof window === "undefined" || typeof window.localStorage?.setItem !== "function") {
    return;
  }
  try {
    window.localStorage.setItem(TRAVEL_VIBE_STORAGE_KEY, JSON.stringify(value));
  } catch {
    // Storage can be full or blocked; the picker still works without it.
  }
}

export function HomePage() {
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [query, setQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [cat, setCat] = useState<string>("All");
  const [isFiltering, setIsFiltering] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [poppingId, setPoppingId] = useState<string | null>(null);
  const navigate = useNavigate();
  const {
    favourites,
    toggleFavourite,
    savedExplorePlaces,
    setFavouritesOpen,
    passengers,
    setPassengers,
    travelDate,
    setTravelDate,
    reviews,
  } = useTravelState();

  const { userProfile } = useWander();
  const [vibeSelection, setVibeSelection] = useState<string[]>([]);
  const [vibeNote, setVibeNote] = useState("");
  const [savedVibeBio, setSavedVibeBio] = useState("");

  // A vibe saved from the booking modal, or from an earlier visit, preloads the
  // picker here so the strip is already scrolling when the page opens.
  useEffect(() => {
    const stored = readStoredTravelVibe();
    if (!stored) return;
    if (stored.vibes.length > 0) setVibeSelection(stored.vibes);
    if (stored.note) setVibeNote(stored.note);
    const bio = stored.bio || buildTravelVibeBio(stored.vibes, stored.note).trim();
    if (bio) setSavedVibeBio(bio);
  }, []);

  // Edits made here are saved straight away, ready for the booking modal and
  // the next visit.
  useEffect(() => {
    const bio = buildTravelVibeBio(vibeSelection, vibeNote).trim();
    if (!bio) return;
    writeStoredTravelVibe({ vibes: vibeSelection, note: vibeNote, bio });
    setSavedVibeBio((current) => (current === bio ? current : bio));
  }, [vibeSelection, vibeNote]);

  // Picking a vibe here takes over from the saved profile bio straight away,
  // so the strip reacts while the visitor is still choosing.
  const activeVibeBio = useMemo(() => {
    const picked = buildTravelVibeBio(vibeSelection, vibeNote).trim();
    return picked || savedVibeBio || userProfile?.bio?.trim() || "";
  }, [vibeSelection, vibeNote, savedVibeBio, userProfile?.bio]);
  const vibeRecommendations = useMemo(
    () =>
      activeVibeBio ? matchDestinationsForVibe(activeVibeBio, destinationCatalog, 6) : [],
    [activeVibeBio],
  );
  const toggleVibe = (vibe: string) =>
    setVibeSelection((current) =>
      current.includes(vibe) ? current.filter((item) => item !== vibe) : [...current, vibe],
    );

  // Only loop the strip when there is enough to scroll; otherwise the list is
  // shorter than the viewport and a second copy would just look duplicated.
  const stripDestinations =
    vibeRecommendations.length > 2
      ? [...vibeRecommendations, ...vibeRecommendations]
      : vibeRecommendations;

  const savedCount = favourites.length + savedExplorePlaces.length;
  const averageReviewRating =
    reviews.length > 0
      ? (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1)
      : null;

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on);
    return () => window.removeEventListener("scroll", on);
  }, []);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return featuredDestinations.filter(
      (d) =>
        (cat === "All" || d.category === cat) &&
        (!q || `${d.name} ${d.country}`.toLowerCase().includes(q)),
    );
  }, [query, cat]);

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return destinations
      .filter((d) => `${d.name} ${d.country}`.toLowerCase().includes(q))
      .slice(0, 5);
  }, [query]);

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

  const handleCategorySelect = (c: string) => {
    setCat(c);
    setIsFiltering(true);
    setTimeout(() => setIsFiltering(false), 220);
  };

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSuggestions(false);
    setIsSearching(true);
    setTimeout(() => {
      setIsSearching(false);
      navigate({
        to: "/destinations",
        search: {
          ...(query.trim() ? { q: query.trim() } : {}),
          ...(cat !== "All" ? { category: cat } : {}),
        },
      });
    }, 280);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${scrolled ? "glass py-3" : "py-5 sm:py-6"}`}
      >
        <nav className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 xl:gap-6">
          {/* Left: Brand Logo + Currency Selector (separated from nav links & Contact) */}
          <div className="flex shrink-0 items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="flex items-center gap-1.5 font-display text-lg text-hero-foreground transition hover:opacity-90 sm:gap-2 sm:text-2xl"
            >
              <Compass className="h-5 w-5 shrink-0 text-accent sm:h-7 sm:w-7" />
              <span>WanderWorld</span>
            </button>
            <span className="hidden h-5 w-px bg-hero-foreground/20 xl:block" aria-hidden="true" />
            <div className="hidden xl:block">
              <CurrencySelect dark />
            </div>
          </div>

          {/* Center: Main Navigation Links */}
          <div className="hidden items-center gap-5 xl:flex 2xl:gap-7">
            {links.map(([label, to]) => (
              <Link
                key={to}
                to={to}
                className="group relative whitespace-nowrap text-sm tracking-wide text-hero-foreground transition hover:text-hero-foreground"
                activeProps={{
                  className:
                    "group relative whitespace-nowrap text-sm tracking-wide text-accent font-semibold",
                }}
                activeOptions={{ exact: true }}
              >
                {label}
                <span className="absolute -bottom-1 left-0 h-px w-0 bg-accent transition-all duration-300 group-hover:w-full" />
              </Link>
            ))}
            <MoreMenu className="group relative inline-flex items-center gap-1 whitespace-nowrap text-sm tracking-wide text-hero-foreground transition hover:text-hero-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent" />
          </div>

          {/* Right: Wishlist, CTA & Mobile Controls */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <div className="xl:hidden">
              <CurrencySelect dark />
            </div>
            <button
              type="button"
              onClick={() => setFavouritesOpen(true)}
              aria-label={`Open saved wishlist (${savedCount} saved)`}
              className="flex shrink-0 items-center gap-1.5 rounded-full border border-hero-foreground/20 bg-hero-foreground/10 px-2.5 py-2 text-xs font-semibold text-hero-foreground transition hover:border-accent hover:text-accent sm:px-3"
            >
              <Heart
                className="h-3.5 w-3.5 text-accent sm:h-4 sm:w-4"
                fill={savedCount > 0 ? "currentColor" : "none"}
              />
              <span>{savedCount}</span>
            </button>
            <Link
              to="/plan"
              className="hidden shrink-0 whitespace-nowrap rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground shadow-glow transition hover:scale-105 active:scale-95 sm:inline-flex"
            >
              Plan a trip
            </Link>
            <button
              type="button"
              aria-label={menu ? "Close menu" : "Open menu"}
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
              className="rounded-full p-2 text-hero-foreground transition hover:bg-hero-foreground/10 xl:hidden"
            >
              {menu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </nav>

        {menu && (
          <div className="glass mx-4 mt-3 grid grid-cols-2 gap-1.5 rounded-2xl p-4 xl:hidden animate-in fade-in slide-in-from-top-2">
            {links.map(([label, to]) => (
              <Link
                key={to}
                to={to}
                onClick={() => setMenu(false)}
                className="rounded-xl px-3 py-2.5 text-sm text-hero-foreground transition hover:bg-hero-foreground/10"
                activeProps={{
                  className:
                    "rounded-xl bg-hero-foreground/10 px-3 py-2.5 text-sm text-accent font-semibold",
                }}
                activeOptions={{ exact: true }}
              >
                {label}
              </Link>
            ))}
            <MoreMenu
              onNavigate={() => setMenu(false)}
              className="flex w-full items-center justify-start gap-1 rounded-xl px-3 py-2.5 text-sm text-hero-foreground transition hover:bg-hero-foreground/10 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
            />
            <div className="col-span-2 mt-1 flex items-center justify-end border-t border-hero-foreground/10 pt-3 sm:hidden">
              <Link
                to="/plan"
                onClick={() => setMenu(false)}
                className="w-full rounded-full bg-accent px-4 py-2.5 text-center text-xs font-semibold text-accent-foreground shadow-glow"
              >
                Plan a trip
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="relative flex min-h-screen items-center overflow-hidden bg-hero">
        <img
          src={HERO}
          alt="Turquoise ocean meeting a white sand beach"
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover animate-kenburns"
        />
        <div className="absolute inset-0 bg-gradient-hero" />
        <div className="relative mx-auto w-full max-w-7xl px-6 pt-32 pb-20">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full glass px-4 py-1.5 text-xs uppercase tracking-[0.3em] text-hero-foreground animate-in fade-in duration-700">
            <Sparkles className="h-3.5 w-3.5 text-accent" /> Curated luxury journeys
          </p>
          <h1 className="max-w-4xl font-display text-5xl leading-[1.05] text-hero-foreground sm:text-7xl lg:text-8xl animate-in fade-in slide-in-from-bottom-6 duration-1000">
            The world is <em className="text-accent">waiting</em> for you.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-hero-foreground animate-in fade-in duration-1000">
            Hand-picked escapes, secret corners and unforgettable stays — designed for travellers
            who want more.
          </p>

          <form
            onSubmit={handleHeroSearch}
            className="glass relative mt-10 grid max-w-4xl gap-3 rounded-3xl p-3 sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_auto] animate-in fade-in slide-in-from-bottom-4 duration-1000"
          >
            <div className="relative">
              <label className="flex items-center gap-3 rounded-2xl bg-hero-foreground/10 px-4 py-3 transition focus-within:bg-hero-foreground/15">
                <MapPin className="h-5 w-5 shrink-0 text-accent" />
                <input
                  value={query}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 160)}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setShowSuggestions(true);
                  }}
                  placeholder="Where to?"
                  aria-label="Destination"
                  className="w-full min-w-0 bg-transparent text-hero-foreground placeholder:text-hero-foreground outline-hidden"
                />
              </label>
              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-elegant animate-in fade-in slide-in-from-top-2">
                  {suggestions.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setQuery(item.name);
                        setShowSuggestions(false);
                        navigate({ to: "/destinations/$id", params: { id: item.id } });
                      }}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm transition hover:bg-muted"
                    >
                      <span className="flex items-center gap-2.5 font-medium">
                        <MapPin className="h-4 w-4 text-accent" />
                        {item.name}
                        <span className="text-xs text-muted-foreground">{item.country}</span>
                      </span>
                      <span className="text-xs text-muted-foreground">{item.days} days</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <label className="flex items-center gap-3 rounded-2xl bg-hero-foreground/10 px-4 py-3 transition focus-within:bg-hero-foreground/15">
              <Calendar className="h-5 w-5 shrink-0 text-accent" />
              <input
                type="date"
                aria-label="Date"
                value={travelDate}
                onChange={(e) => setTravelDate(e.target.value)}
                className="w-full min-w-0 bg-transparent text-hero-foreground outline-hidden [color-scheme:dark]"
              />
            </label>
            <div className="flex items-center gap-3 rounded-2xl bg-hero-foreground/10 px-4 py-3 text-hero-foreground">
              <Users className="h-5 w-5 shrink-0 text-accent" />
              <button
                type="button"
                aria-label="Fewer guests"
                onClick={() => setPassengers(Math.max(1, passengers - 1))}
                className="flex h-6 w-6 items-center justify-center rounded-full transition hover:bg-hero-foreground/15 active:scale-90"
              >
                −
              </button>
              <span className="flex-1 text-center text-sm font-medium">
                {passengers} {passengers === 1 ? "guest" : "guests"}
              </span>
              <button
                type="button"
                aria-label="More guests"
                onClick={() => setPassengers(Math.min(20, passengers + 1))}
                className="flex h-6 w-6 items-center justify-center rounded-full transition hover:bg-hero-foreground/15 active:scale-90"
              >
                +
              </button>
            </div>
            <button
              type="submit"
              disabled={isSearching}
              className="flex items-center justify-center gap-2 rounded-2xl bg-accent px-6 py-3 font-semibold text-accent-foreground shadow-glow transition hover:scale-105 active:scale-95 disabled:opacity-80"
            >
              {isSearching ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" /> Searching
                </>
              ) : (
                <>
                  <Search className="h-5 w-5" /> Search
                </>
              )}
            </button>
          </form>

          <div className="mt-12 flex flex-wrap gap-8 text-hero-foreground sm:gap-10">
            <a href="#destinations" className="group transition hover:text-accent">
              <div className="font-display text-3xl">{featuredDestinations.length}</div>
              <div className="text-xs uppercase tracking-widest text-hero-foreground transition group-hover:text-accent">
                Featured destinations
              </div>
            </a>
            <Link to="/explore" className="group transition hover:text-accent">
              <div className="font-display text-3xl">{countries.length}</div>
              <div className="text-xs uppercase tracking-widest text-hero-foreground transition group-hover:text-accent">
                Countries in Explore
              </div>
            </Link>
            {averageReviewRating !== null && (
              <Link to="/reviews" className="group transition hover:text-accent">
                <div className="font-display text-3xl">{averageReviewRating}</div>
                <div className="text-xs uppercase tracking-widest text-hero-foreground transition group-hover:text-accent">
                  Average rating
                </div>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Travel vibe picker + auto-scrolling recommendations */}
      <section id="vibe-recommendations" className="mx-auto max-w-7xl scroll-mt-24 px-6 pt-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-accent animate-pulse" />
            <SectionTitle eyebrow="Personalized" title="Recommended for your travel vibe" />
          </div>
          <p className="max-w-md text-sm text-muted-foreground">
            {activeVibeBio ? (
              <>
                Matched to{" "}
                <span className="font-medium italic text-foreground">
                  &ldquo;{activeVibeBio}&rdquo;
                </span>
              </>
            ) : (
              "Pick your trip styles and we will line up destinations that fit."
            )}
          </p>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)] lg:items-start">
          <TravelVibeField
            idPrefix="home-travel-vibe"
            selectedVibes={vibeSelection}
            onToggleVibe={toggleVibe}
            note={vibeNote}
            onNoteChange={setVibeNote}
          />

          {vibeRecommendations.length > 0 ? (
            <div className="min-w-0">
              <AutoScrollTrack active={vibeRecommendations.length > 2}>
                {stripDestinations.map((d, index) => (
                  <VibeDestinationCard
                    key={`${d.id}-${index}`}
                    destination={d}
                    duplicate={index >= vibeRecommendations.length}
                    saved={favourites.includes(d.id)}
                    popping={poppingId === d.id}
                    onToggle={() => handleToggleFav(d.id, d.name)}
                  />
                ))}
              </AutoScrollTrack>
              <p aria-live="polite" className="mt-3 text-xs text-muted-foreground">
                {vibeRecommendations.length}{" "}
                {vibeRecommendations.length === 1 ? "destination matches" : "destinations match"}{" "}
                this vibe
              </p>
            </div>
          ) : (
            <div className="flex min-h-[260px] flex-col justify-center rounded-3xl border border-dashed border-border px-6 py-10 text-center">
              <p className="font-display text-2xl">No matches yet</p>
              <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
                Choose a travel style, or add a short note such as &ldquo;waterfalls, quiet
                beaches&rdquo;, and matching destinations appear here.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Categories */}
      <section id="categories" className="mx-auto max-w-7xl scroll-mt-24 px-6 pt-24">
        <SectionTitle eyebrow="Travel styles" title="Choose your kind of escape" />
        <div className="mt-10 flex flex-wrap gap-3">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={cat === c}
              onClick={() => handleCategorySelect(c)}
              className={`rounded-full border px-6 py-3 text-sm font-medium transition-all hover:-translate-y-0.5 active:scale-95 ${
                cat === c
                  ? "border-primary bg-primary text-primary-foreground shadow-elegant"
                  : "border-border bg-card hover:border-accent hover:text-accent"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </section>

      {/* Destinations */}
      <section id="destinations" className="mx-auto max-w-7xl scroll-mt-24 px-6 py-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <SectionTitle eyebrow="Featured" title="Destinations of a lifetime" />
          <label className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2.5 transition focus-within:border-accent sm:w-72">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter destinations"
              aria-label="Filter destinations"
              className="w-full bg-transparent text-sm outline-hidden"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear destination filter"
                onClick={() => setQuery("")}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
          <p aria-live="polite">
            {list.length} {list.length === 1 ? "destination" : "destinations"}
            {cat !== "All" && ` in ${cat}`}
          </p>
          <Link
            to="/destinations"
            search={{
              ...(cat !== "All" ? { category: cat } : {}),
              ...(query.trim() ? { q: query.trim() } : {}),
            }}
            className="inline-flex items-center gap-1.5 font-semibold text-accent transition hover:underline"
          >
            Open full directory {cat !== "All" ? `(${cat})` : ""} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {isFiltering ? (
          <div className="mt-8 grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="overflow-hidden rounded-3xl bg-card shadow-card animate-pulse"
              >
                <div className="aspect-[4/5] bg-muted" />
                <div className="p-5">
                  <div className="h-4 w-28 rounded bg-muted" />
                </div>
              </div>
            ))}
          </div>
        ) : list.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-dashed border-border p-16 text-center animate-in fade-in">
            <p className="font-display text-2xl">No destinations match.</p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCat("All");
              }}
              className="mt-4 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:scale-105"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
            {list.map((d) => {
              const saved = favourites.includes(d.id);
              return (
                <article
                  key={d.id}
                  className="group relative overflow-hidden rounded-3xl bg-card shadow-card transition-all duration-500 hover:-translate-y-2 hover:shadow-elegant animate-fade-slide"
                >
                  <div className="relative aspect-[4/5] overflow-hidden">
                    <Link
                      to="/destinations/$id"
                      params={{ id: d.id }}
                      className="block h-full w-full"
                    >
                      {d.image ? (
                        <img
                          src={d.image}
                          alt={`${d.name}, ${d.country}`}
                          onError={(event) => event.currentTarget.remove()}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                        />
                      ) : (
                        <div className="h-full w-full bg-gradient-to-br from-slate-200 to-slate-100" aria-label={`No verified photo for ${d.name}`} />
                      )}
                      <div className="absolute inset-0 bg-gradient-card" />
                    </Link>
                    <button
                      type="button"
                      aria-label={`${saved ? "Remove" : "Save"} ${d.name}`}
                      onClick={() => handleToggleFav(d.id, d.name)}
                      className={`glass absolute right-4 top-4 rounded-full p-2.5 text-hero-foreground transition hover:scale-110 active:scale-95 ${
                        poppingId === d.id ? "animate-heart-pop" : ""
                      }`}
                    >
                      <Heart
                        className={`h-4 w-4 transition-colors ${saved ? "text-accent" : ""}`}
                        fill={saved ? "currentColor" : "none"}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCategorySelect(d.category)}
                      className="glass absolute left-4 top-4 rounded-full px-3 py-1 text-xs text-hero-foreground transition hover:border-accent hover:text-accent"
                    >
                      {d.category}
                    </button>
                    <BestTimeBadges destinationId={d.id} className="absolute left-4 top-12 z-10" />
                    <Link
                      to="/destinations/$id"
                      params={{ id: d.id }}
                      className="absolute inset-x-0 bottom-0 p-5 text-hero-foreground"
                    >
                      <div className="flex items-center gap-1 text-xs text-hero-foreground">
                        <MapPin className="h-3 w-3" />
                        {d.country}
                      </div>
                      <h3 className="font-display text-2xl">{d.name}</h3>
                      <div className="mt-2 flex items-center justify-between text-sm">
                        <span className="flex items-center gap-1">
                          <Star className="h-4 w-4 text-accent" fill="currentColor" />
                          {d.rating}
                        </span>
                        <span>{d.days} days</span>
                      </div>
                    </Link>
                  </div>
                  <div className="flex items-center justify-between px-5 py-4 text-sm font-semibold">
                    <Link
                      to="/plan"
                      search={{ destination: d.id }}
                      className="text-xs text-muted-foreground transition hover:text-accent"
                    >
                      Estimate cost
                    </Link>
                    <Link
                      to="/destinations/$id"
                      params={{ id: d.id }}
                      className="inline-flex items-center gap-1.5 transition group-hover:text-accent"
                    >
                      View journey{" "}
                      <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Trending */}
      <section id="trending" className="scroll-mt-16 bg-hero py-24 text-hero-foreground">
        <div className="mx-auto max-w-7xl px-6">
          <SectionTitle eyebrow="Right now" title="Trending places" dark />
          <div className="mt-12 grid gap-5 md:grid-cols-4 md:grid-rows-2 md:h-[560px]">
            {trending.map((t, i) => (
              <Link
                key={t.id}
                to="/destinations/$id"
                params={{ id: t.id }}
                className={`group relative h-64 overflow-hidden rounded-3xl text-left transition duration-500 hover:shadow-elegant md:h-auto ${
                  i === 0 ? "md:col-span-2 md:row-span-2" : i === 1 ? "md:col-span-2" : ""
                }`}
              >
                {t.image && <img src={t.image} alt={t.name} onError={(event) => event.currentTarget.remove()} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />}
                <div className="absolute inset-0 bg-gradient-card" />
                <span className="absolute left-5 top-5 flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
                  <Flame className="h-3 w-3" />
                  {t.tag}
                </span>
                <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-3">
                  <span className="font-display text-3xl">{t.name}</span>
                  <span className="inline-flex items-center gap-1 rounded-full glass px-3 py-1.5 text-xs font-semibold opacity-0 transition-all duration-300 group-hover:opacity-100">
                    Explore <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Hidden gems */}
      <section id="gems" className="mx-auto max-w-7xl scroll-mt-24 px-6 py-24">
        <SectionTitle eyebrow="Off the map" title="Hidden gems few have seen" />
        <div className="mt-12 grid gap-8 md:grid-cols-3">
          {gems.map((g) => {
            const saved = favourites.includes(g.id);
            return (
              <div key={g.id} className="group">
                <Link
                  to="/destinations/$id"
                  params={{ id: g.id }}
                  className="relative block overflow-hidden rounded-[2rem] shadow-card transition duration-500 group-hover:-translate-y-1 group-hover:shadow-elegant"
                >
                  {g.image ? (
                    <img src={g.image} alt={g.name} onError={(event) => event.currentTarget.remove()} loading="lazy" className="aspect-[3/4] w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  ) : (
                    <div className="aspect-[3/4] bg-gradient-to-br from-slate-200 to-slate-100" aria-label={`No verified photo for ${g.name}`} />
                  )}
                  <span className="glass absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-hero-foreground opacity-0 transition duration-300 group-hover:opacity-100">
                    View journey <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
                <div className="mt-5 flex items-start justify-between gap-4">
                  <Link to="/destinations/$id" params={{ id: g.id }} className="min-w-0 flex-1">
                    <p className="text-xs uppercase tracking-widest text-accent">{g.country}</p>
                    <h3 className="font-display text-2xl transition group-hover:text-accent">
                      {g.name}
                    </h3>
                    <p className="mt-1 text-sm text-muted-foreground">{g.note}</p>
                  </Link>
                  <button
                    type="button"
                    aria-label={`${saved ? "Remove" : "Save"} ${g.name}`}
                    onClick={() => handleToggleFav(g.id, g.name)}
                    className={`shrink-0 rounded-full border border-border p-3 transition hover:border-accent hover:text-accent active:scale-95 ${
                      poppingId === g.id ? "animate-heart-pop" : ""
                    }`}
                  >
                    <Heart
                      className={`h-4 w-4 ${saved ? "text-accent" : ""}`}
                      fill={saved ? "currentColor" : "none"}
                    />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

/**
 * Horizontal strip that drifts on its own. It pauses on hover, keyboard focus
 * and touch so the cards stay readable and manual scrolling still works.
 */
function AutoScrollTrack({ active, children }: { active: boolean; children: React.ReactNode }) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(false);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || !active) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;

    let frame = 0;
    let last = performance.now();
    const step = (now: number) => {
      const delta = Math.min(now - last, 64);
      last = now;
      if (!pausedRef.current) {
        // The list is rendered twice, so half the track width is one full loop.
        const half = track.scrollWidth / 2;
        if (half > 0) {
          track.scrollLeft += delta * 0.045;
          if (track.scrollLeft >= half) track.scrollLeft -= half;
        }
      }
      frame = window.requestAnimationFrame(step);
    };
    frame = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frame);
  }, [active]);

  const pause = () => {
    pausedRef.current = true;
  };
  const resume = () => {
    pausedRef.current = false;
  };

  return (
    <div
      ref={trackRef}
      role="region"
      aria-label="Recommended destinations"
      tabIndex={0}
      onMouseEnter={pause}
      onMouseLeave={resume}
      onFocusCapture={pause}
      onBlurCapture={resume}
      onTouchStart={pause}
      onTouchEnd={resume}
      className="flex gap-5 overflow-x-auto pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {children}
    </div>
  );
}

function VibeDestinationCard({
  destination: d,
  duplicate,
  saved,
  popping,
  onToggle,
}: {
  destination: Destination;
  duplicate: boolean;
  saved: boolean;
  popping: boolean;
  onToggle: () => void;
}) {
  // The second pass exists only to make the loop seamless, so it stays out of
  // the accessibility tree and the tab order.
  const tabIndex = duplicate ? -1 : undefined;
  return (
    <article
      aria-hidden={duplicate ? true : undefined}
      className="group relative w-[248px] shrink-0 overflow-hidden rounded-3xl bg-card shadow-card transition duration-500 hover:-translate-y-1.5 hover:shadow-elegant"
    >
      <div className="relative aspect-[4/5] overflow-hidden">
        <Link
          to="/destinations/$id"
          params={{ id: d.id }}
          tabIndex={tabIndex}
          className="block h-full w-full"
        >
          {d.image ? (
            <img
              src={d.image}
              alt={duplicate ? "" : `${d.name}, ${d.country}`}
              onError={(event) => event.currentTarget.remove()}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
            />
          ) : (
            <div
              className="h-full w-full bg-gradient-to-br from-slate-200 to-slate-100"
              aria-label={duplicate ? undefined : `No photo for ${d.name}`}
            />
          )}
          <div className="absolute inset-0 bg-gradient-card" />
        </Link>
        {!duplicate && (
          <button
            type="button"
            aria-label={`${saved ? "Remove" : "Save"} ${d.name}`}
            onClick={onToggle}
            className={`glass absolute right-4 top-4 rounded-full p-2.5 text-hero-foreground transition hover:scale-110 active:scale-95 ${
              popping ? "animate-heart-pop" : ""
            }`}
          >
            <Heart
              className={`h-4 w-4 transition-colors ${saved ? "text-accent" : ""}`}
              fill={saved ? "currentColor" : "none"}
            />
          </button>
        )}
        <span className="glass absolute left-4 top-4 rounded-full px-3 py-1 text-xs text-hero-foreground">
          {d.category}
        </span>
        <Link
          to="/destinations/$id"
          params={{ id: d.id }}
          tabIndex={tabIndex}
          className="absolute inset-x-0 bottom-0 p-4 text-hero-foreground"
        >
          <div className="flex items-center gap-1 text-xs">
            <MapPin className="h-3 w-3" />
            {d.country}
          </div>
          <h3 className="font-display text-xl">{d.name}</h3>
          <div className="mt-1.5 flex items-center justify-between text-xs">
            <span className="flex items-center gap-1">
              <Star className="h-3.5 w-3.5 text-accent" fill="currentColor" />
              {d.rating}
            </span>
            <span>{d.days} days</span>
          </div>
        </Link>
      </div>
      <div className="flex items-center justify-between px-4 py-3 text-xs font-semibold">
        <Link
          to="/plan"
          search={{ destination: d.id }}
          tabIndex={tabIndex}
          className="text-muted-foreground transition hover:text-accent"
        >
          Plan
        </Link>
        <Link
          to="/destinations/$id"
          params={{ id: d.id }}
          tabIndex={tabIndex}
          className="text-accent transition hover:underline"
        >
          Explore &rarr;
        </Link>
      </div>
    </article>
  );
}

function SectionTitle({
  eyebrow,
  title,
  dark,
}: {
  eyebrow: string;
  title: string;
  dark?: boolean;
}) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">{eyebrow}</p>
      <h2
        className={`mt-3 font-display text-4xl sm:text-5xl ${dark ? "text-hero-foreground" : ""}`}
      >
        {title}
      </h2>
    </div>
  );
}
