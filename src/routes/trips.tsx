import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Loader2,
  MessageSquare,
  Plane,
  Star,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { PageShell } from "@/components/PageShell";
import { destinations } from "@/data/travel";
import { handleDestinationImageError } from "@/lib/destination-image";
import { type TripStatus } from "@/data/trips";
import { canReviewTrip } from "@/lib/trips";
import { useTravelState, type TripFeedback } from "@/lib/travel-state";
import {
  calculateCancellationRefund,
  getDaysBeforeTravel,
  getPaymentStatus,
  transitionPaymentStatus,
  buildUpiLink,
  ADMIN_FOLLOW_UP_STORAGE_KEY,
  ADMIN_FOLLOW_UPS_CHANGED_EVENT,
  BOOKINGS_CHANGED_EVENT,
} from "@/lib/booking-payments";
import {
  readCustomerBookings,
  updateCustomerBooking,
  type CustomerBookingRecord,
} from "@/lib/customer-bookings";
import { createAdminNotification } from "@/lib/admin-notifications";
import { useAdminSettings } from "@/lib/use-admin-settings";
import { convertCurrency, useCurrency } from "@/lib/currency";

export const Route = createFileRoute("/trips")({
  head: () => ({
    meta: [
      { title: "My Trips & Travel History — WanderWorld" },
      {
        name: "description",
        content:
          "Review visited and upcoming journeys, ratings and post-trip feedback in your WanderWorld travel history.",
      },
      { property: "og:title", content: "My Trips & Travel History — WanderWorld" },
      {
        property: "og:description",
        content: "Keep your sample travel history and share feedback after completed journeys.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Trips,
});

const formatDate = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

function Trips() {
  const [filter, setFilter] = useState<"all" | TripStatus>("all");
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<TripFeedback>({ rating: 5, text: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [bookings, setBookings] = useState<CustomerBookingRecord[]>([]);
  const [adminFollowUps, setAdminFollowUps] = useState<Record<string, { status: string }>>({});
  const [bookingError, setBookingError] = useState("");
  const [references, setReferences] = useState<Record<string, string>>({});
  const [cancelingBookingId, setCancelingBookingId] = useState<string | null>(null);
  const [cancellationReason, setCancellationReason] = useState("");
  const [cancellationConfirmed, setCancellationConfirmed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const {
    trips: stateTrips,
    tripFeedback,
    saveTripFeedback,
    removeDemoTrip,
    markTripStatus,
  } = useTravelState();
  const { settings, error: settingsError } = useAdminSettings();
  const { money } = useCurrency();

  useEffect(() => {
    const refresh = () => {
      try {
        setBookings(readCustomerBookings());
        const saved = window.localStorage.getItem(ADMIN_FOLLOW_UP_STORAGE_KEY);
        const parsed: unknown = saved ? JSON.parse(saved) : {};
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          throw new Error("Saved admin booking follow-ups are invalid.");
        }
        setAdminFollowUps(parsed as Record<string, { status: string }>);
        setBookingError("");
      } catch (caught) {
        setBookingError(
          caught instanceof Error ? caught.message : "Could not load saved bookings.",
        );
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (
        event.key === null ||
        event.key === "wwz_bookings" ||
        event.key === ADMIN_FOLLOW_UP_STORAGE_KEY
      ) {
        refresh();
      }
    };
    const onFocus = () => refresh();
    refresh();
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", onFocus);
    window.addEventListener(BOOKINGS_CHANGED_EVENT, refresh);
    window.addEventListener(ADMIN_FOLLOW_UPS_CHANGED_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener(BOOKINGS_CHANGED_EVENT, refresh);
      window.removeEventListener(ADMIN_FOLLOW_UPS_CHANGED_EVENT, refresh);
    };
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobile(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const submitAdvanceReference = (booking: CustomerBookingRecord) => {
    const reference = references[booking.id]?.trim();
    if (!reference) {
      setBookingError("Enter the UTR / transaction reference number.");
      return;
    }
    if (getPaymentStatus(booking) !== "advance_pending") {
      setBookingError("This booking is no longer waiting for an advance submission.");
      return;
    }
    const submittedAt = new Date().toISOString();
    updateCustomerBooking(booking.id, (current) => ({
      ...current,
      paymentStatus: transitionPaymentStatus(getPaymentStatus(current), "advance_submitted"),
      advanceReference: reference,
      advanceSubmittedAt: submittedAt,
    }));
    setBookingError("");
    setReferences((current) => ({ ...current, [booking.id]: "" }));
    createAdminNotification({
      kind: "advanceSubmitted",
      title: "Advance reference submitted",
      message: `Booking ${booking.id} submitted a payment reference for ${booking.destination}.`,
      dedupeKey: `advance-submitted:${booking.id}`,
    });
    toast.success("Payment submitted, waiting for verification.");
  };

  const submitCancellationRequest = (booking: CustomerBookingRecord) => {
    if (!cancellationReason.trim() || !cancellationConfirmed) return;
    const daysBeforeTravel = getDaysBeforeTravel(booking.date);
    if (daysBeforeTravel < 0 || booking.status === "Cancelled") return;
    const refund = calculateCancellationRefund({
      daysBeforeTravel,
      cutoffDays: booking.refundCutoffDays ?? settings.freeCancellationCutoffDays,
      advanceAmount: booking.advanceAmount ?? 0,
      refundPercent: booking.refundPercent ?? settings.refundPercent,
      paymentStatus: getPaymentStatus(booking),
    });
    const requestedAt = new Date().toISOString();
    updateCustomerBooking(booking.id, (current) => ({
      ...current,
      cancellationRequest: {
        requestedAt,
        daysBeforeTravel,
        ...refund,
        reason: cancellationReason.trim(),
        status: "requested",
      },
    }));
    createAdminNotification({
      kind: "cancellationRequests",
      title: "Cancellation requested",
      message: `${booking.destination}: cancellation requested ${daysBeforeTravel} days before travel. Refund: ${money(refund.refundAmount)}.`,
      dedupeKey: `cancellation-request:${booking.id}:${requestedAt}`,
    });
    setCancelingBookingId(null);
    setCancellationReason("");
    setCancellationConfirmed(false);
    toast.success("Cancellation request sent to WanderWorld.");
  };

  const trips = useMemo(
    () =>
      stateTrips.flatMap((trip) => {
        const destination = destinations.find((item) => item.id === trip.destinationId);
        return destination ? [{ ...trip, destination }] : [];
      }),
    [stateTrips],
  );
  const cancellationBooking = bookings.find((booking) => booking.id === cancelingBookingId);
  const cancellationDaysBeforeTravel = cancellationBooking?.date
    ? getDaysBeforeTravel(cancellationBooking.date)
    : null;
  const cancellationRefund =
    cancellationBooking && cancellationDaysBeforeTravel !== null
      ? calculateCancellationRefund({
          daysBeforeTravel: cancellationDaysBeforeTravel,
          cutoffDays: cancellationBooking.refundCutoffDays ?? settings.freeCancellationCutoffDays,
          advanceAmount: cancellationBooking.advanceAmount ?? 0,
          refundPercent: cancellationBooking.refundPercent ?? settings.refundPercent,
          paymentStatus: getPaymentStatus(cancellationBooking),
        })
      : null;

  const visible = trips.filter((trip) => filter === "all" || trip.status === filter);
  const visited = trips.filter((trip) => trip.status === "visited");
  const ratings = visited
    .map((trip) => tripFeedback[trip.id]?.rating ?? trip.rating)
    .filter((rating): rating is number => typeof rating === "number");
  const average = ratings.length
    ? (ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length).toFixed(1)
    : "—";

  const openFeedback = (id: string) => {
    setEditing(id);
    setForm(tripFeedback[id] ?? { rating: 5, text: "" });
    setError("");
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing || form.text.trim().length < 10) {
      setError("Please share at least 10 characters about your trip.");
      return;
    }
    setSaving(true);
    setTimeout(() => {
      saveTripFeedback(editing, { rating: form.rating, text: form.text.trim() });
      setSaving(false);
      setEditing(null);
      setError("");
      toast.success("Post-trip feedback saved!");
    }, 350);
  };

  return (
    <PageShell eyebrow="Your WanderWorld story" title="My trips & travel history">
      {bookingError && (
        <p role="alert" className="mb-5 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
          {bookingError}
        </p>
      )}
      {settingsError && (
        <p role="alert" className="mb-5 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
          {settingsError}
        </p>
      )}
      {bookings.length > 0 && (
        <section className="mb-8 space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
              Customer bookings
            </p>
            <h2 className="mt-1 font-display text-2xl">Your booking requests</h2>
          </div>
          {bookings.map((booking) => {
            const paymentStatus = getPaymentStatus(booking);
            const followUpStatus = adminFollowUps[booking.id]?.status ?? "Pending Follow-up";
            const daysBeforeTravel = booking.date ? getDaysBeforeTravel(booking.date) : -1;
            const isUpcoming = daysBeforeTravel >= 0 && booking.status !== "Cancelled";
            const canPay =
              isUpcoming &&
              (followUpStatus === "Contacted" || followUpStatus === "Confirmed") &&
              paymentStatus === "advance_pending";
            const cancellation = booking.cancellationRequest;
            const canRequestCancellation =
              isUpcoming &&
              booking.status !== "Completed" &&
              cancellation?.status !== "requested" &&
              cancellation?.status !== "approved" &&
              cancellation?.status !== "refund_sent";
            const statusHistory =
              booking.statusHistory?.filter((item) => item.status === "Confirmed") ?? [];
            const confirmedAt = statusHistory[statusHistory.length - 1]?.at;
            const upiAmountInRupees = convertCurrency(booking.advanceAmount ?? 0, "INR");

            return (
              <article
                key={booking.id}
                className="grid gap-4 overflow-hidden rounded-3xl bg-card p-5 shadow-card sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xs text-muted-foreground">{booking.id}</p>
                    <h3 className="mt-1 font-display text-xl">{booking.destination}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{booking.packageTitle}</p>
                  </div>
                  <span className="rounded-full bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
                    {followUpStatus}
                  </span>
                </div>
                <div className="grid gap-3 text-sm sm:grid-cols-2">
                  <p>
                    <span className="text-muted-foreground">Travel date: </span>
                    {formatDate(booking.date)}
                  </p>
                  <p>
                    <span className="text-muted-foreground">Travellers: </span>
                    {booking.guests}
                  </p>
                  <p>
                    <span className="text-muted-foreground">Payment status: </span>
                    {paymentStatus.replaceAll("_", " ")}
                  </p>
                  <p>
                    <span className="text-muted-foreground">Total: </span>
                    {typeof booking.totalAmount === "number"
                      ? money(booking.totalAmount)
                      : booking.totalCost || booking.price}
                  </p>
                  {typeof booking.advanceAmount === "number" && (
                    <>
                      <p>
                        <span className="text-muted-foreground">Advance: </span>
                        {money(booking.advanceAmount)}
                        {paymentStatus === "advance_received" || paymentStatus === "fully_paid"
                          ? " · received"
                          : " · pending"}
                      </p>
                      <p>
                        <span className="text-muted-foreground">Balance due after the trip: </span>
                        {money(booking.balanceAmount ?? 0)}
                      </p>
                    </>
                  )}
                </div>
                {isUpcoming && (
                  <p className="rounded-xl bg-accent/10 px-3 py-2 text-sm font-semibold text-accent">
                    {daysBeforeTravel === 0
                      ? "Your trip starts today"
                      : `Your trip starts in ${daysBeforeTravel} ${daysBeforeTravel === 1 ? "day" : "days"}`}
                    {paymentStatus === "advance_pending" && " · Advance payment pending"}
                    {paymentStatus === "advance_submitted" && " · Advance awaiting verification"}
                    {paymentStatus === "advance_received" && " · Balance due after the trip"}
                  </p>
                )}
                {followUpStatus === "Confirmed" && (
                  <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800">
                    Your booking is confirmed
                    {confirmedAt ? ` · ${new Date(confirmedAt).toLocaleString()}` : ""}
                  </p>
                )}
                {canPay && (
                  <div className="rounded-2xl border border-accent/30 bg-accent/5 p-4">
                    <h4 className="font-semibold">Pay advance</h4>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Send {money(booking.advanceAmount ?? 0)} to the UPI ID below, then enter your
                      UTR / transaction reference. Your booking is confirmed after we verify it.
                    </p>
                    {settings.upiId ? (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <code className="min-w-0 break-all rounded-lg bg-background px-3 py-2 text-sm">
                          {settings.upiId}
                        </code>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(settings.upiId);
                              toast.success("UPI ID copied.");
                            } catch (caught) {
                              toast.error(
                                caught instanceof Error
                                  ? `Could not copy UPI ID: ${caught.message}`
                                  : "Could not copy UPI ID.",
                              );
                            }
                          }}
                          className="rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:border-accent"
                        >
                          Copy UPI ID
                        </button>
                        {isMobile && (
                          <a
                            href={buildUpiLink({
                              upiId: settings.upiId,
                              businessName: settings.businessName,
                              amountInRupees: upiAmountInRupees,
                              bookingId: booking.id,
                            })}
                            className="rounded-lg bg-accent px-3 py-2 text-xs font-semibold text-accent-foreground"
                          >
                            Pay with UPI app
                          </a>
                        )}
                      </div>
                    ) : (
                      <p className="mt-3 text-sm font-medium text-destructive">
                        Payment instructions are not available yet. Contact WanderWorld.
                      </p>
                    )}
                    <form
                      className="mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]"
                      onSubmit={(event) => {
                        event.preventDefault();
                        submitAdvanceReference(booking);
                      }}
                    >
                      <label className="min-w-0">
                        <span className="sr-only">UTR / transaction reference</span>
                        <input
                          required
                          value={references[booking.id] ?? ""}
                          onChange={(event) =>
                            setReferences((current) => ({
                              ...current,
                              [booking.id]: event.target.value,
                            }))
                          }
                          placeholder="UTR / transaction reference"
                          className="w-full min-w-0 rounded-xl border border-border bg-background px-3 py-2.5 text-sm"
                        />
                      </label>
                      <button
                        type="submit"
                        className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
                      >
                        Submit reference
                      </button>
                    </form>
                  </div>
                )}
                {paymentStatus === "advance_submitted" && (
                  <p role="status" className="text-sm font-semibold text-amber-700">
                    Payment submitted, waiting for verification.
                  </p>
                )}
                {cancellation && (
                  <p className="rounded-xl bg-muted p-3 text-sm">
                    Cancellation {cancellation.status} · {cancellation.daysBeforeTravel} days before
                    travel · Refund amount: {money(cancellation.refundAmount)}
                  </p>
                )}
                {canRequestCancellation && (
                  <button
                    type="button"
                    onClick={() => {
                      setCancelingBookingId(booking.id);
                      setCancellationReason("");
                      setCancellationConfirmed(false);
                    }}
                    className="justify-self-start rounded-xl border border-border px-4 py-2.5 text-sm font-semibold transition hover:border-destructive hover:text-destructive"
                  >
                    Request cancellation
                  </button>
                )}
              </article>
            );
          })}
        </section>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat icon={<CheckCircle2 />} value={String(visited.length)} label="Places visited" />
        <Stat
          icon={<Plane />}
          value={String(trips.length - visited.length)}
          label="Upcoming journeys"
        />
        <Stat icon={<Star />} value={average} label="Your average rating" />
      </div>

      <div className="mt-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-3">
          {(
            [
              ["all", "All trips"],
              ["visited", "Visited"],
              ["upcoming", "Upcoming"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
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
        <Link
          to="/plan"
          className="inline-flex items-center gap-2 font-semibold text-accent hover:underline"
        >
          Plan another trip <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="mt-8 space-y-6">
        {visible.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border p-12 text-center text-muted-foreground">
            No trips in this view yet.
          </div>
        ) : (
          visible.map((trip) => {
            const saved = tripFeedback[trip.id];
            const isDemoAdded = trip.id.startsWith("trip-demo-");
            const tripDaysBefore = getDaysBeforeTravel(trip.startDate);
            return (
              <article
                key={trip.id}
                className="grid overflow-hidden rounded-3xl bg-card shadow-card transition duration-300 hover:shadow-elegant md:grid-cols-[260px_1fr] animate-fade-slide"
              >
                <Link
                  to="/destinations/$id"
                  params={{ id: trip.destination.id }}
                  className="group relative min-h-52 overflow-hidden"
                >
                  <img
                    src={trip.destination.image}
                    alt={trip.destination.name}
                    onError={handleDestinationImageError}
                    className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-card" />
                  <span
                    className={`absolute left-4 top-4 rounded-full px-3 py-1 text-xs font-semibold ${
                      trip.status === "visited"
                        ? "bg-success text-success-foreground"
                        : "bg-accent text-accent-foreground"
                    }`}
                  >
                    {trip.status === "visited" ? "Visited" : "Upcoming"}
                  </span>
                  {isDemoAdded && (
                    <span className="glass absolute right-4 top-4 rounded-full px-2.5 py-1 text-[11px] font-semibold text-hero-foreground">
                      Demo booking
                    </span>
                  )}
                  <div className="absolute bottom-4 left-4 text-hero-foreground">
                    <p className="text-xs">{trip.destination.country}</p>
                    <h2 className="font-display text-2xl">{trip.destination.name}</h2>
                  </div>
                </Link>
                <div className="p-6 sm:p-7">
                  <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
                    <span className="flex items-center gap-2">
                      <CalendarDays className="h-4 w-4 text-accent" />
                      {formatDate(trip.startDate)} – {formatDate(trip.endDate)}
                    </span>
                    <span className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-accent" />
                      {trip.travellers} {trip.travellers === 1 ? "traveller" : "travellers"}
                    </span>
                    <span className="flex items-center gap-2">
                      <Clock3 className="h-4 w-4 text-accent" />
                      {trip.destination.days} days
                    </span>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-sm text-muted-foreground">
                      {trip.destination.category} journey
                    </span>
                    <div className="flex flex-wrap items-center gap-4">
                      {trip.status === "upcoming" && (
                        <>
                          <Link
                            to="/destinations/$id"
                            params={{ id: trip.destination.id }}
                            className="text-sm font-semibold text-accent hover:underline"
                          >
                            View itinerary
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              markTripStatus(trip.id, "visited");
                              toast.success(`Marked ${trip.destination.name} as visited!`);
                            }}
                            className="text-xs font-semibold text-muted-foreground transition hover:text-accent"
                          >
                            Mark as visited
                          </button>
                        </>
                      )}
                      {isDemoAdded && (
                        <button
                          type="button"
                          onClick={() => {
                            removeDemoTrip(trip.id);
                            toast.info(`Cancelled demo booking for ${trip.destination.name}`);
                          }}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground transition hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Cancel demo
                        </button>
                      )}
                    </div>
                    {trip.status === "upcoming" && tripDaysBefore >= 0 && (
                      <p className="mt-4 rounded-xl bg-accent/10 px-3 py-2 text-sm font-semibold text-accent">
                        {tripDaysBefore === 0
                          ? "Your trip starts today"
                          : `Your trip starts in ${tripDaysBefore} ${tripDaysBefore === 1 ? "day" : "days"}`}
                      </p>
                    )}
                  </div>
                  {saved ? (
                    <div className="mt-5 rounded-2xl bg-muted p-5">
                      <div className="flex gap-1" aria-label={`${saved.rating} out of 5 stars`}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-4 w-4 ${star <= saved.rating ? "text-accent" : "text-muted-foreground/30"}`}
                            fill={star <= saved.rating ? "currentColor" : "none"}
                          />
                        ))}
                      </div>
                      <p className="mt-3 text-sm leading-relaxed">“{saved.text}”</p>
                      <button
                        type="button"
                        onClick={() => openFeedback(trip.id)}
                        className="mt-3 text-xs font-semibold text-accent hover:underline"
                      >
                        Edit feedback
                      </button>
                    </div>
                  ) : canReviewTrip(trip.status) ? (
                    <button
                      type="button"
                      onClick={() => openFeedback(trip.id)}
                      className="mt-5 inline-flex items-center gap-2 rounded-full border border-accent px-5 py-2.5 text-sm font-semibold text-accent transition hover:bg-accent hover:text-accent-foreground active:scale-95"
                    >
                      <MessageSquare className="h-4 w-4" />
                      Share post-trip feedback
                    </button>
                  ) : (
                    <p className="mt-5 rounded-2xl bg-muted p-4 text-sm text-muted-foreground">
                      Post-trip feedback becomes available after this upcoming journey.
                    </p>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>

      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Post-trip feedback"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-hero/70 p-4 backdrop-blur-sm"
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={submit}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-lg rounded-3xl bg-card p-7 shadow-elegant animate-in zoom-in-95"
          >
            <h2 className="font-display text-3xl">How was your trip?</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Your rating and feedback are temporary demo data.
            </p>
            <div className="mt-6 flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  aria-label={`${star} stars`}
                  onClick={() => setForm({ ...form, rating: star })}
                  className="transition hover:scale-110"
                >
                  <Star
                    className={`h-8 w-8 ${star <= form.rating ? "text-accent" : "text-muted-foreground/30"}`}
                    fill={star <= form.rating ? "currentColor" : "none"}
                  />
                </button>
              ))}
            </div>
            <textarea
              aria-label="Post-trip feedback"
              value={form.text}
              onChange={(event) => setForm({ ...form, text: event.target.value })}
              placeholder="What did you love? What could be better?"
              className="mt-5 min-h-32 w-full rounded-xl border border-border bg-background p-4 outline-hidden focus:border-accent"
            />
            {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl border border-border px-5 py-2.5 transition hover:border-accent"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 font-semibold text-accent-foreground shadow-glow transition hover:scale-[1.02] disabled:opacity-80"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Saving...
                  </>
                ) : (
                  "Save feedback"
                )}
              </button>
            </div>
          </form>
        </div>
      )}
      <p className="mt-8 text-xs text-muted-foreground">
        Travel history, upcoming journeys and feedback are sample data held in React state;
        refreshing resets your edits.
      </p>
      {cancellationBooking && cancellationRefund && cancellationDaysBeforeTravel !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancellation-title"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-hero/70 p-4 backdrop-blur-sm"
          onClick={() => setCancelingBookingId(null)}
        >
          <form
            onSubmit={(event) => {
              event.preventDefault();
              submitCancellationRequest(cancellationBooking);
            }}
            onClick={(event) => event.stopPropagation()}
            className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-3xl bg-card p-5 shadow-elegant sm:p-7"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                  Cancellation request
                </p>
                <h2 id="cancellation-title" className="mt-1 font-display text-2xl">
                  {cancellationBooking.destination}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close cancellation dialog"
                onClick={() => setCancelingBookingId(null)}
                className="rounded-full p-2 text-muted-foreground hover:bg-muted"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="rounded-2xl bg-muted p-4 text-sm">
              <p>
                Days before travel: <strong>{cancellationDaysBeforeTravel}</strong>
              </p>
              <p className="mt-1">
                {(cancellationBooking.refundCutoffDays ?? settings.freeCancellationCutoffDays) <
                cancellationDaysBeforeTravel
                  ? `Outside the ${cancellationBooking.refundCutoffDays ?? settings.freeCancellationCutoffDays}-day non-refundable cutoff.`
                  : `Inside the ${cancellationBooking.refundCutoffDays ?? settings.freeCancellationCutoffDays}-day non-refundable cutoff.`}
              </p>
              <p className="mt-2 font-semibold">
                Refundable amount: {money(cancellationRefund.refundAmount)}
              </p>
              {!cancellationRefund.refundEligible && (
                <p className="mt-1 text-xs text-muted-foreground">
                  No advance has been received outside the free-cancellation window, so no refund is
                  currently eligible.
                </p>
              )}
            </div>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">Reason for cancellation</span>
              <textarea
                required
                value={cancellationReason}
                onChange={(event) => setCancellationReason(event.target.value)}
                className="min-h-24 w-full rounded-xl border border-border bg-background p-3 text-sm"
              />
            </label>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                required
                checked={cancellationConfirmed}
                onChange={(event) => setCancellationConfirmed(event.target.checked)}
                className="mt-1 h-4 w-4 shrink-0 accent-accent"
              />
              <span>I confirm I want to request cancellation of this booking.</span>
            </label>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelingBookingId(null)}
                className="rounded-xl border border-border px-4 py-2.5 text-sm"
              >
                Keep booking
              </button>
              <button
                type="submit"
                disabled={!cancellationReason.trim() || !cancellationConfirmed}
                className="rounded-xl bg-destructive px-4 py-2.5 text-sm font-semibold text-destructive-foreground disabled:opacity-50"
              >
                Submit request
              </button>
            </div>
          </form>
        </div>
      )}
    </PageShell>
  );
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <div className="flex items-center gap-4 rounded-3xl bg-card p-6 shadow-card transition hover:-translate-y-0.5 hover:shadow-elegant">
      <span className="rounded-2xl bg-accent/10 p-3 text-accent">{icon}</span>
      <div>
        <p className="font-display text-3xl">{value}</p>
        <p className="text-sm text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}
