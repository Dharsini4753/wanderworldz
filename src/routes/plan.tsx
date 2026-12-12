import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Bus,
  Car,
  CheckCircle2,
  ChevronDown,
  Copy,
  MapPin,
  MessageCircle,
  Plane,
  TrainFront,
} from "lucide-react";
import { toast } from "sonner";
import { CurrencySelect } from "@/components/CurrencySelect";
import { CustomerBookingModal } from "@/components/CustomerBookingModal";
import { PageShell } from "@/components/PageShell";
import { buildWhatsAppUrl } from "@/components/WhatsAppButton";
import { destinations, type Destination } from "@/data/travel";
import { handleDestinationImageError } from "@/lib/destination-image";
import { getJourneyDetail, journeyDetails } from "@/data/journeys";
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
import { CURRENCIES, useCurrency } from "@/lib/currency";
import { saveCustomerBooking } from "@/lib/customer-bookings";
import { buildItinerary } from "@/lib/itinerary";
import { useTravelState } from "@/lib/travel-state";
import { filterTripsWithinBudget, type TripEstimate } from "@/lib/budget-filter";
import { splitPaymentAmount } from "@/lib/booking-payments";
import { useAdminSettings } from "@/lib/use-admin-settings";

type DestinationBudgetEstimate = {
  destination: Destination;
  totalUsd: number | null;
};

type AvailableDestinationEstimate = TripEstimate<Destination>;

export const Route = createFileRoute("/plan")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { destination?: string; days?: number; book?: boolean } => ({
    ...(typeof search["destination"] === "string" ? { destination: search["destination"] } : {}),
    ...(typeof search["days"] === "number" && Number.isFinite(search["days"])
      ? { days: search["days"] }
      : typeof search["days"] === "string" && /^\d+$/.test(search["days"])
        ? { days: Number(search["days"]) }
        : {}),
    ...(search["book"] === true || search["book"] === "true" ? { book: true } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Plan Your Trip & Cost — WanderWorld" },
      {
        name: "description",
        content:
          "Choose From, To, transport and passengers to see your travel cost per person and in total.",
      },
      { property: "og:title", content: "Plan Your Trip & Cost — WanderWorld" },
      {
        property: "og:description",
        content:
          "Choose From, To, transport and passengers to see your travel cost per person and in total.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Plan,
});

const ICONS = { bus: Bus, car: Car, train: TrainFront, flight: Plane } as const;
const ROUTE_WORD: Record<Transport, string> = {
  bus: "by road",
  car: "by road",
  train: "by rail",
  flight: "by air",
};

function Plan() {
  const search = Route.useSearch();
  const { money, currency } = useCurrency();
  const { settings, error: settingsError } = useAdminSettings();
  const { passengers, setPassengers, travelDate, setTravelDate } = useTravelState();

  const [fromId, setFromId] = useState(origins[0]?.id ?? "");
  const [destId, setDestId] = useState(
    destinations.some((d) => d.id === search.destination)
      ? search.destination!
      : (destinations[0]?.id ?? ""),
  );
  const [date, setDate] = useState(travelDate);
  const [transport, setTransport] = useState<Transport>("train");
  const [days, setDays] = useState(search.days ? Math.max(1, Math.min(30, search.days)) : 5);
  const [errors, setErrors] = useState<string[]>([]);
  const [bookingOpen, setBookingOpen] = useState(search.book === true);
  const [done, setDone] = useState<string | null>(null);
  const [completedCustomerName, setCompletedCustomerName] = useState("");
  const [budgetLimitUsd, setBudgetLimitUsd] = useState<number | null>(null);

  useEffect(() => {
    if (search.destination && destinations.some((d) => d.id === search.destination)) {
      setDestId(search.destination);
    }
    if (search.days) {
      setDays(Math.max(1, Math.min(30, search.days)));
    }
    if (search.book) setBookingOpen(true);
  }, [search.destination, search.days, search.book]);

  const from = origins.find((o) => o.id === fromId) ?? origins[0]!;
  const dest = destinations.find((d) => d.id === destId) ?? destinations[0]!;
  const straightKm = distanceKm(from.coordinates, getJourneyDetail(dest).coordinates);
  const available = availableTransports(from.country, dest.country);
  const mode: Transport = available.includes(transport) ? transport : "flight";
  const rule = TRANSPORTS[mode];
  const displayCurrencyRate = CURRENCIES.find((item) => item.code === currency)?.rate ?? 1;
  const cost = calcTravelCost({ distanceKm: straightKm, transport: mode, passengers });
  const samePlace = straightKm < 5;
  const itinerary = buildItinerary(dest, days);
  const budgetEstimates = useMemo<DestinationBudgetEstimate[]>(
    () =>
      destinations.map((destination) => {
        const detail = journeyDetails[destination.id];
        if (!detail) return { destination, totalUsd: null };

        const destinationTransports = availableTransports(from.country, destination.country);
        const destinationTransport = destinationTransports.includes(transport)
          ? transport
          : "flight";
        const distance = distanceKm(from.coordinates, detail.coordinates);
        const estimate = calcTravelCost({
          distanceKm: distance,
          transport: destinationTransport,
          passengers,
        });

        return {
          destination,
          totalUsd: Number.isFinite(estimate.total) ? estimate.total : null,
        };
      }),
    [from, passengers, transport],
  );
  const availableBudgetEstimates = useMemo(
    () =>
      budgetEstimates.filter(
        (estimate): estimate is AvailableDestinationEstimate =>
          typeof estimate.totalUsd === "number" && Number.isFinite(estimate.totalUsd),
      ),
    [budgetEstimates],
  );
  const unavailableBudgetEstimates = useMemo(
    () =>
      budgetEstimates.filter(
        (estimate) => typeof estimate.totalUsd !== "number" || !Number.isFinite(estimate.totalUsd),
      ),
    [budgetEstimates],
  );
  const minimumBudget = availableBudgetEstimates.length
    ? Math.min(...availableBudgetEstimates.map((estimate) => estimate.totalUsd))
    : 0;
  const maximumBudget = availableBudgetEstimates.length
    ? Math.max(...availableBudgetEstimates.map((estimate) => estimate.totalUsd))
    : 0;
  const budgetCeiling = Math.min(
    maximumBudget,
    Math.max(minimumBudget, budgetLimitUsd ?? minimumBudget),
  );
  const rankedBudgetEstimates = useMemo(
    () => filterTripsWithinBudget(availableBudgetEstimates, Number.POSITIVE_INFINITY),
    [availableBudgetEstimates],
  );
  const tripsWithinBudget = useMemo(
    () => filterTripsWithinBudget(availableBudgetEstimates, budgetCeiling),
    [availableBudgetEstimates, budgetCeiling],
  );
  const internationalEstimates = useMemo(
    () => budgetEstimates.filter((estimate) => estimate.destination.country !== from.country),
    [budgetEstimates, from.country],
  );
  const km = cost.routeKm.toLocaleString("en-IN");
  const people = `${passengers} ${passengers === 1 ? "passenger" : "passengers"}`;
  const input =
    "w-full rounded-xl border border-border bg-background px-4 py-3 outline-hidden transition focus:border-accent";
  const fieldLabel =
    "mb-1.5 block text-xs font-semibold uppercase tracking-widest text-muted-foreground";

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
    setErrors(er);
    if (er.length) {
      toast.error("Choose a valid route before booking.");
      return;
    }

    setBookingOpen(true);
  };

  const confirmBooking = ({
    name,
    email,
    phone,
    date: bookingDate,
    guests,
    policyAcceptedAt,
  }: {
    name: string;
    email: string;
    phone: string;
    date: string;
    guests: number;
    policyAcceptedAt: string;
  }) => {
    const booking = saveCustomerBooking({
      customer: { name, email, phone, date: bookingDate, guests, policyAcceptedAt },
      destination: dest.name,
      packageTitle: `${days}-day ${rule.label} journey from ${from.name}`,
      date: bookingDate,
      guests,
      totalAmount: calcTravelCost({
        distanceKm: straightKm,
        transport: mode,
        passengers: guests,
      }).total,
      displayCurrencyRate,
      totalCost: money(
        calcTravelCost({
          distanceKm: straightKm,
          transport: mode,
          passengers: guests,
        }).total,
      ),
    });
    setPassengers(guests);
    setDate(bookingDate);
    setTravelDate(bookingDate);
    setCompletedCustomerName(name);
    setDone(booking.id);
    toast.success(`Booking request ${booking.id} saved.`);
  };

  if (done) {
    const waText = `Hi WanderWorld! I just submitted booking request ${done}: ${from.name} to ${dest.name} (${rule.label}, ${people}, ${date}, ${days} nights). Total estimate: ${money(cost.total)}.`;
    return (
      <PageShell eyebrow="Booking request received" title="We’ve received your request">
        <div className="mx-auto max-w-lg rounded-3xl bg-card p-8 text-center shadow-elegant animate-in zoom-in-95">
          <CheckCircle2 className="mx-auto h-14 w-14 text-accent" />
          <p className="mt-4 text-muted-foreground">
            Thank you, {completedCustomerName}. Booking reference
          </p>
          <p className="font-display text-3xl">{done}</p>
          <p className="mt-4">
            {from.name} → {dest.name} · {rule.label} · {people} · {date}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">{money(cost.perPerson)} per person</p>
          <p className="text-2xl font-semibold text-accent">{money(cost.total)}</p>
          <p className="mt-3 rounded-2xl bg-accent/10 px-4 py-2.5 text-xs font-medium text-accent">
            No payment is requested now. We will contact you to confirm details; your booking is
            confirmed only after the advance payment is verified.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/trips"
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground shadow-glow transition hover:scale-105"
            >
              View in My Trips <ArrowRight className="h-4 w-4" />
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

  const stepper = (
    label: string,
    v: number,
    set: (n: number) => void,
    min: number,
    max: number,
  ) => (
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
        <span
          className="w-6 text-center font-semibold"
          data-testid={`count-${label.toLowerCase()}`}
        >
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
    [
      rule.perVehicle ? "Rate per km, per car" : "Rate per km, per person",
      money(cost.ratePerKm, 2),
    ],
    [
      rule.perVehicle
        ? `Car hire × ${cost.units} ${cost.units === 1 ? "car" : "cars"}`
        : `${rule.label} fare × ${people}`,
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
            <div
              className="grid grid-cols-2 gap-3 sm:grid-cols-4"
              role="radiogroup"
              aria-label="Transport"
            >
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
                Bus, car and train are offered only when From and To are in the same country, so
                this route is by flight.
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
            <details open>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
                <span>
                  <span className="flex items-center gap-2 font-display text-2xl">
                    <MapPin className="h-5 w-5 text-accent" />
                    Your {days}-night itinerary
                  </span>
                  <span className="mt-1 block text-sm text-muted-foreground">
                    A day-by-day sample for {dest.name}. Nights change the plan only, not the travel
                    cost.
                  </span>
                </span>
                <ChevronDown className="h-5 w-5 shrink-0 text-accent" />
              </summary>
              <div className="mt-5 sm:max-w-xs">{stepper("Nights", days, setDays, 1, 30)}</div>
              <div className="mt-5 space-y-3">
                {itinerary.map((item) => (
                  <div
                    key={item.day}
                    className="grid grid-cols-[42px_1fr] gap-4 rounded-2xl bg-muted p-4 transition hover:bg-muted/80"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary font-display text-primary-foreground">
                      {item.day}
                    </span>
                    <div>
                      <h3 className="font-semibold">{item.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </details>
          </section>
        </div>

        <aside className="h-fit overflow-hidden rounded-3xl bg-hero text-hero-foreground shadow-elegant lg:sticky lg:top-6">
          <img
            src={dest.image}
            alt={dest.name}
            onError={handleDestinationImageError}
            className="h-44 w-full object-cover"
          />
          <div className="p-7">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">
                Price breakdown
              </p>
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
                  <span
                    className="font-display text-4xl text-accent transition-all"
                    data-testid="total"
                  >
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
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-3.5 font-semibold text-accent-foreground shadow-glow transition hover:scale-[1.02] active:scale-[0.98] disabled:opacity-80"
            >
              Confirm Booking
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
      <section className="mt-8 rounded-3xl bg-card p-5 shadow-card sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl sm:text-2xl">Find trips within my budget</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Estimated travel costs for {passengers} travellers from {from.name}, using your
              selected transport and {days} nights.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Travel only; lodging and local expenses are not included. Nights change the itinerary,
              not this estimate.
            </p>
          </div>
          <span className="rounded-full bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
            Estimate only
          </span>
        </div>
        <div className="mt-5">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="budget-slider" className="text-sm font-semibold">
              Maximum budget
            </label>
            <output htmlFor="budget-slider" className="text-sm font-bold text-accent">
              {money(budgetCeiling)}
            </output>
          </div>
          <input
            id="budget-slider"
            aria-label="Maximum budget"
            aria-valuetext={money(budgetCeiling)}
            type="range"
            min={minimumBudget}
            max={maximumBudget}
            step="any"
            value={budgetCeiling}
            disabled={availableBudgetEstimates.length === 0 || minimumBudget === maximumBudget}
            onChange={(event) => setBudgetLimitUsd(Number(event.target.value))}
            className="mt-3 w-full accent-accent disabled:opacity-50"
          />
          <div className="flex justify-between gap-2 text-xs text-muted-foreground">
            <span>{money(minimumBudget)}</span>
            <span>{money(maximumBudget)}</span>
          </div>
        </div>
        {unavailableBudgetEstimates.length > 0 && (
          <p className="mt-4 rounded-xl border border-border bg-muted/50 p-3 text-xs leading-relaxed text-muted-foreground">
            Not included because journey coordinates or a valid estimate are unavailable:{" "}
            {unavailableBudgetEstimates.map(({ destination }) => destination.name).join(", ")}.
          </p>
        )}
        {internationalEstimates.length > 0 && (
          <details className="mt-3 rounded-xl border border-accent/20 bg-accent/5 p-3 text-xs">
            <summary className="cursor-pointer font-semibold">
              International routes use rough sample estimates ({internationalEstimates.length})
            </summary>
            <p className="mt-2 leading-relaxed text-muted-foreground">
              These estimates use the existing straight-line distance and per-kilometre flight
              formula, not live fares, so actual international airfare may be substantially higher:{" "}
              {internationalEstimates.map(({ destination }) => destination.name).join(", ")}.
            </p>
          </details>
        )}
        {tripsWithinBudget.length === 0 ? (
          <div className="mt-5 rounded-2xl bg-muted/60 p-4">
            <p className="text-sm font-semibold">
              No destinations fit this budget. Try increasing it.
            </p>
            {rankedBudgetEstimates[0] && (
              <p className="mt-1 text-sm text-muted-foreground">
                Cheapest option: {rankedBudgetEstimates[0].destination.name} at{" "}
                {money(rankedBudgetEstimates[0].totalUsd)}.
              </p>
            )}
          </div>
        ) : (
          <>
            <p className="mt-5 text-xs text-muted-foreground">
              {tripsWithinBudget.length}{" "}
              {tripsWithinBudget.length === 1 ? "destination" : "destinations"} within budget
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {tripsWithinBudget.map(({ destination, totalUsd }) => (
                <article
                  key={destination.id}
                  className="flex min-w-0 items-center gap-3 rounded-2xl border border-border p-3"
                >
                  <Link
                    to="/destinations/$id"
                    params={{ id: destination.id }}
                    aria-label={`View ${destination.name}`}
                    className="h-16 w-20 shrink-0 overflow-hidden rounded-xl"
                  >
                    <img
                      src={destination.image}
                      alt=""
                      onError={handleDestinationImageError}
                      className="h-full w-full object-cover"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      to="/destinations/$id"
                      params={{ id: destination.id }}
                      className="block truncate text-sm font-semibold hover:text-accent"
                    >
                      {destination.name}
                    </Link>
                    <p className="truncate text-xs text-muted-foreground">{destination.country}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Estimated total{" "}
                      <span className="font-bold text-foreground">{money(totalUsd)}</span>
                    </p>
                  </div>
                  <Link
                    to="/plan"
                    search={{ destination: destination.id, days }}
                    className="shrink-0 rounded-lg border border-border px-2 py-1.5 text-[10px] font-semibold transition hover:border-accent hover:text-accent"
                  >
                    Estimate cost
                  </Link>
                </article>
              ))}
            </div>
          </>
        )}
      </section>
      <CustomerBookingModal
        open={bookingOpen}
        onOpenChange={setBookingOpen}
        destination={dest.name}
        packageTitle={`${days}-day ${rule.label} journey from ${from.name}`}
        cancellationPolicy={settings.cancellationPolicy}
        freeCancellationCutoffDays={settings.freeCancellationCutoffDays}
        settingsError={settingsError}
        getTotalCost={(guests) =>
          money(
            calcTravelCost({
              distanceKm: straightKm,
              transport: mode,
              passengers: guests,
            }).total,
          )
        }
        getPriceSplit={(guests) => {
          const split = splitPaymentAmount(
            calcTravelCost({ distanceKm: straightKm, transport: mode, passengers: guests }).total,
            settings.advancePercent,
            displayCurrencyRate,
          );
          return {
            total: money(split.totalAmount),
            advance: money(split.advanceAmount),
            balance: money(split.balanceAmount),
            advancePercent: settings.advancePercent,
          };
        }}
        initialDate={date}
        initialGuests={passengers}
        onConfirm={confirmBooking}
      />
    </PageShell>
  );
}
