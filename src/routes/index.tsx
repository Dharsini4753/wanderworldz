import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Search, MapPin, Star, Heart, Menu, X, Calendar, Users, ArrowRight, Flame, Compass, Sparkles } from "lucide-react";
import { categories, destinations, trending, gems } from "@/data/travel";
import { CurrencySelect } from "@/components/CurrencySelect";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "WanderWorld — Luxury Travel, Curated" },
      { name: "description", content: "Discover breathtaking destinations, trending places and hidden gems with WanderWorld." },
      { property: "og:title", content: "WanderWorld — Luxury Travel, Curated" },
      { property: "og:description", content: "Discover breathtaking destinations, trending places and hidden gems." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const HERO = "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=2000&q=80";
const links = [["Destinations", "/destinations"], ["Explore", "/explore"], ["My Trips", "/trips"], ["Map", "/map"], ["Reviews", "/reviews"], ["Help", "/help"]] as const;

function Index() {
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<string>("All");
  const [favs, setFavs] = useState<string[]>([]);
  const [guests, setGuests] = useState(2);
  const navigate = useNavigate();

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on(); window.addEventListener("scroll", on);
    return () => window.removeEventListener("scroll", on);
  }, []);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return destinations.filter((d) => (cat === "All" || d.category === cat) && (!q || `${d.name} ${d.country}`.toLowerCase().includes(q)));
  }, [query, cat]);

  const toggleFav = (id: string) => setFavs((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${scrolled ? "glass py-3" : "py-6"}`}>
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6">
          <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="flex items-center gap-2 font-display text-2xl text-hero-foreground">
            <Compass className="h-7 w-7 text-accent" /> WanderWorld
          </button>
          <div className="hidden items-center gap-5 xl:gap-8 lg:flex">
            {links.map(([label, to]) => (
              <Link key={to} to={to} className="group relative text-sm tracking-wide text-hero-foreground/80 transition hover:text-hero-foreground">
                {label}<span className="absolute -bottom-1 left-0 h-px w-0 bg-accent transition-all group-hover:w-full" />
              </Link>
            ))}
          </div>
          <div className="hidden items-center gap-3 lg:flex">
            <CurrencySelect dark />
            <span className="flex items-center gap-1 text-sm text-hero-foreground/80"><Heart className="h-4 w-4 text-accent" fill="currentColor" />{favs.length}</span>
            <Link to="/plan" className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground shadow-glow transition hover:scale-105">Plan a trip</Link>
          </div>
          <button aria-label="Menu" onClick={() => setMenu(!menu)} className="text-hero-foreground lg:hidden">{menu ? <X /> : <Menu />}</button>
        </nav>
        {menu && (
          <div className="glass mx-4 mt-3 flex flex-col gap-1 rounded-2xl p-4 lg:hidden animate-in fade-in slide-in-from-top-2">
            {links.map(([label, to]) => <Link key={to} to={to} onClick={() => setMenu(false)} className="rounded-lg px-3 py-3 text-hero-foreground hover:bg-hero-foreground/10">{label}</Link>)}
            <Link to="/plan" onClick={() => setMenu(false)} className="rounded-lg px-3 py-3 text-accent hover:bg-hero-foreground/10">Plan & Cost</Link>
            <div className="px-3 py-2"><CurrencySelect dark /></div>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="relative flex min-h-screen items-center overflow-hidden bg-hero">
        <img src={HERO} alt="Turquoise ocean meeting a white sand beach" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover animate-kenburns" />
        <div className="absolute inset-0 bg-gradient-hero" />
        <div className="relative mx-auto w-full max-w-7xl px-6 pt-32 pb-20">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full glass px-4 py-1.5 text-xs uppercase tracking-[0.3em] text-hero-foreground animate-in fade-in duration-700"><Sparkles className="h-3.5 w-3.5 text-accent" /> Curated luxury journeys</p>
          <h1 className="max-w-4xl font-display text-5xl leading-[1.05] text-hero-foreground sm:text-7xl lg:text-8xl animate-in fade-in slide-in-from-bottom-6 duration-1000">
            The world is <em className="text-accent">waiting</em> for you.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-hero-foreground/80 animate-in fade-in duration-1000">Hand-picked escapes, secret corners and unforgettable stays — designed for travellers who want more.</p>

          <form onSubmit={(e) => { e.preventDefault(); navigate({ to: "/destinations", search: query.trim() ? { q: query.trim() } : {} }); }} className="glass mt-10 grid max-w-4xl gap-3 rounded-3xl p-3 sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_auto] animate-in fade-in slide-in-from-bottom-4 duration-1000">
            <label className="flex items-center gap-3 rounded-2xl bg-hero-foreground/10 px-4 py-3">
              <MapPin className="h-5 w-5 shrink-0 text-accent" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Where to?" aria-label="Destination" className="w-full min-w-0 bg-transparent text-hero-foreground placeholder:text-hero-foreground/60 outline-hidden" />
            </label>
            <label className="flex items-center gap-3 rounded-2xl bg-hero-foreground/10 px-4 py-3">
              <Calendar className="h-5 w-5 shrink-0 text-accent" />
              <input type="date" aria-label="Date" className="w-full min-w-0 bg-transparent text-hero-foreground outline-hidden [color-scheme:dark]" />
            </label>
            <div className="flex items-center gap-3 rounded-2xl bg-hero-foreground/10 px-4 py-3 text-hero-foreground">
              <Users className="h-5 w-5 shrink-0 text-accent" />
              <button type="button" aria-label="Fewer guests" onClick={() => setGuests((g) => Math.max(1, g - 1))} className="px-1">−</button>
              <span className="flex-1 text-center text-sm">{guests} guests</span>
              <button type="button" aria-label="More guests" onClick={() => setGuests((g) => g + 1)} className="px-1">+</button>
            </div>
            <button className="flex items-center justify-center gap-2 rounded-2xl bg-accent px-6 py-3 font-semibold text-accent-foreground shadow-glow transition hover:scale-105"><Search className="h-5 w-5" /> Search</button>
          </form>
          <div className="mt-12 flex gap-10 text-hero-foreground">
            {[["120+", "Destinations"], ["50k", "Happy travellers"], ["4.9", "Average rating"]].map(([n, l]) => (
              <div key={l}><div className="font-display text-3xl">{n}</div><div className="text-xs uppercase tracking-widest text-hero-foreground/60">{l}</div></div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section id="categories" className="mx-auto max-w-7xl scroll-mt-24 px-6 pt-24">
        <SectionTitle eyebrow="Travel styles" title="Choose your kind of escape" />
        <div className="mt-10 flex flex-wrap gap-3">
          {categories.map((c) => (
            <button key={c} onClick={() => { setCat(c); navigate({ to: "/destinations", search: c === "All" ? {} : { category: c } }); }}
              className={`rounded-full border px-6 py-3 text-sm font-medium transition-all hover:-translate-y-0.5 ${cat === c ? "border-primary bg-primary text-primary-foreground shadow-elegant" : "border-border bg-card hover:border-accent hover:text-accent"}`}>{c}</button>
          ))}
        </div>
      </section>

      {/* Destinations */}
      <section id="destinations" className="mx-auto max-w-7xl scroll-mt-24 px-6 py-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <SectionTitle eyebrow="Featured" title="Destinations of a lifetime" />
          <label className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2.5 sm:w-72">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter destinations" aria-label="Filter destinations" className="w-full bg-transparent text-sm outline-hidden" />
          </label>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">{list.length} {list.length === 1 ? "destination" : "destinations"}{cat !== "All" && ` in ${cat}`}</p>
        {list.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-dashed border-border p-16 text-center">
            <p className="font-display text-2xl">No destinations match.</p>
            <button onClick={() => { setQuery(""); setCat("All"); }} className="mt-4 text-accent underline">Clear filters</button>
          </div>
        ) : (
          <div className="mt-8 grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
            {list.map((d) => (
              <article key={d.id} className="group relative overflow-hidden rounded-3xl bg-card shadow-card transition-all duration-500 hover:-translate-y-2 hover:shadow-elegant">
                <div className="relative aspect-[4/5] overflow-hidden">
                  <img src={d.image} alt={`${d.name}, ${d.country}`} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
                  <div className="absolute inset-0 bg-gradient-card" />
                  <button aria-label="Save" onClick={() => toggleFav(d.id)} className="glass absolute right-4 top-4 rounded-full p-2.5 text-hero-foreground transition hover:scale-110">
                    <Heart className={`h-4 w-4 ${favs.includes(d.id) ? "text-accent" : ""}`} fill={favs.includes(d.id) ? "currentColor" : "none"} />
                  </button>
                  <span className="glass absolute left-4 top-4 rounded-full px-3 py-1 text-xs text-hero-foreground">{d.category}</span>
                  <div className="absolute inset-x-0 bottom-0 p-5 text-hero-foreground">
                    <div className="flex items-center gap-1 text-xs text-hero-foreground/80"><MapPin className="h-3 w-3" />{d.country}</div>
                    <h3 className="font-display text-2xl">{d.name}</h3>
                    <div className="mt-2 flex items-center justify-between text-sm">
                      <span className="flex items-center gap-1"><Star className="h-4 w-4 text-accent" fill="currentColor" />{d.rating}</span>
                      <span>{d.days} days</span>
                    </div>
                  </div>
                </div>
                <Link to="/destinations/$id" params={{ id: d.id }} className="flex w-full items-center justify-between px-5 py-4 text-sm font-semibold transition group-hover:text-accent">
                  View journey <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Trending */}
      <section id="trending" className="scroll-mt-16 bg-hero py-24 text-hero-foreground">
        <div className="mx-auto max-w-7xl px-6">
          <SectionTitle eyebrow="Right now" title="Trending places" dark />
          <div className="mt-12 grid gap-5 md:grid-cols-4 md:grid-rows-2 md:h-[560px]">
            {trending.map((t, i) => (
              <Link key={t.id} to="/destinations/$id" params={{ id: t.id }}
                className={`group relative h-64 overflow-hidden rounded-3xl text-left md:h-auto ${i === 0 ? "md:col-span-2 md:row-span-2" : i === 1 ? "md:col-span-2" : ""}`}>
                <img src={t.image} alt={t.name} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-card" />
                <span className="absolute left-5 top-5 flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground"><Flame className="h-3 w-3" />{t.tag}</span>
                <span className="absolute bottom-5 left-5 font-display text-3xl">{t.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Hidden gems */}
      <section id="gems" className="mx-auto max-w-7xl scroll-mt-24 px-6 py-24">
        <SectionTitle eyebrow="Off the map" title="Hidden gems few have seen" />
        <div className="mt-12 grid gap-8 md:grid-cols-3">
          {gems.map((g) => (
            <div key={g.id} className="group">
              <div className="overflow-hidden rounded-[2rem]">
                <img src={g.image} alt={g.name} loading="lazy" className="aspect-[3/4] w-full object-cover transition-transform duration-700 group-hover:scale-105" />
              </div>
              <div className="mt-5 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-widest text-accent">{g.country}</p>
                  <h3 className="font-display text-2xl">{g.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{g.note}</p>
                </div>
                <button aria-label={`Save ${g.name}`} onClick={() => toggleFav(g.id)} className="shrink-0 rounded-full border border-border p-3 transition hover:border-accent hover:text-accent">
                  <Heart className={`h-4 w-4 ${favs.includes(g.id) ? "text-accent" : ""}`} fill={favs.includes(g.id) ? "currentColor" : "none"} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <footer className="bg-hero py-14 text-hero-foreground/70">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 sm:flex-row">
          <span className="flex items-center gap-2 font-display text-xl text-hero-foreground"><Compass className="h-5 w-5 text-accent" /> WanderWorld</span>
          <span className="text-sm">© 2026 WanderWorld. Crafted for curious souls.</span>
        </div>
      </footer>

    </div>
  );
}

function SectionTitle({ eyebrow, title, dark }: { eyebrow: string; title: string; dark?: boolean }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">{eyebrow}</p>
      <h2 className={`mt-3 font-display text-4xl sm:text-5xl ${dark ? "text-hero-foreground" : ""}`}>{title}</h2>
    </div>
  );
}
