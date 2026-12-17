import { useEffect, useRef, useState, type FormEvent } from "react";
import { CalendarDays, CheckCircle2, Users } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { CustomerBookingDetails } from "@/lib/customer-bookings";
import { getDaysBeforeTravel } from "@/lib/booking-payments";
import { PhoneInput } from "@/components/PhoneInput";
import { TravelVibeField } from "@/components/TravelVibeField";
import { buildTravelVibeBio } from "@/lib/travel-vibe";
import { readStoredPhone, toE164, validatePhone } from "@/lib/phone";
import { otpProvider, type OtpSendResult } from "@/lib/otp";
import type { EstimatedBreakdown } from "@/lib/trip-estimate";
import { supabase } from "@/lib/supabase";
import { saveCustomerProfile, storedPhoneCountryCode } from "@/lib/customer-profile";
import {
  readRememberedCustomerDetails,
  saveRememberedCustomerDetails,
  type RememberedCustomerDetails,
} from "@/lib/remembered-customer";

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
  getPackageEstimate?: (guests: number) => EstimatedBreakdown;
  nights?: number;
  tripDays?: number;
  rooms?: number;
  stayName?: string;
  stayArea?: string;
  selectedNearbyNames?: string[];
  transportMode?: string;
  formatEstimateAmount?: (amountInr: number) => string;
  cancellationPolicy: string;
  freeCancellationCutoffDays: number;
  settingsError?: string;
  initialDate: string;
  initialGuests: number;
  onConfirm: (details: CustomerBookingDetails) => void | Promise<void>;
}

type BookingField = "name" | "email" | "password" | "phone" | "date" | "guests" | "policy";
type BookingFieldErrors = Partial<Record<BookingField, string>>;
const BOOKING_FIELD_LABELS: Record<BookingField, string> = {
  name: "Full Name",
  email: "Email",
  password: "Password",
  phone: "Phone Number",
  date: "Travel Date",
  guests: "Number of Guests",
  policy: "Cancellation Policy",
};

function todayAsDateInputValue() {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${today.getFullYear()}-${month}-${day}`;
}

/**
 * Travel vibe chosen here is shared with the home page, which reads it to build
 * the recommendation strip. Key and shape are kept in sync with HomePage.tsx.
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

export function CustomerBookingModal({
  open,
  onOpenChange,
  destination,
  packageTitle,
  getTotalCost,
  getPriceSplit,
  getPackageEstimate = () => ({
    travel: 0,
    stay: 0,
    meals: 0,
    sightseeing: 0,
    localTransport: 0,
    serviceCharge: 0,
    total: 0,
    rooms: 1,
    tripDays: 2,
    vehicles: 1,
    localVehicleDays: 0,
    costIndex: 1,
    mealSplit: { vegTravellers: 0, nonVegTravellers: 1 },
  }),
  nights = 2,
  tripDays = nights + 1,
  rooms = 1,
  stayName = "Stay",
  stayArea = "Area to be confirmed",
  selectedNearbyNames = [],
  transportMode = "train",
  formatEstimateAmount = (amountInr) => `₹${Math.round(amountInr).toLocaleString("en-IN")}`,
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
    phoneCountryCode: "IN",
    phoneVerified: false,
    phoneVerifiedAt: "",
    otpMode: "demo",
    date: initialDate,
    guests: initialGuests,
    policyAcceptedAt: "",
  });
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<BookingFieldErrors>({});
  const [validationSummary, setValidationSummary] = useState<string[]>([]);
  const [password, setPassword] = useState("");
  const [accountMode, setAccountMode] = useState<"create" | "signIn">("create");
  const [rememberedCustomer, setRememberedCustomer] = useState<RememberedCustomerDetails | null>(null);
  const [sessionEmail, setSessionEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [policyAccepted, setPolicyAccepted] = useState(false);
  const [vibeSelection, setVibeSelection] = useState<string[]>([]);
  const [vibeNote, setVibeNote] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpMessage, setOtpMessage] = useState("");
  const [otpDelivery, setOtpDelivery] = useState<Extract<OtpSendResult, { status: "sent" }> | null>(
    null,
  );
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [clock, setClock] = useState(Date.now());
  const otpRequestId = useRef(0);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const guestsRef = useRef<HTMLInputElement>(null);
  const policyRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    otpRequestId.current += 1;
    setDetails({
      name: "",
      email: "",
      phone: "",
      phoneCountryCode: "IN",
      phoneVerified: false,
      phoneVerifiedAt: "",
      otpMode: "demo",
      date: initialDate,
      guests: initialGuests,
      policyAcceptedAt: "",
    });
    setError("");
    setFieldErrors({});
    setValidationSummary([]);
    setPassword("");
    setAccountMode("create");
    setSessionEmail("");
    setRememberedCustomer(readRememberedCustomerDetails());
    setSubmitting(false);
    setPolicyAccepted(false);
    const storedVibe = readStoredTravelVibe();
    setVibeSelection(storedVibe?.vibes ?? []);
    setVibeNote(storedVibe?.note ?? "");
    setOtpSent(false);
    setOtpCode("");
    setOtpMessage("");
    setOtpDelivery(null);
    setOtpSending(false);
    setOtpVerifying(false);

    void (async () => {
      if (!supabase) return;
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      const email = user?.email?.trim();
      if (!active || !user || !email) return;

      const saved = readRememberedCustomerDetails();
      const sameCustomer = saved?.email.toLowerCase() === email.toLowerCase();
      const metadata = user.user_metadata as Record<string, unknown> | null;
      const nameFromSession =
        typeof metadata?.["full_name"] === "string"
          ? metadata["full_name"]
          : typeof metadata?.["name"] === "string"
            ? metadata["name"]
            : "";
      const phoneFromSession = typeof metadata?.["phone"] === "string" ? metadata["phone"] : "";
      const storedPhone = sameCustomer && saved?.phone
        ? readStoredPhone(saved.phone, saved.phoneCountryCode)
        : phoneFromSession
          ? readStoredPhone(phoneFromSession)
          : null;

      setSessionEmail(email);
      setDetails((current) => ({
        ...current,
        name: nameFromSession || (sameCustomer ? saved?.name : "") || "",
        email,
        ...(storedPhone
          ? { phone: storedPhone.nationalNumber, phoneCountryCode: storedPhone.countryCode }
          : {}),
        phoneVerified: false,
        phoneVerifiedAt: "",
      }));
    })().catch(() => {
      // Keep the booking form usable if restoring a saved auth session fails.
    });

    return () => { active = false; };
  }, [open, initialDate, initialGuests]);

  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // The picked vibe is written as soon as it is built, so the home page strip
  // is personalised even if the visitor closes the modal without booking.
  useEffect(() => {
    const bio = buildTravelVibeBio(vibeSelection, vibeNote).trim();
    if (!bio) return;
    writeStoredTravelVibe({ vibes: vibeSelection, note: vibeNote, bio });
  }, [vibeSelection, vibeNote]);

  const update = <K extends keyof CustomerBookingDetails>(
    key: K,
    value: CustomerBookingDetails[K],
  ) => {
    setDetails((current) => ({ ...current, [key]: value }));
    const field: BookingField | null =
      key === "name" || key === "email" || key === "date" || key === "guests" || key === "phone"
        ? (key as BookingField)
        : null;
    if (field) clearFieldError(field);
  };

  const clearFieldError = (field: BookingField) => {
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
    setValidationSummary((current) => current.filter((item) => item !== BOOKING_FIELD_LABELS[field]));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      const email = details.email.trim();
      const { data: sessionData, error: sessionError } = supabase
        ? await supabase.auth.getSession()
        : { data: { session: null }, error: null };
      if (sessionError) throw sessionError;
      const session = sessionData.session;
      const sessionEmail = session?.user.email?.toLowerCase() ?? "";
      const emailIsValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      const phoneValidation = validatePhone(details.phoneCountryCode, details.phone);
      const nextErrors: BookingFieldErrors = {};

      if (details.name.trim().length < 2) nextErrors.name = "Please enter your full name.";
      if (!emailIsValid) {
        nextErrors.email = "Please enter a valid email address.";
      } else if (sessionEmail && sessionEmail !== email.toLowerCase()) {
        nextErrors.email = "This browser is signed in with another email. Sign out or use that account's email.";
      }
      if (!sessionEmail || sessionEmail === email.toLowerCase()) {
        if (!session && password.length < 8) {
          nextErrors.password = "Please enter a password with at least 8 characters.";
        }
      }
      if (!details.phone.trim()) {
        nextErrors.phone = "Please enter your phone number to confirm booking.";
      } else if (!phoneValidation.valid) {
        nextErrors.phone = phoneValidation.message;
      } else if (!details.phoneVerified) {
        nextErrors.phone = "Please verify your phone number before confirming booking.";
      }
      if (!details.date || details.date < todayAsDateInputValue()) {
        nextErrors.date = "Please choose a travel date that is today or later.";
      }
      if (!Number.isInteger(details.guests) || details.guests < 1 || details.guests > 20) {
        nextErrors.guests = "Please choose between 1 and 20 guests.";
      }
      if (!policyAccepted) nextErrors.policy = "Please accept the cancellation and refund policy.";

      const fieldOrder: BookingField[] = ["name", "password", "email", "phone", "date", "guests", "policy"];
      const invalidFields = fieldOrder.filter((field) => nextErrors[field]);
      setFieldErrors(nextErrors);
      setValidationSummary(invalidFields.map((field) => BOOKING_FIELD_LABELS[field]));
      setError("");

      if (invalidFields.length > 0) {
        const firstInvalid = invalidFields[0];
        const focusTarget: Partial<Record<BookingField, () => HTMLElement | null>> = {
          name: () => nameRef.current,
          password: () => passwordRef.current,
          email: () => emailRef.current,
          phone: () => document.getElementById("booking-phone"),
          date: () => dateRef.current,
          guests: () => guestsRef.current,
          policy: () => policyRef.current,
        };
        window.setTimeout(() => {
          const element = firstInvalid ? focusTarget[firstInvalid]?.() : null;
          element?.scrollIntoView({ behavior: "smooth", block: "center" });
          element?.focus({ preventScroll: true });
        }, 0);
        return;
      }

      if (settingsError) {
        setError(settingsError);
        return;
      }

      if (!supabase) {
        setError("Customer accounts are not available right now. Please try again later.");
        return;
      }

      setSubmitting(true);
      let activeSession = session;

      if (!activeSession) {
        if (accountMode === "create") {
          const { data, error: signUpError } = await supabase.auth.signUp({
            email,
            password,
            options: {
              data: {
                full_name: details.name.trim(),
                phone: e164Phone,
                phone_country_code: storedPhoneCountryCode(details.phoneCountryCode, e164Phone),
                bio: "",
              },
              emailRedirectTo: `${window.location.origin}/plan?book=true`,
            },
          });
          if (signUpError) throw signUpError;
          activeSession = data.session;
          if (!activeSession) {
            throw new Error("Check your email to confirm your account, then return and sign in to submit this booking.");
          }
        } else {
          const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
          if (signInError) throw new Error("Sign in failed. Check your email and password, or create an account.");
          activeSession = data.session;
        }
      }

      if (!activeSession) throw new Error("Sign in to your customer account before booking.");

      const vibeBio = buildTravelVibeBio(vibeSelection, vibeNote).trim();

      await saveCustomerProfile(activeSession.user.id, {
        fullName: details.name,
        phone: e164Phone,
        phoneCountryCode: details.phoneCountryCode,
        ...(vibeBio ? { bio: vibeBio } : {}),
      });

      if (vibeBio) {
        // Kept in this browser for instant recommendations, and mirrored onto
        // the profile row so the home page matches on another device too.
        writeStoredTravelVibe({ vibes: vibeSelection, note: vibeNote, bio: vibeBio });
        const { error: bioError } = await supabase
          .from("profiles")
          .update({ bio: vibeBio })
          .eq("id", activeSession.user.id);
        if (bioError) {
          console.error("Could not save the travel vibe to the profile", bioError);
        }
      }

      const customerDetails = {
        name: details.name.trim(),
        email,
        phone: details.phone,
        phoneCountryCode: details.phoneCountryCode,
      };
      saveRememberedCustomerDetails(customerDetails);
      setRememberedCustomer(readRememberedCustomerDetails());
      setSessionEmail(activeSession.user.email ?? email);
      setPassword("");

      await onConfirm({
        ...details,
        name: details.name.trim(),
        email,
        phone: e164Phone,
        policyAcceptedAt: new Date().toISOString(),
      });
      onOpenChange(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "We couldn’t save your booking. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const updatePhone = (next: { countryCode: string; nationalNumber: string }) => {
    otpRequestId.current += 1;
    setDetails((current) => ({
      ...current,
      phone: next.nationalNumber,
      phoneCountryCode: next.countryCode,
      phoneVerified: false,
      phoneVerifiedAt: "",
    }));
    setOtpSent(false);
    setOtpCode("");
    setOtpDelivery(null);
    setOtpSending(false);
    setOtpVerifying(false);
    setOtpMessage("");
    setError("");
    clearFieldError("phone");
  };

  const useRememberedCustomer = () => {
    if (!rememberedCustomer) return;
    const phone = rememberedCustomer.phone
      ? readStoredPhone(rememberedCustomer.phone, rememberedCustomer.phoneCountryCode)
      : null;
    setDetails((current) => ({
      ...current,
      name: rememberedCustomer.name,
      email: rememberedCustomer.email,
      phone: phone?.nationalNumber ?? rememberedCustomer.phone,
      phoneCountryCode: phone?.countryCode ?? rememberedCustomer.phoneCountryCode,
      phoneVerified: false,
      phoneVerifiedAt: "",
    }));
    setOtpSent(false);
    setOtpCode("");
    setOtpMessage("");
    setFieldErrors((current) => {
      const next = { ...current };
      delete next.name;
      delete next.email;
      delete next.phone;
      return next;
    });
    setValidationSummary((current) => current.filter((item) => !["Full Name", "Email", "Phone Number"].includes(item)));
  };

  const switchBookingAccount = async () => {
    await supabase?.auth.signOut();
    setSessionEmail("");
    setDetails((current) => ({
      ...current,
      name: "",
      email: "",
      phone: "",
      phoneCountryCode: "IN",
      phoneVerified: false,
      phoneVerifiedAt: "",
    }));
    setPassword("");
    setAccountMode("signIn");
  };

  const phoneValidation = validatePhone(details.phoneCountryCode, details.phone);
  const e164Phone = phoneValidation.valid ? toE164(details.phoneCountryCode, details.phone) : "";

  const sendOtp = async () => {
    const requestId = otpRequestId.current;
    setOtpSending(true);
    try {
      const result = await otpProvider.sendOtp(e164Phone);
      if (requestId !== otpRequestId.current) return;
      if (result.status === "resend-wait") {
        setOtpMessage(
          `You can resend the code in ${Math.ceil((result.resendAt - Date.now()) / 1000)} seconds.`,
        );
        return;
      }
      setOtpSent(true);
      setOtpDelivery(result);
      setDetails((current) => ({ ...current, otpMode: result.mode }));
      setOtpMessage("");
      setOtpCode("");
    } catch (caught) {
      if (requestId === otpRequestId.current) {
        setOtpMessage(
          caught instanceof Error ? caught.message : "Could not send an OTP. Try again.",
        );
      }
    } finally {
      if (requestId === otpRequestId.current) setOtpSending(false);
    }
  };

  const verifyOtp = async () => {
    if (otpCode.length !== 6) {
      setOtpMessage("Enter the 6-digit code.");
      return;
    }
    const requestId = otpRequestId.current;
    setOtpVerifying(true);
    try {
      const result = await otpProvider.verifyOtp(e164Phone, otpCode);
      if (requestId !== otpRequestId.current) return;
      if (result.status === "verified") {
        setDetails((current) => ({
          ...current,
          phoneVerified: true,
          phoneVerifiedAt: new Date().toISOString(),
        }));
        setOtpMessage("");
      } else if (result.status === "wrong") {
        setOtpMessage("That code is incorrect. Try again.");
      } else if (result.status === "expired") {
        setOtpMessage("This code has expired. Send a new OTP.");
      } else {
        setOtpMessage("Verification is locked for 5 minutes after 5 incorrect attempts.");
      }
    } catch (caught) {
      if (requestId === otpRequestId.current) {
        setOtpMessage(
          caught instanceof Error ? caught.message : "Could not verify the OTP. Try again.",
        );
      }
    } finally {
      if (requestId === otpRequestId.current) setOtpVerifying(false);
    }
  };

  const input =
    "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-hidden transition focus:border-accent";
  const inputFor = (field: BookingField) =>
    `${input} ${fieldErrors[field] ? "border-red-600 ring-2 ring-red-600/15 focus:border-red-600" : ""}`;
  const fieldMessage = (field: BookingField) =>
    fieldErrors[field] ? (
      <p id={`booking-${field}-error`} role="alert" className="mt-1.5 text-sm font-semibold text-red-700">
        {fieldErrors[field]}
      </p>
    ) : null;
  const split = getPriceSplit(details.guests);
  const packageEstimate = getPackageEstimate(details.guests);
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
          <div className="mt-3 border-t border-border pt-3 text-xs text-muted-foreground">
            <p>{nights} nights / {tripDays} days · {rooms} room(s) · {stayName}, {stayArea}</p>
            <p className="mt-1">Transport: {transportMode}</p>
            {selectedNearbyNames.length > 0 && (
              <p className="mt-1">Nearby places: {selectedNearbyNames.join(", ")}</p>
            )}
          </div>
          <dl className="mt-3 space-y-1.5 border-t border-border pt-3 text-xs">
            {(
              [
                ["Travel", packageEstimate.travel],
                ["Stay", packageEstimate.stay],
                ["Meals", packageEstimate.meals],
                ["Sightseeing", packageEstimate.sightseeing],
                ["Local transport", packageEstimate.localTransport],
                ...(packageEstimate.serviceCharge > 0
                  ? [["Service charge", packageEstimate.serviceCharge] as [string, number]]
                  : []),
              ] as [string, number][]
            ).map(([label, amount]) => (
              <div key={label} className="flex justify-between gap-3">
                <dt>{label}</dt>
                <dd>{formatEstimateAmount(amount)}</dd>
              </div>
            ))}
          </dl>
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
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            Estimated, not a live rate. Final prices are confirmed when we contact you.
          </p>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            Package includes travel, stay, meals, sightseeing and local transport. Personal shopping
            and personal expenses are not included.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Full name
            </span>
            <input
              ref={nameRef}
              id="booking-name"
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? "booking-name-error" : undefined}
              className={inputFor("name")}
              autoComplete="name"
              required
              minLength={2}
              value={details.name}
              onChange={(event) => update("name", event.target.value)}
            />
            {fieldMessage("name")}
          </label>
          {sessionEmail ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-emerald-950">
              <div>
                <p className="text-sm font-semibold">Signed in as {sessionEmail}</p>
                <p className="mt-1 text-xs">Your saved account details are ready to use. You can edit them below.</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const saved = readRememberedCustomerDetails();
                  if (saved?.email.toLowerCase() === sessionEmail.toLowerCase()) useRememberedCustomer();
                  setDetails((current) => ({ ...current, email: sessionEmail }));
                }}
                className="rounded-lg border border-emerald-800 px-3 py-2 text-xs font-semibold text-emerald-950 hover:bg-emerald-100"
              >Use these details</button>
              <button
                type="button"
                onClick={() => void switchBookingAccount()}
                className="rounded-lg px-3 py-2 text-xs font-semibold text-emerald-950 underline underline-offset-2"
              >Switch account</button>
            </div>
          ) : (
          <div className="rounded-2xl border border-border bg-muted/40 p-4">
            <p className="text-sm font-semibold text-foreground">Your WanderWorld account</p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Sign in or create an account so only you can access this booking in My Trips.
            </p>
            <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Account action">
              <button
                type="button"
                aria-pressed={accountMode === "create"}
                onClick={() => setAccountMode("create")}
                className={`rounded-lg px-3 py-2 text-xs font-semibold ${accountMode === "create" ? "bg-primary text-primary-foreground" : "border border-border bg-white text-foreground"}`}
              >Create account</button>
              <button
                type="button"
                aria-pressed={accountMode === "signIn"}
                onClick={() => setAccountMode("signIn")}
                className={`rounded-lg px-3 py-2 text-xs font-semibold ${accountMode === "signIn" ? "bg-primary text-primary-foreground" : "border border-border bg-white text-foreground"}`}
              >I have an account</button>
            </div>
            <label className="mt-3 block text-xs font-semibold text-foreground" htmlFor="booking-password">
              Password
              <input
                id="booking-password"
                ref={passwordRef}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? "booking-password-error" : undefined}
                type="password"
                autoComplete={accountMode === "create" ? "new-password" : "current-password"}
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className={`${inputFor("password")} mt-1.5`}
                placeholder="At least 8 characters"
              />
              {fieldMessage("password")}
            </label>
          </div>
          )}
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Email
            </span>
            <input
              ref={emailRef}
              id="booking-email"
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "booking-email-error" : undefined}
              className={inputFor("email")}
              type="email"
              autoComplete="email"
              required
              value={details.email}
              onChange={(event) => update("email", event.target.value)}
            />
            {fieldMessage("email")}
            {!sessionEmail && rememberedCustomer && !details.email && (
              <button
                type="button"
                onClick={useRememberedCustomer}
                className="mt-2 inline-flex max-w-full items-center rounded-full border border-primary/40 bg-primary/5 px-3 py-2 text-left text-xs font-semibold text-primary hover:bg-primary/10"
              >
                Use previously entered email: <span className="ml-1 break-all">{rememberedCustomer.email}</span>
              </button>
            )}
          </label>
          <div className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Phone number
            </span>
            <PhoneInput
              id="booking-phone"
              value={details.phone}
              countryCode={details.phoneCountryCode}
              onChange={updatePhone}
              hasError={Boolean(fieldErrors.phone)}
              showValidationMessage={false}
            />
            {fieldMessage("phone")}
            {!details.phoneVerified && phoneValidation.valid && (
              <button
                type="button"
                onClick={sendOtp}
                disabled={
                  otpSending || !e164Phone || (otpDelivery !== null && clock < otpDelivery.resendAt)
                }
                className="mt-3 rounded-xl border border-accent px-4 py-2 text-sm font-semibold text-accent disabled:cursor-not-allowed disabled:opacity-50"
              >
                {otpSending ? "Sending..." : otpSent ? "Resend OTP" : "Send OTP"}
              </button>
            )}
            {details.phoneVerified ? (
              <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-900">
                <CheckCircle2 className="h-4 w-4" /> Verified
              </span>
            ) : otpSent ? (
              <div className="mt-3 space-y-3">
                {otpDelivery?.mode === "demo" && otpDelivery.demoCode ? (
                  <p className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm font-semibold text-amber-900">
                    Demo mode: no SMS is sent. Your OTP is {otpDelivery.demoCode}
                  </p>
                ) : (
                  <p className="rounded-xl border border-border bg-muted p-3 text-sm">
                    OTP sent. Enter the code you received.
                  </p>
                )}
                <div className="flex min-w-0 flex-col gap-2 sm:flex-row">
                  <input
                    aria-label="6-digit OTP"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={otpCode}
                    onChange={(event) =>
                      setOtpCode(event.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    className={`${input} min-w-0 sm:flex-1`}
                    placeholder="6-digit code"
                  />
                  <button
                    type="button"
                    onClick={verifyOtp}
                    disabled={otpVerifying}
                    className="shrink-0 rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-accent-foreground"
                  >
                    {otpVerifying ? "Verifying..." : "Verify"}
                  </button>
                </div>
                {otpDelivery && clock < otpDelivery.resendAt && (
                  <p className="text-xs text-muted-foreground">
                    Resend available in {Math.ceil((otpDelivery.resendAt - clock) / 1000)} seconds.
                  </p>
                )}
              </div>
            ) : null}
            {otpMessage && (
              <p role="alert" className="mt-2 text-sm font-medium text-destructive">
                {otpMessage}
              </p>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <CalendarDays className="h-3.5 w-3.5" /> Travel date
              </span>
              <input
                ref={dateRef}
                id="booking-date"
                aria-invalid={Boolean(fieldErrors.date)}
                aria-describedby={fieldErrors.date ? "booking-date-error" : undefined}
                className={inputFor("date")}
                type="date"
                min={todayAsDateInputValue()}
                required
                value={details.date}
                onChange={(event) => update("date", event.target.value)}
              />
              {fieldMessage("date")}
            </label>
            <label className="block">
              <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Users className="h-3.5 w-3.5" /> Number of guests
              </span>
              <input
                ref={guestsRef}
                id="booking-guests"
                aria-invalid={Boolean(fieldErrors.guests)}
                aria-describedby={fieldErrors.guests ? "booking-guests-error" : undefined}
                className={inputFor("guests")}
                type="number"
                min={1}
                max={20}
                required
                value={details.guests}
                onChange={(event) => update("guests", Number(event.target.value))}
              />
              {fieldMessage("guests")}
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
                ref={policyRef}
                id="booking-policy"
                type="checkbox"
                required
                checked={policyAccepted}
                aria-invalid={Boolean(fieldErrors.policy)}
                aria-describedby={fieldErrors.policy ? "booking-policy-error" : undefined}
                onChange={(event) => {
                  setPolicyAccepted(event.target.checked);
                  if (event.target.checked) clearFieldError("policy");
                }}
                className={`mt-1 h-4 w-4 shrink-0 accent-accent ${fieldErrors.policy ? "outline outline-2 outline-offset-2 outline-red-600" : ""}`}
              />
              <span>
                {insideCutoff
                  ? "I understand the advance is non-refundable for this booking and accept the cancellation and refund policy."
                  : "I have read and accept the cancellation and refund policy."}
              </span>
            </label>
            {fieldMessage("policy")}
          </div>
          {error && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {error}
            </p>
          )}
          {validationSummary.length > 0 && (
            <p
              id="booking-validation-summary"
              role="alert"
              aria-live="assertive"
              className="rounded-xl border border-red-600 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800"
            >
              Please fix the highlighted fields before confirming: {validationSummary.join(", ")}.
            </p>
          )}
          {/* Enter in the travel-note input must not submit the booking form. */}
          <div
            onKeyDown={(event) => {
              if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
                event.preventDefault();
              }
            }}
          >
            <TravelVibeField
              idPrefix="booking-travel-vibe"
              selectedVibes={vibeSelection}
              onToggleVibe={(vibe) =>
                setVibeSelection((current) =>
                  current.includes(vibe)
                    ? current.filter((item) => item !== vibe)
                    : [...current, vibe],
                )
              }
              note={vibeNote}
              onNoteChange={setVibeNote}
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-accent px-5 py-3.5 text-sm font-semibold text-accent-foreground shadow-glow transition hover:scale-[1.01] active:scale-[0.99]"
          >
            {submitting
              ? "Saving your booking…"
              : sessionEmail
                ? "Confirm booking"
                : accountMode === "create"
                ? "Create account and book"
                : "Sign in and book"}
          </button>
          <p className="text-center text-xs text-muted-foreground">
            Your request is saved to your private WanderWorld account. No payment is taken now.
          </p>
        </form>
      </DialogContent>
    </Dialog>
  );
}
