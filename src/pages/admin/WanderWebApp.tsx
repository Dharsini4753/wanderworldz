import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  CalendarClock,
  CalendarDays,
  CheckCircle,
  CircleAlert,
  Compass,
  FolderCheck,
  Heart,
  LoaderCircle,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { useWander } from "../../context/WanderContext";
import { AdminLayout } from "../../components/AdminLayout";
import { AdminCustomerFeedback } from "../../components/AdminCustomerFeedback";
import { AdminStaysEditor } from "../../components/AdminStaysEditor";
import { DestinationPhoto } from "../../components/DestinationPhoto";
import { categories, destinations } from "../../data/travel";
import type { AdminTab } from "../../lib/admin-tabs";
import { handleDestinationImageError } from "../../lib/destination-image";
import {
  getTopWishlistDestinations,
  WISHLIST_RANKING_EVENT,
  WISHLIST_RANKING_STORAGE_KEY,
  type WishlistRankingEntry,
} from "../../lib/wishlist-ranking";
import {
  ADMIN_BOOKINGS_CHANGED_EVENT,
  ADMIN_FOLLOW_UPS_CHANGED_EVENT,
  ADMIN_FOLLOW_UP_STORAGE_KEY,
  BOOKINGS_CHANGED_EVENT,
  canSetConfirmed,
  formatUpcomingCardBadge,
  formatUpcomingStartLabel,
  getBookingPaidAmount,
  getPaymentStatus,
  getDaysBeforeTravel,
  getTripEndDate,
  getUpcomingDaysRemaining,
  isBookingFullyPaid,
  shouldAutoCompleteBooking,
  transitionPaymentStatus,
  type PaymentStatus,
} from "../../lib/booking-payments";
import {
  createAdminNotification,
  processTripReminderNotifications,
} from "../../lib/admin-notifications";
import {
  updateCustomerBooking,
  type CancellationRequest,
  type CustomerBookingRecord,
} from "../../lib/customer-bookings";
import { cleanBookingArray, isBookingDeleted, readDeletedBookingIds } from "../../lib/deleted-bookings";
import { buildWhatsAppLink } from "../../lib/booking-payments";
import {
  useAdminSettings,
  DEFAULT_CANCELLATION_POLICY,
  type CustomDestinationSetting,
} from "../../lib/use-admin-settings";
import { useCurrency } from "../../lib/currency";
import { PhoneInput } from "../../components/PhoneInput";
import { formatForDisplay, readStoredPhone, toE164, validatePhone } from "../../lib/phone";
import type {
  BookingQuote,
  MealPreference,
} from "../../lib/customer-bookings";
import type { EstimatedBreakdown, EstimateTransport } from "../../lib/trip-estimate";
import type { PackageRates } from "../../data/package-rates";
import type { StayTier } from "../../data/stays";
import {
  buildWhatsAppQuoteMessage,
  createBookingQuote,
  getMealPreferenceEstimate,
  validateMealPreference,
} from "../../lib/quotes";
import { CURRENCIES } from "../../lib/currency";
import { canPayAdvance } from "../../lib/quotes";
import { getNearbyPlaces } from "../../data/nearby";
import {
  loadBookingsForAdmin,
  persistAdminBookingChanges,
} from "../../lib/supabase-bookings";
import { supabase } from "../../lib/supabase";

type AdminFollowUpStatus =
  | "Pending Follow-up"
  | "Contacted"
  | "Confirmed"
  | "Completed"
  | "Cancelled";
type BookingFollowUp = { status: AdminFollowUpStatus; note: string };
type AdminBooking = {
  id: string;
  databaseId?: string;
  userId?: string;
  fullName?: string;
  destination: string;
  packageTitle: string;
  date: string;
  guests: number;
  price: string;
  totalCost?: string;
  status?: string;
  customerName?: string;
  email?: string;
  phone?: string;
  phoneCountryCode?: string;
  phoneVerified?: boolean;
  phoneVerifiedAt?: string;
  otpMode?: "demo" | "sms";
  bookedAt?: string;
  totalAmount?: number;
  advanceAmount?: number;
  balanceAmount?: number;
  advancePercent?: number;
  paymentStatus?: PaymentStatus;
  advanceReference?: string;
  advanceSubmittedAt?: string;
  advanceReceivedAt?: string;
  balanceReceivedAt?: string;
  policyAcceptedAt?: string;
  refundCutoffDays?: number;
  refundPercent?: number;
  statusHistory?: Array<{ status: string; at: string }>;
  cancellationReason?: string;
  cancellationRequest?: CancellationRequest;
  nights?: number;
  tripDays?: number;
  rooms?: number;
  selectedNearby?: string[];
  stayOptionId?: string;
  stayName?: string;
  stayArea?: string;
  stayTier?: StayTier;
  pricePerNightAtBooking?: number;
  priceSource?: "estimate";
  transportMode?: string;
  estimatedBreakdown?: EstimatedBreakdown;
  ratesSnapshot?: PackageRates;
  mealPreference?: MealPreference;
  quote?: BookingQuote;
  quoteHistory?: BookingQuote[];
  estimateInput?: {
    destinationId: string;
    distanceKm: number;
    transport: string;
    nights: number;
    rooms?: number;
    stay: { tier: StayTier; estimatedPricePerRoomPerNight: number };
    comfortStayPrice?: number;
    selectedNearby?: string[];
  };
};
type CustomerDirectoryEntry = {
  name: string;
  email: string;
  phone: string;
  phoneCountryCode?: string;
  phoneVerified?: boolean;
  otpMode?: "demo" | "sms";
  signedUpAt: string;
  bookingCount: number;
};
type SavedBookingShape = {
  id?: unknown;
  customer?: unknown;
  destination?: unknown;
  destinationName?: unknown;
  place?: unknown;
  packageTitle?: unknown;
  packageName?: unknown;
  package?: unknown;
  totalCost?: unknown;
  price?: unknown;
  amount?: unknown;
  guests?: unknown;
  travelers?: unknown;
  date?: unknown;
  travelDate?: unknown;
  status?: unknown;
  customerName?: unknown;
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  phoneCountryCode?: unknown;
  phoneVerified?: unknown;
  phoneVerifiedAt?: unknown;
  otpMode?: unknown;
  bookedAt?: unknown;
  createdAt?: unknown;
  timestamp?: unknown;
  totalAmount?: unknown;
  advanceAmount?: unknown;
  balanceAmount?: unknown;
  advancePercent?: unknown;
  paymentStatus?: unknown;
  advanceReference?: unknown;
  advanceSubmittedAt?: unknown;
  advanceReceivedAt?: unknown;
  balanceReceivedAt?: unknown;
  policyAcceptedAt?: unknown;
  refundCutoffDays?: unknown;
  refundPercent?: unknown;
  statusHistory?: unknown;
  cancellationReason?: unknown;
  cancellationRequest?: unknown;
  nights?: unknown;
  tripDays?: unknown;
  rooms?: unknown;
  selectedNearby?: unknown;
  stayOptionId?: unknown;
  stayName?: unknown;
  stayArea?: unknown;
  stayTier?: unknown;
  pricePerNightAtBooking?: unknown;
  priceSource?: unknown;
  transportMode?: unknown;
  estimatedBreakdown?: unknown;
  ratesSnapshot?: unknown;
  mealPreference?: unknown;
  quote?: unknown;
  quoteHistory?: unknown;
  estimateInput?: unknown;
};
type SavedCustomerShape = {
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  phoneCountryCode?: unknown;
  phoneVerified?: unknown;
  phoneVerifiedAt?: unknown;
  otpMode?: unknown;
  signedUpAt?: unknown;
  createdAt?: unknown;
};

type LuxuryDestination = {
  id: string;
  name: string;
  country: string;
  category: string;
  price: string;
  image: string;
  desc: string;
  rating: number;
  days: number;
  region?: string;
  blurb?: string;
};

type ProfileErrors = {
  name?: string | undefined;
  email?: string | undefined;
  phone?: string | undefined;
  bio?: string | undefined;
};

type AdminTheme = "light" | "dark";

const ADMIN_THEME_STORAGE_KEY = "wwz_admin_theme";
const ADMIN_PROFILE_STORAGE_KEY = "wwz_admin_profile";
const CUSTOM_DESTINATIONS_STORAGE_KEY = "wwz_custom_destinations";
/** Shown in place of an administrator phone number until one is entered. */
const ADMIN_FALLBACK_PHONE = "+919842173650";

function readStoredCustomDestinations(): CustomDestinationSetting[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_DESTINATIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CustomDestinationSetting[]) : [];
  } catch {
    return [];
  }
}

function readStoredAdminProfile(): {
  name?: string;
  email?: string;
  phone?: string;
  phoneCountryCode?: string;
  bio?: string;
} | null {
  if (typeof window === "undefined") return null;
  try {
    const raw =
      window.localStorage.getItem(ADMIN_PROFILE_STORAGE_KEY) ??
      window.localStorage.getItem("wwz_profile");
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as {
          name?: string;
          email?: string;
          phone?: string;
          phoneCountryCode?: string;
          bio?: string;
        })
      : null;
  } catch {
    return null;
  }
}
const ADMIN_FOLLOW_UP_STATUSES: AdminFollowUpStatus[] = [
  "Pending Follow-up",
  "Contacted",
  "Confirmed",
  "Completed",
  "Cancelled",
];

function readBookingRecords(key: string): AdminBooking[] {
  const saved = window.localStorage.getItem(key);
  if (!saved) return [];
  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed)) {
    throw new Error(`Saved ${key} data must be an array.`);
  }

  const clean = cleanBookingArray(parsed as SavedBookingShape[]);
  if (clean.length !== parsed.length) window.localStorage.setItem(key, JSON.stringify(clean));
  return clean.map((item, index) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new Error(`Saved ${key} booking at index ${index} is invalid.`);
    }
    const record = item as SavedBookingShape;
    const customer =
      record.customer && typeof record.customer === "object" && !Array.isArray(record.customer)
        ? (record.customer as SavedCustomerShape)
        : {};
    const destination =
      record.destination ?? record.destinationName ?? record.place ?? "Destination not provided";
    const packageTitle = record.packageTitle ?? record.packageName ?? record.package ?? destination;
    const price = record.totalCost ?? record.price ?? record.amount ?? "Not provided";
    const guests = Number(record.guests ?? record.travelers ?? 1);
    const storedPhone = readStoredPhone(
      String(record.phone ?? customer.phone ?? ""),
      typeof record.phoneCountryCode === "string" ? record.phoneCountryCode : undefined,
    );
    return {
      id: typeof record.id === "string" ? record.id : `${key}-${index}`,
      destination: String(destination),
      packageTitle: String(packageTitle),
      date: String(record.date ?? record.travelDate ?? ""),
      guests: Number.isFinite(guests) ? guests : 1,
      price: String(price),
      ...(record.totalCost === undefined ? {} : { totalCost: String(record.totalCost) }),
      ...(typeof record.status === "string" ? { status: record.status } : {}),
      customerName: String(record.customerName ?? customer.name ?? record.name ?? ""),
      email: String(record.email ?? customer.email ?? ""),
      phone: storedPhone.e164,
      phoneCountryCode: storedPhone.countryCode,
      ...(typeof record.phoneVerified === "boolean" ? { phoneVerified: record.phoneVerified } : {}),
      ...(typeof record.phoneVerifiedAt === "string"
        ? { phoneVerifiedAt: record.phoneVerifiedAt }
        : {}),
      ...(record.otpMode === "demo" || record.otpMode === "sms" ? { otpMode: record.otpMode } : {}),
      bookedAt: String(record.bookedAt ?? record.createdAt ?? record.timestamp ?? ""),
      ...(typeof record.totalAmount === "number" && Number.isFinite(record.totalAmount)
        ? { totalAmount: record.totalAmount }
        : {}),
      ...(typeof record.advanceAmount === "number" && Number.isFinite(record.advanceAmount)
        ? { advanceAmount: record.advanceAmount }
        : {}),
      ...(typeof record.balanceAmount === "number" && Number.isFinite(record.balanceAmount)
        ? { balanceAmount: record.balanceAmount }
        : {}),
      ...(typeof record.advancePercent === "number"
        ? { advancePercent: record.advancePercent }
        : {}),
      ...(typeof record.paymentStatus === "string" &&
      ["advance_pending", "advance_submitted", "advance_received", "fully_paid"].includes(
        record.paymentStatus,
      )
        ? { paymentStatus: record.paymentStatus as PaymentStatus }
        : {}),
      ...(typeof record.advanceReference === "string"
        ? { advanceReference: record.advanceReference }
        : {}),
      ...(typeof record.advanceSubmittedAt === "string"
        ? { advanceSubmittedAt: record.advanceSubmittedAt }
        : {}),
      ...(typeof record.advanceReceivedAt === "string"
        ? { advanceReceivedAt: record.advanceReceivedAt }
        : {}),
      ...(typeof record.balanceReceivedAt === "string"
        ? { balanceReceivedAt: record.balanceReceivedAt }
        : {}),
      ...(typeof record.policyAcceptedAt === "string"
        ? { policyAcceptedAt: record.policyAcceptedAt }
        : {}),
      ...(typeof record.refundCutoffDays === "number"
        ? { refundCutoffDays: record.refundCutoffDays }
        : {}),
      ...(typeof record.refundPercent === "number" ? { refundPercent: record.refundPercent } : {}),
      ...(Array.isArray(record.statusHistory)
        ? { statusHistory: record.statusHistory as Array<{ status: string; at: string }> }
        : {}),
      ...(typeof record.cancellationReason === "string"
        ? { cancellationReason: record.cancellationReason }
        : {}),
      ...(record.cancellationRequest &&
      typeof record.cancellationRequest === "object" &&
      !Array.isArray(record.cancellationRequest)
        ? { cancellationRequest: record.cancellationRequest as CancellationRequest }
        : {}),
      ...(typeof record.nights === "number" ? { nights: record.nights } : {}),
      ...(typeof record.tripDays === "number" ? { tripDays: record.tripDays } : {}),
      ...(typeof record.rooms === "number" ? { rooms: record.rooms } : {}),
      ...(Array.isArray(record.selectedNearby)
        ? { selectedNearby: record.selectedNearby.filter((value): value is string => typeof value === "string") }
        : {}),
      ...(typeof record.stayOptionId === "string" ? { stayOptionId: record.stayOptionId } : {}),
      ...(typeof record.stayName === "string" ? { stayName: record.stayName } : {}),
      ...(typeof record.stayArea === "string" ? { stayArea: record.stayArea } : {}),
      ...(record.stayTier === "Budget" || record.stayTier === "Comfort" || record.stayTier === "Premium"
        ? { stayTier: record.stayTier }
        : {}),
      ...(typeof record.pricePerNightAtBooking === "number"
        ? { pricePerNightAtBooking: record.pricePerNightAtBooking }
        : {}),
      ...(record.priceSource === "estimate" ? { priceSource: "estimate" as const } : {}),
      ...(typeof record.transportMode === "string"
        ? { transportMode: record.transportMode }
        : {}),
      ...(record.estimatedBreakdown &&
      typeof record.estimatedBreakdown === "object" &&
      !Array.isArray(record.estimatedBreakdown)
        ? { estimatedBreakdown: record.estimatedBreakdown as EstimatedBreakdown }
        : {}),
      ...(record.ratesSnapshot &&
      typeof record.ratesSnapshot === "object" &&
      !Array.isArray(record.ratesSnapshot)
        ? { ratesSnapshot: record.ratesSnapshot as PackageRates }
        : {}),
      ...(record.mealPreference &&
      typeof record.mealPreference === "object" &&
      !Array.isArray(record.mealPreference)
        ? { mealPreference: record.mealPreference as MealPreference }
        : {}),
      ...(record.quote && typeof record.quote === "object" && !Array.isArray(record.quote)
        ? { quote: record.quote as BookingQuote }
        : {}),
      ...(Array.isArray(record.quoteHistory)
        ? { quoteHistory: record.quoteHistory as BookingQuote[] }
        : {}),
      ...(record.estimateInput &&
      typeof record.estimateInput === "object" &&
      !Array.isArray(record.estimateInput)
        ? {
            estimateInput: record.estimateInput as NonNullable<AdminBooking["estimateInput"]>,
          }
        : {}),
    };
  });
}

function readCustomerRecords(): CustomerDirectoryEntry[] {
  const saved = window.localStorage.getItem("wwz_customers");
  if (!saved) return [];
  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed)) {
    throw new Error("Saved wwz_customers data must be an array.");
  }
  return parsed.map((item, index) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new Error(`Saved customer record at index ${index} is invalid.`);
    }
    const record = item as SavedCustomerShape;
    const storedPhone = readStoredPhone(
      String(record.phone ?? ""),
      typeof record.phoneCountryCode === "string" ? record.phoneCountryCode : undefined,
    );
    return {
      name: String(record.name ?? ""),
      email: String(record.email ?? ""),
      phone: storedPhone.e164,
      phoneCountryCode: storedPhone.countryCode,
      ...(typeof record.phoneVerified === "boolean" ? { phoneVerified: record.phoneVerified } : {}),
      ...(record.otpMode === "demo" || record.otpMode === "sms" ? { otpMode: record.otpMode } : {}),
      signedUpAt: String(record.signedUpAt ?? record.createdAt ?? ""),
      bookingCount: 0,
    };
  });
}

function readBookingFollowUps(): Record<string, BookingFollowUp> {
  const saved = window.localStorage.getItem(ADMIN_FOLLOW_UP_STORAGE_KEY);
  if (!saved) return {};
  const parsed: unknown = JSON.parse(saved);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Saved admin booking follow-ups must be an object.");
  }
  for (const [id, value] of Object.entries(parsed)) {
    if (
      !value ||
      typeof value !== "object" ||
      !("status" in value) ||
      !ADMIN_FOLLOW_UP_STATUSES.includes(value.status as AdminFollowUpStatus) ||
      !("note" in value) ||
      typeof value.note !== "string"
    ) {
      throw new Error(`Saved admin booking follow-up "${id}" is invalid.`);
    }
  }
  return parsed as Record<string, BookingFollowUp>;
}

const LUXURY_DESTINATIONS: LuxuryDestination[] = destinations.map((destination) => ({
  id: destination.id,
  name: destination.name,
  country: destination.country,
  category: destination.category,
  price: "₹65,000",
  image: destination.image,
  ...(destination.region ? { region: destination.region } : {}),
  blurb: destination.blurb,
  desc: destination.blurb,
  rating: destination.rating,
  days: destination.days,
}));

const CATEGORY_FILTERS = ["All", ...categories.filter((category) => category !== "All")];

function formatBookingDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

function formatDdMmYyyy(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (match) return `${match[3]}/${match[2]}/${match[1]}`;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${date.getFullYear()}`;
}

function formatBookedAt(value?: string) {
  if (!value) return "Not recorded";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Not recorded" : date.toLocaleString();
}

function getSafeDaysToGo(travelDate: string): number | null {
  const trimmed = travelDate.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
  try {
    return getDaysBeforeTravel(trimmed);
  } catch {
    return null;
  }
}

type DestinationCardProps = {
  destination: LuxuryDestination;
  saved: boolean;
  onToggleWishlist: () => void;
  onBook: () => void;
};

function DestinationCard({ destination, saved, onToggleWishlist, onBook }: DestinationCardProps) {
  return (
    <article className="group overflow-hidden rounded-[1.4rem] border border-border bg-white shadow-[0_12px_35px_-25px_rgba(20,43,59,0.5)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_22px_45px_-25px_rgba(20,43,59,0.5)]">
      <div className="relative h-52 overflow-hidden bg-[#E8E2D6]">
        <DestinationPhoto
          destination={destination}
          loading="eager"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <span className="absolute left-4 top-4 rounded-full bg-[#142B3B]/85 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#E6D1A8] backdrop-blur">
          {destination.category}
        </span>
        <button
          type="button"
          onClick={onToggleWishlist}
          aria-label={
            saved
              ? `Remove ${destination.name} from wishlist`
              : `Add ${destination.name} to wishlist`
          }
          aria-pressed={saved}
          className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-[#142B3B] shadow-md transition hover:bg-[#C5A46D] hover:text-white"
        >
          <Heart className={`h-4 w-4 ${saved ? "fill-[#C5A46D] text-[#C5A46D]" : ""}`} />
        </button>
      </div>
      <div className="p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="flex min-w-0 items-center gap-1.5 truncate text-xs font-semibold uppercase tracking-wide text-slate-700">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            {destination.country}
          </p>
          <p className="flex shrink-0 items-center gap-1 text-xs font-semibold text-[#142B3B]">
            <Star className="h-3.5 w-3.5 fill-[#C5A46D] text-[#C5A46D]" />
            {destination.rating.toFixed(1)}
          </p>
        </div>
        <h3 className="mt-2 font-display text-xl font-semibold text-[#142B3B]">
          {destination.name}
        </h3>
        <p className="mt-2 min-h-10 text-sm leading-5 text-slate-700">{destination.desc}</p>
        <div className="mt-4 flex items-end justify-between border-t border-border pt-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-700">
              From
            </p>
            <p className="mt-0.5 font-display text-lg font-semibold text-[#142B3B]">
              {destination.price}
            </p>
          </div>
          <button
            type="button"
            onClick={onBook}
            className="inline-flex items-center gap-2 rounded-xl bg-[#142B3B] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#24465A]"
          >
            View journey <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}

type UpcomingTripsAlertBannerProps = {
  alerts: Array<{ booking: AdminBooking; daysRemaining: number }>;
  money: (amount: number) => string;
  onViewBookings?: () => void;
  onSelectBooking?: (booking: AdminBooking) => void;
};

function UpcomingTripsAlertBanner({
  alerts,
  money,
  onViewBookings,
  onSelectBooking,
}: UpcomingTripsAlertBannerProps) {
  if (alerts.length === 0) return null;
  return (
    <section
      aria-label="Upcoming Trips Alert"
      className="rounded-2xl border-2 border-[#C5A46D] bg-[#142B3B] p-4 text-white shadow-lg sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#C5A46D] text-[#142B3B]">
            <CalendarClock className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-display text-lg font-semibold text-white">Upcoming Trips Alert</h2>
            <p className="text-[11px] text-[#E4C98F]">
              {alerts.length} active trip{alerts.length === 1 ? "" : "s"} departing within the next
              3 days
            </p>
          </div>
        </div>
        {onViewBookings && (
          <button
            type="button"
            onClick={onViewBookings}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C5A46D] px-3.5 py-1.5 text-xs font-bold text-[#142B3B] transition hover:bg-[#D5B980]"
          >
            Open Confirmed Trips <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      <div className="mt-3 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
        {alerts.map(({ booking, daysRemaining }) => {
          const fullyPaid = isBookingFullyPaid(booking);
          const customerName = booking.fullName || booking.customerName || "Customer";
          const balanceSummary = fullyPaid
            ? "Balance Paid"
            : `Balance Pending${booking.balanceAmount ? ` · ${money(booking.balanceAmount)}` : ""}`;
          return (
            <button
              key={booking.id}
              type="button"
              onClick={() => onSelectBooking?.(booking)}
              className="flex flex-col gap-1.5 rounded-xl border border-white/15 bg-white/10 p-3 text-left transition hover:border-[#C5A46D] hover:bg-white/15"
            >
              <span className="inline-flex w-fit items-center rounded-full bg-amber-300 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#142B3B]">
                {formatUpcomingStartLabel(daysRemaining)} · {balanceSummary}
              </span>
              <span className="truncate text-sm font-semibold text-white">{customerName}</span>
              <span className="truncate text-xs text-white/85">
                {booking.destination} · {formatDdMmYyyy(booking.date)}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

type WanderWebAppProps = {
  onLogout: () => void;
  activeTab?: AdminTab;
  onActiveTabChange?: (tab: AdminTab) => void;
};

export const WanderWebApp: React.FC<WanderWebAppProps> = ({
  onLogout,
  activeTab: routeTab,
  onActiveTabChange,
}) => {
  const [localActiveTab, setLocalActiveTab] = useState<AdminTab>("dashboard");
  const activeTab = routeTab ?? localActiveTab;
  const setActiveTab = onActiveTabChange ?? setLocalActiveTab;
  const effectiveTab: AdminTab = activeTab === "bookings" ? "new-bookings" : activeTab;
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [bookingModal, setBookingModal] = useState<LuxuryDestination | null>(null);
  const [tripDate, setTripDate] = useState("2026-12-28");
  const [guests, setGuests] = useState(2);
  const [theme, setTheme] = useState<AdminTheme>("light");
  const [themeInitialized, setThemeInitialized] = useState(false);
  const [wishlistLeaderboard, setWishlistLeaderboard] = useState<WishlistRankingEntry[]>(() =>
    getTopWishlistDestinations(10),
  );
  const [adminFollowUps, setAdminFollowUps] =
    useState<Record<string, BookingFollowUp>>(readBookingFollowUps);
  const adminFollowUpsRef = useRef(adminFollowUps);
  adminFollowUpsRef.current = adminFollowUps;
  const [paymentFilter, setPaymentFilter] = useState<"all" | PaymentStatus>("all");
  const [customerDetailsSearch, setCustomerDetailsSearch] = useState("");
  const [advanceReferences, setAdvanceReferences] = useState<Record<string, string>>({});
  const autoCompletingIdsRef = useRef<Set<string>>(new Set());
  const autoCompleteRunnerRef = useRef<(ids: string[]) => void>(() => {});
  const [refundReferences, setRefundReferences] = useState<Record<string, string>>({});
  const [pendingBookingCancellation, setPendingBookingCancellation] = useState<string | null>(null);
  const [cancellingBookingId, setCancellingBookingId] = useState<string | null>(null);
  const [adminCancelReasons, setAdminCancelReasons] = useState<Record<string, string>>({});
  const [adminCancelErrors, setAdminCancelErrors] = useState<Record<string, string>>({});
  const [deletedBookingIds, setDeletedBookingIds] = useState<Set<string>>(
    () => new Set(readDeletedBookingIds()),
  );
  const [mealDrafts, setMealDrafts] = useState<Record<string, MealPreference>>({});
  const [mealErrors, setMealErrors] = useState<Record<string, string>>({});
  const [legacyBookings, setLegacyBookings] = useState<AdminBooking[]>(() =>
    readBookingRecords("wwz_customer_bookings"),
  );
  const [remoteBookings, setRemoteBookings] = useState<CustomerBookingRecord[]>([]);
  const [remoteBookingError, setRemoteBookingError] = useState("");
  const [storedCustomers, setStoredCustomers] =
    useState<CustomerDirectoryEntry[]>(readCustomerRecords);

  const {
    wishlist,
    toggleWishlist,
    bookings,
    addBooking,
    userProfile,
    updateProfile,
  } = useWander();
  const [profileDraft, setProfileDraft] = useState(userProfile);
  const [isProfileEditing, setIsProfileEditing] = useState(false);
  const [profileErrors, setProfileErrors] = useState<ProfileErrors>({});
  const [toast, setToast] = useState("");
  const [toastKind, setToastKind] = useState<"success" | "error">("success");
  const { settings, saveSettings, saveError } = useAdminSettings();
  const [selectedBookingInfo, setSelectedBookingInfo] = useState<AdminBooking | null>(null);
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);
  const [customDestinations, setCustomDestinations] = useState<CustomDestinationSetting[]>(
    readStoredCustomDestinations,
  );
  const [destForm, setDestForm] = useState({
    name: "",
    country: "",
    region: "",
    category: "Culture",
    days: 4,
    rating: 4.8,
    image: "",
    blurb: "",
  });
  const [destFormError, setDestFormError] = useState("");
  const [savingDestination, setSavingDestination] = useState(false);

  const storedAdminProfile = readStoredAdminProfile();
  const resolvedAdminPhone = readStoredPhone(
    settings.companyPhone?.trim() ||
      storedAdminProfile?.phone?.trim() ||
      userProfile.phone.trim() ||
      ADMIN_FALLBACK_PHONE,
    storedAdminProfile?.phoneCountryCode || userProfile.phoneCountryCode,
  );
  const adminDisplayProfile = {
    name:
      settings.adminName?.trim() ||
      storedAdminProfile?.name?.trim() ||
      userProfile.name.trim() ||
      "Dharsini",
    email:
      settings.companyEmail?.trim() ||
      storedAdminProfile?.email?.trim() ||
      userProfile.email.trim() ||
      "concierge@wanderworldz.com",
    phone: resolvedAdminPhone.e164,
    phoneCountryCode: resolvedAdminPhone.countryCode,
    bio: storedAdminProfile?.bio ?? userProfile.bio ?? "",
  };

  useEffect(() => {
    if (!isProfileEditing) {
      setProfileDraft(adminDisplayProfile);
    }
  }, [
    isProfileEditing,
    adminDisplayProfile.name,
    adminDisplayProfile.email,
    adminDisplayProfile.phone,
    adminDisplayProfile.phoneCountryCode,
    adminDisplayProfile.bio,
  ]);

  useEffect(() => {
    if (Array.isArray(settings.customDestinations)) {
      setCustomDestinations(settings.customDestinations);
      try {
        window.localStorage.setItem(
          CUSTOM_DESTINATIONS_STORAGE_KEY,
          JSON.stringify(settings.customDestinations),
        );
      } catch {
        // Ignore storage quota errors.
      }
    }
  }, [settings.customDestinations]);

  const [settingsDraft, setSettingsDraft] = useState({
    upiId: settings.upiId ?? "",
    advancePercent: settings.advancePercent ?? 75,
    freeCancellationCutoffDays: settings.freeCancellationCutoffDays ?? 3,
    refundPercent: settings.refundPercent ?? 100,
    cancellationPolicy: settings.cancellationPolicy?.trim() || DEFAULT_CANCELLATION_POLICY,
  });
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setSettingsDraft({
      upiId: settings.upiId ?? "",
      advancePercent: settings.advancePercent ?? 75,
      freeCancellationCutoffDays: settings.freeCancellationCutoffDays ?? 3,
      refundPercent: settings.refundPercent ?? 100,
      cancellationPolicy: settings.cancellationPolicy?.trim() || DEFAULT_CANCELLATION_POLICY,
    });
  }, [settings]);
  const { money } = useCurrency();

  useEffect(() => {
    const storedTheme = window.localStorage.getItem(ADMIN_THEME_STORAGE_KEY);
    if (storedTheme === "light" || storedTheme === "dark") {
      setTheme(storedTheme);
    }
    setThemeInitialized(true);
  }, []);

  useEffect(() => {
    let active = true;
    const refreshBookings = async () => {
      try {
        const rows = await loadBookingsForAdmin();
        if (active) {
          const deleted = new Set(readDeletedBookingIds());
          setDeletedBookingIds(deleted);
          setRemoteBookings(rows.filter((row) => !isBookingDeleted(row, deleted)));
          setRemoteBookingError("");
        }
      } catch (caught) {
        if (active) {
          setRemoteBookingError(caught instanceof Error ? caught.message : "Could not load Supabase bookings.");
        }
      }
    };
    const onFocus = () => void refreshBookings();
    const onSyncError = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      setRemoteBookingError(detail || "Could not save booking changes to Supabase.");
    };
    void refreshBookings();
    window.addEventListener(BOOKINGS_CHANGED_EVENT, onFocus);
    window.addEventListener("focus", onFocus);
    window.addEventListener("wwz-booking-sync-error", onSyncError);
    return () => {
      active = false;
      window.removeEventListener(BOOKINGS_CHANGED_EVENT, onFocus);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("wwz-booking-sync-error", onSyncError);
    };
  }, []);

  useEffect(() => {
    const refreshCustomerData = (event?: StorageEvent) => {
      setDeletedBookingIds(new Set(readDeletedBookingIds()));
      if (!event || event.key === null || event.key === "wwz_customer_bookings") {
        setLegacyBookings(readBookingRecords("wwz_customer_bookings"));
      }
      if (!event || event.key === null || event.key === "wwz_customers") {
        setStoredCustomers(readCustomerRecords());
      }
      if (!event || event.key === null || event.key === ADMIN_FOLLOW_UP_STORAGE_KEY) {
        setAdminFollowUps(readBookingFollowUps());
      }
    };
    const handleStorage = (event: StorageEvent) => refreshCustomerData(event);
    const handleLocalBookingChange = () => refreshCustomerData();
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") refreshCustomerData();
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener(ADMIN_BOOKINGS_CHANGED_EVENT, handleLocalBookingChange);
    window.addEventListener(ADMIN_FOLLOW_UPS_CHANGED_EVENT, handleLocalBookingChange);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(ADMIN_BOOKINGS_CHANGED_EVENT, handleLocalBookingChange);
      window.removeEventListener(ADMIN_FOLLOW_UPS_CHANGED_EVENT, handleLocalBookingChange);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    if (themeInitialized) {
      window.localStorage.setItem(ADMIN_THEME_STORAGE_KEY, theme);
    }
  }, [theme, themeInitialized]);

  useEffect(() => {
    const refreshWishlist = () => setWishlistLeaderboard(getTopWishlistDestinations(10));
    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === WISHLIST_RANKING_STORAGE_KEY) {
        refreshWishlist();
      }
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") refreshWishlist();
    };

    refreshWishlist();
    window.addEventListener("storage", handleStorage);
    window.addEventListener(WISHLIST_RANKING_EVENT, refreshWishlist);
    window.addEventListener("focus", refreshWishlist);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(WISHLIST_RANKING_EVENT, refreshWishlist);
      window.removeEventListener("focus", refreshWishlist);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [activeTab]);

  const notify = (message: string, kind: "success" | "error" = "success") => {
    setToast(message);
    setToastKind(kind);
    setTimeout(() => setToast(""), 3000);
  };

  type NotifiableBookingStatus =
    | "Contacted"
    | "Quote Sent"
    | "Advance Received"
    | "Confirmed"
    | "Cancelled";

  const triggerBookingStatusNotification = (
    booking: {
      id: string;
      customerName?: string;
      phone?: string;
      destination: string;
      totalAmount?: number;
      advanceAmount?: number;
      quote?: { totalAmount?: number; advanceAmount?: number };
    },
    status: NotifiableBookingStatus,
    amounts?: { quoteAmount?: number; advanceAmount?: number },
  ) => {
    if (!supabase || !booking.phone?.trim()) return;
    const quoteAmount = amounts?.quoteAmount ?? booking.quote?.totalAmount ?? booking.totalAmount;
    const advanceAmount = amounts?.advanceAmount ?? booking.quote?.advanceAmount ?? booking.advanceAmount;
    void supabase.functions
      .invoke("send-booking-notification", {
        body: {
          bookingId: booking.id,
          customerName: booking.customerName || "Traveler",
          phone: booking.phone,
          destination: booking.destination,
          status,
          quoteAmount,
          advanceAmount,
        },
      })
      .then(({ error }) => {
        if (error) {
          console.warn("Booking notification invocation failed", error);
          return;
        }
        notify(`SMS & WhatsApp ${status.toLowerCase()} update sent to ${booking.customerName || booking.id}.`);
      })
      .catch((caught: unknown) => {
        console.warn("Booking notification request failed", caught);
      });
  };

  const startProfileEditing = () => {
    setProfileDraft(adminDisplayProfile);
    setProfileErrors({});
    setIsProfileEditing(true);
  };

  const discardProfileChanges = () => {
    setProfileDraft(adminDisplayProfile);
    setProfileErrors({});
    setIsProfileEditing(false);
  };

  const updateProfileDraft = (field: keyof ProfileErrors, value: string) => {
    setProfileDraft((current) => ({ ...current, [field]: value }));
    setProfileErrors((current) => ({ ...current, [field]: undefined }));
  };

  const saveProfileChanges = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = profileDraft.name.trim();
    const email = profileDraft.email.trim();
    // An empty number falls back to the default admin line rather than failing.
    const phoneInput = profileDraft.phone.trim() || ADMIN_FALLBACK_PHONE;
    const phoneValidation = validatePhone(profileDraft.phoneCountryCode, phoneInput);
    const errors: ProfileErrors = {};

    if (!name) errors.name = "Enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Enter a valid email address.";
    if (!phoneValidation.valid) errors.phone = phoneValidation.message;

    if (Object.keys(errors).length > 0) {
      setProfileErrors(errors);
      notify("Please correct the highlighted fields before saving.", "error");
      return;
    }

    const phone = toE164(profileDraft.phoneCountryCode, phoneInput);
    const updatedProfile = {
      ...profileDraft,
      name,
      email,
      phone,
      bio: profileDraft.bio.trim(),
    };
    try {
      window.localStorage.setItem(ADMIN_PROFILE_STORAGE_KEY, JSON.stringify(updatedProfile));
      window.localStorage.setItem("wwz_profile", JSON.stringify(updatedProfile));

      const settingsSaved = await saveSettings({
        adminName: name,
        companyEmail: email,
        companyPhone: phone,
      });

      if (supabase) {
        const { data: authData } = await supabase.auth.getUser();
        if (authData.user) {
          await updateProfile(updatedProfile);
        }
      }

      if (!settingsSaved) {
        notify(saveError || "Saved locally; Supabase settings sync reported an error.", "error");
      } else {
        notify("Your profile changes have been saved.");
      }
    } catch (caught) {
      console.error("Profile form save failed", caught);
      notify(caught instanceof Error ? caught.message : "Could not save your profile. Please try again.", "error");
      return;
    }
    setProfileDraft(updatedProfile);
    setProfileErrors({});
    setIsProfileEditing(false);
  };

  const handleConfirmBooking = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!bookingModal) return;
    addBooking({
      destination: bookingModal.name,
      packageTitle: `${bookingModal.country} Signature Experience`,
      date: tripDate,
      guests,
      price: bookingModal.price,
    });
    setBookingModal(null);
    setActiveTab("bookings");
    notify(`Luxury trip to ${bookingModal.name} booked.`);
  };

  const allCatalogDestinations: Array<LuxuryDestination & { isCustom?: boolean }> = [
    ...customDestinations.map((item) => ({
      id: item.id,
      name: item.name,
      country: item.country,
      ...(item.region ? { region: item.region } : {}),
      category: item.category,
      price: "₹65,000",
      image: item.image,
      blurb: item.blurb,
      desc: item.blurb,
      rating: item.rating,
      days: item.days,
      isCustom: true,
    })),
    ...LUXURY_DESTINATIONS,
  ];

  const handleAddDestination = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = destForm.name.trim();
    const country = destForm.country.trim();
    const region = destForm.region.trim();
    const blurb = destForm.blurb.trim();
    if (!name || !country || !blurb) {
      setDestFormError("Destination name, country, and description are required.");
      return;
    }
    setDestFormError("");
    setSavingDestination(true);
    try {
      const slugBase = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "destination";
      const entry: CustomDestinationSetting = {
        id: `${slugBase}-${Date.now().toString(36)}`,
        name,
        country,
        ...(region ? { region } : {}),
        category: destForm.category,
        days: Math.max(1, Math.min(30, Number(destForm.days) || 4)),
        rating: Math.max(1, Math.min(5, Number(destForm.rating) || 4.8)),
        image:
          destForm.image.trim() ||
          "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=900&q=80",
        blurb,
      };
      const next = [entry, ...customDestinations];
      setCustomDestinations(next);
      window.localStorage.setItem(CUSTOM_DESTINATIONS_STORAGE_KEY, JSON.stringify(next));
      const saved = await saveSettings({ customDestinations: next });
      setDestForm({
        name: "",
        country: "",
        region: "",
        category: "Culture",
        days: 4,
        rating: 4.8,
        image: "",
        blurb: "",
      });
      if (saved) {
        notify(`${name} added to Destinations.`);
      } else {
        notify(`${name} saved locally; Supabase sync reported an error.`, "error");
      }
    } finally {
      setSavingDestination(false);
    }
  };

  const handleDeleteCustomDestination = async (destinationId: string) => {
    const next = customDestinations.filter((item) => item.id !== destinationId);
    setCustomDestinations(next);
    window.localStorage.setItem(CUSTOM_DESTINATIONS_STORAGE_KEY, JSON.stringify(next));
    const saved = await saveSettings({ customDestinations: next });
    if (saved) {
      notify("Custom destination removed.");
    } else {
      notify("Removed locally; Supabase sync reported an error.", "error");
    }
  };

  const filteredDestinations = allCatalogDestinations.filter(
    (destination) =>
      (category === "All" || destination.category === category) &&
      `${destination.name} ${destination.country} ${destination.region ?? ""}`
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  const bookingsById = new Map<string, AdminBooking>();
  for (const booking of legacyBookings) bookingsById.set(booking.id, booking);
  for (const booking of bookings) {
    const storedPhone = readStoredPhone(booking.phone ?? "", booking.phoneCountryCode);
    bookingsById.set(booking.id, {
      ...bookingsById.get(booking.id),
      ...booking,
      phone: storedPhone.e164,
      phoneCountryCode: storedPhone.countryCode,
    });
  }
  for (const booking of remoteBookings) {
    const storedPhone = readStoredPhone(booking.phone ?? "", booking.phoneCountryCode);
    bookingsById.set(booking.id, {
      ...bookingsById.get(booking.id),
      ...booking,
      phone: storedPhone.e164,
      phoneCountryCode: storedPhone.countryCode,
    });
  }
  const allBookings = Array.from(bookingsById.values()).filter(
    (booking) =>
      !isBookingDeleted(booking, deletedBookingIds) &&
      (booking.customerName?.trim() || booking.email?.trim() || booking.phone?.trim()),
  );
  const customersByIdentity = new Map<string, CustomerDirectoryEntry>();
  for (const customer of storedCustomers) {
    const identity = customer.email.trim().toLowerCase() || customer.phone.trim();
    if (identity) customersByIdentity.set(identity, { ...customer });
  }
  for (const booking of allBookings) {
    const identity = booking.email?.trim().toLowerCase() || booking.phone?.trim();
    if (!identity) continue;
    const existing = customersByIdentity.get(identity);
    customersByIdentity.set(identity, {
      name: booking.customerName || existing?.name || "Customer",
      email: booking.email || existing?.email || "",
      phone: booking.phone || existing?.phone || "",
      ...(booking.phoneCountryCode
        ? { phoneCountryCode: booking.phoneCountryCode }
        : existing?.phoneCountryCode
          ? { phoneCountryCode: existing.phoneCountryCode }
          : {}),
      ...(booking.phoneVerified !== undefined
        ? { phoneVerified: booking.phoneVerified, otpMode: booking.otpMode }
        : existing?.phoneVerified !== undefined
          ? { phoneVerified: existing.phoneVerified, otpMode: existing.otpMode }
          : {}),
      signedUpAt: existing?.signedUpAt || booking.bookedAt || "",
      bookingCount: (existing?.bookingCount ?? 0) + 1,
    });
  }
  const customerDirectory = Array.from(customersByIdentity.values()).sort((first, second) =>
    first.name.localeCompare(second.name),
  );
  const getAdminStatus = (bookingId: string): AdminFollowUpStatus => {
    const booking = bookingsById.get(bookingId);
    if (booking?.status === "Completed") return "Completed";
    if (booking?.status === "Cancelled") return "Cancelled";
    if (adminFollowUps[bookingId]?.status) return adminFollowUps[bookingId].status;
    if (booking?.status === "Confirmed") return "Confirmed";
    return "Pending Follow-up";
  };
  const isCancelledBooking = (booking: AdminBooking) =>
    booking.status === "Cancelled" ||
    adminFollowUps[booking.id]?.status === "Cancelled" ||
    booking.cancellationRequest?.status === "approved";
  const isCompletedBooking = (booking: AdminBooking) =>
    booking.status === "Completed" || adminFollowUps[booking.id]?.status === "Completed";
  const activeBookings = allBookings.filter(
    (booking) => !isCancelledBooking(booking) && !isCompletedBooking(booking),
  );
  const newBookings = activeBookings.filter(
    (booking) => getAdminStatus(booking.id) !== "Confirmed",
  );
  const confirmedBookings = activeBookings.filter(
    (booking) => getAdminStatus(booking.id) === "Confirmed",
  );
  const cancelledBookings = allBookings.filter((booking) => isCancelledBooking(booking));
  const completedBookings = allBookings
    .filter((booking) => booking.status !== "Cancelled" && isCompletedBooking(booking))
    .sort((first, second) => {
      const firstCompletedAt =
        first.statusHistory?.find((item) => item.status === "Completed")?.at ??
        first.date ??
        first.bookedAt ??
        "";
      const secondCompletedAt =
        second.statusHistory?.find((item) => item.status === "Completed")?.at ??
        second.date ??
        second.bookedAt ??
        "";
      return secondCompletedAt.localeCompare(firstCompletedAt);
    });
  const pendingFollowUps = activeBookings.filter(
    (booking) => getAdminStatus(booking.id) === "Pending Follow-up",
  );
  const upcomingTripsAlerts = activeBookings
    .flatMap((booking) => {
      const daysRemaining = getUpcomingDaysRemaining(booking.date);
      return daysRemaining === null ? [] : [{ booking, daysRemaining }];
    })
    .sort((first, second) => first.daysRemaining - second.daysRemaining);
  const confirmedTrips = activeBookings.filter(
    (booking) => getAdminStatus(booking.id) === "Confirmed",
  ).length;
  const topWishlistedPlace = wishlistLeaderboard.find((entry) => entry.totalLikes > 0);
  const cancelBookingRecord = async (
    booking: AdminBooking,
    reason: string,
    options?: { approveRequest?: boolean },
  ): Promise<boolean> => {
    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      setAdminCancelErrors((current) => ({
        ...current,
        [booking.id]: "Please enter a cancellation reason.",
      }));
      return false;
    }
    const cancelledAt = new Date().toISOString();
    const saved = await persistBookingUpdate(booking.id, (current) => {
      const existingHistory = current.statusHistory ?? [];
      const nextHistory =
        current.status === "Cancelled"
          ? existingHistory
          : [...existingHistory, { status: "Cancelled", at: cancelledAt }];
      const nextCancellationRequest =
        current.cancellationRequest &&
        (options?.approveRequest || current.cancellationRequest.status === "requested")
          ? { ...current.cancellationRequest, status: "approved" as const }
          : current.cancellationRequest;
      return {
        ...current,
        status: "Cancelled",
        cancellationReason: trimmedReason,
        statusHistory: nextHistory,
        ...(nextCancellationRequest ? { cancellationRequest: nextCancellationRequest } : {}),
      } as CustomerBookingRecord;
    });
    if (!saved) return false;
    saveFollowUpEntry(booking.id, { status: "Cancelled" });
    setPendingBookingCancellation((current) => (current === booking.id ? null : current));
    setAdminCancelErrors((current) => {
      const next = { ...current };
      delete next[booking.id];
      return next;
    });
    setSelectedBookingId((current) => (current === booking.id ? null : current));
    setSelectedBookingInfo((current) => (current?.id === booking.id ? null : current));
    notify(`Booking ${booking.id} marked Cancelled and moved to Cancelled Bookings.`);
    triggerBookingStatusNotification(booking, "Cancelled");
    return true;
  };
  const saveFollowUpEntry = (bookingId: string, updates: Partial<BookingFollowUp>) => {
    const current = adminFollowUpsRef.current;
    const nextFollowUps: Record<string, BookingFollowUp> = {
      ...current,
      [bookingId]: {
        status:
          bookingsById.get(bookingId)?.status === "Completed"
            ? "Completed"
            : (current[bookingId]?.status ?? "Pending Follow-up"),
        note: current[bookingId]?.note ?? "",
        ...updates,
      },
    };
    adminFollowUpsRef.current = nextFollowUps;
    window.localStorage.setItem(ADMIN_FOLLOW_UP_STORAGE_KEY, JSON.stringify(nextFollowUps));
    setAdminFollowUps(nextFollowUps);
    window.dispatchEvent(new Event(ADMIN_FOLLOW_UPS_CHANGED_EVENT));
  };
  const updateBookingFollowUp = (bookingId: string, updates: Partial<BookingFollowUp>) => {
    const booking = allBookings.find((item) => item.id === bookingId);
    if (updates.status === "Cancelled" && booking) {
      setPendingBookingCancellation(bookingId);
      setAdminCancelReasons((current) => ({
        ...current,
        [bookingId]:
          current[bookingId] ??
          booking.cancellationReason ??
          booking.cancellationRequest?.reason ??
          "",
      }));
      setAdminCancelErrors((current) => ({ ...current, [bookingId]: "" }));
      return;
    }
    const currentStatus = getAdminStatus(bookingId);
    if (
      updates.status === "Confirmed" &&
      currentStatus !== "Confirmed" &&
      booking &&
      !canSetConfirmed(currentStatus, getPaymentStatus(booking), booking.quote?.status)
    ) {
      notify(
        booking.quote?.status !== "accepted"
          ? "Quote not accepted yet."
          : "Advance not received yet.",
        "error",
      );
      return;
    }

    if (updates.status === "Contacted" && currentStatus !== "Contacted" && booking) {
      triggerBookingStatusNotification(booking, "Contacted");
    }

    if (updates.status === "Confirmed" && currentStatus !== "Confirmed" && booking) {
      const confirmedAt = new Date().toISOString();
      void persistBookingUpdate(bookingId, (current) => ({
        ...current,
        status: "Confirmed",
        statusHistory: [...(current.statusHistory ?? []), { status: "Confirmed", at: confirmedAt }],
      })).then((saved) => {
        if (saved) {
          triggerBookingStatusNotification(booking, "Confirmed");
        }
      });
    }
    if (updates.status === "Completed" && currentStatus !== "Completed" && booking) {
      const completedAt = new Date().toISOString();
      void persistBookingUpdate(bookingId, (current) => ({
        ...current,
        status: "Completed",
        statusHistory:
          current.status === "Completed"
            ? (current.statusHistory ?? [])
            : [...(current.statusHistory ?? []), { status: "Completed", at: completedAt }],
      })).then((saved) => {
        if (saved) {
          notify(`Booking ${bookingId} marked as Completed and moved to Completed Tours.`);
        }
      });
    }
    saveFollowUpEntry(bookingId, updates);
  };
  const updatePaymentStatus = async (
    booking: AdminBooking,
    nextStatus: PaymentStatus,
    updates: Partial<CustomerBookingRecord>,
  ) => {
    try {
      const currentStatus = getPaymentStatus(booking);
      const paymentStatus = transitionPaymentStatus(currentStatus, nextStatus);
      const nowIso = new Date().toISOString();
      const willAutoComplete = shouldAutoCompleteBooking({
        ...booking,
        ...updates,
        paymentStatus,
      });
      const saved = await persistBookingUpdate(booking.id, (current) => ({
        ...current,
        ...updates,
        paymentStatus,
        ...(willAutoComplete
          ? {
              status: "Completed",
              statusHistory: [
                ...(current.statusHistory ?? []),
                { status: "Completed", at: nowIso },
              ],
            }
          : {}),
      }));
      if (!saved) return;
      if (paymentStatus === "advance_received") {
        triggerBookingStatusNotification(booking, "Advance Received");
      }
      if (willAutoComplete) {
        saveFollowUpEntry(booking.id, { status: "Completed" });
        notify(`Balance received. Booking ${booking.id} marked Completed and moved to Completed Tours.`);
      } else {
        notify(`Payment status updated to ${paymentStatus.replaceAll("_", " ")}.`);
      }
    } catch (caught) {
      notify(
        caught instanceof Error ? caught.message : "Could not update payment status.",
        "error",
      );
    }
  };
  const markAdvanceReceived = (booking: AdminBooking) => {
    const currentStatus = getPaymentStatus(booking);
    if (currentStatus !== "advance_pending" && currentStatus !== "advance_submitted") {
      notify("Advance can only be marked received while pending or submitted.", "error");
      return;
    }
    if (!window.confirm(`Confirm that the advance for booking ${booking.id} was received?`)) return;
    void updatePaymentStatus(booking, "advance_received", {
      advanceReceivedAt: new Date().toISOString(),
      advanceReference: advanceReferences[booking.id]?.trim() || booking.advanceReference || "",
    });
  };
  const markBalanceReceived = (booking: AdminBooking) => {
    if (getPaymentStatus(booking) !== "advance_received") {
      notify("The balance can be marked received only after the advance.", "error");
      return;
    }
    if (!window.confirm(`Confirm that the balance for booking ${booking.id} was received?`)) return;
    void updatePaymentStatus(booking, "fully_paid", {
      balanceReceivedAt: new Date().toISOString(),
    });
  };
  const persistBookingUpdate = async (
    bookingId: string,
    update: (booking: CustomerBookingRecord) => CustomerBookingRecord,
  ) => {
    const previous = allBookings.find((item) => item.id === bookingId) as CustomerBookingRecord | undefined;
    if (!previous) return false;
    let updated: CustomerBookingRecord;
    try {
      updated = updateCustomerBooking(bookingId, update, { persistRemote: false });
      await persistAdminBookingChanges(updated);
      setRemoteBookings((current) => {
        if (isBookingDeleted(updated, new Set(readDeletedBookingIds()))) {
          return current.filter((item) => !isBookingDeleted(item, new Set(readDeletedBookingIds())));
        }
        if (!updated.databaseId && !current.some((item) => item.id === bookingId)) {
          return current;
        }
        const replaced = current.map((item) => (item.id === bookingId ? updated : item));
        return replaced.some((item) => item.id === bookingId) ? replaced : [updated, ...replaced];
      });
      window.dispatchEvent(new Event(BOOKINGS_CHANGED_EVENT));
      return true;
    } catch (caught) {
      try {
        updateCustomerBooking(bookingId, () => previous, { persistRemote: false });
      } catch {
        // The remote list remains authoritative if the local copy could not be restored.
      }
      notify(caught instanceof Error ? caught.message : "Could not save the booking update.", "error");
      return false;
    }
  };
  const approveCancellation = async (booking: AdminBooking) => {
    if (!booking.cancellationRequest || booking.cancellationRequest.status !== "requested") return;
    const reason = booking.cancellationRequest.reason?.trim() || "Customer cancellation approved";
    if (
      !window.confirm(
        `Approve the cancellation for booking ${booking.id}? The booking will be marked Cancelled and moved to Cancelled Bookings.`,
      )
    ) {
      return;
    }
    await cancelBookingRecord(booking, reason, { approveRequest: true });
  };
  const rejectCancellation = (booking: AdminBooking) => {
    if (!booking.cancellationRequest || booking.cancellationRequest.status !== "requested") return;
    if (!window.confirm(`Reject the cancellation request for booking ${booking.id}?`)) return;
    updateCustomerBooking(booking.id, (current) => ({
      ...current,
      cancellationRequest: { ...current.cancellationRequest!, status: "rejected" },
    }));
    notify(`Cancellation request rejected for booking ${booking.id}.`);
  };
  const markRefundSent = (booking: AdminBooking) => {
    const request = booking.cancellationRequest;
    if (!request?.refundEligible || request.refundAmount <= 0) {
      notify("This cancellation is not eligible for a refund.", "error");
      return;
    }
    if (!window.confirm(`Confirm refund of ${money(request.refundAmount)} for ${booking.id}?`)) {
      return;
    }
    const refundReference = refundReferences[booking.id]?.trim();
    updateCustomerBooking(booking.id, (current) => ({
      ...current,
      cancellationRequest: {
        ...current.cancellationRequest!,
        status: "refund_sent",
        refundSentAt: new Date().toISOString(),
        ...(refundReference ? { refundReference } : {}),
      },
    }));
    notify(`Refund recorded for booking ${booking.id}.`);
  };
  const getNewBookingBadgeLabel = (booking: AdminBooking): string => {
    const status = getAdminStatus(booking.id);
    if (booking.quote?.status === "accepted") return "Quote Accepted";
    if (booking.quote?.status === "sent") return "Quote Sent";
    if (status === "Contacted") return "Contacted";
    if (booking.status === "Pending" || status === "Pending Follow-up") return "Pending";
    return "New";
  };
  const filteredNewBookings = newBookings.filter(
    (booking) => paymentFilter === "all" || getPaymentStatus(booking) === paymentFilter,
  );
  const filteredConfirmedTrips = confirmedBookings
    .filter(
      (booking) => paymentFilter === "all" || getPaymentStatus(booking) === paymentFilter,
    )
    .map((booking) => ({
      booking,
      daysToGo: getSafeDaysToGo(booking.date),
    }))
    .sort((first, second) => {
      const firstIsUpcoming = first.daysToGo !== null && first.daysToGo >= 0;
      const secondIsUpcoming = second.daysToGo !== null && second.daysToGo >= 0;
      if (firstIsUpcoming && secondIsUpcoming) {
        return first.daysToGo! - second.daysToGo!;
      }
      if (firstIsUpcoming) return -1;
      if (secondIsUpcoming) return 1;
      if (first.daysToGo !== null && second.daysToGo !== null) {
        return second.daysToGo - first.daysToGo;
      }
      return first.daysToGo !== null ? -1 : second.daysToGo !== null ? 1 : 0;
    });
  const selectedCustomerBooking = selectedBookingId
    ? activeBookings.find((booking) => booking.id === selectedBookingId) ?? null
    : null;
  const navigateTab = (tab: AdminTab) => {
    setSelectedBookingId(null);
    setActiveTab(tab);
  };
  useEffect(() => {
    if (effectiveTab !== "new-bookings" && effectiveTab !== "confirmed-trips") {
      setSelectedBookingId(null);
    }
  }, [effectiveTab]);
  const completedSearchQuery = customerDetailsSearch.trim().toLowerCase();
  const filteredCompletedBookings = completedBookings.filter((booking) => {
    if (!completedSearchQuery) return true;
    const profileName = booking.fullName || booking.customerName || "";
    const searchable = [
      profileName,
      booking.email ?? "",
      booking.phone ?? "",
      booking.destination,
      booking.packageTitle,
      booking.id,
    ]
      .join(" ")
      .toLowerCase();
    return searchable.includes(completedSearchQuery);
  });
  const exportBookingsCsv = () => {
    const headers = [
      "bookingId",
      "destination",
      "date",
      "travellers",
      "vegTravellers",
      "nonVegTravellers",
      "quoteStatus",
      "quoteVersion",
      "total",
      "advance",
      "balance",
      "nearbyPlaces",
      "stayName",
      "stayTier",
      "nights",
      "tripDays",
      "transport",
      "travelEstimate",
      "stayEstimate",
      "mealEstimate",
      "sightseeingEstimate",
      "localTransportEstimate",
      "serviceChargeEstimate",
    ];
    const cell = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const rows = allBookings.map((booking) => {
      const split = booking.mealPreference;
      const breakdown = booking.estimatedBreakdown;
      return [
        booking.id,
        booking.destination,
        booking.date,
        booking.guests,
        split?.vegTravellers ?? 0,
        split?.nonVegTravellers ?? booking.guests,
        booking.quote?.status ?? "none",
        booking.quote?.version ?? 0,
        booking.quote?.totalAmount ?? booking.totalAmount ?? "",
        booking.quote?.advanceAmount ?? booking.advanceAmount ?? "",
        booking.quote?.balanceAmount ?? booking.balanceAmount ?? "",
        (booking.selectedNearby ?? []).join("; "),
        booking.stayName ?? "",
        booking.stayTier ?? "",
        booking.nights ?? "",
        booking.tripDays ?? "",
        booking.transportMode ?? "",
        breakdown?.travel ?? "",
        breakdown?.stay ?? "",
        breakdown?.meals ?? "",
        breakdown?.sightseeing ?? "",
        breakdown?.localTransport ?? "",
        breakdown?.serviceCharge ?? "",
      ].map(cell).join(",");
    });
    const blob = new Blob([[headers.map(cell).join(","), ...rows].join("\r\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "wanderworld-customer-bookings.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  };
  const mealPreferenceFor = (booking: AdminBooking): MealPreference =>
    mealDrafts[booking.id] ??
    booking.mealPreference ?? {
      vegTravellers: 0,
      nonVegTravellers: booking.guests,
      setBy: "default",
    };
  const saveMealPreference = (booking: AdminBooking) => {
    const preference = mealPreferenceFor(booking);
    const errors = validateMealPreference(preference, booking.guests);
    if (errors.length) {
      setMealErrors((current) => ({ ...current, [booking.id]: errors.join(" ") }));
      return;
    }
    updateCustomerBooking(booking.id, (current) => ({
      ...current,
      mealPreference: { ...preference, setBy: "admin", setAt: new Date().toISOString() },
    }));
    setMealErrors((current) => ({ ...current, [booking.id]: "" }));
    setMealDrafts((current) => ({ ...current, [booking.id]: { ...preference, setBy: "admin" } }));
    notify("Meal preference saved.");
  };
  const sendQuote = async (booking: AdminBooking) => {
    const adminStatus = getAdminStatus(booking.id);
    if (adminStatus !== "Contacted" && adminStatus !== "Confirmed") {
      notify("Contact the customer before sending a quote.", "error");
      return;
    }
    const preference = mealPreferenceFor(booking);
    const errors = validateMealPreference(preference, booking.guests);
    if (errors.length) {
      setMealErrors((current) => ({ ...current, [booking.id]: errors.join(" ") }));
      return;
    }
    try {
      const { quote: calculatedQuote, history } = createBookingQuote({
        booking: booking as CustomerBookingRecord,
        preference,
        displayCurrencyRate: CURRENCIES.find((item) => item.code === "INR")?.rate ?? 83,
      });
      const quote: BookingQuote = {
        ...calculatedQuote,
        hasUnread: true,
        customerMessage: `WanderWorld has sent quote version ${calculatedQuote.version} for ${booking.destination}. Review the breakdown and reply from My Trips if you would like to proceed.`,
      };
      const oldTotal = booking.quote?.totalAmount ?? booking.totalAmount ?? 0;
      if (quote.totalAmount > oldTotal && !window.confirm("The new meal preference increases the estimate. Send the higher quote anyway?")) {
        return;
      }
      const paymentStatus = getPaymentStatus(booking);
      const advanceReceived = paymentStatus === "advance_received" || paymentStatus === "fully_paid";
      if (advanceReceived && !window.confirm("An advance has already been received. Send this revision with the same advance and an updated balance?")) {
        return;
      }
      if (!window.confirm(`Send quote version ${quote.version} for ${money(quote.totalAmount)}?`)) {
        return;
      }
      const saved = await persistBookingUpdate(booking.id, (current) => {
        const next: CustomerBookingRecord = {
          ...current,
          totalAmount: quote.totalAmount,
          advanceAmount: quote.advanceAmount,
          balanceAmount: quote.balanceAmount,
          totalCost: money(quote.totalAmount),
          price: money(quote.totalAmount),
          mealPreference: { ...preference, setBy: "admin", setAt: new Date().toISOString() },
          quote,
          quoteHistory: history,
        };
        if (paymentStatus === "fully_paid" && quote.balanceAmount > 0) {
          next.paymentStatus = "advance_received";
          delete next.balanceReceivedAt;
        }
        return next;
      });
      if (!saved) return;
      createAdminNotification({
        kind: "quoteSent",
        title: "Quote sent",
        message: `Quote v${quote.version} sent for ${booking.destination} (${booking.id}).`,
        dedupeKey: `quote:${booking.id}:${quote.version}`,
      });
      setMealErrors((current) => ({ ...current, [booking.id]: "" }));
      setMealDrafts((current) => ({ ...current, [booking.id]: { ...preference, setBy: "admin" } }));
      notify(`Quote version ${quote.version} sent.`);
      triggerBookingStatusNotification(booking, "Quote Sent", {
        quoteAmount: quote.totalAmount,
        advanceAmount: quote.advanceAmount,
      });
    } catch (caught) {
      notify(caught instanceof Error ? caught.message : "Could not send this quote.", "error");
    }
  };
  useEffect(() => {
    const processReminders = () => {
      try {
        processTripReminderNotifications(
          allBookings
            .filter((booking) => /^\d{4}-\d{2}-\d{2}$/.test(booking.date))
            .map(({ id, destination, date }) => ({ id, destination, date })),
          adminFollowUps,
        );
      } catch (caught) {
        notify(
          caught instanceof Error ? caught.message : "Could not check trip reminders.",
          "error",
        );
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") processReminders();
    };
    processReminders();
    window.addEventListener("focus", processReminders);
    window.addEventListener(BOOKINGS_CHANGED_EVENT, processReminders);
    window.addEventListener(ADMIN_FOLLOW_UPS_CHANGED_EVENT, processReminders);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("focus", processReminders);
      window.removeEventListener(BOOKINGS_CHANGED_EVENT, processReminders);
      window.removeEventListener(ADMIN_FOLLOW_UPS_CHANGED_EVENT, processReminders);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [allBookings, adminFollowUps]);
  const autoCompleteIdsKey = allBookings
    .filter((booking) => shouldAutoCompleteBooking(booking))
    .map((booking) => booking.id)
    .join(",");
  autoCompleteRunnerRef.current = (ids: string[]) => {
    for (const bookingId of ids) {
      if (autoCompletingIdsRef.current.has(bookingId)) continue;
      autoCompletingIdsRef.current.add(bookingId);
      const completedAt = new Date().toISOString();
      void persistBookingUpdate(bookingId, (current) => ({
        ...current,
        status: "Completed",
        statusHistory:
          current.status === "Completed"
            ? (current.statusHistory ?? [])
            : [...(current.statusHistory ?? []), { status: "Completed", at: completedAt }],
      }))
        .then((saved) => {
          if (saved) {
            saveFollowUpEntry(bookingId, { status: "Completed" });
          }
        })
        .finally(() => {
          autoCompletingIdsRef.current.delete(bookingId);
        });
    }
  };
  useEffect(() => {
    if (!autoCompleteIdsKey) return;
    autoCompleteRunnerRef.current(autoCompleteIdsKey.split(",").filter(Boolean));
  }, [autoCompleteIdsKey]);
  const renderBookingDetailCard = (booking: AdminBooking, backLabel: string) => {
    const paymentStatus = getPaymentStatus(booking);
    const adminStatus = getAdminStatus(booking.id);
    const canConfirm = canSetConfirmed(adminStatus, paymentStatus, booking.quote?.status);
    const mealPreference = mealPreferenceFor(booking);
    const mealValidation = validateMealPreference(mealPreference, booking.guests);
    let mealPreview: ReturnType<typeof getMealPreferenceEstimate> | null = null;
    let mealPreviewError = "";
    if (!mealValidation.length) {
      try {
        mealPreview = getMealPreferenceEstimate(booking as CustomerBookingRecord, mealPreference);
      } catch (caught) {
        mealPreviewError =
          caught instanceof Error ? caught.message : "Could not estimate meal changes.";
      }
    }
    const currentQuote = booking.quote;
    const quoteWhatsAppMessage =
      currentQuote && currentQuote.status !== "none"
        ? buildWhatsAppQuoteMessage(
            booking as CustomerBookingRecord,
            currentQuote,
            settings.upiId,
            money,
          )
        : "";
    const quoteWhatsAppHref = quoteWhatsAppMessage
      ? buildWhatsAppLink(booking.phone, quoteWhatsAppMessage)
      : null;
    const daysBeforeTravel = /^\d{4}-\d{2}-\d{2}$/.test(booking.date)
      ? getDaysBeforeTravel(booking.date)
      : -1;
    const contactMessage = `Hello ${booking.customerName || "there"}, thank you for booking ${booking.destination} for ${formatBookingDate(booking.date)}. We are reviewing your trip details and will be in touch.`;
    const paymentMessage = `Hello ${booking.customerName || "there"}, please pay the advance of ${money(booking.advanceAmount ?? 0)} for ${booking.destination} to ${settings.upiId || "our UPI ID"}. Your booking will be confirmed after payment verification.`;
    const confirmationMessage = `Your booking for ${booking.destination} is confirmed for ${formatBookingDate(booking.date)} for ${booking.guests} traveller(s). Total: ${money(booking.totalAmount ?? 0)}. Balance due after the trip: ${money(booking.balanceAmount ?? 0)}.`;
    const reminderMessage = `Reminder: your trip to ${booking.destination} starts in ${daysBeforeTravel} days on ${formatBookingDate(booking.date)}. Payment status: ${paymentStatus.replaceAll("_", " ")}.`;
    const contactHref = buildWhatsAppLink(booking.phone, contactMessage);
    const paymentHref = buildWhatsAppLink(booking.phone, paymentMessage);
    const confirmationHref = buildWhatsAppLink(booking.phone, confirmationMessage);
    const reminderHref =
      daysBeforeTravel >= 0 && booking.status !== "Cancelled"
        ? buildWhatsAppLink(booking.phone, reminderMessage)
        : null;
    const cancellation = booking.cancellationRequest;
    const upcomingDaysRemaining = getUpcomingDaysRemaining(booking.date);

    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setSelectedBookingId(null)}
          className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-[#142B3B] shadow-sm transition hover:border-[#C5A46D] hover:bg-[#FAF7F0]"
        >
          {backLabel}
        </button>
        <article
          key={booking.id}
          className={`rounded-2xl bg-white p-5 sm:p-6 ${
            upcomingDaysRemaining !== null
              ? "border-2 border-[#C5A46D] shadow-md ring-2 ring-[#C5A46D]/20"
              : "border border-border shadow-sm"
          }`}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold text-slate-700">
                  {booking.id}
                </span>
                <span className="rounded-full bg-[#F5F2EA] px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-700">
                  {adminStatus}
                </span>
                {upcomingDaysRemaining !== null && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-950">
                    <CalendarClock className="h-3 w-3" />
                    {formatUpcomingCardBadge(upcomingDaysRemaining)}
                  </span>
                )}
              </div>
              <h2 className="mt-2 font-display text-xl font-semibold text-[#142B3B]">
                {booking.destination}
              </h2>
              <p className="mt-1 text-sm text-slate-700">{booking.packageTitle}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {booking.phone && (
                <a
                  href={`tel:${booking.phone.replace(/[^\d+]/g, "")}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-border px-3.5 py-2.5 text-xs font-semibold text-[#142B3B] transition hover:border-[#C5A46D]"
                >
                  <Phone className="h-3.5 w-3.5" /> Call
                </a>
              )}
              {contactHref && (
                <a
                  href={contactHref}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-xl bg-[#EAF5EC] px-3.5 py-2.5 text-xs font-semibold text-emerald-900 transition hover:bg-[#D9EDDE]"
                >
                  WhatsApp
                </a>
              )}
              {adminStatus === "Contacted" &&
                (paymentHref ? (
                  <a
                    href={paymentHref}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-xl bg-[#EAF5EC] px-3.5 py-2.5 text-xs font-semibold text-emerald-900 hover:bg-[#D9EDDE]"
                  >
                    Send WhatsApp payment request
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="cursor-not-allowed rounded-xl bg-muted px-3.5 py-2.5 text-xs font-semibold text-slate-700"
                  >
                    Send WhatsApp payment request
                  </button>
                ))}
              {adminStatus === "Confirmed" &&
                (confirmationHref ? (
                  <a
                    href={confirmationHref}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-xl bg-[#EAF5EC] px-3.5 py-2.5 text-xs font-semibold text-emerald-900 hover:bg-[#D9EDDE]"
                  >
                    Send WhatsApp confirmation
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="cursor-not-allowed rounded-xl bg-muted px-3.5 py-2.5 text-xs font-semibold text-slate-700"
                  >
                    Send WhatsApp confirmation
                  </button>
                ))}
              {reminderHref ? (
                <a
                  href={reminderHref}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-xl bg-[#EAF5EC] px-3.5 py-2.5 text-xs font-semibold text-emerald-900 hover:bg-[#D9EDDE]"
                >
                  Send WhatsApp reminder
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="cursor-not-allowed rounded-xl bg-muted px-3.5 py-2.5 text-xs font-semibold text-slate-700"
                >
                  Send WhatsApp reminder
                </button>
              )}
            </div>
          </div>
          <section className="mt-5 rounded-xl border border-border bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-[#142B3B]">Meal preference</h3>
                <p className="mt-1 text-xs text-slate-700">
                  Editable after the customer is contacted. The preview uses the rates saved with this booking.
                </p>
              </div>
              <span className="rounded-full bg-[#F5F2EA] px-3 py-1 text-[10px] font-bold uppercase text-slate-700">
                Quote: {booking.quote?.status ?? "none"}
                {booking.quote?.version ? ` · v${booking.quote.version}` : ""}
              </span>
            </div>
            <div className="mt-4 grid min-w-0 gap-3 sm:grid-cols-3">
              <label className="block min-w-0 text-xs font-semibold text-slate-600">
                Vegetarian travellers
                <input
                  type="number"
                  min={0}
                  max={booking.guests}
                  step={1}
                  disabled={adminStatus !== "Contacted" && adminStatus !== "Confirmed"}
                  value={mealPreference.vegTravellers}
                  onChange={(event) =>
                    setMealDrafts((current) => ({
                      ...current,
                      [booking.id]: {
                        ...mealPreference,
                        vegTravellers: Number(event.target.value),
                        nonVegTravellers: booking.guests - Number(event.target.value),
                        setBy: "admin",
                      },
                    }))
                  }
                  className="mt-1.5 w-full min-w-0 rounded-lg border border-border bg-white px-3 py-2.5 text-sm disabled:bg-muted"
                />
              </label>
              <label className="block min-w-0 text-xs font-semibold text-slate-600">
                Non-vegetarian travellers
                <input
                  type="number"
                  min={0}
                  max={booking.guests}
                  step={1}
                  disabled={adminStatus !== "Contacted" && adminStatus !== "Confirmed"}
                  value={mealPreference.nonVegTravellers}
                  onChange={(event) =>
                    setMealDrafts((current) => ({
                      ...current,
                      [booking.id]: {
                        ...mealPreference,
                        nonVegTravellers: Number(event.target.value),
                        vegTravellers: booking.guests - Number(event.target.value),
                        setBy: "admin",
                      },
                    }))
                  }
                  className="mt-1.5 w-full min-w-0 rounded-lg border border-border bg-white px-3 py-2.5 text-sm disabled:bg-muted"
                />
              </label>
              <label className="block min-w-0 text-xs font-semibold text-slate-600 sm:col-span-1">
                Food notes
                <input
                  value={mealPreference.notes ?? ""}
                  disabled={adminStatus !== "Contacted" && adminStatus !== "Confirmed"}
                  onChange={(event) =>
                    setMealDrafts((current) => ({
                      ...current,
                      [booking.id]: {
                        ...mealPreference,
                        notes: event.target.value,
                        setBy: "admin",
                      },
                    }))
                  }
                  placeholder="Jain, no beef, allergies..."
                  className="mt-1.5 w-full min-w-0 rounded-lg border border-border bg-white px-3 py-2.5 text-sm disabled:bg-muted"
                />
              </label>
            </div>
            {mealValidation.length > 0 && (
              <p role="alert" className="mt-2 text-xs font-medium text-rose-900">
                {mealValidation.join(" ")}
              </p>
            )}
            {(mealErrors[booking.id] || mealPreviewError) && (
              <p role="alert" className="mt-2 text-xs font-medium text-rose-900">
                {mealErrors[booking.id] || mealPreviewError}
              </p>
            )}
            {mealPreview && (
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 rounded-lg bg-white p-3 text-xs">
                <span>
                  Original:{" "}
                  <strong>{money(currentQuote?.totalAmount ?? booking.totalAmount ?? 0)}</strong>
                </span>
                <span>
                  New estimate: <strong>{money(mealPreview.totalAmount)}</strong>
                </span>
                {mealPreview.totalAmount <= (currentQuote?.totalAmount ?? booking.totalAmount ?? 0) ? (
                  <span className="font-semibold text-emerald-900">
                    Saving:{" "}
                    {money((currentQuote?.totalAmount ?? booking.totalAmount ?? 0) - mealPreview.totalAmount)}
                  </span>
                ) : (
                  <span className="font-semibold text-rose-900">
                    Increase:{" "}
                    {money(mealPreview.totalAmount - (currentQuote?.totalAmount ?? booking.totalAmount ?? 0))}
                  </span>
                )}
              </div>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={adminStatus !== "Contacted" && adminStatus !== "Confirmed"}
                onClick={() => saveMealPreference(booking)}
                className="rounded-lg border border-border px-3.5 py-2.5 text-xs font-semibold text-[#142B3B] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Save meal preference
              </button>
              <button
                type="button"
                disabled={
                  (adminStatus !== "Contacted" && adminStatus !== "Confirmed") ||
                  mealValidation.length > 0
                }
                onClick={() => sendQuote(booking)}
                className="rounded-lg bg-[#142B3B] px-3.5 py-2.5 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                Send quote
              </button>
              {quoteWhatsAppHref ? (
                <a
                  href={quoteWhatsAppHref}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg bg-[#EAF5EC] px-3.5 py-2.5 text-xs font-semibold text-emerald-900"
                >
                  Send quote on WhatsApp
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="rounded-lg bg-muted px-3.5 py-2.5 text-xs font-semibold text-slate-700"
                >
                  Send quote on WhatsApp
                </button>
              )}
            </div>
          </section>
          <div className="mt-5 grid gap-x-6 gap-y-4 border-t border-border pt-4 text-sm sm:grid-cols-2 xl:grid-cols-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-700">
                Quote / meal split
              </p>
              <p className="mt-1 break-words font-medium text-[#142B3B]">
                {booking.quote?.status ?? "none"} · {booking.mealPreference?.vegTravellers ?? 0} veg /{" "}
                {booking.mealPreference?.nonVegTravellers ?? booking.guests} non-veg
              </p>
            </div>
            {booking.nights !== undefined && (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-700">
                  Stay and nearby places
                </p>
                <p className="mt-1 break-words font-medium text-[#142B3B]">
                  {booking.stayName ?? "Stay not recorded"} · {booking.nights} nights /{" "}
                  {booking.tripDays ?? booking.nights + 1} days · {booking.rooms ?? 0} room(s)
                </p>
                <p className="mt-1 break-words text-xs text-slate-700">
                  {(booking.selectedNearby ?? [])
                    .map(
                      (id) =>
                        getNearbyPlaces(
                          destinations.find((item) => item.name === booking.destination)?.id ?? "",
                        ).find((place) => place.id === id)?.name ?? id,
                    )
                    .join(", ") || "No nearby places selected"}
                </p>
              </div>
            )}
            {booking.transportMode && (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-700">
                  Transport
                </p>
                <p className="mt-1 font-medium capitalize text-[#142B3B]">
                  {booking.transportMode}
                </p>
              </div>
            )}
            {booking.estimatedBreakdown && (
              <div className="sm:col-span-2 xl:col-span-3">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-800">
                    Estimate
                  </span>
                  <span className="text-xs text-slate-700">
                    Saved at booking; rates do not recalculate
                  </span>
                </div>
                <p className="mt-2 text-xs leading-5 text-slate-600">
                  Travel {money(booking.estimatedBreakdown.travel / 83)} · Stay{" "}
                  {money(booking.estimatedBreakdown.stay / 83)} · Meals{" "}
                  {money(booking.estimatedBreakdown.meals / 83)} · Sightseeing{" "}
                  {money(booking.estimatedBreakdown.sightseeing / 83)} · Local transport{" "}
                  {money(booking.estimatedBreakdown.localTransport / 83)} · Total{" "}
                  {money(booking.estimatedBreakdown.total / 83)}
                </p>
              </div>
            )}
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-700">
                Customer name
              </p>
              <p className="mt-1 font-medium text-[#142B3B]">
                {booking.customerName || "Not provided"}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-700">
                Email
              </p>
              <p className="mt-1 break-all font-medium text-[#142B3B]">
                {booking.email || "Not provided"}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-700">
                Phone number
              </p>
              <p className="mt-1 font-medium text-[#142B3B]">
                {booking.phone ? formatForDisplay(booking.phone) : "Not provided"}
                {booking.phone && (
                  <span
                    className={`ml-2 inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      booking.phoneVerified
                        ? "bg-emerald-50 text-emerald-900"
                        : "bg-muted text-slate-700"
                    }`}
                  >
                    {booking.phoneVerified
                      ? booking.otpMode === "sms"
                        ? "Verified"
                        : "Verified (demo)"
                      : "Not verified"}
                  </span>
                )}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-700">
                Booked place / package
              </p>
              <p className="mt-1 font-medium text-[#142B3B]">
                {booking.destination} · {booking.packageTitle}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-700">
                Travel date
              </p>
              <p className="mt-1 flex items-center gap-2 font-medium text-[#142B3B]">
                <CalendarDays className="h-4 w-4 text-slate-700" />
                {formatBookingDate(booking.date)}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-700">
                Guests
              </p>
              <p className="mt-1 flex items-center gap-2 font-medium text-[#142B3B]">
                <Users className="h-4 w-4 text-slate-700" />
                {booking.guests}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-700">
                Booked date &amp; time
              </p>
              <p className="mt-1 font-medium text-[#142B3B]">
                {formatBookedAt(booking.bookedAt)}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-700">
                Total cost
              </p>
              <p className="mt-1 font-semibold text-[#142B3B]">
                {booking.totalCost || booking.price}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-700">
                Payment status
              </p>
              <p className="mt-1 break-words font-semibold text-[#142B3B]">
                {paymentStatus.replaceAll("_", " ")}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-700">
                Advance amount
              </p>
              <p className="mt-1 font-semibold text-[#142B3B]">
                {money(booking.advanceAmount ?? 0)}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-700">
                Balance amount
              </p>
              <p className="mt-1 font-semibold text-[#142B3B]">
                {money(booking.balanceAmount ?? 0)}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-700">
                UTR / reference number
              </p>
              <p className="mt-1 break-all font-medium text-[#142B3B]">
                {booking.advanceReference || "Not provided"}
              </p>
            </div>
          </div>
          <div className="mt-5 space-y-4 border-t border-border pt-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <label className="block min-w-0 flex-1 sm:max-w-sm">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-700">
                  Admin-recorded UTR (optional)
                </span>
                <input
                  type="text"
                  value={advanceReferences[booking.id] ?? ""}
                  onChange={(event) =>
                    setAdvanceReferences((current) => ({
                      ...current,
                      [booking.id]: event.target.value,
                    }))
                  }
                  placeholder="Enter reference if customer shared one"
                  className="mt-2 w-full min-w-0 rounded-xl border border-border bg-white px-3 py-2.5 text-sm text-[#142B3B]"
                />
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={
                    paymentStatus !== "advance_pending" &&
                    paymentStatus !== "advance_submitted"
                  }
                  onClick={() => markAdvanceReceived(booking)}
                  className="rounded-xl bg-[#142B3B] px-3.5 py-2.5 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  Mark advance received
                </button>
                <button
                  type="button"
                  disabled={paymentStatus !== "advance_received"}
                  onClick={() => markBalanceReceived(booking)}
                  className="rounded-xl border border-border px-3.5 py-2.5 text-xs font-semibold text-[#142B3B] disabled:cursor-not-allowed disabled:text-slate-700"
                >
                  Mark balance received
                </button>
              </div>
            </div>
            {cancellation && (
              <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <div>
                  <span className="inline-flex rounded-full bg-amber-100 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-800">
                    Cancellation {cancellation.status}
                  </span>
                  {cancellation.status === "requested" && (
                    <p className="mt-2 text-sm text-amber-900">
                      Cancellation requested · {cancellation.daysBeforeTravel} days before travel ·
                      Refund: {money(cancellation.refundAmount)}
                    </p>
                  )}
                  <p className="mt-1 break-words text-xs text-amber-900">
                    Reason: {cancellation.reason}
                  </p>
                  {cancellation.refundReference && (
                    <p className="mt-1 break-all text-xs text-amber-900">
                      Refund reference: {cancellation.refundReference}
                    </p>
                  )}
                </div>
                {cancellation.status === "requested" && (
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                    <button
                      type="button"
                      onClick={() => approveCancellation(booking)}
                      className="rounded-lg bg-[#142B3B] px-3 py-2 text-xs font-semibold text-white"
                    >
                      Approve cancellation
                    </button>
                    <button
                      type="button"
                      onClick={() => rejectCancellation(booking)}
                      className="rounded-lg border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-900"
                    >
                      Reject request
                    </button>
                  </div>
                )}
                {cancellation.refundEligible &&
                  cancellation.refundAmount > 0 &&
                  cancellation.status !== "refund_sent" && (
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                      <input
                        type="text"
                        aria-label="Optional refund UPI reference"
                        value={refundReferences[booking.id] ?? ""}
                        onChange={(event) =>
                          setRefundReferences((current) => ({
                            ...current,
                            [booking.id]: event.target.value,
                          }))
                        }
                        placeholder="Optional refund reference"
                        className="min-w-0 flex-1 rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => markRefundSent(booking)}
                        className="rounded-lg bg-amber-800 px-3 py-2 text-xs font-semibold text-white"
                      >
                        Mark refund sent
                      </button>
                    </div>
                  )}
              </div>
            )}
          </div>
          <div className="mt-5 grid gap-4 border-t border-border pt-4 sm:grid-cols-[minmax(180px,0.4fr)_minmax(0,1fr)]">
            <label className="block">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-700">
                Admin status
              </span>
              <select
                aria-label={`Admin status for ${booking.customerName || booking.id}`}
                value={pendingBookingCancellation === booking.id ? "Cancelled" : adminStatus}
                aria-describedby={!canConfirm ? `confirm-lock-${booking.id}` : undefined}
                onChange={(event) =>
                  event.target.value === "Cancelled"
                    ? updateBookingFollowUp(booking.id, { status: "Cancelled" })
                    : (setPendingBookingCancellation((current) =>
                        current === booking.id ? null : current,
                      ),
                      updateBookingFollowUp(booking.id, {
                        status: event.target.value as AdminFollowUpStatus,
                      }))
                }
                className="mt-2 w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm text-[#142B3B] outline-none focus:border-[#C5A46D]"
              >
                {ADMIN_FOLLOW_UP_STATUSES.map((status) => (
                  <option
                    key={status}
                    value={status}
                    disabled={status === "Confirmed" && !canConfirm}
                  >
                    {status}
                  </option>
                ))}
              </select>
              {pendingBookingCancellation === booking.id && (
                <div
                  className="mt-3 rounded-xl border border-red-300 bg-red-50 p-3"
                  role="alertdialog"
                  aria-label="Confirm booking cancellation"
                >
                  <p className="text-xs font-semibold leading-relaxed text-red-900">
                    Mark this booking as Cancelled in Supabase and move it to Cancelled Bookings.
                  </p>
                  <label className="mt-2 block">
                    <span className="text-[10px] font-bold uppercase tracking-wide text-red-900">
                      Cancellation reason *
                    </span>
                    <textarea
                      rows={2}
                      value={adminCancelReasons[booking.id] ?? ""}
                      onChange={(event) => {
                        const value = event.target.value;
                        setAdminCancelReasons((current) => ({ ...current, [booking.id]: value }));
                        if (value.trim()) {
                          setAdminCancelErrors((current) => ({ ...current, [booking.id]: "" }));
                        }
                      }}
                      placeholder="Enter reason for cancellation..."
                      className="mt-1 w-full rounded-lg border border-red-200 bg-white px-2.5 py-2 text-xs text-[#142B3B]"
                    />
                  </label>
                  {adminCancelErrors[booking.id] && (
                    <p role="alert" className="mt-1 text-xs font-semibold text-red-900">
                      {adminCancelErrors[booking.id]}
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={cancellingBookingId === booking.id}
                      onClick={async () => {
                        setCancellingBookingId(booking.id);
                        await cancelBookingRecord(booking, adminCancelReasons[booking.id] ?? "");
                        setCancellingBookingId(null);
                      }}
                      className="rounded-lg bg-red-700 px-3 py-2 text-xs font-bold text-white transition hover:bg-red-800 disabled:cursor-wait disabled:opacity-60"
                    >
                      {cancellingBookingId === booking.id ? (
                        <span className="inline-flex items-center gap-2">
                          <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                          Cancelling...
                        </span>
                      ) : (
                        "Confirm Cancellation"
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={cancellingBookingId === booking.id}
                      onClick={() => setPendingBookingCancellation(null)}
                      className="rounded-lg border border-red-300 bg-white px-3 py-2 text-xs font-semibold text-red-900 hover:bg-red-100 disabled:opacity-60"
                    >
                      Keep booking
                    </button>
                  </div>
                </div>
              )}
              {!canConfirm && (
                <p id={`confirm-lock-${booking.id}`} className="mt-1 text-xs text-rose-900">
                  {booking.quote?.status !== "accepted"
                    ? "Quote not accepted yet"
                    : "Advance not received yet"}
                </p>
              )}
            </label>
            <label className="block">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-700">
                Admin Follow-up Note
              </span>
              <input
                type="text"
                aria-label={`Admin Follow-up Note for ${booking.customerName || booking.id}`}
                value={adminFollowUps[booking.id]?.note ?? ""}
                onChange={(event) =>
                  updateBookingFollowUp(booking.id, { note: event.target.value })
                }
                placeholder="Record the latest customer follow-up"
                className="mt-2 w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm text-[#142B3B] outline-none focus:border-[#C5A46D]"
              />
            </label>
          </div>
        </article>
      </div>
    );
  };

  const openBooking = (destination: LuxuryDestination) => setBookingModal(destination);
  const pageHeading =
    effectiveTab === "explore"
      ? "Explore destinations"
      : effectiveTab === "packages"
        ? "Tour Packages"
        : effectiveTab === "destinations"
          ? "Destinations"
          : effectiveTab === "new-bookings"
            ? "New Bookings"
            : effectiveTab === "confirmed-trips"
              ? "Confirmed Trips"
              : effectiveTab === "cancelled-bookings"
                ? "Cancelled Bookings"
                : effectiveTab === "customer-details"
                  ? "Completed Tours"
                  : effectiveTab === "customers"
                    ? "Customers"
                    : effectiveTab === "wishlist"
                      ? "Wishlist Analytics"
                      : effectiveTab === "feedback"
                        ? "Customer Feedback"
                        : effectiveTab === "profile"
                          ? "Admin Profile"
                          : effectiveTab === "settings"
                            ? "Settings"
                            : "Dashboard";

  return (
    <AdminLayout
      activeTab={effectiveTab}
      setActiveTab={navigateTab}
      onLogout={onLogout}
      theme={theme}
      pendingBookingCount={newBookings.length}
      confirmedBookingCount={confirmedBookings.length}
      completedBookingCount={completedBookings.length}
      cancelledBookingCount={cancelledBookings.length}
      upcomingReminderCount={upcomingTripsAlerts.length}
      pageTitle={pageHeading}
    >
      <div className="mx-auto max-w-[1440px] space-y-7">
        {toast && (
          <div
            role={toastKind === "error" ? "alert" : "status"}
            className={`fixed bottom-5 right-5 z-[60] flex items-center gap-2 rounded-xl px-5 py-3 shadow-xl ${
              toastKind === "error"
                ? "border border-rose-800 bg-rose-700 text-white"
                : "border border-[#C5A46D]/40 bg-[#142B3B] text-white"
            }`}
          >
            {toastKind === "error" ? (
              <CircleAlert className="h-4 w-4" />
            ) : (
              <CheckCircle className="h-4 w-4 text-[#D9BF8C]" />
            )}
            <span className="text-sm font-medium">{toast}</span>
          </div>
        )}

        {effectiveTab === "dashboard" && (
          <section className="space-y-7">
            <UpcomingTripsAlertBanner
              alerts={upcomingTripsAlerts}
              money={money}
              onViewBookings={() => navigateTab("confirmed-trips")}
              onSelectBooking={setSelectedBookingInfo}
            />
            <div className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
              <div className="relative isolate min-h-[310px] overflow-hidden rounded-[1.75rem] bg-[#142B3B] p-7 text-white shadow-[0_25px_60px_-35px_rgba(20,43,59,0.8)] sm:p-10">
                <img
                  src={
                    LUXURY_DESTINATIONS.find((destination) => destination.id === "maldives")?.image
                  }
                  alt=""
                  onError={handleDestinationImageError}
                  className="absolute inset-0 -z-20 h-full w-full object-cover opacity-25"
                />
                <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#142B3B] via-[#142B3B]/90 to-[#142B3B]/30" />
                <svg
                  aria-hidden="true"
                  viewBox="0 0 280 280"
                  className="pointer-events-none absolute right-[-24px] top-1/2 hidden h-64 w-64 -translate-y-1/2 text-[#C5A46D]/25 lg:block"
                >
                  <circle
                    cx="140"
                    cy="140"
                    r="118"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="0.8"
                  />
                  <circle
                    cx="140"
                    cy="140"
                    r="104"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="0.5"
                  />
                  <circle
                    cx="140"
                    cy="140"
                    r="72"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="0.6"
                  />
                  <path
                    d="M140 16 153 127 264 140 153 153 140 264 127 153 16 140 127 127Z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.1"
                  />
                  <path
                    d="m140 54 9 77 77 9-77 9-9 77-9-77-77-9 77-9Z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="0.8"
                  />
                  <path
                    d="M140 22v18m0 200v18M22 140h18m200 0h18"
                    stroke="currentColor"
                    strokeWidth="1"
                  />
                  <circle cx="140" cy="140" r="5" fill="currentColor" />
                </svg>
                <div className="relative z-10 max-w-2xl lg:max-w-[56%]">
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#C5A46D]/40 bg-white/5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#E4C98F]">
                    <Sparkles className="h-3.5 w-3.5" /> The art of travelling well
                  </span>
                  <h1 className="mt-5 font-display text-3xl font-semibold leading-tight sm:text-5xl">
                    Welcome back, {adminDisplayProfile.name}.
                  </h1>
                  <p className="mt-3 max-w-lg text-sm leading-6 text-white sm:text-base">
                    Manage incoming travel bookings, follow up with customers, and track
                    top-performing destinations.
                  </p>
                  <div className="mt-7 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => navigateTab("new-bookings")}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#C5A46D] px-5 py-3 text-sm font-bold text-[#142B3B] transition hover:bg-[#D5B980]"
                    >
                      Review Booking Requests <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTab("wishlist")}
                      className="rounded-xl border border-white/25 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
                    >
                      View Top Wishlisted
                    </button>
                  </div>
                </div>
                <aside className="relative z-10 mt-8 w-full max-w-[320px] overflow-hidden rounded-2xl border border-white/15 bg-[#142B3B]/70 p-4 shadow-xl backdrop-blur-md lg:absolute lg:right-6 lg:top-1/2 lg:mt-0 lg:w-[190px] lg:-translate-y-1/2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#E4C98F]">
                      Follow-up queue
                    </p>
                    <span className="rounded-full border border-[#C5A46D]/30 px-2 py-0.5 text-[9px] font-semibold text-white">
                      {pendingFollowUps.length} pending
                    </span>
                  </div>
                  <h2 className="mt-3 font-display text-lg font-semibold leading-tight text-white">
                    {pendingFollowUps[0]?.customerName || "All caught up"}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-xs leading-5 text-white">
                    {pendingFollowUps[0]
                      ? `${pendingFollowUps[0].destination} · ${pendingFollowUps[0].packageTitle}`
                      : "New customer requests will appear here."}
                  </p>
                  {pendingFollowUps[0] ? (
                    <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-white/10 pt-3 text-[10px] text-white">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays className="h-3.5 w-3.5 text-[#E4C98F]" />
                        {formatBookingDate(pendingFollowUps[0].date)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-[#E4C98F]" />
                        {pendingFollowUps[0].guests} guests
                      </span>
                    </div>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => navigateTab("new-bookings")}
                    className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#E4C98F] transition hover:text-white"
                  >
                    Review requests
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </aside>
              </div>

              <div className="grid grid-cols-2 gap-4 xl:grid-cols-1">
                {[
                  {
                    label: "Pending Follow-ups",
                    value: pendingFollowUps.length,
                    icon: CalendarDays,
                  },
                  {
                    label: "Confirmed Trips",
                    value: confirmedTrips,
                    icon: CheckCircle,
                  },
                  {
                    label: "Total Customers",
                    value: customerDirectory.length,
                    icon: Users,
                  },
                  {
                    label: "Top Wishlisted Places",
                    value: topWishlistedPlace?.name ?? "No rankings",
                    detail: topWishlistedPlace
                      ? `${topWishlistedPlace.totalLikes.toLocaleString()} likes`
                      : "No likes yet",
                    icon: Heart,
                  },
                ].map((stat) => {
                  const Icon = stat.icon;
                  return (
                    <article
                      key={stat.label}
                      className="rounded-2xl border border-border bg-white p-4 shadow-sm sm:p-5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-700">{stat.label}</p>
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5F2EA] text-slate-700">
                          <Icon className="h-4 w-4" />
                        </span>
                      </div>
                      <p className="mt-2 truncate font-display text-3xl font-semibold text-[#142B3B]">
                        {stat.value}
                      </p>
                      {"detail" in stat && (
                        <p className="mt-1 text-xs text-slate-700">{stat.detail}</p>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>

            <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-700">
                    Operations queue
                  </p>
                  <h2 className="mt-1 font-display text-xl font-semibold text-[#142B3B]">
                    Recent Booking Requests Needing Follow-Up
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTab("new-bookings")}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-[#142B3B]"
                >
                  All new bookings <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              {pendingFollowUps.length === 0 ? (
                <p className="py-7 text-center text-sm text-slate-700">
                  No booking requests are waiting for follow-up.
                </p>
              ) : (
                <div className="divide-y divide-[#EEE9DF]">
                  {pendingFollowUps.slice(0, 5).map((booking) => (
                    <button
                      key={booking.id}
                      type="button"
                      onClick={() => {
                        setSelectedBookingId(booking.id);
                        setActiveTab("new-bookings");
                      }}
                      className="flex w-full flex-wrap items-center justify-between gap-3 py-4 text-left transition hover:bg-white"
                    >
                      <span>
                        <span className="block font-semibold text-[#142B3B]">
                          {booking.customerName || "Customer details unavailable"}
                        </span>
                        <span className="mt-1 block text-xs text-slate-700">
                          {booking.destination} · {booking.packageTitle}
                        </span>
                      </span>
                      <span className="flex items-center gap-3 text-xs text-slate-700">
                        {formatBookedAt(booking.bookedAt)}
                        <ArrowRight className="h-4 w-4 text-slate-700" />
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </section>
        )}

        {activeTab === "explore" && (
          <section className="space-y-6">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-700">
                Find your somewhere
              </p>
              <h1 className="mt-1 font-display text-3xl font-semibold text-[#142B3B]">
                Explore destinations
              </h1>
              <p className="mt-2 text-sm text-slate-700">
                A considered collection of places worth travelling for.
              </p>
            </div>
            <div className="flex flex-col gap-4 rounded-2xl border border-border bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
              <label className="relative block w-full lg:max-w-sm">
                <span className="sr-only">Search destinations</span>
                <Compass className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-700" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search a place or country"
                  className="w-full rounded-xl border border-border bg-white py-3 pl-11 pr-4 text-sm outline-none transition focus:border-[#C5A46D] focus:ring-4 focus:ring-[#C5A46D]/15"
                />
              </label>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {CATEGORY_FILTERS.map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setCategory(filter)}
                    className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition ${
                      category === filter
                        ? "bg-[#142B3B] text-white"
                        : "border border-border bg-white text-slate-600 hover:border-[#C5A46D] hover:text-[#142B3B]"
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>
            </div>
            {filteredDestinations.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-white p-10 text-center text-sm text-slate-700">
                No destinations match that search. Try another place or category.
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {filteredDestinations.map((destination) => (
                  <DestinationCard
                    key={destination.id}
                    destination={destination}
                    saved={wishlist.includes(destination.name)}
                    onToggleWishlist={() => toggleWishlist(destination.name)}
                    onBook={() => openBooking(destination)}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === "packages" && (
          <section className="space-y-6">
            <div className="overflow-hidden rounded-[1.6rem] bg-[#142B3B] p-6 text-white sm:p-8">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#E4C98F]">
                Operations catalog
              </p>
              <div className="mt-2 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                <div>
                  <h1 className="font-display text-3xl font-semibold sm:text-4xl">
                    Tour Packages
                  </h1>
                  <p className="mt-2 max-w-xl text-sm leading-6 text-white">
                    Configure stay tiers, nightly rates, and curated multi-day tour packages.
                  </p>
                </div>
                <p className="text-sm text-[#E4C98F]">
                  {filteredDestinations.length} tour packages
                </p>
              </div>
            </div>
            <AdminStaysEditor onSaved={notify} />
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <label className="sr-only" htmlFor="package-search">
                Search tour packages
              </label>
              <input
                id="package-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search tour packages"
                className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none focus:border-[#C5A46D] sm:max-w-sm"
              />
              <div className="flex gap-2 overflow-x-auto pb-1">
                {CATEGORY_FILTERS.map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setCategory(filter)}
                    className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold ${
                      category === filter
                        ? "bg-[#C5A46D] text-[#142B3B]"
                        : "border border-border bg-white text-slate-600"
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-4">
              {filteredDestinations.map((destination) => (
                <article
                  key={destination.id}
                  className="grid overflow-hidden rounded-2xl border border-border bg-white shadow-sm md:grid-cols-[260px_1fr]"
                >
                  <div className="relative min-h-52 bg-[#E8E2D6] md:min-h-0">
                    <DestinationPhoto
                      destination={destination}
                      loading="eager"
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-col justify-between gap-5 p-5 sm:p-6 md:flex-row md:items-center">
                    <div className="max-w-xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-700">
                          {destination.country}
                        </span>
                        <span className="text-slate-700">·</span>
                        <span className="text-xs text-slate-700">{destination.category}</span>
                        <span className="flex items-center gap-1 text-xs text-slate-700">
                          <Star className="h-3 w-3 fill-[#C5A46D] text-[#C5A46D]" />{" "}
                          {destination.rating.toFixed(1)}
                        </span>
                      </div>
                      <h2 className="mt-2 font-display text-2xl font-semibold text-[#142B3B]">
                        {destination.country} Signature Experience
                      </h2>
                      <p className="mt-2 text-sm leading-6 text-slate-700">{destination.desc}</p>
                    </div>
                    <div className="flex shrink-0 items-center justify-between gap-5 border-t border-border pt-4 md:block md:border-0 md:pt-0 md:text-right">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-700">
                          Starting from
                        </p>
                        <p className="mt-1 font-display text-xl font-semibold text-[#142B3B]">
                          {destination.price}
                        </p>
                      </div>
                      <p className="mt-2 text-xs font-semibold text-slate-700">
                        {destination.days}-day curated package
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {activeTab === "destinations" && (
          <section className="space-y-6">
            <div className="overflow-hidden rounded-[1.6rem] bg-[#142B3B] p-6 text-white sm:p-8">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#E4C98F]">
                Destination directory
              </p>
              <div className="mt-2 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                <div>
                  <h1 className="font-display text-3xl font-semibold sm:text-4xl">
                    Destinations
                  </h1>
                  <p className="mt-2 max-w-xl text-sm leading-6 text-white">
                    Browse curated destinations and add new places to your catalog.
                  </p>
                </div>
                <p className="text-sm text-[#E4C98F]">
                  {allCatalogDestinations.length} destinations ({customDestinations.length} custom)
                </p>
              </div>
            </div>

            <form
              onSubmit={handleAddDestination}
              className="space-y-4 rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6"
            >
              <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#142B3B]">
                    Add Destination
                  </h2>
                  <p className="mt-1 text-xs text-slate-700">
                    New destinations are saved to Supabase business settings and browser storage.
                  </p>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <label className="block text-xs font-semibold text-slate-700">
                  Destination name *
                  <input
                    type="text"
                    required
                    value={destForm.name}
                    onChange={(event) =>
                      setDestForm((current) => ({ ...current, name: event.target.value }))
                    }
                    placeholder="e.g., Coorg"
                    className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm font-normal text-[#142B3B]"
                  />
                </label>
                <label className="block text-xs font-semibold text-slate-700">
                  Country *
                  <input
                    type="text"
                    required
                    value={destForm.country}
                    onChange={(event) =>
                      setDestForm((current) => ({ ...current, country: event.target.value }))
                    }
                    placeholder="e.g., India"
                    className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm font-normal text-[#142B3B]"
                  />
                </label>
                <label className="block text-xs font-semibold text-slate-700">
                  State / Region
                  <input
                    type="text"
                    value={destForm.region}
                    onChange={(event) =>
                      setDestForm((current) => ({ ...current, region: event.target.value }))
                    }
                    placeholder="e.g., Karnataka"
                    className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm font-normal text-[#142B3B]"
                  />
                </label>
                <label className="block text-xs font-semibold text-slate-700">
                  Category
                  <select
                    value={destForm.category}
                    onChange={(event) =>
                      setDestForm((current) => ({ ...current, category: event.target.value }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm font-normal text-[#142B3B]"
                  >
                    {CATEGORY_FILTERS.filter((item) => item !== "All").map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-xs font-semibold text-slate-700">
                  Trip days
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={destForm.days}
                    onChange={(event) =>
                      setDestForm((current) => ({ ...current, days: Number(event.target.value) }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm font-normal text-[#142B3B]"
                  />
                </label>
                <label className="block text-xs font-semibold text-slate-700">
                  Image URL (optional)
                  <input
                    type="url"
                    value={destForm.image}
                    onChange={(event) =>
                      setDestForm((current) => ({ ...current, image: event.target.value }))
                    }
                    placeholder="https://..."
                    className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm font-normal text-[#142B3B]"
                  />
                </label>
              </div>
              <label className="block text-xs font-semibold text-slate-700">
                Short description *
                <textarea
                  rows={2}
                  required
                  value={destForm.blurb}
                  onChange={(event) =>
                    setDestForm((current) => ({ ...current, blurb: event.target.value }))
                  }
                  placeholder="Highlights, scenery, and key experiences..."
                  className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm font-normal text-[#142B3B]"
                />
              </label>
              {destFormError && (
                <p role="alert" className="text-xs font-semibold text-rose-900">
                  {destFormError}
                </p>
              )}
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingDestination}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#C5A46D] px-5 py-2.5 text-sm font-bold text-[#142B3B] transition hover:bg-[#D5B980] disabled:opacity-60"
                >
                  <Plus className="h-4 w-4" />
                  {savingDestination ? "Saving..." : "Add Destination"}
                </button>
              </div>
            </form>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <label className="sr-only" htmlFor="destination-catalog-search">
                Search destinations
              </label>
              <input
                id="destination-catalog-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search destinations by name, country, or region"
                className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none focus:border-[#C5A46D] sm:max-w-sm"
              />
              <div className="flex gap-2 overflow-x-auto pb-1">
                {CATEGORY_FILTERS.map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setCategory(filter)}
                    className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold ${
                      category === filter
                        ? "bg-[#C5A46D] text-[#142B3B]"
                        : "border border-border bg-white text-slate-600"
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {filteredDestinations.map((destination) => (
                <article
                  key={destination.id}
                  className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm"
                >
                  <div className="relative h-48 bg-[#E8E2D6]">
                    <DestinationPhoto
                      destination={destination}
                      loading="eager"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-[#142B3B]/85 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#E6D1A8]">
                      {destination.category}
                    </span>
                    {destination.isCustom && (
                      <button
                        type="button"
                        aria-label={`Remove ${destination.name}`}
                        onClick={() => void handleDeleteCustomDestination(destination.id)}
                        className="absolute right-3 top-3 rounded-full bg-white/95 p-2 text-rose-700 shadow hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-700">
                      <span className="font-semibold uppercase tracking-wide">
                        {destination.region ? `${destination.region}, ` : ""}
                        {destination.country}
                      </span>
                      <span>{destination.days} days</span>
                    </div>
                    <h2 className="mt-1.5 font-display text-xl font-semibold text-[#142B3B]">
                      {destination.name}
                    </h2>
                    <p className="mt-1.5 text-sm text-slate-700">{destination.desc}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {effectiveTab === "new-bookings" && (
          <section className="space-y-6">
            {selectedCustomerBooking ? (
              renderBookingDetailCard(selectedCustomerBooking, "← Back to New Bookings")
            ) : (
              <>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-700">
                    Incoming requests &amp; quotes
                  </p>
                  <h1 className="mt-1 font-display text-3xl font-semibold text-[#142B3B]">
                    New Bookings
                  </h1>
                  <p className="mt-2 text-sm text-slate-700">
                    New, pending, contacted, and quote-sent bookings awaiting confirmation. Click
                    any booking to open full details.
                  </p>
                </div>
                <div className="flex flex-wrap items-end gap-3">
                  <label className="block w-full max-w-sm">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                      Payment status
                    </span>
                    <select
                      aria-label="Payment status filter"
                      value={paymentFilter}
                      onChange={(event) =>
                        setPaymentFilter(event.target.value as "all" | PaymentStatus)
                      }
                      className="mt-1.5 w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm text-[#142B3B]"
                    >
                      <option value="all">All</option>
                      <option value="advance_pending">Advance pending</option>
                      <option value="advance_submitted">Submitted</option>
                      <option value="advance_received">Advance received</option>
                      <option value="fully_paid">Fully paid</option>
                    </select>
                  </label>
                  <button
                    type="button"
                    onClick={exportBookingsCsv}
                    disabled={allBookings.length === 0}
                    className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-[#142B3B] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Export CSV
                  </button>
                </div>
                {remoteBookingError && (
                  <p
                    role="alert"
                    className="rounded-xl border border-destructive bg-destructive/10 p-3 text-sm font-medium text-destructive"
                  >
                    Supabase bookings could not be loaded: {remoteBookingError}
                  </p>
                )}
                {newBookings.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-border bg-white p-10 text-center">
                    <CalendarDays className="mx-auto h-8 w-8 text-[#C5A46D]" />
                    <p className="mt-3 font-semibold text-[#142B3B]">
                      No new bookings waiting for confirmation
                    </p>
                    <p className="mt-1 text-sm text-slate-700">
                      Confirmed trips appear in Confirmed Trips, and completed tours appear in
                      Completed Tours.
                    </p>
                  </div>
                ) : filteredNewBookings.length === 0 ? (
                  <p className="rounded-2xl bg-white p-5 text-sm text-slate-700">
                    No new bookings match this payment status.
                  </p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {filteredNewBookings.map((booking) => {
                      const paymentStatus = getPaymentStatus(booking);
                      const customerName = booking.fullName || booking.customerName || "Customer";
                      const badgeLabel = getNewBookingBadgeLabel(booking);
                      return (
                        <button
                          key={booking.id}
                          type="button"
                          onClick={() => setSelectedBookingId(booking.id)}
                          className="flex flex-col gap-2 rounded-2xl border border-border bg-white p-4 text-left shadow-sm transition hover:border-[#C5A46D] hover:shadow-md"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono text-[11px] font-semibold text-slate-600">
                              {booking.id}
                            </span>
                            <span className="rounded-full bg-[#F5F2EA] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#142B3B]">
                              {badgeLabel}
                            </span>
                          </div>
                          <div>
                            <p className="truncate text-base font-semibold text-[#142B3B]">
                              {customerName}
                            </p>
                            <p className="truncate text-xs text-slate-700">
                              {booking.destination} · {formatDdMmYyyy(booking.date)} ·{" "}
                              {booking.guests} {booking.guests === 1 ? "guest" : "guests"}
                            </p>
                          </div>
                          <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-2.5 text-xs">
                            <span className="truncate font-semibold text-[#142B3B]">
                              {booking.totalCost || booking.price} ·{" "}
                              {paymentStatus.replaceAll("_", " ")}
                            </span>
                            <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#8A6A32]">
                              Details <ArrowRight className="h-3.5 w-3.5" />
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {effectiveTab === "confirmed-trips" && (
          <section className="space-y-6">
            {selectedCustomerBooking ? (
              renderBookingDetailCard(selectedCustomerBooking, "← Back to Confirmed Trips")
            ) : (
              <>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-700">
                    Verified departures
                  </p>
                  <h1 className="mt-1 font-display text-3xl font-semibold text-[#142B3B]">
                    Confirmed Trips
                  </h1>
                  <p className="mt-2 text-sm text-slate-700">
                    Confirmed trips sorted by days to go (ascending). Click any trip to view full
                    details.
                  </p>
                </div>
                <div className="flex flex-wrap items-end gap-3">
                  <label className="block w-full max-w-sm">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                      Payment status
                    </span>
                    <select
                      aria-label="Payment status filter"
                      value={paymentFilter}
                      onChange={(event) =>
                        setPaymentFilter(event.target.value as "all" | PaymentStatus)
                      }
                      className="mt-1.5 w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm text-[#142B3B]"
                    >
                      <option value="all">All</option>
                      <option value="advance_pending">Advance pending</option>
                      <option value="advance_submitted">Submitted</option>
                      <option value="advance_received">Advance received</option>
                      <option value="fully_paid">Fully paid</option>
                    </select>
                  </label>
                  <button
                    type="button"
                    onClick={exportBookingsCsv}
                    disabled={allBookings.length === 0}
                    className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-[#142B3B] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Export CSV
                  </button>
                </div>
                {remoteBookingError && (
                  <p
                    role="alert"
                    className="rounded-xl border border-destructive bg-destructive/10 p-3 text-sm font-medium text-destructive"
                  >
                    Supabase bookings could not be loaded: {remoteBookingError}
                  </p>
                )}
                {confirmedBookings.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-border bg-white p-10 text-center">
                    <CalendarClock className="mx-auto h-8 w-8 text-[#C5A46D]" />
                    <p className="mt-3 font-semibold text-[#142B3B]">No confirmed trips yet</p>
                    <p className="mt-1 text-sm text-slate-700">
                      Confirm bookings in New Bookings once quotes are accepted and advance payments
                      are received.
                    </p>
                  </div>
                ) : filteredConfirmedTrips.length === 0 ? (
                  <p className="rounded-2xl bg-white p-5 text-sm text-slate-700">
                    No confirmed trips match this payment status.
                  </p>
                ) : (
                  <section
                    aria-label="Confirmed Trips"
                    className="rounded-2xl border-2 border-[#C5A46D] bg-[#142B3B] p-4 text-white shadow-lg sm:p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-3">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#C5A46D] text-[#142B3B]">
                          <CalendarClock className="h-4 w-4" />
                        </span>
                        <div>
                          <h2 className="font-display text-lg font-semibold text-white">
                            Upcoming Confirmed Trips
                          </h2>
                          <p className="text-[11px] text-[#E4C98F]">
                            {filteredConfirmedTrips.length} confirmed trip
                            {filteredConfirmedTrips.length === 1 ? "" : "s"} sorted by days to go
                            (0, 1, 2, 3... ascending)
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                      {filteredConfirmedTrips.map(({ booking, daysToGo }) => {
                        const fullyPaid = isBookingFullyPaid(booking);
                        const customerName = booking.fullName || booking.customerName || "Customer";
                        const balanceSummary = fullyPaid
                          ? "Balance Paid"
                          : `Balance Pending${booking.balanceAmount ? ` · ${money(booking.balanceAmount)}` : ""}`;
                        const daysLabel =
                          daysToGo === null
                            ? "Date TBD"
                            : daysToGo === 0
                              ? "0 days to go · Starts Today"
                              : daysToGo === 1
                                ? "1 day to go · Starts Tomorrow"
                                : daysToGo > 1
                                  ? `${daysToGo} days to go`
                                  : `Started ${Math.abs(daysToGo)} day${Math.abs(daysToGo) === 1 ? "" : "s"} ago`;
                        return (
                          <button
                            key={booking.id}
                            type="button"
                            onClick={() => setSelectedBookingId(booking.id)}
                            className="flex flex-col gap-1.5 rounded-xl border border-white/15 bg-white/10 p-3.5 text-left transition hover:border-[#C5A46D] hover:bg-white/15"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <span className="inline-flex w-fit items-center rounded-full bg-amber-300 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#142B3B]">
                                {daysLabel}
                              </span>
                              <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-100">
                                Confirmed
                              </span>
                            </div>
                            <span className="truncate text-sm font-semibold text-white">
                              {customerName}
                            </span>
                            <span className="truncate text-xs text-white/85">
                              {booking.destination} · {formatDdMmYyyy(booking.date)}
                            </span>
                            <div className="mt-1 flex items-center justify-between gap-2 border-t border-white/10 pt-1.5 text-[11px] text-[#E4C98F]">
                              <span className="truncate">{balanceSummary}</span>
                              <span className="inline-flex shrink-0 items-center gap-1 font-semibold">
                                Details <ArrowRight className="h-3 w-3" />
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}
              </>
            )}
          </section>
        )}

        {effectiveTab === "cancelled-bookings" && (
          <section className="space-y-6">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-700">
                Cancelled reservations
              </p>
              <h1 className="mt-1 font-display text-3xl font-semibold text-[#142B3B]">
                Cancelled Bookings
              </h1>
              <p className="mt-2 text-sm text-slate-700">
                Compact summary of cancelled bookings, refund details, and cancellation reasons.
              </p>
            </div>
            {cancelledBookings.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-white p-10 text-center">
                <XCircle className="mx-auto h-8 w-8 text-[#C5A46D]" />
                <p className="mt-3 font-semibold text-[#142B3B]">No cancelled bookings</p>
                <p className="mt-1 text-sm text-slate-700">
                  Any cancelled booking records will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {cancelledBookings.map((booking) => {
                  const customerName = booking.fullName || booking.customerName || "Customer";
                  const phoneDisplay = booking.phone ? formatForDisplay(booking.phone) : "No phone";
                  const cancelledEntry = booking.statusHistory?.find(
                    (entry) => entry.status === "Cancelled",
                  );
                  const cancelledDateLabel = cancelledEntry?.at
                    ? formatDdMmYyyy(cancelledEntry.at)
                    : booking.cancellationRequest?.requestedAt
                      ? formatDdMmYyyy(booking.cancellationRequest.requestedAt)
                      : "Recorded";
                  const refundText = booking.cancellationRequest
                    ? booking.cancellationRequest.refundEligible
                      ? `${money(booking.cancellationRequest.refundAmount)} (${booking.cancellationRequest.status.replaceAll("_", " ")})`
                      : `No refund (${booking.cancellationRequest.status.replaceAll("_", " ")})`
                    : "No refund request";
                  const reasonText =
                    booking.cancellationReason?.trim() ||
                    booking.cancellationRequest?.reason?.trim() ||
                    "No reason recorded";
                  return (
                    <article
                      key={booking.id}
                      className="rounded-2xl border border-border bg-white p-4 shadow-sm sm:p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-slate-700">
                            {booking.id}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-rose-900">
                            <XCircle className="h-3 w-3" /> Cancelled
                          </span>
                          <span className="font-display text-lg font-semibold text-[#142B3B]">
                            {booking.destination}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedBookingInfo(booking)}
                          className="rounded-xl border border-border px-3 py-1.5 text-xs font-semibold text-[#142B3B] hover:border-[#C5A46D]"
                        >
                          View Booking Info
                        </button>
                      </div>
                      <div className="mt-3 grid gap-3 text-xs sm:grid-cols-2 xl:grid-cols-4">
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                            Customer &amp; Phone
                          </p>
                          <p className="mt-0.5 font-semibold text-[#142B3B]">{customerName}</p>
                          <p className="text-slate-700">{phoneDisplay}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                            Dates
                          </p>
                          <p className="mt-0.5 font-medium text-[#142B3B]">
                            Travel: {formatDdMmYyyy(booking.date)}
                          </p>
                          <p className="text-slate-700">Cancelled: {cancelledDateLabel}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                            Refund
                          </p>
                          <p className="mt-0.5 font-semibold text-[#142B3B]">{refundText}</p>
                          <p className="text-slate-700">
                            Total: {booking.totalCost || booking.price}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                            Reason
                          </p>
                          <p className="mt-0.5 break-words text-[#142B3B]">{reasonText}</p>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {activeTab === "customer-details" && (
          <section className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-700">
                  Completed tours archive
                </p>
                <h1 className="mt-1 font-display text-3xl font-semibold text-[#142B3B]">
                  Completed Tours
                </h1>
                <p className="mt-2 text-sm text-slate-700">
                  Permanent record of completed tours, full customer profiles, travel dates, and settled payments.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 text-right">
                <div className="rounded-2xl border border-border bg-white px-4 py-2.5 shadow-sm">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
                    Completed tours
                  </p>
                  <p className="mt-0.5 font-display text-2xl font-semibold text-[#142B3B]">
                    {completedBookings.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-border bg-white px-4 py-2.5 shadow-sm">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
                    Total collected
                  </p>
                  <p className="mt-0.5 font-display text-2xl font-semibold text-[#142B3B]">
                    {money(
                      completedBookings.reduce(
                        (sum, booking) => sum + getBookingPaidAmount(booking),
                        0,
                      ),
                    )}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-white p-4 shadow-sm">
              <label className="relative block w-full max-w-lg">
                <span className="sr-only">Search completed customers and tours</span>
                <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-700" />
                <input
                  type="search"
                  value={customerDetailsSearch}
                  onChange={(event) => setCustomerDetailsSearch(event.target.value)}
                  placeholder="Search by customer name, email, phone, destination, or booking ID"
                  className="w-full rounded-xl border border-border bg-white py-2.5 pl-11 pr-4 text-sm text-[#142B3B] outline-none transition focus:border-[#C5A46D] focus:ring-4 focus:ring-[#C5A46D]/15"
                />
              </label>
            </div>

            {completedBookings.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-white p-10 text-center">
                <FolderCheck className="mx-auto h-8 w-8 text-[#C5A46D]" />
                <p className="mt-3 font-semibold text-[#142B3B]">No completed tours yet</p>
                <p className="mt-1 text-sm text-slate-700">
                  Trips move here automatically once their end date passes and both advance and balance payments are received, or when marked Completed.
                </p>
              </div>
            ) : filteredCompletedBookings.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-white p-8 text-center">
                <p className="font-semibold text-[#142B3B]">
                  No completed customer records match your search.
                </p>
                <button
                  type="button"
                  onClick={() => setCustomerDetailsSearch("")}
                  className="mt-3 rounded-xl border border-border px-4 py-2 text-xs font-semibold text-[#142B3B] hover:bg-[#F5F2EA]"
                >
                  Clear search
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredCompletedBookings.map((booking) => {
                  const paymentStatus = getPaymentStatus(booking);
                  const fullName = booking.fullName || booking.customerName || "Not provided";
                  const endDate = getTripEndDate(booking.date, {
                    nights: booking.nights,
                    tripDays: booking.tripDays,
                  });
                  const paidAmount = getBookingPaidAmount(booking);
                  const paidLabel =
                    isBookingFullyPaid(booking) &&
                    paidAmount === 0 &&
                    (booking.totalCost || booking.price)
                      ? booking.totalCost || booking.price
                      : money(paidAmount);
                  const completedEntry = [...(booking.statusHistory ?? [])]
                    .reverse()
                    .find((entry) => entry.status === "Completed");
                  const note = adminFollowUps[booking.id]?.note;
                  const travelDateRange =
                    endDate && endDate !== booking.date
                      ? `${formatBookingDate(booking.date)} – ${formatBookingDate(endDate)}`
                      : formatBookingDate(booking.date);

                  return (
                    <article
                      key={booking.id}
                      className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6"
                    >
                      <div className="flex flex-col gap-4 border-b border-border pb-4 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-slate-700">
                              {booking.id}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-900">
                              <CheckCircle className="h-3 w-3" /> Completed
                            </span>
                            <span className="rounded-full bg-[#F5F2EA] px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-700">
                              {paymentStatus.replaceAll("_", " ")}
                            </span>
                          </div>
                          <h2 className="mt-2 font-display text-xl font-semibold text-[#142B3B]">
                            {fullName}
                          </h2>
                          <p className="mt-0.5 text-sm font-medium text-slate-700">
                            {booking.destination} · {booking.packageTitle}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {booking.phone && (
                            <a
                              href={`tel:${booking.phone.replace(/[^\d+]/g, "")}`}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3.5 py-2 text-xs font-semibold text-[#142B3B] transition hover:border-[#C5A46D]"
                            >
                              <Phone className="h-3.5 w-3.5" /> Call
                            </a>
                          )}
                          {booking.email && (
                            <a
                              href={`mailto:${booking.email}`}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3.5 py-2 text-xs font-semibold text-[#142B3B] transition hover:border-[#C5A46D]"
                            >
                              <Mail className="h-3.5 w-3.5" /> Email
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="mt-4 grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2 xl:grid-cols-3">
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-700">
                            Full name
                          </p>
                          <p className="mt-1 font-medium text-[#142B3B]">{fullName}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-700">
                            Email
                          </p>
                          <p className="mt-1 break-all font-medium text-[#142B3B]">
                            {booking.email || "Not provided"}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-700">
                            Phone
                          </p>
                          <p className="mt-1 font-medium text-[#142B3B]">
                            {booking.phone ? formatForDisplay(booking.phone) : "Not provided"}
                            {booking.phone && booking.phoneVerified && (
                              <span className="ml-2 inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-900">
                                {booking.otpMode === "sms" ? "Verified" : "Verified (demo)"}
                              </span>
                            )}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-700">
                            Destination
                          </p>
                          <p className="mt-1 font-medium text-[#142B3B]">
                            {booking.destination}
                            {booking.stayName ? ` · ${booking.stayName}` : ""}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-700">
                            Travel dates
                          </p>
                          <p className="mt-1 flex items-center gap-2 font-medium text-[#142B3B]">
                            <CalendarDays className="h-4 w-4 shrink-0 text-slate-700" />
                            <span>
                              {travelDateRange}
                              {booking.guests ? ` · ${booking.guests} guest${booking.guests === 1 ? "" : "s"}` : ""}
                            </span>
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-700">
                            Total paid amount
                          </p>
                          <p className="mt-1 font-semibold text-[#142B3B]">
                            {paidLabel}
                            {typeof booking.totalAmount === "number" &&
                              booking.totalAmount > paidAmount && (
                                <span className="ml-1.5 text-xs font-normal text-slate-700">
                                  (of {money(booking.totalAmount)})
                                </span>
                              )}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-700">
                            Completion status
                          </p>
                          <p className="mt-1 font-medium text-emerald-900">
                            Completed
                            {completedEntry?.at ? ` · ${formatBookedAt(completedEntry.at)}` : ""}
                          </p>
                        </div>
                        {note && (
                          <div className="sm:col-span-2">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-700">
                              Admin note
                            </p>
                            <p className="mt-1 text-sm text-slate-700">{note}</p>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {activeTab === "customers" && (
          <section className="space-y-6">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-700">
                Registered customer directory
              </p>
              <h1 className="mt-1 font-display text-3xl font-semibold text-[#142B3B]">Customers</h1>
              <p className="mt-2 text-sm text-slate-700">
                Customer records and booking contacts saved from the public website.
              </p>
            </div>
            {customerDirectory.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-white p-10 text-center">
                <Users className="mx-auto h-8 w-8 text-[#C5A46D]" />
                <p className="mt-3 font-semibold text-[#142B3B]">No registered customers yet</p>
                <p className="mt-1 text-sm text-slate-700">
                  Customer details will appear here after a website booking.
                </p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
                <div className="hidden grid-cols-[minmax(0,1.3fr)_minmax(0,1.2fr)_minmax(0,1fr)_auto] gap-4 border-b border-border bg-white px-5 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-700 md:grid">
                  <span>Customer</span>
                  <span>Contact</span>
                  <span>Registered</span>
                  <span>Bookings</span>
                </div>
                <div className="divide-y divide-[#EEE9DF]">
                  {customerDirectory.map((customer) => (
                    <article
                      key={customer.email || customer.phone}
                      className="grid gap-3 px-5 py-4 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1.2fr)_minmax(0,1fr)_auto] md:items-center md:gap-4"
                    >
                      <div>
                        <h2 className="font-semibold text-[#142B3B]">{customer.name}</h2>
                        <p className="mt-1 text-xs text-slate-700">
                          {customer.email || "Email not provided"}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                        {customer.phone ? (
                          <a
                            href={`tel:${customer.phone.replace(/[^\d+]/g, "")}`}
                            className="inline-flex items-center gap-1.5 hover:text-slate-700"
                          >
                            <Phone className="h-3.5 w-3.5" />
                            {formatForDisplay(customer.phone)}
                            <span
                              className={`ml-2 inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                customer.phoneVerified
                                  ? "bg-emerald-50 text-emerald-900"
                                  : "bg-muted text-slate-700"
                              }`}
                            >
                              {customer.phoneVerified
                                ? customer.otpMode === "sms"
                                  ? "Verified"
                                  : "Verified (demo)"
                                : "Not verified"}
                            </span>
                          </a>
                        ) : (
                          <span>Phone not provided</span>
                        )}
                      </div>
                      <p className="text-xs text-slate-700">
                        {customer.signedUpAt ? formatBookedAt(customer.signedUpAt) : "Not recorded"}
                      </p>
                      <p className="text-sm font-semibold text-[#142B3B]">
                        {customer.bookingCount}
                      </p>
                    </article>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {activeTab === "wishlist" && (
          <section className="space-y-6" aria-live="polite">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-700">
                Live public wishlist ranking
              </p>
              <h1 className="mt-1 font-display text-3xl font-semibold text-[#142B3B]">
                Wishlist Analytics
              </h1>
              <p className="mt-2 text-sm text-slate-700">
                Top 10 destinations by current likes. Ties are ordered by which destination reached
                its current count first.
              </p>
            </div>
            <div className="space-y-3">
              {wishlistLeaderboard.map((entry, index) => {
                const rank = index + 1;
                const rankWidth = ((10 - rank + 1) / 10) * 100;
                return (
                  <article
                    key={entry.id}
                    className="grid gap-4 rounded-2xl border border-border bg-white p-4 shadow-sm sm:grid-cols-[4rem_7rem_minmax(0,1fr)_auto] sm:items-center"
                  >
                    <div
                      aria-label={`Rank ${rank}`}
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl font-display text-lg font-bold ${rank === 1 ? "bg-[#C5A46D] text-[#142B3B]" : "bg-[#F5F2EA] text-slate-700"}`}
                    >
                      #{rank}
                    </div>
                    <div className="h-24 overflow-hidden rounded-xl bg-[#F5F2EA] sm:h-20">
                      {entry.image ? (
                        <img
                          src={entry.image}
                          alt={`${entry.name} destination`}
                          loading="lazy"
                          onError={handleDestinationImageError}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-slate-700">
                          <MapPin className="h-7 w-7" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-xl font-semibold text-[#142B3B]">
                        {entry.name}
                      </h2>
                      <p className="mt-1 text-sm text-slate-700">
                        {entry.country} · {entry.category}
                      </p>
                      <div
                        role="progressbar"
                        aria-label={`Rank position ${rank} of 10`}
                        aria-valuemin={1}
                        aria-valuemax={10}
                        aria-valuenow={rank}
                        className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#F5F2EA]"
                      >
                        <div
                          className="h-full rounded-full bg-[#C5A46D] transition-[width]"
                          style={{ width: `${rankWidth}%` }}
                        />
                      </div>
                    </div>
                    <div className="flex items-baseline gap-2 sm:block sm:text-right">
                      <p className="font-display text-3xl font-semibold text-[#142B3B]">
                        {entry.totalLikes.toLocaleString()}
                      </p>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                        {entry.totalLikes === 1 ? "like" : "likes"}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {activeTab === "feedback" && <AdminCustomerFeedback />}

        {activeTab === "profile" && (
          <section className="space-y-6">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-700">
                Account management
              </p>
              <h1 className="mt-1 font-display text-3xl font-semibold text-[#142B3B]">
                Admin Profile
              </h1>
              <p className="mt-2 text-sm text-slate-700">
                Manage the administrator details for the Wanderworldz operations portal.
              </p>
            </div>
            <div className="grid gap-6 xl:grid-cols-[minmax(260px,0.8fr)_minmax(0,1.2fr)]">
              <div className="space-y-5">
                <section className="rounded-2xl bg-[#142B3B] p-6 text-white shadow-lg">
                  <div className="flex items-center gap-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#C5A46D] text-2xl font-bold text-[#142B3B]">
                      {(adminDisplayProfile.name || "").trim().charAt(0).toUpperCase() || "W"}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#E4C98F]">
                        Administrator
                      </p>
                      <h2 className="mt-1 truncate font-display text-xl font-semibold">
                        {adminDisplayProfile.name}
                      </h2>
                      <p className="mt-1 truncate text-sm text-white">{adminDisplayProfile.email}</p>
                    </div>
                  </div>
                  <div className="mt-6 flex items-center gap-2 border-t border-white/10 pt-4 text-xs text-white">
                    <ShieldCheck className="h-4 w-4 text-[#E4C98F]" />
                    Administrator account information
                  </div>
                </section>
                <section className="rounded-2xl border border-border bg-white p-5">
                  <h2 className="font-semibold text-[#142B3B]">Contact details</h2>
                  <div className="mt-4 space-y-4 text-sm">
                    <p className="flex items-start gap-3 text-slate-600">
                      <Mail className="mt-0.5 h-4 w-4 shrink-0 text-slate-700" />
                      {adminDisplayProfile.email}
                    </p>
                    <p className="flex items-start gap-3 text-slate-600">
                      <Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-700" />
                      {formatForDisplay(adminDisplayProfile.phone.trim() || ADMIN_FALLBACK_PHONE)}
                    </p>
                  </div>
                </section>
              </div>
              <form
                noValidate
                onSubmit={saveProfileChanges}
                className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-7"
              >
                <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-[#142B3B]">
                      Personal information
                    </h2>
                    <p className="mt-1 text-sm text-slate-700">
                      Keep your details accurate and up to date.
                    </p>
                  </div>
                  {!isProfileEditing && (
                    <button
                      type="button"
                      onClick={startProfileEditing}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-[#F5F2EA]"
                    >
                      <Pencil className="h-4 w-4" /> Edit profile
                    </button>
                  )}
                </div>
                <div className="mt-5 space-y-4">
                  {(
                    [
                      {
                        field: "name",
                        label: "Full Name",
                        id: "profile-full-name",
                        type: "text",
                        autoComplete: "name",
                      },
                      {
                        field: "email",
                        label: "Email Address",
                        id: "profile-email",
                        type: "email",
                        autoComplete: "email",
                      },
                    ] as const
                  ).map(({ field, label, id, type, autoComplete }) => (
                    <div key={field}>
                      <label htmlFor={id} className="text-sm font-semibold text-slate-700">
                        {label}
                      </label>
                      <input
                        id={id}
                        type={type}
                        autoComplete={autoComplete}
                        value={isProfileEditing ? profileDraft[field] : adminDisplayProfile[field]}
                        onChange={(event) => updateProfileDraft(field, event.target.value)}
                        disabled={!isProfileEditing}
                        aria-invalid={!!profileErrors[field]}
                        aria-describedby={profileErrors[field] ? `${id}-error` : undefined}
                        className="mt-2 w-full rounded-xl border border-border bg-white px-4 py-3 text-sm text-[#142B3B] outline-none focus:border-[#C5A46D] focus:ring-4 focus:ring-[#C5A46D]/15 disabled:cursor-not-allowed disabled:text-slate-700"
                      />
                      {profileErrors[field] && (
                        <p
                          id={`${id}-error`}
                          role="alert"
                          className="mt-1.5 text-xs font-medium text-rose-900"
                        >
                          {profileErrors[field]}
                        </p>
                      )}
                    </div>
                  ))}
                  <div>
                    <label htmlFor="profile-phone" className="text-sm font-semibold text-slate-700">
                      Phone Number
                    </label>
                    <div className="mt-2">
                      <PhoneInput
                        id="profile-phone"
                        value={
                          readStoredPhone(
                            profileDraft.phone.trim() || ADMIN_FALLBACK_PHONE,
                            profileDraft.phoneCountryCode,
                          ).nationalNumber
                        }
                        countryCode={profileDraft.phoneCountryCode}
                        disabled={!isProfileEditing}
                        onChange={({ countryCode, nationalNumber }) => {
                          setProfileDraft((current) => ({
                            ...current,
                            phone: nationalNumber,
                            phoneCountryCode: countryCode,
                          }));
                          setProfileErrors((current) => ({ ...current, phone: undefined }));
                        }}
                      />
                    </div>
                    {profileErrors.phone && (
                      <p
                        id="profile-phone-error"
                        role="alert"
                        className="mt-1.5 text-xs font-medium text-rose-900"
                      >
                        {profileErrors.phone}
                      </p>
                    )}
                  </div>
                </div>
                {isProfileEditing && (
                  <div className="mt-6 flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-end">
                    <button
                      type="button"
                      onClick={discardProfileChanges}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-white"
                    >
                      <RotateCcw className="h-4 w-4" /> Discard changes
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C5A46D] px-5 py-2.5 text-sm font-bold text-[#142B3B] transition hover:bg-[#D5B980]"
                    >
                      <Save className="h-4 w-4" /> Save changes
                    </button>
                  </div>
                )}
              </form>
            </div>
          </section>
        )}

        {activeTab === "settings" && (
          <section className="space-y-6">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-700">
                Operations &amp; payment rules
              </p>
              <h1 className="mt-1 font-display text-3xl font-semibold text-[#142B3B]">
                Settings
              </h1>
              <p className="mt-2 text-sm text-slate-700">
                Preferences and payment rules are synced with Supabase.
              </p>
            </div>
            <form
              onSubmit={async (event) => {
                event.preventDefault();
                setSavingSettings(true);
                try {
                  const policy =
                    settingsDraft.cancellationPolicy.trim() || DEFAULT_CANCELLATION_POLICY;
                  const saved = await saveSettings({
                    upiId: settingsDraft.upiId.trim(),
                    advancePercent: Math.min(100, Math.max(10, Number(settingsDraft.advancePercent) || 75)),
                    freeCancellationCutoffDays: Math.min(
                      30,
                      Math.max(0, Number(settingsDraft.freeCancellationCutoffDays) || 0),
                    ),
                    refundPercent: Math.min(100, Math.max(0, Number(settingsDraft.refundPercent) || 0)),
                    cancellationPolicy: policy,
                  });
                  setSettingsDraft((current) => ({ ...current, cancellationPolicy: policy }));
                  if (saved) {
                    notify("Settings saved.");
                  } else {
                    notify(saveError || "Settings saved locally; Supabase sync reported an error.", "error");
                  }
                } finally {
                  setSavingSettings(false);
                }
              }}
              className="space-y-6 rounded-2xl border border-border bg-white p-6 shadow-sm"
            >
              <div>
                <h2 className="font-display text-xl font-semibold text-[#142B3B]">Appearance</h2>
                <div className="mt-3 flex gap-3">
                  {(["light", "dark"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      aria-pressed={theme === mode}
                      onClick={() => setTheme(mode)}
                      className={`rounded-xl border px-4 py-2 text-sm font-semibold capitalize transition ${
                        theme === mode
                          ? "border-[#142B3B] bg-[#142B3B] text-white"
                          : "border-border bg-white text-slate-700 hover:bg-[#F5F2EA]"
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid gap-4 border-t border-border pt-6 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-slate-700">
                  UPI ID
                  <input
                    type="text"
                    value={settingsDraft.upiId}
                    onChange={(event) =>
                      setSettingsDraft((current) => ({ ...current, upiId: event.target.value }))
                    }
                    placeholder="merchant@upi"
                    className="mt-2 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-[#142B3B]"
                  />
                </label>
                <label className="block text-sm font-semibold text-slate-700">
                  Advance percentage (%)
                  <input
                    type="number"
                    min={10}
                    max={100}
                    value={settingsDraft.advancePercent}
                    onChange={(event) =>
                      setSettingsDraft((current) => ({
                        ...current,
                        advancePercent: Number(event.target.value),
                      }))
                    }
                    className="mt-2 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-[#142B3B]"
                  />
                </label>
                <label className="block text-sm font-semibold text-slate-700">
                  Free cancellation cutoff (days)
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={settingsDraft.freeCancellationCutoffDays}
                    onChange={(event) =>
                      setSettingsDraft((current) => ({
                        ...current,
                        freeCancellationCutoffDays: Number(event.target.value),
                      }))
                    }
                    className="mt-2 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-[#142B3B]"
                  />
                </label>
                <label className="block text-sm font-semibold text-slate-700">
                  Refund percentage (%)
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={settingsDraft.refundPercent}
                    onChange={(event) =>
                      setSettingsDraft((current) => ({
                        ...current,
                        refundPercent: Number(event.target.value),
                      }))
                    }
                    className="mt-2 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-[#142B3B]"
                  />
                </label>
              </div>
              <div className="border-t border-border pt-6">
                <label className="block text-sm font-semibold text-slate-700">
                  Cancellation and refund policy
                  <textarea
                    rows={3}
                    value={settingsDraft.cancellationPolicy}
                    onChange={(event) =>
                      setSettingsDraft((current) => ({
                        ...current,
                        cancellationPolicy: event.target.value,
                      }))
                    }
                    className="mt-2 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-[#142B3B]"
                  />
                </label>
              </div>
              <div className="flex justify-end border-t border-border pt-5">
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#C5A46D] px-5 py-2.5 text-sm font-bold text-[#142B3B] transition hover:bg-[#D5B980] disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {savingSettings ? "Saving..." : "Save settings"}
                </button>
              </div>
            </form>
          </section>
        )}
      </div>

      {selectedBookingInfo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Booking Info"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#142B3B]/65 p-4 backdrop-blur-sm"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <p className="font-mono text-xs font-semibold text-slate-700">
                  {selectedBookingInfo.id}
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-[#142B3B]">
                  Booking Info · {selectedBookingInfo.destination}
                </h2>
                <p className="mt-1 text-sm text-slate-700">{selectedBookingInfo.packageTitle}</p>
              </div>
              <button
                type="button"
                aria-label="Close booking info"
                onClick={() => setSelectedBookingInfo(null)}
                className="rounded-xl border border-border p-2 text-slate-700 hover:bg-[#F5F2EA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
                  Customer name
                </dt>
                <dd className="mt-1 font-semibold text-[#142B3B]">
                  {selectedBookingInfo.fullName || selectedBookingInfo.customerName || "Not provided"}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
                  Status
                </dt>
                <dd className="mt-1 font-semibold text-[#142B3B]">
                  {getAdminStatus(selectedBookingInfo.id)} ·{" "}
                  {getPaymentStatus(selectedBookingInfo).replaceAll("_", " ")}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
                  Email
                </dt>
                <dd className="mt-1 break-all font-medium text-[#142B3B]">
                  {selectedBookingInfo.email || "Not provided"}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
                  Phone
                </dt>
                <dd className="mt-1 font-medium text-[#142B3B]">
                  {selectedBookingInfo.phone
                    ? formatForDisplay(selectedBookingInfo.phone)
                    : "Not provided"}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
                  Travel date
                </dt>
                <dd className="mt-1 font-medium text-[#142B3B]">
                  {formatDdMmYyyy(selectedBookingInfo.date)} · {selectedBookingInfo.guests}{" "}
                  {selectedBookingInfo.guests === 1 ? "guest" : "guests"}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
                  Total / Advance / Balance
                </dt>
                <dd className="mt-1 font-semibold text-[#142B3B]">
                  {selectedBookingInfo.totalCost || selectedBookingInfo.price} · Adv{" "}
                  {money(selectedBookingInfo.advanceAmount ?? 0)} · Bal{" "}
                  {money(selectedBookingInfo.balanceAmount ?? 0)}
                </dd>
              </div>
              {selectedBookingInfo.stayName && (
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
                    Stay
                  </dt>
                  <dd className="mt-1 font-medium text-[#142B3B]">
                    {selectedBookingInfo.stayName}
                    {selectedBookingInfo.stayTier ? ` (${selectedBookingInfo.stayTier})` : ""}
                  </dd>
                </div>
              )}
              {selectedBookingInfo.transportMode && (
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
                    Transport
                  </dt>
                  <dd className="mt-1 font-medium capitalize text-[#142B3B]">
                    {selectedBookingInfo.transportMode}
                  </dd>
                </div>
              )}
              {(selectedBookingInfo.cancellationReason ||
                selectedBookingInfo.cancellationRequest?.reason) && (
                <div className="sm:col-span-2">
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
                    Cancellation reason
                  </dt>
                  <dd className="mt-1 text-rose-900">
                    {selectedBookingInfo.cancellationReason ||
                      selectedBookingInfo.cancellationRequest?.reason}
                  </dd>
                </div>
              )}
              {adminFollowUps[selectedBookingInfo.id]?.note && (
                <div className="sm:col-span-2">
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
                    Follow-up note
                  </dt>
                  <dd className="mt-1 text-slate-700">
                    {adminFollowUps[selectedBookingInfo.id]?.note}
                  </dd>
                </div>
              )}
            </dl>
            <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-border pt-4">
              <button
                type="button"
                onClick={() => setSelectedBookingInfo(null)}
                className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-[#F5F2EA]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const status = getAdminStatus(selectedBookingInfo.id);
                  const targetTab: AdminTab =
                    status === "Cancelled"
                      ? "cancelled-bookings"
                      : status === "Confirmed"
                        ? "confirmed-trips"
                        : "new-bookings";
                  setSelectedBookingId(status === "Cancelled" ? null : selectedBookingInfo.id);
                  setSelectedBookingInfo(null);
                  setActiveTab(targetTab);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[#142B3B] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#24465A]"
              >
                Manage booking <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {bookingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#142B3B]/65 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleConfirmBooking}
            className="w-full max-w-lg space-y-5 rounded-3xl bg-white p-6 shadow-2xl sm:p-8"
          >
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-700">
                Reserve your escape
              </p>
              <h2 className="mt-1 font-display text-2xl font-semibold text-[#142B3B]">
                {bookingModal.name}
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-700">{bookingModal.desc}</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="booking-date" className="text-xs font-semibold text-slate-600">
                  Travel date
                </label>
                <input
                  id="booking-date"
                  type="date"
                  value={tripDate}
                  onChange={(event) => setTripDate(event.target.value)}
                  className="mt-2 w-full rounded-xl border border-border px-3 py-3 text-sm outline-none focus:border-[#C5A46D]"
                  required
                />
              </div>
              <div>
                <label htmlFor="booking-guests" className="text-xs font-semibold text-slate-600">
                  Number of guests
                </label>
                <input
                  id="booking-guests"
                  type="number"
                  min={1}
                  max={10}
                  value={guests}
                  onChange={(event) => setGuests(Number(event.target.value))}
                  className="mt-2 w-full rounded-xl border border-border px-3 py-3 text-sm outline-none focus:border-[#C5A46D]"
                  required
                />
              </div>
            </div>
            <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setBookingModal(null)}
                className="rounded-xl border border-border px-4 py-3 text-sm font-semibold text-slate-600"
              >
                Keep exploring
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#142B3B] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#24465A]"
              >
                Confirm · {bookingModal.price}
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
};
