import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Bus,
  Car,
  CheckCircle2,
  ChevronDown,
  Copy,
  Loader2,
  MapPin,
  MessageCircle,
  Plane,
  TrainFront,
} from "lucide-react";
import { toast } from "sonner";
import { CurrencySelect } from "@/components/CurrencySelect";
import { PageShell } from "@/components/PageShell";
import { buildWhatsAppUrl } from "@/components/WhatsAppButton";
import { destinations } from "@/data/travel";
import { getJourneyDetail } from "@/data/journeys";
import { origins } from "@/data/origins";
import {
  availableTransports,
  calcTravelCost,
  distanceKm,
  CAR_SEATS,
  TAX_RATE,
  TRANSPORTS,
  TRANSPORT_ORDER,
  type Transport,
} from "@/lib/cost";
import { useCurrency } from "@/lib/currency";
import { buildItinerary } from "@/lib/itinerary";
import { useTravelState } from "@/lib/travel-state";

export const Route = createFileRoute("/plan")({
  validateSearch: (search: Record<string, unknown>): { destination?: string; days?: number } => ({
    ...(typeof search["destination"] === "string" ? { destination: search["destination"] } : {}),
    ...(typeof search["days"] === "number" && Number.isFinite(search["days"])
      ? { days: search["days"] }
      : typeof search["days"] === "string" && /^\d+$/.test(search["days"])
        ? { days: Number(search["days"]) }
        : {}),
  }),
  head: () => ({
    meta: [
      { title: "Plan Your Trip & Cost — WanderWorld" },
      { name: "description", content: "Choose From, To, transport and passengers to see your travel cost per person and in total." },
      { property: "og:title", content: "Plan Your Trip & Cost — WanderWorld" },
      { property: "og:description", content: "Choose From, To, transport and passengers to see your travel cost per person and in total." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Plan,
});

const ICONS = { bus: Bus, car: Car, train: TrainFront, flight: Plane } as const;
const ROUTE_WORD: Record<Transport, string> = { bus: "by road", car: "by road", train: "by rail", flight: "by air" };

function Plan() {
  const search = Route.useSearch();
  const { money } = useCurrency();
  const {
    passengers,
    setPassengers,
    travelDate,
    setTravelDate,
    addDemoTrip,
  } = useTravelState();

  const [c, setC] = useState({ name: "", email: "", phone: "", notes: "" });
  const [fromId, setFromId] = useState(origins[0]?.id ?? "");
  const [destId, setDestId] = useState(
    destinations.some((d) => d.id === search.destination) ? search.destination! : destinations[0]?.id ?? "",
  );
  const [date, setDate] = useState(travelDate);
  const [transport, setTransport] = useState<Transport>("train");
  const [days, setDays] = useState(
    search.days ? Math.max(1, Math.min(30, search.days)) : 5,
  );
  const [errors, setErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    if (search.destination && destinations.some((d) => d.id === search.destination)) {
      setDestId(search.destination);
    }
    if (search.days) {
      setDays(Math.max(1, Math.min(30, search.days)));
    }
  }, [search.destination, search.days]);

  const from = origins.find((o) => o.id === fromId) ?? origins[0]!;
  const dest = destinations.find((d) => d.id === destId) ?? destinations[0]!;
  const straightKm = distanceKm(from.coordinates, getJourneyDetail(dest).coordinates);
  const available = availableTransports(from.country, dest.country);
  const mode: Transport = available.includes(transport) ? transport : "flight";
  const rule = TRANSPORTS[mode];
  const cost = calcTravelCost({ distanceKm: straightKm, transport: mode, passengers });
  const samePlace = straightKm < 5;
  const itinerary = buildItinerary(dest, days);
  const km = cost.routeKm.toLocaleString("en-IN");
  const people = `${passengers} ${passengers === 1 ? "passenger" : "passengers"}`;
  const input = "w-full rounded-xl border border-border bg-background px-4 py-3 outline-hidden transition focus:border-accent";
  const fieldLabel = "mb-1.5 block text-xs font-semibold uppercase tracking-widest text-muted-foreground";

  const handleDateChange = (nextDate: string) => {
    setDate(nextDate);
    setTravelDate(nextDate);
  };

  const handleCopyEstimate = async () => {
    const summary = `WanderWorld Trip Estimate\nRoute: ${from.name} -> ${dest.name}\nTransport: ${rule.label} (${km} km ${ROUTE_WORD[mode]})\nPassengers: ${people}\nNights: ${days}\nPer person: ${money(cost.perPerson)}\nTotal: ${money(cost.total)}`;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(summary);
      }
      toast.success("Price estimate copied to clipboard!");
    } catch {
      toast.info("Estimate ready to share.");
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: string[] = [];
    if (samePlace) er.push("From and To are the same place. Choose a different city.");
    if (!date) er.push("Choose a travel date.");
    if (!c.name.trim()) er.push("Full name is required.");
    if (!/^\S+@\S+\.\S+$/.test(c.email)) er.push("Enter a valid email.");
    if (!/^[0-9+\s-]{7,}$/.test(c.phone)) er.push("Enter a valid phone number.");
    setErrors(er);
    if (er.length) {
      toast.error("Please fix the highlighted booking details.");
      return;
    }

    setSubmitting(true);
    setTimeout(() => {
      const ref = `WW-${String(Date.now()).slice(-6)}`;
      const start = new Date(`${date}T00:00:00`);
      const end = new Date(start);
      end.setDate(end.getDate() + days);
      const endDate = Number.isNaN(end.getTime()) ? date : end.toISOString().slice(0, 10);

      addDemoTrip({
        destinationId: dest.id,
        startDate: date,
        endDate,
        travellers: passengers,
        status: "upcoming",
      });

      setSubmitting(false);
      setDone(ref);
      toast.success(`Demo booking ${ref} confirmed! Added to My Trips.`);
    }, 550);
  };

  if (done) {
    const waText = `Hi WanderWorld! I just created demo booking ${done}: ${from.name} to ${dest.name} (${rule.label}, ${people}, ${date}, ${days} nights). Total estimate: ${money(cost.total)}.`;
    return (
      <PageShell eyebrow="Confirmed" title="Your journey is reserved">
        <div className="mx-auto max-w-lg rounded-3xl bg-card p-8 text-center shadow-elegant animate-in zoom-in-95">
          <CheckCircle2 className="mx-auto h-14 w-14 text-accent" />
          <p className="mt-4 text-muted-foreground">Thank you, {c.name}. Booking reference</p>
          <p className="font-display text-3xl">{done}</p>
          <p className="mt-4">
            {from.name} → {dest.name} · {rule.label} · {people} · {date}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">{money(cost.perPerson)} per person</p>
          <p className="text-2xl font-semibold text-accent">{money(cost.total)}</p>
          <p className="mt-3 rounded-2xl bg-accent/10 px-4 py-2.5 text-xs font-medium text-accent">
            This demo journey has been added to My Trips and your Interactive Map.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/trips"
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground shadow-glow transition hover:scale-105"
            >
              View in My Trips <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/map"
              className="rounded-xl border border-border px-5 py-2.5 text-sm font-semibold transition hover:border-accent hover:text-accent"
            >
              See on Map
            </Link>
            <a
              href={buildWhatsAppUrl(waText)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-[#25D366]/40 px-5 py-2.5 text-sm font-semibold text-[#1ea952] transition hover:bg-[#25D366]/10"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp Summary
            </a>
            <button
              type="button"
              onClick={() => setDone(null)}
              className="rounded-xl border border-border px-5 py-2.5 text-sm transition hover:border-accent hover:text-accent"
            >
              Edit booking
            </button>
          </div>
        </div>
      </PageShell>
    );
  }

  const stepper = (label: string, v: number, set: (n: number) => void, min: number, max: number) => (
    <div className="flex items-center justify-between rounded-xl border border-border px-4 py-2.5">
      <span className="text-sm">{label}</span>
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label={`Fewer ${label}`}
          onClick={() => set(Math.max(min, v - 1))}
          className="h-8 w-8 rounded-full bg-muted transition hover:bg-accent hover:text-accent-foreground active:scale-90"
        >
          −
        </button>
        <span className="w-6 text-center font-semibold" data-testid={`count-${label.toLowerCase()}`}>
          {v}
        </span>
        <button
          type="button"
          aria-label={`More ${label}`}
          onClick={() => set(Math.min(max, v + 1))}
          className="h-8 w-8 rounded-full bg-muted transition hover:bg-accent hover:text-accent-foreground active:scale-90"
        >
          +
        </button>
      </div>
    </div>
  );

  const choice = (active: boolean) =>
    `rounded-xl border p-4 text-left transition active:scale-[0.98] ${
      active ? "border-accent bg-accent/10 shadow-card" : "border-border hover:border-accent"
    }`;

  const rows: [string, string][] = [
    ["Distance", `${km} km ${ROUTE_WORD[mode]}`],
    [rule.perVehicle ? "Rate per km, per car" : "Rate per km, per person", money(cost.ratePerKm, 2)],
    [
      rule.perVehicle ? `Car hire × ${cost.units} ${cost.units === 1 ? "car" : "cars"}` : `${rule.label} fare × ${people}`,
      money(cost.fare),
    ],
    [rule.perVehicle ? "Driver & toll fee" : "Booking fee", money(cost.fees)],
    [`Taxes (${Math.round(TAX_RATE * 100)}%)`, money(cost.tax)],
  ];

  return (
    <PageShell eyebrow="Plan & calculate" title="Your route, your travel cost">
      <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 space-y-8">
          <section className="rounded-3xl bg-card p-7 shadow-card">
            <h2 className="font-display text-2xl">Your journey</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <label>
                <span className={fieldLabel}>From</span>
                <select
                  className={input}
                  aria-label="From"
                  value={from.id}
                  onChange={(e) => setFromId(e.target.value)}
                >
                  {origins.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}, {o.country}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={fieldLabel}>To</span>
                <select
                  className={input}
                  aria-label="To"
                  value={dest.id}
                  onChange={(e) => setDestId(e.target.value)}
                >
                  {destinations.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}, {d.country}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={fieldLabel}>Travel date</span>
                <input
                  className={input}
                  type="date"
                  aria-label="Travel date"
                  value={date}
                  onChange={(e) => handleDateChange(e.target.value)}
                />
              </label>
            </div>
            <p className={`${fieldLabel} mt-6`}>Transport</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" role="radiogroup" aria-label="Transport">
              {TRANSPORT_ORDER.map((t) => {
                const Icon = ICONS[t];
                const ok = available.includes(t);
                return (
                  <button
                    type="button"
                    role="radio"
                    aria-checked={mode === t}
                    key={t}
                    disabled={!ok}
                    onClick={() => setTransport(t)}
                    className={`${choice(mode === t)} disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-border`}
                  >
                    <Icon className="h-5 w-5 text-accent" />
                    <span className="mt-2 block font-semibold">{TRANSPORTS[t].label}</span>
                    <span className="block text-xs text-muted-foreground">
                      {ok
                        ? `${money(TRANSPORTS[t].ratePerKm, 2)}/km ${TRANSPORTS[t].perVehicle ? "per car" : "each"}`
                        : "Not on this route"}
                    </span>
                  </button>
                );
              })}
            </div>
            {available.length === 1 && (
              <p className="mt-3 text-sm text-muted-foreground">
                Bus, car and train are offered only when From and To are in the same country, so this route is by flight.
              </p>
            )}
            <p className={`${fieldLabel} mt-6`}>Passengers</p>
            <div className="grid grid-cols-4 gap-3" role="radiogroup" aria-label="Passengers">
              {[1, 2, 3].map((n) => (
                <button
                  type="button"
                  role="radio"
                  aria-checked={passengers === n}
                  key={n}
                  onClick={() => setPassengers(n)}
                  className={`${choice(passengers === n)} text-center font-semibold`}
                >
                  {n}
                </button>
              ))}
              <button
                type="button"
                role="radio"
                aria-checked={passengers >= 4}
                aria-label="4 or more"
                onClick={() => setPassengers(Math.max(4, passengers))}
                className={`${choice(passengers >= 4)} text-center font-semibold`}
              >
                4+
              </button>
            </div>
            {passengers >= 4 && (
              <div className="mt-3 sm:max-w-xs animate-in fade-in slide-in-from-top-1">
                {stepper("Passengers", passengers, setPassengers, 4, 20)}
              </div>
            )}
            {mode === "car" && (
              <p className="mt-3 text-sm text-muted-foreground">
                Each car seats {CAR_SEATS}. The car cost is shared equally between your passengers.
              </p>
            )}
          </section>

          <section className="rounded-3xl bg-card p-7 shadow-card">
            <h2 className="font-display text-2xl">Customer details</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <input
                className={input}
                placeholder="Full name"
                aria-label="Full name"
                value={c.name}
                onChange={(e) => setC({ ...c, name: e.target.value })}
              />
              <input
                className={input}
                type="email"
                placeholder="Email"
                aria-label="Email"
                value={c.email}
                onChange={(e) => setC({ ...c, email: e.target.value })}
              />
              <input
                className={`${input} sm:col-span-2`}
                placeholder="Phone"
                aria-label="Phone"
                value={c.phone}
                onChange={(e) => setC({ ...c, phone: e.target.value })}
              />
              <textarea
                className={`${input} sm:col-span-2`}
                placeholder="Special requests (optional)"
                aria-label="Special requests"
                value={c.notes}
                onChange={(e) => setC({ ...c, notes: e.target.value })}
              />
            </div>
          </section>

          <section className="rounded-3xl bg-card p-7 shadow-card">
            <details open>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
                <span>
                  <span className="flex items-center gap-2 font-display text-2xl">
                    <MapPin className="h-5 w-5 text-accent" />
                    Your {days}-night itinerary
                  </span>
                  <span className="mt-1 block text-sm text-muted-foreground">
                    A day-by-day sample for {dest.name}. Nights change the plan only, not the travel cost.
                  </span>
                </span>
                <ChevronDown className="h-5 w-5 shrink-0 text-accent" />
              </summary>
              <div className="mt-5 sm:max-w-xs">{stepper("Nights", days, setDays, 1, 30)}</div>
              <div className="mt-5 space-y-3">
                {itinerary.map((item) => (
                  <div key={item.day} className="grid grid-cols-[42px_1fr] gap-4 rounded-2xl bg-muted p-4 transition hover:bg-muted/80">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary font-display text-primary-foreground">
                      {item.day}
                    </span>
                    <div>
                      <h3 className="font-semibold">{item.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{item.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </details>
          </section>
        </div>

        <aside className="h-fit overflow-hidden rounded-3xl bg-hero text-hero-foreground shadow-elegant lg:sticky lg:top-6">
          <img src={dest.image} alt={dest.name} className="h-44 w-full object-cover" />
          <div className="p-7">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">Price breakdown</p>
              <CurrencySelect dark />
            </div>
            <h2 className="mt-3 flex flex-wrap items-center gap-2 font-display text-2xl">
              {from.name} <ArrowRight className="h-5 w-5 text-accent" /> {dest.name}
            </h2>
            <p className="text-sm text-hero-foreground/60">
              {rule.label} · {people}
              {date ? ` · ${date}` : ""}
            </p>
            {samePlace ? (
              <p className="mt-6 text-sm text-hero-foreground/80">
                From and To are the same place. Choose a different city to see a travel cost.
              </p>
            ) : (
              <>
                <dl className="mt-6 space-y-3 text-sm">
                  {rows.map(([l, v]) => (
                    <div key={l} className="flex justify-between gap-4">
                      <dt className="text-hero-foreground/70">{l}</dt>
                      <dd className="shrink-0 font-medium">{v}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-5 flex items-end justify-between gap-4 border-t border-hero-foreground/15 pt-5">
                  <span className="text-sm">Per person</span>
                  <span className="font-display text-2xl transition-all" data-testid="per-person">
                    {money(cost.perPerson)}
                  </span>
                </div>
                <div className="mt-3 flex items-end justify-between gap-4">
                  <span className="text-sm">Total for {people}</span>
                  <span className="font-display text-4xl text-accent transition-all" data-testid="total">
                    {money(cost.total)}
                  </span>
                </div>
              </>
            )}
            {errors.length > 0 && (
              <ul className="mt-4 space-y-1 text-sm text-destructive animate-in fade-in">
                {errors.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-3.5 font-semibold text-accent-foreground shadow-glow transition hover:scale-[1.02] active:scale-[0.98] disabled:opacity-80"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" /> Confirming demo booking...
                </>
              ) : (
                "Confirm demo booking"
              )}
            </button>
            {!samePlace && (
              <button
                type="button"
                onClick={handleCopyEstimate}
                className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl border border-hero-foreground/15 py-2.5 text-xs font-semibold text-hero-foreground/80 transition hover:border-accent hover:text-accent"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy price estimate
              </button>
            )}
            <p className="mt-3 text-center text-xs text-hero-foreground/55">
              Estimated from sample distances and rates · no payment taken
            </p>
          </div>
        </aside>
      </form>
    </PageShell>
  );
}
