import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Bus,
  Calculator,
  CalendarDays,
  Car,
  CheckCircle2,
  Compass,
  Download,
  ExternalLink,
  Heart,
  LayoutDashboard,
  Loader2,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  Plane,
  Search,
  Send,
  Sparkles,
  Star,
  ThumbsUp,
  TrainFront,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { CurrencySelect } from "@/components/CurrencySelect";
import { DestinationPhoto } from "@/components/DestinationPhoto";
import { categories, destinations } from "@/data/travel";
import { getJourneyDetail } from "@/data/journeys";
import { origins } from "@/data/origins";
import { type TripStatus } from "@/data/trips";
import { CONTACT_INFO } from "@/lib/contact";
import {
  availableTransports,
  calcTravelCost,
  CAR_SEATS,
  distanceKm,
  TAX_RATE,
  TRANSPORTS,
  TRANSPORT_ORDER,
  type Transport,
} from "@/lib/cost";
import { useCurrency } from "@/lib/currency";
import { useTravelState } from "@/lib/travel-state";
import { canReviewTrip } from "@/lib/trips";
import { PhoneInput } from "@/components/PhoneInput";
import { validatePhone } from "@/lib/phone";

type AdminTab = "dashboard" | "destinations" | "planner" | "trips" | "concierge";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const ICONS = { bus: Bus, car: Car, train: TrainFront, flight: Plane } as const;

const NAV_TABS: { id: AdminTab; label: string; shortLabel: string; icon: typeof LayoutDashboard }[] = [
  { id: "dashboard", label: "Dashboard", shortLabel: "Home", icon: LayoutDashboard },
  { id: "destinations", label: "Destinations", shortLabel: "Places", icon: MapPin },
  { id: "planner", label: "Trip Planner", shortLabel: "Planner", icon: Calculator },
  { id: "trips", label: "My Trips", shortLabel: "Trips", icon: Plane },
  { id: "concierge", label: "Concierge & Reviews", shortLabel: "Concierge", icon: MessageSquare },
];

export function AdminApp() {
  const [tab, setTab] = useState<AdminTab>("dashboard");
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);

  // Destinations view state
  const [placeQuery, setPlaceQuery] = useState("");
  const [placeCategory, setPlaceCategory] = useState<string>("All");
  const [placeCountry, setPlaceCountry] = useState<string>("All");

  // Planner view state
  const [fromId, setFromId] = useState(origins[0]?.id ?? "");
  const [destId, setDestId] = useState(destinations[0]?.id ?? "");
  const [transport, setTransport] = useState<Transport>("train");
  const [nights, setNights] = useState(2);
  const [customer, setCustomer] = useState({ name: "", email: "", phone: "" });
  const [phoneCountryCode, setPhoneCountryCode] = useState("IN");
  const [planErrors, setPlanErrors] = useState<string[]>([]);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingRef, setBookingRef] = useState<string | null>(null);

  // Trips view state
  const [tripFilter, setTripFilter] = useState<"all" | TripStatus>("all");
  const [feedbackTripId, setFeedbackTripId] = useState<string | null>(null);
  const [feedbackForm, setFeedbackForm] = useState({ rating: 5, text: "" });
  const [feedbackError, setFeedbackError] = useState("");

  // Concierge & Reviews view state
  const [msgForm, setMsgForm] = useState({ name: "", email: "", message: "" });
  const [msgError, setMsgError] = useState("");
  const [msgSending, setMsgSending] = useState(false);
  const [msgSentRef, setMsgSentRef] = useState<string | null>(null);
  const [reviewForm, setReviewForm] = useState({ name: "", place: destinations[0]?.name ?? "", rating: 5, text: "" });

  const { money } = useCurrency();
  const {
    favourites,
    toggleFavourite,
    savedExplorePlaces,
    setFavouritesOpen,
    passengers,
    setPassengers,
    travelDate,
    setTravelDate,
    trips,
    addDemoTrip,
    removeDemoTrip,
    markTripStatus,
    tripFeedback,
    saveTripFeedback,
    reviews,
    addReview,
    helpfulReviewIds,
    toggleHelpfulReview,
  } = useTravelState();

  const savedCount = favourites.length + savedExplorePlaces.length;

  useEffect(() => {
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  const handleInstallApp = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    const result = await installEvent.userChoice;
    if (result.outcome === "accepted") {
      toast.success("WanderWorld installed as an app!");
      setInstallEvent(null);
    }
  };

  // Derived dashboard metrics
  const upcomingTrips = useMemo(() => trips.filter((t) => t.status === "upcoming"), [trips]);
  const visitedTrips = useMemo(() => trips.filter((t) => t.status === "visited"), [trips]);
  const avgRating = useMemo(
    () => (reviews.length ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1) : "—"),
    [reviews],
  );

  // Derived destinations list
  const countriesList = useMemo(
    () => [...new Set(destinations.map((d) => d.country))].sort(),
    [],
  );
  const filteredDestinations = useMemo(() => {
    const q = placeQuery.trim().toLowerCase();
    return destinations.filter(
      (d) =>
        (!q || `${d.name} ${d.country} ${d.blurb}`.toLowerCase().includes(q)) &&
        (placeCategory === "All" || d.category === placeCategory) &&
        (placeCountry === "All" || d.country === placeCountry),
    );
  }, [placeQuery, placeCategory, placeCountry]);

  // Derived planner cost
  const from = origins.find((o) => o.id === fromId) ?? origins[0]!;
  const dest = destinations.find((d) => d.id === destId) ?? destinations[0]!;
  const straightKm = distanceKm(from.coordinates, getJourneyDetail(dest).coordinates);
  const available = availableTransports(from.country, dest.country);
  const activeMode: Transport = available.includes(transport) ? transport : "flight";
  const rule = TRANSPORTS[activeMode];
  const cost = calcTravelCost({ distanceKm: straightKm, transport: activeMode, passengers });
  const samePlace = straightKm < 5;

  const openPlannerFor = (destinationId: string, defaultDays?: number) => {
    setDestId(destinationId);
    if (defaultDays) setNights(Math.max(1, Math.min(14, defaultDays - 1)));
    setBookingRef(null);
    setTab("planner");
  };

  const handleToggleFav = (id: string, name: string) => {
    const added = toggleFavourite(id);
    if (added) toast.success(`Saved ${name} to wishlist`);
    else toast.info(`Removed ${name} from wishlist`);
  };

  const handleBookDemo = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: string[] = [];
    if (samePlace) errs.push("From and To are the same place.");
    if (!travelDate) errs.push("Choose a travel date.");
    if (!customer.name.trim()) errs.push("Full name is required.");
    if (!/^\S+@\S+\.\S+$/.test(customer.email.trim())) errs.push("Enter a valid email.");
    if (!validatePhone(phoneCountryCode, customer.phone).valid) {
      errs.push(validatePhone(phoneCountryCode, customer.phone).message);
    }
    setPlanErrors(errs);
    if (errs.length) return;

    setBookingSubmitting(true);
    setTimeout(() => {
      const ref = `WW-${String(Date.now()).slice(-6)}`;
      const start = new Date(`${travelDate}T00:00:00`);
      const end = new Date(start);
      end.setDate(end.getDate() + nights);
      const endDate = Number.isNaN(end.getTime()) ? travelDate : end.toISOString().slice(0, 10);

      addDemoTrip({
        destinationId: dest.id,
        startDate: travelDate,
        endDate,
        travellers: passengers,
        status: "upcoming",
      });
      setBookingSubmitting(false);
      setBookingRef(ref);
      toast.success(`Demo booking ${ref} added to My Trips!`);
    }, 450);
  };

  const handleSaveFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackTripId || feedbackForm.text.trim().length < 10) {
      setFeedbackError("Please write at least 10 characters.");
      return;
    }
    saveTripFeedback(feedbackTripId, { rating: feedbackForm.rating, text: feedbackForm.text.trim() });
    setFeedbackTripId(null);
    setFeedbackError("");
    toast.success("Post-trip feedback saved!");
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (msgForm.name.trim().length < 2 || !/^\S+@\S+\.\S+$/.test(msgForm.email.trim()) || msgForm.message.trim().length < 10) {
      setMsgError("Enter your name, a valid email, and a message (10+ chars).");
      return;
    }
    setMsgError("");
    setMsgSending(true);
    setTimeout(() => {
      const ref = `MSG-${String(Date.now()).slice(-5)}`;
      setMsgSending(false);
      setMsgSentRef(ref);
      setMsgForm({ name: "", email: "", message: "" });
      toast.success(`Concierge message ${ref} sent!`);
    }, 400);
  };

  const handlePostReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewForm.name.trim() || reviewForm.text.trim().length < 10) {
      toast.error("Please add your name and at least 10 characters.");
      return;
    }
    addReview({
      name: reviewForm.name.trim(),
      place: reviewForm.place,
      rating: reviewForm.rating,
      text: reviewForm.text.trim(),
    });
    setReviewForm({ ...reviewForm, name: "", text: "", rating: 5 });
    toast.success("Review published!");
  };

  const tripItems = useMemo(
    () =>
      trips.flatMap((trip) => {
        const destination = destinations.find((d) => d.id === trip.destinationId);
        return destination ? [{ ...trip, destination }] : [];
      }),
    [trips],
  );
  const visibleTrips = tripItems.filter((t) => tripFilter === "all" || t.status === tripFilter);

  const inputClass =
    "w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm outline-hidden transition focus:border-accent";

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-72 lg:shrink-0 lg:flex-col lg:justify-between lg:border-r lg:border-hero-foreground/10 lg:bg-hero lg:p-6 lg:text-hero-foreground">
        <div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-display text-2xl">
              <Compass className="h-7 w-7 text-accent" />
              <span>WanderWorld</span>
            </div>
            <span className="rounded-full bg-accent/20 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-accent">
              App
            </span>
          </div>
          <p className="mt-2 text-xs text-hero-foreground">Curated Travel Workspace</p>

          <nav aria-label="App navigation" className="mt-8 space-y-1.5">
            {NAV_TABS.map(({ id, label, icon: Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition ${
                    active
                      ? "bg-accent text-accent-foreground shadow-glow"
                      : "text-hero-foreground hover:bg-hero-foreground/10 hover:text-hero-foreground"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-4 border-t border-hero-foreground/10 pt-5">
          <div className="flex items-center justify-between gap-2">
            <CurrencySelect dark />
            <button
              type="button"
              onClick={() => setFavouritesOpen(true)}
              aria-label={`Open saved wishlist (${savedCount} saved)`}
              className="inline-flex items-center gap-1.5 rounded-full border border-hero-foreground/20 bg-hero-foreground/10 px-3 py-2 text-xs font-semibold text-hero-foreground transition hover:border-accent hover:text-accent"
            >
              <Heart className="h-3.5 w-3.5 text-accent" fill={savedCount > 0 ? "currentColor" : "none"} />
              <span>{savedCount}</span>
            </button>
          </div>
          {installEvent && (
            <button
              type="button"
              onClick={handleInstallApp}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-hero-foreground/10 px-4 py-2.5 text-xs font-semibold text-hero-foreground transition hover:bg-accent hover:text-accent-foreground"
            >
              <Download className="h-3.5 w-3.5" />
              Install App
            </button>
          )}
          <Link
            to="/"
            className="flex w-full items-center justify-between rounded-xl border border-hero-foreground/15 px-4 py-2.5 text-xs font-semibold text-hero-foreground transition hover:border-accent hover:text-accent"
          >
            <span>Open Public Website</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </aside>

      {/* Mobile Top App Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-hero-foreground/10 bg-hero px-4 py-3 text-hero-foreground lg:hidden">
        <div className="flex items-center gap-2">
          <Compass className="h-6 w-6 text-accent" />
          <span className="font-display text-lg">WanderWorld</span>
          <span className="rounded-full bg-accent/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent">
            App
          </span>
        </div>
        <div className="flex items-center gap-2">
          <CurrencySelect dark />
          <button
            type="button"
            onClick={() => setFavouritesOpen(true)}
            aria-label={`Open saved wishlist (${savedCount} saved)`}
            className="inline-flex items-center gap-1 rounded-full border border-hero-foreground/20 bg-hero-foreground/10 px-2.5 py-1.5 text-xs font-semibold"
          >
            <Heart className="h-3.5 w-3.5 text-accent" fill={savedCount > 0 ? "currentColor" : "none"} />
            <span>{savedCount}</span>
          </button>
          <Link
            to="/"
            aria-label="Open Public Website"
            className="rounded-full border border-hero-foreground/20 p-1.5 text-hero-foreground transition hover:border-accent hover:text-accent"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="min-w-0 flex-1 px-4 py-6 pb-24 sm:px-8 lg:py-8 lg:pb-10">
        <div className="mx-auto max-w-6xl">
          {tab === "dashboard" && (
            <div className="space-y-8 animate-fade-slide">
              {/* Top Welcome Banner */}
              <div className="flex flex-col justify-between gap-4 rounded-3xl bg-hero p-6 text-hero-foreground shadow-elegant sm:flex-row sm:items-center sm:p-8">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.25em] text-accent">
                    <Sparkles className="h-3.5 w-3.5" /> WanderWorld Workspace
                  </p>
                  <h1 className="mt-2 font-display text-3xl sm:text-4xl">Welcome back, Traveller</h1>
                  <p className="mt-1.5 text-sm text-hero-foreground">
                    Manage destinations, estimate route costs, track trips, and message your concierge from one app.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {installEvent && (
                    <button
                      type="button"
                      onClick={handleInstallApp}
                      className="inline-flex items-center gap-2 rounded-full bg-hero-foreground/15 px-4 py-2.5 text-xs font-semibold text-hero-foreground transition hover:bg-hero-foreground/25"
                    >
                      <Download className="h-4 w-4 text-accent" />
                      Install PWA
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setTab("planner")}
                    className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground shadow-glow transition hover:scale-105"
                  >
                    <Calculator className="h-4 w-4" />
                    New Trip Estimate
                  </button>
                </div>
              </div>

              {/* KPI Stats */}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <KpiCard icon={<MapPin className="h-5 w-5" />} label="Curated Destinations" value={String(destinations.length)} note="India & global" />
                <KpiCard icon={<Plane className="h-5 w-5" />} label="Active Trips" value={String(trips.length)} note={`${upcomingTrips.length} upcoming · ${visitedTrips.length} visited`} />
                <KpiCard icon={<Heart className="h-5 w-5" />} label="Saved Wishlist" value={String(savedCount)} note="Click heart to shortlist" />
                <KpiCard icon={<Star className="h-5 w-5" />} label="Traveller Rating" value={avgRating} note={`${reviews.length} reviews`} />
              </div>

              {/* Quick Action Cards */}
              <section>
                <h2 className="font-display text-2xl">Quick Actions</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <button
                    type="button"
                    onClick={() => setTab("planner")}
                    className="group rounded-3xl bg-card p-5 text-left shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-elegant"
                  >
                    <span className="inline-flex rounded-2xl bg-accent/15 p-3 text-accent transition group-hover:bg-accent group-hover:text-accent-foreground">
                      <Calculator className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 font-semibold">Cost Calculator</h3>
                    <p className="mt-1 text-xs text-muted-foreground">Compare bus, car, train & flight fares.</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTab("destinations")}
                    className="group rounded-3xl bg-card p-5 text-left shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-elegant"
                  >
                    <span className="inline-flex rounded-2xl bg-accent/15 p-3 text-accent transition group-hover:bg-accent group-hover:text-accent-foreground">
                      <Search className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 font-semibold">Explore Places</h3>
                    <p className="mt-1 text-xs text-muted-foreground">Filter by travel style, country & rating.</p>
                  </button>

                  <a
                    href={CONTACT_INFO.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group rounded-3xl bg-card p-5 text-left shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-elegant"
                  >
                    <span className="inline-flex rounded-2xl bg-[#25D366]/15 p-3 text-emerald-900 transition group-hover:bg-[#25D366] group-hover:text-white">
                      <MessageCircle className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 font-semibold">WhatsApp Chat</h3>
                    <p className="mt-1 text-xs text-muted-foreground">Message {CONTACT_INFO.phoneDisplay} directly.</p>
                  </a>

                  <a
                    href={CONTACT_INFO.telHref}
                    className="group rounded-3xl bg-card p-5 text-left shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-elegant"
                  >
                    <span className="inline-flex rounded-2xl bg-primary/10 p-3 text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
                      <Phone className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 font-semibold">Call Concierge</h3>
                    <p className="mt-1 text-xs text-muted-foreground">Dial {CONTACT_INFO.phoneDisplay} now.</p>
                  </a>
                </div>
              </section>

              {/* Snapshot Grid */}
              <div className="grid gap-6 lg:grid-cols-2">
                <section className="rounded-3xl bg-card p-6 shadow-card">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-2xl">Recent & Upcoming Trips</h2>
                    <button type="button" onClick={() => setTab("trips")} className="text-xs font-semibold text-accent hover:underline">
                      View all
                    </button>
                  </div>
                  <div className="mt-4 space-y-3">
                    {tripItems.slice(0, 4).map((trip) => (
                      <div key={trip.id} className="flex items-center justify-between gap-3 rounded-2xl bg-muted/60 p-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <DestinationPhoto destination={trip.destination} className="h-12 w-12 shrink-0 rounded-xl object-cover" />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-sm">{trip.destination.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {trip.startDate} · {trip.travellers} {trip.travellers === 1 ? "traveller" : "travellers"}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            trip.status === "visited" ? "bg-success/15 text-success" : "bg-accent/15 text-accent"
                          }`}
                        >
                          {trip.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-3xl bg-card p-6 shadow-card">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-2xl">Top Picks to Plan</h2>
                    <button type="button" onClick={() => setTab("destinations")} className="text-xs font-semibold text-accent hover:underline">
                      Browse all
                    </button>
                  </div>
                  <div className="mt-4 space-y-3">
                    {destinations.slice(0, 4).map((d) => {
                      const saved = favourites.includes(d.id);
                      return (
                        <div key={d.id} className="flex items-center justify-between gap-3 rounded-2xl bg-muted/60 p-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <DestinationPhoto destination={d} className="h-12 w-12 shrink-0 rounded-xl object-cover" />
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-sm">{d.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {d.country} · {d.days} days · ★ {d.rating}
                              </p>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              aria-label={`${saved ? "Remove" : "Save"} ${d.name}`}
                              onClick={() => handleToggleFav(d.id, d.name)}
                              className="rounded-full p-2 text-muted-foreground transition hover:bg-background hover:text-accent"
                            >
                              <Heart className={`h-4 w-4 ${saved ? "text-accent" : ""}`} fill={saved ? "currentColor" : "none"} />
                            </button>
                            <button
                              type="button"
                              onClick={() => openPlannerFor(d.id, d.days)}
                              className="rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground transition hover:scale-105"
                            >
                              Plan
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>
            </div>
          )}

          {tab === "destinations" && (
            <div className="space-y-6 animate-fade-slide">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">Catalog</p>
                <h1 className="mt-1 font-display text-3xl sm:text-4xl">Destinations Browser</h1>
              </div>

              <div className="grid gap-3 rounded-3xl bg-card p-5 shadow-card sm:grid-cols-3">
                <label className="flex items-center gap-2 rounded-xl border border-border bg-background px-3.5 py-2.5 focus-within:border-accent">
                  <Search className="h-4 w-4 text-accent" />
                  <input
                    value={placeQuery}
                    onChange={(e) => setPlaceQuery(e.target.value)}
                    placeholder="Search place or country"
                    className="w-full bg-transparent text-sm outline-hidden"
                  />
                  {placeQuery && (
                    <button type="button" onClick={() => setPlaceQuery("")} aria-label="Clear search">
                      <X className="h-3.5 w-3.5 text-muted-foreground" />
                    </button>
                  )}
                </label>
                <select
                  aria-label="Filter category"
                  value={placeCategory}
                  onChange={(e) => setPlaceCategory(e.target.value)}
                  className={inputClass}
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c === "All" ? "All travel styles" : c}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter country"
                  value={placeCountry}
                  onChange={(e) => setPlaceCountry(e.target.value)}
                  className={inputClass}
                >
                  <option value="All">All countries</option>
                  {countriesList.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {filteredDestinations.map((d) => {
                  const saved = favourites.includes(d.id);
                  return (
                    <article key={d.id} className="group overflow-hidden rounded-3xl bg-card shadow-card transition hover:-translate-y-1 hover:shadow-elegant">
                      <div className="relative aspect-[16/10] overflow-hidden">
                        <DestinationPhoto destination={d} loading="eager" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                        <div className="absolute inset-0 bg-gradient-card" />
                        <button
                          type="button"
                          aria-label={`${saved ? "Remove" : "Save"} ${d.name}`}
                          onClick={() => handleToggleFav(d.id, d.name)}
                          className="glass absolute right-3 top-3 rounded-full p-2 text-hero-foreground transition hover:scale-110"
                        >
                          <Heart className={`h-4 w-4 ${saved ? "text-accent" : ""}`} fill={saved ? "currentColor" : "none"} />
                        </button>
                        <div className="absolute bottom-3 left-4 text-hero-foreground">
                          <p className="text-xs text-hero-foreground">{d.country}</p>
                          <h2 className="font-display text-2xl">{d.name}</h2>
                        </div>
                      </div>
                      <div className="p-4">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span className="rounded-full bg-muted px-2.5 py-1 text-foreground">{d.category} · {d.days} days</span>
                          <span className="flex items-center gap-1 font-semibold text-foreground">
                            <Star className="h-3.5 w-3.5 text-accent" fill="currentColor" /> {d.rating}
                          </span>
                        </div>
                        <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">{d.blurb}</p>
                        <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                          <button
                            type="button"
                            onClick={() => openPlannerFor(d.id, d.days)}
                            className="text-xs font-semibold text-accent hover:underline"
                          >
                            Estimate cost
                          </button>
                          <Link to="/destinations/$id" params={{ id: d.id }} className="inline-flex items-center gap-1 text-xs font-semibold hover:text-accent">
                            Itinerary <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {tab === "planner" && (
            <div className="space-y-6 animate-fade-slide">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">Calculator</p>
                <h1 className="mt-1 font-display text-3xl sm:text-4xl">Trip Cost & Demo Booking</h1>
              </div>

              {bookingRef ? (
                <div className="mx-auto max-w-lg rounded-3xl bg-card p-8 text-center shadow-elegant">
                  <CheckCircle2 className="mx-auto h-12 w-12 text-accent" />
                  <h2 className="mt-3 font-display text-3xl">{bookingRef}</h2>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {from.name} → {dest.name} · {rule.label} · {passengers} passengers · {travelDate}
                  </p>
                  <p className="mt-3 text-2xl font-semibold text-accent">{money(cost.total)}</p>
                  <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setTab("trips")}
                      className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground shadow-glow"
                    >
                      Open My Trips
                    </button>
                    <button
                      type="button"
                      onClick={() => setBookingRef(null)}
                      className="rounded-full border border-border px-5 py-2.5 text-sm font-semibold hover:border-accent"
                    >
                      Plan Another
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleBookDemo} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
                  <div className="space-y-6 rounded-3xl bg-card p-6 shadow-card">
                    <div className="grid gap-4 sm:grid-cols-3">
                      <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        From
                        <select value={from.id} onChange={(e) => setFromId(e.target.value)} className={`mt-1.5 font-normal text-foreground ${inputClass}`}>
                          {origins.map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.name}, {o.country}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        To
                        <select value={dest.id} onChange={(e) => setDestId(e.target.value)} className={`mt-1.5 font-normal text-foreground ${inputClass}`}>
                          {destinations.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name}, {d.country}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Date
                        <input type="date" value={travelDate} onChange={(e) => setTravelDate(e.target.value)} className={`mt-1.5 font-normal text-foreground ${inputClass}`} />
                      </label>
                    </div>

                    <div>
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Transport</p>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {TRANSPORT_ORDER.map((t) => {
                          const Icon = ICONS[t];
                          const ok = available.includes(t);
                          return (
                            <button
                              key={t}
                              type="button"
                              disabled={!ok}
                              onClick={() => setTransport(t)}
                              className={`rounded-xl border p-3 text-left transition disabled:opacity-40 ${
                                activeMode === t ? "border-accent bg-accent/10" : "border-border hover:border-accent"
                              }`}
                            >
                              <Icon className="h-4 w-4 text-accent" />
                              <span className="mt-1.5 block text-sm font-semibold">{TRANSPORTS[t].label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Passengers</p>
                        <div className="flex items-center justify-between rounded-xl border border-border px-4 py-2">
                          <span className="flex items-center gap-2 text-sm">
                            <Users className="h-4 w-4 text-accent" /> {passengers} {passengers === 1 ? "guest" : "guests"}
                          </span>
                          <div className="flex items-center gap-2">
                            <button type="button" onClick={() => setPassengers(Math.max(1, passengers - 1))} className="h-7 w-7 rounded-full bg-muted font-semibold hover:bg-accent hover:text-accent-foreground">−</button>
                            <button type="button" onClick={() => setPassengers(Math.min(20, passengers + 1))} className="h-7 w-7 rounded-full bg-muted font-semibold hover:bg-accent hover:text-accent-foreground">+</button>
                          </div>
                        </div>
                      </div>
                      <div>
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Nights</p>
                        <div className="flex items-center justify-between rounded-xl border border-border px-4 py-2">
                          <span className="flex items-center gap-2 text-sm">
                            <CalendarDays className="h-4 w-4 text-accent" /> {nights} {nights === 1 ? "night" : "nights"} / {nights + 1} days
                          </span>
                          <div className="flex items-center gap-2">
                            <button type="button" aria-label="Fewer nights" onClick={() => setNights(Math.max(1, nights - 1))} disabled={nights <= 1} className="h-7 w-7 rounded-full bg-muted font-semibold hover:bg-accent hover:text-accent-foreground disabled:opacity-40">−</button>
                            <button type="button" aria-label="More nights" onClick={() => setNights(Math.min(14, nights + 1))} disabled={nights >= 14} className="h-7 w-7 rounded-full bg-muted font-semibold hover:bg-accent hover:text-accent-foreground disabled:opacity-40">+</button>
                          </div>
                        </div>
                      </div>
                    </div>
                    {activeMode === "car" && (
                      <p className="text-xs text-muted-foreground">Car seats {CAR_SEATS}; cost is shared equally among passengers.</p>
                    )}

                    <div className="grid gap-3 border-t border-border pt-4 sm:grid-cols-3">
                      <input placeholder="Full name" value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} className={inputClass} />
                      <input type="email" placeholder="Email" value={customer.email} onChange={(e) => setCustomer({ ...customer, email: e.target.value })} className={inputClass} />
                      <PhoneInput
                        id="planner-customer-phone"
                        value={customer.phone}
                        countryCode={phoneCountryCode}
                        onChange={({ countryCode, nationalNumber }) => {
                          setPhoneCountryCode(countryCode);
                          setCustomer({ ...customer, phone: nationalNumber });
                        }}
                      />
                    </div>
                  </div>

                  <aside className="h-fit rounded-3xl bg-hero p-6 text-hero-foreground shadow-elegant">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">Estimate</p>
                      <CurrencySelect dark />
                    </div>
                    <h2 className="mt-2 font-display text-2xl">{from.name} → {dest.name}</h2>
                    <p className="text-xs text-hero-foreground">{rule.label} · {cost.routeKm.toLocaleString("en-IN")} km · {passengers} passengers</p>
                    {!samePlace ? (
                      <dl className="mt-5 space-y-2 text-sm">
                        <div className="flex justify-between"><dt className="text-hero-foreground">Fare</dt><dd>{money(cost.fare)}</dd></div>
                        <div className="flex justify-between"><dt className="text-hero-foreground">Fees</dt><dd>{money(cost.fees)}</dd></div>
                        <div className="flex justify-between"><dt className="text-hero-foreground">Taxes ({Math.round(TAX_RATE * 100)}%)</dt><dd>{money(cost.tax)}</dd></div>
                        <div className="flex justify-between border-t border-hero-foreground/15 pt-3"><dt>Per person</dt><dd className="font-display text-xl">{money(cost.perPerson)}</dd></div>
                        <div className="flex justify-between"><dt>Total</dt><dd className="font-display text-3xl text-accent">{money(cost.total)}</dd></div>
                      </dl>
                    ) : (
                      <p className="mt-4 text-xs text-hero-foreground">Select a different origin and destination.</p>
                    )}
                    {planErrors.length > 0 && (
                      <ul className="mt-3 space-y-1 text-xs text-destructive">
                        {planErrors.map((err) => <li key={err}>{err}</li>)}
                      </ul>
                    )}
                    <button
                      type="submit"
                      disabled={bookingSubmitting}
                      className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-3 text-sm font-semibold text-accent-foreground shadow-glow transition hover:scale-[1.02] disabled:opacity-80"
                    >
                      {bookingSubmitting ? <><Loader2 className="h-4 w-4 animate-spin" /> Confirming...</> : "Confirm Demo Booking"}
                    </button>
                  </aside>
                </form>
              )}
            </div>
          )}

          {tab === "trips" && (
            <div className="space-y-6 animate-fade-slide">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">History</p>
                  <h1 className="mt-1 font-display text-3xl sm:text-4xl">My Trips</h1>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(["all", "visited", "upcoming"] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setTripFilter(status)}
                      className={`rounded-full border px-4 py-2 text-xs font-semibold capitalize transition ${
                        tripFilter === status ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-accent"
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {visibleTrips.map((trip) => {
                  const saved = tripFeedback[trip.id];
                  const isDemo = trip.id.startsWith("trip-demo-");
                  return (
                    <article key={trip.id} className="overflow-hidden rounded-3xl bg-card shadow-card">
                      <div className="flex gap-4 p-4">
                        <DestinationPhoto destination={trip.destination} className="h-24 w-24 shrink-0 rounded-2xl object-cover" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h2 className="font-display text-xl">{trip.destination.name}</h2>
                              <p className="text-xs text-muted-foreground">{trip.destination.country}</p>
                            </div>
                            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${trip.status === "visited" ? "bg-success/15 text-success" : "bg-accent/15 text-accent"}`}>
                              {trip.status}
                            </span>
                          </div>
                          <p className="mt-2 text-xs text-muted-foreground">{trip.startDate} – {trip.endDate} · {trip.travellers} travellers</p>
                          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs font-semibold">
                            {trip.status === "upcoming" && (
                              <button type="button" onClick={() => { markTripStatus(trip.id, "visited"); toast.success(`Marked ${trip.destination.name} visited`); }} className="text-accent hover:underline">
                                Mark visited
                              </button>
                            )}
                            {canReviewTrip(trip.status) && (
                              <button
                                type="button"
                                onClick={() => {
                                  setFeedbackTripId(trip.id);
                                  setFeedbackForm(saved ?? { rating: 5, text: "" });
                                  setFeedbackError("");
                                }}
                                className="text-accent hover:underline"
                              >
                                {saved ? "Edit feedback" : "Add feedback"}
                              </button>
                            )}
                            {isDemo && (
                              <button type="button" onClick={() => { removeDemoTrip(trip.id); toast.info("Removed demo trip"); }} className="inline-flex items-center gap-1 text-muted-foreground hover:text-destructive">
                                <Trash2 className="h-3 w-3" /> Cancel
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                      {saved && (
                        <div className="border-t border-border bg-muted/40 px-4 py-3 text-xs">
                          <span className="font-semibold text-accent">{"★".repeat(saved.rating)}</span> · “{saved.text}”
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>

              {feedbackTripId && (
                <form onSubmit={handleSaveFeedback} className="rounded-3xl border border-accent/40 bg-card p-6 shadow-elegant">
                  <h3 className="font-display text-2xl">Post-Trip Feedback</h3>
                  <div className="mt-3 flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button key={star} type="button" onClick={() => setFeedbackForm({ ...feedbackForm, rating: star })}>
                        <Star className={`h-6 w-6 ${star <= feedbackForm.rating ? "text-accent" : "text-muted-foreground"}`} fill={star <= feedbackForm.rating ? "currentColor" : "none"} />
                      </button>
                    ))}
                  </div>
                  <textarea
                    value={feedbackForm.text}
                    onChange={(e) => setFeedbackForm({ ...feedbackForm, text: e.target.value })}
                    placeholder="Share your trip highlights..."
                    className={`mt-4 min-h-24 ${inputClass}`}
                  />
                  {feedbackError && <p className="mt-1.5 text-xs text-destructive">{feedbackError}</p>}
                  <div className="mt-4 flex gap-3">
                    <button type="submit" className="rounded-xl bg-accent px-5 py-2 text-sm font-semibold text-accent-foreground">Save</button>
                    <button type="button" onClick={() => setFeedbackTripId(null)} className="rounded-xl border border-border px-5 py-2 text-sm">Cancel</button>
                  </div>
                </form>
              )}
            </div>
          )}

          {tab === "concierge" && (
            <div className="space-y-8 animate-fade-slide">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">Support & Community</p>
                <h1 className="mt-1 font-display text-3xl sm:text-4xl">Concierge & Reviews</h1>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                {/* Concierge Contact Card */}
                <section className="rounded-3xl bg-card p-6 shadow-card">
                  <h2 className="font-display text-2xl">Direct Concierge</h2>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <a href={CONTACT_INFO.telHref} className="flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90">
                      <Phone className="h-4 w-4 text-accent" /> Call {CONTACT_INFO.phoneDisplay}
                    </a>
                    <a href={CONTACT_INFO.whatsappUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#20bd5a]">
                      <MessageCircle className="h-4 w-4" /> WhatsApp Chat
                    </a>
                  </div>

                  <form onSubmit={handleSendMessage} className="mt-6 space-y-3 border-t border-border pt-5">
                    <h3 className="text-sm font-semibold">Send a quick message</h3>
                    {msgSentRef && (
                      <p className="rounded-xl bg-success/15 px-3 py-2 text-xs font-semibold text-success">
                        Message {msgSentRef} received!
                      </p>
                    )}
                    <input placeholder="Your name" value={msgForm.name} onChange={(e) => setMsgForm({ ...msgForm, name: e.target.value })} className={inputClass} />
                    <input type="email" placeholder="Your email" value={msgForm.email} onChange={(e) => setMsgForm({ ...msgForm, email: e.target.value })} className={inputClass} />
                    <textarea rows={3} placeholder="Your message..." value={msgForm.message} onChange={(e) => setMsgForm({ ...msgForm, message: e.target.value })} className={inputClass} />
                    {msgError && <p className="text-xs text-destructive">{msgError}</p>}
                    <button type="submit" disabled={msgSending} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-2.5 text-sm font-semibold text-accent-foreground">
                      {msgSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                      Send Message
                    </button>
                  </form>
                </section>

                {/* Reviews Panel */}
                <section className="space-y-4 rounded-3xl bg-card p-6 shadow-card">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-2xl">Traveller Reviews</h2>
                    <span className="text-sm font-semibold text-accent">★ {avgRating} ({reviews.length})</span>
                  </div>
                  <div className="max-h-64 space-y-3 overflow-y-auto pr-1">
                    {reviews.map((r) => {
                      const liked = helpfulReviewIds.includes(r.id);
                      return (
                        <div key={r.id} className="rounded-2xl bg-muted/60 p-3.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold">{r.name} · <span className="text-accent">{r.place}</span></span>
                            <button type="button" onClick={() => toggleHelpfulReview(r.id)} className={`inline-flex items-center gap-1 ${liked ? "text-accent font-semibold" : "text-muted-foreground"}`}>
                              <ThumbsUp className="h-3 w-3" /> {(r.helpful ?? 0) + (liked ? 1 : 0)}
                            </button>
                          </div>
                          <p className="mt-1.5 text-foreground">“{r.text}”</p>
                        </div>
                      );
                    })}
                  </div>
                  <form onSubmit={handlePostReview} className="space-y-3 border-t border-border pt-4">
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input placeholder="Your name" value={reviewForm.name} onChange={(e) => setReviewForm({ ...reviewForm, name: e.target.value })} className={inputClass} />
                      <select value={reviewForm.place} onChange={(e) => setReviewForm({ ...reviewForm, place: e.target.value })} className={inputClass}>
                        {destinations.map((d) => <option key={d.id}>{d.name}</option>)}
                      </select>
                    </div>
                    <textarea rows={2} placeholder="Write a quick review..." value={reviewForm.text} onChange={(e) => setReviewForm({ ...reviewForm, text: e.target.value })} className={inputClass} />
                    <button type="submit" className="w-full rounded-xl bg-primary py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90">
                      Post Review
                    </button>
                  </form>
                </section>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Mobile Bottom App Navigation */}
      <nav
        aria-label="Mobile app navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-card/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] shadow-elegant lg:hidden"
      >
        {NAV_TABS.map(({ id, shortLabel, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`relative flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition ${
                active ? "text-accent" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {active && <span className="absolute top-0 h-0.5 w-8 rounded-full bg-accent" />}
              <Icon className="h-5 w-5" />
              <span>{shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

function KpiCard({ icon, label, value, note }: { icon: React.ReactNode; label: string; value: string; note: string }) {
  return (
    <div className="rounded-3xl bg-card p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-elegant">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</span>
        <span className="rounded-xl bg-accent/15 p-2 text-accent">{icon}</span>
      </div>
      <p className="mt-3 font-display text-3xl">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{note}</p>
    </div>
  );
}
