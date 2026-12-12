import { useEffect, useState, type FormEvent } from "react";
import { CalendarDays, Users } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { CustomerBookingDetails } from "@/lib/customer-bookings";
import { getDaysBeforeTravel } from "@/lib/booking-payments";

interface CustomerBookingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  destination: string;
  packageTitle: string;
  getTotalCost: (guests: number) => string;
  getPriceSplit: (guests: number) => {
    total: string;
    advance: string;
    balance: string;
    advancePercent: number;
  };
  cancellationPolicy: string;
  freeCancellationCutoffDays: number;
  settingsError?: string;
  initialDate: string;
  initialGuests: number;
  onConfirm: (details: CustomerBookingDetails) => void;
}

function todayAsDateInputValue() {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${today.getFullYear()}-${month}-${day}`;
}

export function CustomerBookingModal({
  open,
  onOpenChange,
  destination,
  packageTitle,
  getTotalCost,
  getPriceSplit,
  cancellationPolicy,
  freeCancellationCutoffDays,
  settingsError = "",
  initialDate,
  initialGuests,
  onConfirm,
}: CustomerBookingModalProps) {
  const [details, setDetails] = useState<CustomerBookingDetails>({
    name: "",
    email: "",
    phone: "",
    date: initialDate,
    guests: initialGuests,
    policyAcceptedAt: "",
  });
  const [error, setError] = useState("");
  const [policyAccepted, setPolicyAccepted] = useState(false);

  useEffect(() => {
    if (open) {
      setDetails({
        name: "",
        email: "",
        phone: "",
        date: initialDate,
        guests: initialGuests,
        policyAcceptedAt: "",
      });
      setError("");
      setPolicyAccepted(false);
    }
  }, [open, initialDate, initialGuests]);

  const update = <K extends keyof CustomerBookingDetails>(
    key: K,
    value: CustomerBookingDetails[K],
  ) => {
    setDetails((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (settingsError) {
      setError(settingsError);
      return;
    }
    const phoneDigits = details.phone.replace(/\D/g, "").length;
    if (!details.name.trim()) {
      setError("Enter your full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    if (phoneDigits < 7 || phoneDigits > 15) {
      setError("Enter a valid phone number with 7 to 15 digits.");
      return;
    }
    if (!details.date || details.date < todayAsDateInputValue()) {
      setError("Choose a travel date that is today or later.");
      return;
    }
    if (!Number.isInteger(details.guests) || details.guests < 1 || details.guests > 20) {
      setError("Choose between 1 and 20 guests.");
      return;
    }
    if (!policyAccepted) {
      setError("Accept the cancellation and refund policy to continue.");
      return;
    }

    setError("");
    try {
      onConfirm({
        ...details,
        name: details.name.trim(),
        email: details.email.trim(),
        policyAcceptedAt: new Date().toISOString(),
      });
      onOpenChange(false);
    } catch {
      setError("We couldn’t save your booking. Please try again.");
    }
  };

  const input =
    "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-hidden transition focus:border-accent";
  const split = getPriceSplit(details.guests);
  const daysBeforeTravel = details.date ? getDaysBeforeTravel(details.date) : null;
  const insideCutoff = daysBeforeTravel !== null && daysBeforeTravel <= freeCancellationCutoffDays;
  const freeCancellationDate = new Date(`${details.date}T00:00:00`);
  freeCancellationDate.setDate(freeCancellationDate.getDate() - freeCancellationCutoffDays - 1);
  const cancellationDeadline = freeCancellationDate.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl border-border bg-card p-6 sm:p-8">
        <DialogHeader>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">
            Customer details
          </p>
          <DialogTitle className="font-display text-2xl">Sign up or sign in to book</DialogTitle>
          <DialogDescription>
            Add your contact details to create a local customer profile or continue as a returning
            customer. Your details are saved in this browser.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-2xl bg-muted p-4 text-sm">
          <p className="font-semibold">{destination}</p>
          <p className="mt-1 text-muted-foreground">{packageTitle}</p>
          <dl className="mt-3 space-y-1.5 text-sm">
            <div className="flex justify-between gap-3">
              <dt>Total</dt>
              <dd className="font-semibold">{split.total || getTotalCost(details.guests)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>Advance ({split.advancePercent}%) due after we contact you</dt>
              <dd className="font-semibold text-accent">{split.advance}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>Balance due after the trip is completed</dt>
              <dd className="font-semibold">{split.balance}</dd>
            </div>
          </dl>
          <p className="mt-3 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
            We will contact you to confirm details. Your booking is confirmed only after the advance
            payment is verified.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Full name
            </span>
            <input
              className={input}
              autoComplete="name"
              required
              value={details.name}
              onChange={(event) => update("name", event.target.value)}
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Email
            </span>
            <input
              className={input}
              type="email"
              autoComplete="email"
              required
              value={details.email}
              onChange={(event) => update("email", event.target.value)}
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Phone number
            </span>
            <input
              className={input}
              type="tel"
              autoComplete="tel"
              required
              value={details.phone}
              onChange={(event) => update("phone", event.target.value)}
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <CalendarDays className="h-3.5 w-3.5" /> Travel date
              </span>
              <input
                className={input}
                type="date"
                min={todayAsDateInputValue()}
                required
                value={details.date}
                onChange={(event) => update("date", event.target.value)}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Users className="h-3.5 w-3.5" /> Number of guests
              </span>
              <input
                className={input}
                type="number"
                min={1}
                max={20}
                required
                value={details.guests}
                onChange={(event) => update("guests", Number(event.target.value))}
              />
            </label>
          </div>
          <div className="rounded-2xl border border-border p-4">
            <p className="text-sm font-semibold">
              {!details.date
                ? "Select a travel date to see cancellation terms."
                : insideCutoff
                  ? "Advance is non-refundable for this booking."
                  : `Free cancellation until ${cancellationDeadline}. After that the advance is non-refundable.`}
            </p>
            <details className="mt-2 text-sm text-muted-foreground">
              <summary className="cursor-pointer font-semibold text-foreground">
                Cancellation and refund policy
              </summary>
              <p className="mt-2 whitespace-pre-line leading-relaxed">{cancellationPolicy}</p>
            </details>
            <label className="mt-3 flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                required
                checked={policyAccepted}
                onChange={(event) => setPolicyAccepted(event.target.checked)}
                className="mt-1 h-4 w-4 shrink-0 accent-accent"
              />
              <span>
                {insideCutoff
                  ? "I understand the advance is non-refundable for this booking and accept the cancellation and refund policy."
                  : "I have read and accept the cancellation and refund policy."}
              </span>
            </label>
          </div>
          {error && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {error}
            </p>
          )}
          <button
            type="submit"
            className="w-full rounded-xl bg-accent px-5 py-3.5 text-sm font-semibold text-accent-foreground shadow-glow transition hover:scale-[1.01] active:scale-[0.99]"
          >
            Submit booking request
          </button>
          <p className="text-center text-xs text-muted-foreground">
            Sample booking only. No payment or real reservation is made.
          </p>
        </form>
      </DialogContent>
    </Dialog>
  );
}
