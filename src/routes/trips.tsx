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
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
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
  buildUpiLink,
  ADMIN_FOLLOW_UP_STORAGE_KEY,
  ADMIN_FOLLOW_UPS_CHANGED_EVENT,
  BOOKINGS_CHANGED_EVENT,
} from "@/lib/booking-payments";
import {
  type CustomerBookingRecord,
} from "@/lib/customer-bookings";
import { createAdminNotification } from "@/lib/admin-notifications";
import { saveRememberedCustomerDetails } from "@/lib/remembered-customer";
import { useAdminSettings } from "@/lib/use-admin-settings";
import { convertCurrency, useCurrency } from "@/lib/currency";
import { canPayAdvance } from "@/lib/quotes";
import { INR_PER_USD } from "@/lib/trip-estimate";
import { supabase } from "@/lib/supabase";
import { saveCustomerProfile } from "@/lib/customer-profile";
import { loadBookingsForCurrentCustomer } from "@/lib/supabase-bookings";
import {
  acceptSupabaseBookingQuote,
  markSupabaseBookingQuoteRead,
  submitBookingCancellation,
  submitBookingPaymentReference,
} from "@/lib/supabase-bookings";
import { TravelVibeField } from "@/components/TravelVibeField";
import { buildTravelVibeBio } from "@/lib/travel-vibe";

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

/** Cancellation notices the customer has already acknowledged with OK. */
const DISMISSED_CANCEL_ALERTS_KEY = "wwz_dismissed_cancel_alerts";

function readDismissedCancelAlerts(): string[] {
  if (typeof window === "undefined" || typeof window.localStorage?.getItem !== "function") {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(DISMISSED_CANCEL_ALERTS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

/** The trip ends on its last day, not on its travel date. */
function bookingTripEnd(booking: CustomerBookingRecord): Date | null {
  if (!booking.date) return null;
  const start = new Date(`${booking.date}T00:00:00`);
  if (Number.isNaN(start.getTime())) return null;

  const { tripDays, nights } = booking as CustomerBookingRecord & {
    tripDays?: number;
    nights?: number;
  };
  const length =
    typeof tripDays === "number" && tripDays > 0
      ? tripDays
      : typeof nights === "number" && nights > 0
        ? nights + 1
        : 1;

  const end = new Date(start);
  end.setDate(end.getDate() + length - 1);
  end.setHours(23, 59, 59, 999);
  return end;
}

/** Completed by status, or simply because the last day of the trip is over. */
function isTripCompleted(booking: CustomerBookingRecord, now: Date = new Date()): boolean {
  if (booking.status === "Cancelled") return false;
  if (booking.status === "Completed") return true;
  const end = bookingTripEnd(booking);
  return end !== null && end.getTime() < now.getTime();
}

/** Money already received, shared by the completed and cancelled summary cards. */
function paidAmountFor(
  booking: CustomerBookingRecord,
  paymentStatus: ReturnType<typeof getPaymentStatus>,
): number | null {
  if (paymentStatus === "fully_paid") {
    return booking.quote?.totalAmount ?? booking.totalAmount ?? null;
  }
  if (paymentStatus === "advance_received") {
    return booking.quote?.advanceAmount ?? booking.advanceAmount ?? null;
  }
  return null;
}

function Trips() {
  const [filter, setFilter] = useState<"all" | TripStatus>("all");
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<TripFeedback>({ rating: 5, text: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [bookings, setBookings] = useState<CustomerBookingRecord[]>([]);
  const [customerUserEmail, setCustomerUserEmail] = useState("");
  const [browserNotificationsEnabled, setBrowserNotificationsEnabled] = useState(false);
  const browserNotificationsEnabledRef = useRef(false);
  const previousQuoteVersions = useRef<Record<string, number> | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [accountMode, setAccountMode] = useState<"signIn" | "create">("signIn");
  const [accountName, setAccountName] = useState("");
  const [accountEmail, setAccountEmail] = useState("");
  const [accountPassword, setAccountPassword] = useState("");
  const [selectedVibes, setSelectedVibes] = useState<string[]>([]);
  const [vibeNote, setVibeNote] = useState("");
  const toggleVibe = (vibe: string) => {
    setSelectedVibes((current) =>
      current.includes(vibe) ? current.filter((item) => item !== vibe) : [...current, vibe],
    );
  };
  const [authFieldErrors, setAuthFieldErrors] = useState<Partial<Record<"name" | "email" | "password", string>>>({});
  const [authValidationSummary, setAuthValidationSummary] = useState<string[]>([]);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const accountNameRef = useRef<HTMLInputElement>(null);
  const accountEmailRef = useRef<HTMLInputElement>(null);
  const accountPasswordRef = useRef<HTMLInputElement>(null);
  const clearAuthFieldError = (field: "name" | "email" | "password") => {
    setAuthFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
    const label = { name: "Full Name", email: "Email", password: "Password" }[field];
    setAuthValidationSummary((current) => current.filter((item) => item !== label));
  };
  const [adminFollowUps, setAdminFollowUps] = useState<Record<string, { status: string }>>({});
  const [bookingError, setBookingError] = useState("");
  const [references, setReferences] = useState<Record<string, string>>({});
  const [cancelingBookingId, setCancelingBookingId] = useState<string | null>(null);
  const [cancellationReason, setCancellationReason] = useState("");
  const [cancellationReasonError, setCancellationReasonError] = useState("");
  const [cancellationConfirmed, setCancellationConfirmed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [dismissedCancelAlerts, setDismissedCancelAlerts] = useState<string[]>([]);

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
    let active = true;
    const refresh = async () => {
      try {
        if (!supabase) throw new Error("Supabase is not configured.");
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        const sessionEmail = sessionData.session?.user.email ?? "";
        if (!sessionEmail) {
          if (active) {
            setCustomerUserEmail("");
            setBookings([]);
            setAuthLoading(false);
          }
          return;
        }
        const remoteBookings = await loadBookingsForCurrentCustomer();
        if (active) {
          const nextQuoteVersions = Object.fromEntries(
            (remoteBookings ?? []).map((booking) => [booking.id, booking.quote?.version ?? 0]),
          );
          const previousVersions = previousQuoteVersions.current;
          if (previousVersions && browserNotificationsEnabledRef.current && typeof Notification !== "undefined" && Notification.permission === "granted") {
            for (const booking of remoteBookings ?? []) {
              if (
                booking.quote?.hasUnread &&
                (booking.quote.version ?? 0) > (previousVersions[booking.id] ?? 0)
              ) {
                new Notification("New WanderWorld quote", {
                  body: booking.quote.customerMessage || `A new quote is ready for your ${booking.destination} trip.`,
                  tag: `wanderworld-quote-${booking.id}-${booking.quote.version}`,
                });
              }
            }
          }
          previousQuoteVersions.current = nextQuoteVersions;
          setCustomerUserEmail(sessionEmail);
          setBookings(remoteBookings ?? []);
        }
        const saved = window.localStorage.getItem(ADMIN_FOLLOW_UP_STORAGE_KEY);
        const parsed: unknown = saved ? JSON.parse(saved) : {};
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          throw new Error("Saved admin booking follow-ups are invalid.");
        }
        if (active) {
          setAdminFollowUps(parsed as Record<string, { status: string }>);
          setBookingError("");
          setAuthLoading(false);
        }
      } catch (caught) {
        if (active) {
          setBookingError(caught instanceof Error ? caught.message : "Could not load your bookings.");
          setAuthLoading(false);
        }
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (
        event.key === null ||
        event.key === ADMIN_FOLLOW_UP_STORAGE_KEY
      ) {
        refresh();
      }
    };
    const onFocus = () => refresh();
    const pollId = window.setInterval(() => void refresh(), 30_000);
    const subscription = supabase?.auth.onAuthStateChange(() => {
      window.setTimeout(() => void refresh(), 0);
    }).data.subscription;
    let bookingChannel: ReturnType<NonNullable<typeof supabase>["channel"]> | null = null;
    void supabase?.auth.getSession().then(({ data }) => {
      const userId = data.session?.user.id;
      if (!active || !userId || !supabase) return;
      bookingChannel = supabase
        .channel(`customer-bookings-${userId}`)
        .on("postgres_changes", {
          event: "*",
          schema: "public",
          table: "bookings",
          filter: `user_id=eq.${userId}`,
        }, () => void refresh())
        .subscribe();
    }).catch(() => {
      // Polling remains available if Realtime is disabled for this table.
    });
    void refresh();
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", onFocus);
    window.addEventListener(BOOKINGS_CHANGED_EVENT, onFocus);
    window.addEventListener(ADMIN_FOLLOW_UPS_CHANGED_EVENT, onFocus);
    return () => {
      active = false;
      window.clearInterval(pollId);
      if (bookingChannel) void supabase?.removeChannel(bookingChannel);
      subscription?.unsubscribe();
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener(BOOKINGS_CHANGED_EVENT, onFocus);
      window.removeEventListener(ADMIN_FOLLOW_UPS_CHANGED_EVENT, onFocus);
    };
  }, []);

  useEffect(() => {
    const preferenceKey = `wwz_browser_notifications:${customerUserEmail.toLowerCase()}`;
    const enabled =
      typeof Notification !== "undefined" &&
      Notification.permission === "granted" &&
      window.localStorage.getItem(preferenceKey) !== "disabled";
    browserNotificationsEnabledRef.current = enabled;
    setBrowserNotificationsEnabled(enabled);
  }, [customerUserEmail]);

  const toggleBrowserNotifications = async () => {
    if (browserNotificationsEnabled) {
      window.localStorage.setItem(`wwz_browser_notifications:${customerUserEmail.toLowerCase()}`, "disabled");
      browserNotificationsEnabledRef.current = false;
      setBrowserNotificationsEnabled(false);
      return;
    }
    if (typeof Notification === "undefined") {
      setBookingError("This browser does not support desktop notifications. New quote badges will still appear in My Trips.");
      return;
    }
    const permission = Notification.permission === "default"
      ? await Notification.requestPermission()
      : Notification.permission;
    const enabled = permission === "granted";
    if (enabled) {
      window.localStorage.setItem(`wwz_browser_notifications:${customerUserEmail.toLowerCase()}`, "enabled");
    }
    browserNotificationsEnabledRef.current = enabled;
    setBrowserNotificationsEnabled(enabled);
    setBookingError(enabled ? "" : "Notifications were not enabled. You can still see new quote badges in My Trips.");
  };

  const markQuoteRead = async (booking: CustomerBookingRecord) => {
    if (!booking.quote?.hasUnread) return;
    try {
      await markSupabaseBookingQuoteRead(booking);
      setBookings((current) => current.map((item) => {
        if (item.id !== booking.id || !item.quote) return item;
        return { ...item, quote: { ...item.quote, hasUnread: false } };
      }));
      setBookingError("");
    } catch (caught) {
      setBookingError(caught instanceof Error
        ? `Could not save the quote as read: ${caught.message}`
        : "Could not save the quote as read.");
    }
  };

  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobile(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  // Read after mount so prerendering never touches storage.
  useEffect(() => {
    setDismissedCancelAlerts(readDismissedCancelAlerts());
  }, []);

  const dismissCancelAlerts = (bookingIds: string[]) => {
    const next = Array.from(new Set([...dismissedCancelAlerts, ...bookingIds]));
    setDismissedCancelAlerts(next);
    try {
      window.localStorage.setItem(DISMISSED_CANCEL_ALERTS_KEY, JSON.stringify(next));
    } catch {
      // A blocked or full storage must not stop the notice from hiding today.
    }
  };

  const submitAdvanceReference = async (booking: CustomerBookingRecord) => {
    const reference = references[booking.id]?.trim();
    if (!reference) {
      setBookingError("Enter the UTR / transaction reference number.");
      return;
    }
    if (booking.quote?.status !== "accepted") {
      setBookingError("Accept the current quote before submitting an advance.");
      return;
    }
    if (getPaymentStatus(booking) !== "advance_pending") {
      setBookingError("This booking is no longer waiting for an advance submission.");
      return;
    }
    try {
      await submitBookingPaymentReference(booking, reference);
    } catch (caught) {
      setBookingError(caught instanceof Error ? caught.message : "Could not submit your payment reference.");
      return;
    }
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

  const submitCancellationRequest = async (booking: CustomerBookingRecord) => {
    const trimmedReason = cancellationReason.trim();
    if (trimmedReason.length < 10) {
      setCancellationReasonError("Please enter a cancellation reason of at least 10 characters.");
      return;
    }
    if (!cancellationConfirmed) return;
    setCancellationReasonError("");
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
    try {
      await submitBookingCancellation(booking, {
        reason: trimmedReason,
        daysBeforeTravel,
        ...refund,
      });
    } catch (caught) {
      setBookingError(caught instanceof Error ? caught.message : "Could not submit your cancellation request.");
      return;
    }
    createAdminNotification({
      kind: "cancellationRequests",
      title: "Cancellation requested",
      message: `${booking.destination}: cancellation requested ${daysBeforeTravel} days before travel. Refund: ${money(refund.refundAmount)}.`,
      dedupeKey: `cancellation-request:${booking.id}:${requestedAt}`,
    });
    setCancelingBookingId(null);
    setCancellationReason("");
    setCancellationReasonError("");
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
  const unreadQuoteCount = bookings.filter((booking) => booking.quote?.hasUnread).length;
  const cancelledBookings = bookings.filter(
    (booking) =>
      booking.status === "Cancelled" ||
      adminFollowUps[booking.id]?.status === "Cancelled" ||
      booking.cancellationRequest?.status === "approved",
  );
  const undismissedCancellations = cancelledBookings.filter(
    (booking) => !dismissedCancelAlerts.includes(booking.id),
  );
  const destinationFacts = useMemo(() => {
    const byName = new Map<string, { country: string }>();
    for (const item of destinations) byName.set(item.name, { country: item.country });
    return byName;
  }, []);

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

  const submitCustomerAuth = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Partial<Record<"name" | "email" | "password", string>> = {};
    if (accountMode === "create" && accountName.trim().length < 2) {
      nextErrors.name = "Please enter your full name.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(accountEmail.trim())) {
      nextErrors.email = "Please enter a valid email address.";
    }
    if (accountMode === "create" && accountPassword.length < 8) {
      nextErrors.password = "Please enter a password with at least 8 characters.";
    } else if (accountMode === "signIn" && !accountPassword) {
      nextErrors.password = "Please enter your password to sign in.";
    }
    const order = ["name", "email", "password"] as const;
    const invalidFields = order.filter((field) => nextErrors[field]);
    setAuthFieldErrors(nextErrors);
    setAuthValidationSummary(invalidFields.map((field) => ({ name: "Full Name", email: "Email", password: "Password" })[field]));
    if (invalidFields.length > 0) {
      const refs = { name: accountNameRef, email: accountEmailRef, password: accountPasswordRef };
      const first = invalidFields[0];
      window.setTimeout(() => {
        const target = first ? refs[first].current : null;
        target?.scrollIntoView({ behavior: "smooth", block: "center" });
        target?.focus({ preventScroll: true });
      }, 0);
      return;
    }
    if (!supabase) {
      setBookingError("Customer sign-in is not available right now.");
      return;
    }
    setAuthSubmitting(true);
    setBookingError("");
    try {
      if (accountMode === "create") {
        const bio = buildTravelVibeBio(selectedVibes, vibeNote);
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: accountEmail.trim(),
          password: accountPassword,
          options: {
            data: { full_name: accountName.trim(), bio },
            emailRedirectTo: `${window.location.origin}/trips`,
          },
        });
        if (signUpError) throw signUpError;
        if (!data.session) {
          setBookingError("Check your email to confirm your account, then sign in here to view your trips.");
          return;
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: accountEmail.trim(),
          password: accountPassword,
        });
        if (signInError) throw new Error("Sign in failed. Check your email and password.");
      }
      const { data: authData } = await supabase.auth.getUser();
      if (!authData.user?.email) throw new Error("Your customer session could not be verified.");
      if (accountMode === "create") {
        const bio = buildTravelVibeBio(selectedVibes, vibeNote);
        await saveCustomerProfile(authData.user.id, { fullName: accountName, bio });
      }
      saveRememberedCustomerDetails({
        name: accountName.trim(),
        email: authData.user.email,
      });
      setCustomerUserEmail(authData.user.email);
      setBookings((await loadBookingsForCurrentCustomer()) ?? []);
      setAccountPassword("");
      setBookingError("");
    } catch (caught) {
      setBookingError(caught instanceof Error ? caught.message : "Could not sign in. Try again.");
    } finally {
      setAuthSubmitting(false);
    }
  };

  const signOutCustomer = async () => {
    await supabase?.auth.signOut();
    setBookings([]);
    setCustomerUserEmail("");
  };

  if (authLoading) {
    return (
      <PageShell eyebrow="Private customer account" title="My trips & travel history">
        <p role="status" className="rounded-2xl border border-border bg-white p-6 text-sm font-medium text-foreground">
          Checking your secure customer session…
        </p>
      </PageShell>
    );
  }

  if (!customerUserEmail) {
    return (
      <PageShell eyebrow="Private customer account" title="My trips & travel history">
        <section className="mx-auto max-w-lg rounded-3xl border border-border bg-white p-6 shadow-card sm:p-8">
          <h2 className="font-display text-2xl font-semibold text-foreground">Sign in to view your bookings</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Bookings are private to the signed-in account. Create an account when you make your first booking, or sign in to see your existing trips.
          </p>
          <div className="mt-5 flex gap-2" role="group" aria-label="Customer account action">
            <button type="button" aria-pressed={accountMode === "signIn"} onClick={() => { setAccountMode("signIn"); clearAuthFieldError("name"); clearAuthFieldError("password"); }} className={`rounded-lg px-3 py-2 text-sm font-semibold ${accountMode === "signIn" ? "bg-primary text-primary-foreground" : "border border-border bg-white text-foreground"}`}>
              Sign in
            </button>
            <button type="button" aria-pressed={accountMode === "create"} onClick={() => { setAccountMode("create"); clearAuthFieldError("password"); }} className={`rounded-lg px-3 py-2 text-sm font-semibold ${accountMode === "create" ? "bg-primary text-primary-foreground" : "border border-border bg-white text-foreground"}`}>
              Create account
            </button>
          </div>
          <form onSubmit={submitCustomerAuth} noValidate className="mt-5 space-y-4">
            {accountMode === "create" && (
              <>
                <label className="block text-sm font-semibold text-foreground">
                  Full name
                  <input ref={accountNameRef} id="my-trips-name" aria-invalid={Boolean(authFieldErrors.name)} aria-describedby={authFieldErrors.name ? "my-trips-name-error" : undefined} autoComplete="name" value={accountName} onChange={(event) => { setAccountName(event.target.value); clearAuthFieldError("name"); }} className={`mt-1.5 w-full rounded-xl border bg-white px-4 py-3 text-sm ${authFieldErrors.name ? "border-red-600 ring-2 ring-red-600/15" : "border-border"}`} />
                  {authFieldErrors.name && <span id="my-trips-name-error" role="alert" className="mt-1.5 block text-sm font-semibold text-red-700">{authFieldErrors.name}</span>}
                </label>
                <TravelVibeField
                  idPrefix="my-trips"
                  selectedVibes={selectedVibes}
                  onToggleVibe={toggleVibe}
                  note={vibeNote}
                  onNoteChange={setVibeNote}
                />
              </>
            )}
            <label className="block text-sm font-semibold text-foreground">
              Email
              <input ref={accountEmailRef} id="my-trips-email" aria-invalid={Boolean(authFieldErrors.email)} aria-describedby={authFieldErrors.email ? "my-trips-email-error" : undefined} type="email" autoComplete="email" value={accountEmail} onChange={(event) => { setAccountEmail(event.target.value); clearAuthFieldError("email"); }} className={`mt-1.5 w-full rounded-xl border bg-white px-4 py-3 text-sm ${authFieldErrors.email ? "border-red-600 ring-2 ring-red-600/15" : "border-border"}`} />
              {authFieldErrors.email && <span id="my-trips-email-error" role="alert" className="mt-1.5 block text-sm font-semibold text-red-700">{authFieldErrors.email}</span>}
            </label>
            <label className="block text-sm font-semibold text-foreground">
              Password
              <input ref={accountPasswordRef} id="my-trips-password" aria-invalid={Boolean(authFieldErrors.password)} aria-describedby={authFieldErrors.password ? "my-trips-password-error" : undefined} minLength={accountMode === "create" ? 8 : undefined} type="password" autoComplete={accountMode === "create" ? "new-password" : "current-password"} value={accountPassword} onChange={(event) => { setAccountPassword(event.target.value); clearAuthFieldError("password"); }} className={`mt-1.5 w-full rounded-xl border bg-white px-4 py-3 text-sm ${authFieldErrors.password ? "border-red-600 ring-2 ring-red-600/15" : "border-border"}`} />
              {authFieldErrors.password && <span id="my-trips-password-error" role="alert" className="mt-1.5 block text-sm font-semibold text-red-700">{authFieldErrors.password}</span>}
            </label>
            {bookingError && <p role="alert" className="rounded-xl border border-destructive bg-destructive/10 p-3 text-sm font-medium text-destructive">{bookingError}</p>}
            {authValidationSummary.length > 0 && <p role="alert" aria-live="assertive" className="rounded-xl border border-red-600 bg-red-50 p-3 text-sm font-semibold text-red-800">Please fill in the highlighted fields before continuing: {authValidationSummary.join(", ")}.</p>}
            <button type="submit" disabled={authSubmitting} className="w-full rounded-xl bg-accent px-5 py-3 font-semibold text-accent-foreground disabled:opacity-70">
              {authSubmitting ? "Please wait…" : accountMode === "create" ? "Create customer account" : "Sign in securely"}
            </button>
          </form>
        </section>
      </PageShell>
    );
  }

  return (
    <PageShell eyebrow="Your WanderWorld story" title="My trips & travel history" unreadTripsCount={unreadQuoteCount}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-white px-4 py-3">
        <p className="text-sm font-medium text-foreground">Private bookings for <span className="font-semibold">{customerUserEmail}</span></p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={browserNotificationsEnabled}
            onClick={() => void toggleBrowserNotifications()}
            className={`rounded-lg border px-3 py-2 text-sm font-semibold ${browserNotificationsEnabled ? "border-emerald-700 bg-emerald-50 text-emerald-900" : "border-primary bg-primary text-primary-foreground"}`}
          >
            {browserNotificationsEnabled ? "Notifications enabled" : "Enable Notifications"}
          </button>
          <button type="button" onClick={() => void signOutCustomer()} className="rounded-lg border border-border px-3 py-2 text-sm font-semibold text-foreground hover:bg-muted">
            Sign out
          </button>
        </div>
      </div>
      {unreadQuoteCount > 0 && (
        <p role="status" className="mb-5 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-bold text-red-900">
          {unreadQuoteCount} New Quote Message{unreadQuoteCount === 1 ? "" : "s"} from Wanderworldz
        </p>
      )}
      {undismissedCancellations.length > 0 && (
        <div
          role="alert"
          className="mb-5 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-4 text-rose-950"
        >
          <div className="flex items-start gap-3">
            <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold">
                {undismissedCancellations.length === 1
                  ? "A booking has been cancelled"
                  : `${undismissedCancellations.length} bookings have been cancelled`}
              </p>
              <ul className="mt-1.5 space-y-1 text-xs text-rose-900">
                {undismissedCancellations.map((booking) => {
                  const reason =
                    (booking as CustomerBookingRecord & { cancellationReason?: string }).cancellationReason?.trim() ||
                    booking.cancellationRequest?.reason?.trim() ||
                    "Cancelled by WanderWorld";
                  return (
                    <li key={booking.id}>
                      <strong>{booking.destination}</strong> ({booking.id} · {formatDate(booking.date)}): {reason}
                      {booking.cancellationRequest && booking.cancellationRequest.refundAmount > 0
                        ? ` · Refund: ${money(booking.cancellationRequest.refundAmount)}`
                        : ""}
                    </li>
                  );
                })}
              </ul>
            </div>
            <button
              type="button"
              onClick={() => dismissCancelAlerts(undismissedCancellations.map((booking) => booking.id))}
              className="shrink-0 rounded-lg border border-rose-400 bg-white px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide text-rose-900 transition hover:bg-rose-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-rose-700"
            >
              OK
            </button>
          </div>
        </div>
      )}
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
              canPayAdvance(
                booking.quote?.status ?? "none",
                booking.quote?.status === "accepted",
              ) &&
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
            const upiAmountInRupees = convertCurrency(
              booking.quote?.advanceAmount ?? booking.advanceAmount ?? 0,
              "INR",
            );

            // A finished trip needs no payment panel, quote review or
            // cancellation controls, so it collapses to one compact row.
            if (isTripCompleted(booking)) {
              const country = destinationFacts.get(booking.destination)?.country;
              const paidAmount = paidAmountFor(booking, paymentStatus);
              const paidCaption =
                paymentStatus === "advance_received" ? "Advance paid" : "Total paid";

              return (
                <article
                  key={booking.id}
                  className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl border border-border bg-card px-4 py-3.5 shadow-card sm:px-5"
                >
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-900">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Trip completed
                  </span>
                  <h3 className="min-w-0 flex-1 truncate font-display text-lg leading-tight">
                    {booking.destination}
                    {country && (
                      <span className="ml-2 text-xs text-muted-foreground">{country}</span>
                    )}
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <CalendarDays className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                      <span className="sr-only">Travel date</span>
                      {formatDate(booking.date)}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                      <span className="sr-only">Guests</span>
                      {booking.guests} {booking.guests === 1 ? "guest" : "guests"}
                    </span>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                      {paidCaption}
                    </p>
                    <p className="text-sm font-semibold tabular-nums">
                      {typeof paidAmount === "number" ? money(paidAmount) : "Not recorded"}
                    </p>
                  </div>
                  <Link
                    to="/reviews"
                    className="shrink-0 rounded-full border border-accent/50 px-3.5 py-1.5 text-xs font-semibold text-accent transition hover:bg-accent hover:text-accent-foreground"
                  >
                    Leave a review
                  </Link>
                </article>
              );
            }

            // A cancelled trip keeps only what explains it: the reason and what
            // is owed back, with no payment panel or cancellation controls left.
            if (booking.status === "Cancelled") {
              const country = destinationFacts.get(booking.destination)?.country;
              const cancellationRequest = booking.cancellationRequest;
              const reason =
                (booking as CustomerBookingRecord & { cancellationReason?: string }).cancellationReason?.trim() ||
                cancellationRequest?.reason?.trim() ||
                "Cancelled by WanderWorld";
              const paidAmount = paidAmountFor(booking, paymentStatus);
              const refundAmount = cancellationRequest?.refundAmount ?? 0;
              const moneyCaption =
                refundAmount > 0 ? "Refund" : paidAmount !== null ? "Paid" : "Payment";
              const moneyValue =
                refundAmount > 0
                  ? money(refundAmount)
                  : paidAmount !== null
                    ? money(paidAmount)
                    : "None recorded";
              const refundStage = cancellationRequest?.status?.replaceAll("_", " ");

              return (
                <article
                  key={booking.id}
                  className="overflow-hidden rounded-2xl border border-rose-200 bg-card shadow-card"
                >
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-3 px-4 py-3.5 sm:px-5">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-rose-900">
                      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      Trip cancelled
                    </span>
                    <h3 className="min-w-0 flex-1 truncate font-display text-lg leading-tight">
                      {booking.destination}
                      {country && (
                        <span className="ml-2 text-xs text-muted-foreground">{country}</span>
                      )}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1.5">
                        <CalendarDays className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                        <span className="sr-only">Travel date</span>
                        {formatDate(booking.date)}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                        <span className="sr-only">Guests</span>
                        {booking.guests} {booking.guests === 1 ? "guest" : "guests"}
                      </span>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                        {moneyCaption}
                      </p>
                      <p className="text-sm font-semibold tabular-nums">
                        {moneyValue}
                        {refundStage && (
                          <span className="ml-1.5 text-[10px] font-medium normal-case text-muted-foreground">
                            {refundStage}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  <p className="border-t border-rose-200/70 bg-rose-50/60 px-4 py-2.5 text-xs leading-relaxed text-rose-950 sm:px-5">
                    <span className="font-semibold">Cancellation reason: </span>
                    {reason}
                  </p>
                </article>
              );
            }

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
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${(booking.status as string) === "Cancelled" ? "bg-red-100 text-red-900" : booking.status === "Completed" ? "bg-emerald-100 text-emerald-900" : "bg-accent/10 text-accent"}`}>
                    {(booking.status as string) === "Cancelled"
                      ? "Cancelled"
                      : booking.status === "Completed"
                        ? "Completed"
                        : followUpStatus}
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
                {!booking.quote || booking.quote.status === "none" ? (
                  <p className="rounded-xl bg-muted px-3 py-2 text-sm text-muted-foreground">
                    We will contact you to confirm your meal preferences and final price.
                  </p>
                ) : (
                  <section className="min-w-0 rounded-2xl border border-accent/30 bg-accent/5 p-4">
                    {booking.quote.hasUnread && (
                      <p className="mb-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm font-bold text-red-900">
                        1 New Quote Message from Wanderworldz
                      </p>
                    )}
                    <details
                      onToggle={(event) => {
                        if (event.currentTarget.open) void markQuoteRead(booking);
                      }}
                    >
                      <summary className="cursor-pointer font-semibold text-foreground">
                        {booking.quote.version > 1 ? "Your quote was updated" : "Your quote is ready"}
                        {booking.quote.hasUnread && <span className="ml-2 rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold text-white">New</span>}
                      </summary>
                      <div className="pt-3">
                    <p className="mb-3 rounded-lg bg-white px-3 py-2 text-sm font-semibold text-slate-900">
                      {booking.quote.customerMessage || "Your WanderWorld quote is ready. Review the breakdown below."}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Quote version {booking.quote.version} ·{" "}
                      {booking.mealPreference?.vegTravellers ?? 0} vegetarian /{" "}
                      {booking.mealPreference?.nonVegTravellers ?? booking.guests} non-vegetarian
                      travellers
                    </p>
                    <dl className="mt-3 space-y-1.5 text-xs">
                      {(
                        [
                          ["Travel", booking.quote.breakdown.travel],
                          ["Stay", booking.quote.breakdown.stay],
                          ["Meals", booking.quote.breakdown.meals],
                          ["Sightseeing", booking.quote.breakdown.sightseeing],
                          ["Local transport", booking.quote.breakdown.localTransport],
                          ...(booking.quote.breakdown.serviceCharge > 0
                            ? [["Service charge", booking.quote.breakdown.serviceCharge] as [string, number]]
                            : []),
                        ] as [string, number][]
                      ).map(([label, amount]) => (
                        <div key={label} className="flex justify-between gap-3">
                          <dt className="text-muted-foreground">{label}</dt>
                          <dd>{money(amount / INR_PER_USD)}</dd>
                        </div>
                      ))}
                      <div className="flex justify-between gap-3 border-t border-border pt-2 font-semibold">
                        <dt>Total</dt>
                        <dd>{money(booking.quote.totalAmount)}</dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt>Advance</dt>
                        <dd>{money(booking.quote.advanceAmount)}</dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt>Balance after the trip</dt>
                        <dd>{money(booking.quote.balanceAmount)}</dd>
                      </div>
                    </dl>
                    {booking.quote.status === "sent" ? (
                      <label className="mt-3 flex items-start gap-2 text-sm font-medium">
                        <input
                          type="checkbox"
                          required
                          checked={false}
                          onChange={async (event) => {
                            if (!event.target.checked) return;
                            try {
                              await acceptSupabaseBookingQuote(booking);
                              setBookingError("");
                            } catch (caught) {
                              setBookingError(caught instanceof Error ? caught.message : "Could not accept this quote.");
                            }
                          }}
                          className="mt-0.5 h-4 w-4 shrink-0 accent-accent"
                        />
                        <span>I accept this quote</span>
                      </label>
                    ) : (
                      <p className="mt-3 text-xs font-semibold text-emerald-900">
                        Quote accepted. The advance payment panel is enabled below.
                      </p>
                    )}
                    {booking.quote.status === "sent" && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        Accept this quote to enable advance payment.
                      </p>
                    )}
                      </div>
                    </details>
                  </section>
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
                      Send {money(booking.quote?.advanceAmount ?? booking.advanceAmount ?? 0)} to the UPI ID below, then enter your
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
                  <p role="status" className="text-sm font-semibold text-amber-900">
                    Payment submitted, waiting for verification.
                  </p>
                )}
                {cancellation ? (
                  <p className="rounded-xl bg-muted p-3 text-sm">
                    Cancellation {cancellation.status} · {cancellation.daysBeforeTravel} days before
                    travel · Refund amount: {money(cancellation.refundAmount)}
                    {cancellation.reason ? ` · Reason: ${cancellation.reason}` : ""}
                  </p>
                ) : (booking.status as string) === "Cancelled" && (
                  <p className="rounded-xl bg-rose-50 p-3 text-sm font-medium text-rose-900">
                    Booking cancelled
                    {(booking as CustomerBookingRecord & { cancellationReason?: string }).cancellationReason
                      ? ` · Reason: ${(booking as CustomerBookingRecord & { cancellationReason?: string }).cancellationReason}`
                      : ""}
                  </p>
                )}
                {canRequestCancellation && (
                  <button
                    type="button"
                    onClick={() => {
                      setCancelingBookingId(booking.id);
                      setCancellationReason("");
                      setCancellationReasonError("");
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
                            className={`h-4 w-4 ${star <= saved.rating ? "text-accent" : "text-muted-foreground"}`}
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
                    className={`h-8 w-8 ${star <= form.rating ? "text-accent" : "text-muted-foreground"}`}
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
              <span className="mb-1.5 block text-sm font-semibold">
                Reason for cancellation <span className="text-destructive">*</span>
              </span>
              <textarea
                required
                minLength={10}
                value={cancellationReason}
                onChange={(event) => {
                  const next = event.target.value;
                  setCancellationReason(next);
                  if (next.trim().length >= 10) setCancellationReasonError("");
                }}
                placeholder="Please provide a reason (at least 10 characters)..."
                aria-describedby="cancellation-reason-hint"
                className="min-h-24 w-full rounded-xl border border-border bg-background p-3 text-sm"
              />
              <span id="cancellation-reason-hint" className="mt-1 block text-xs text-muted-foreground">
                Minimum 10 characters required ({cancellationReason.trim().length}/10)
              </span>
              {cancellationReasonError && (
                <p role="alert" className="mt-1 text-xs font-semibold text-destructive">
                  {cancellationReasonError}
                </p>
              )}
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
                disabled={cancellationReason.trim().length < 10 || !cancellationConfirmed}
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
