import {
  BOOKINGS_CHANGED_EVENT,
  ADMIN_BOOKINGS_CHANGED_EVENT,
  readAdminSettings,
  splitPaymentAmount,
  type PaymentStatus,
} from "@/lib/booking-payments";
import { createAdminNotification } from "@/lib/admin-notifications";
import { toE164 } from "@/lib/phone";
import type { OtpMode } from "@/lib/otp";
import type { EstimatedBreakdown, EstimateTransport, TripEstimateInput } from "@/lib/trip-estimate";
import type { PackageRates } from "@/data/package-rates";
import type { StayTier } from "@/data/stays";
import { getPaymentStatus } from "@/lib/booking-payments";
import { cleanBookingArray, markBookingDeleted } from "@/lib/deleted-bookings";
import {
  getCachedSupabaseBooking,
  insertCustomerBooking,
  persistAdminBookingChanges,
} from "@/lib/supabase-bookings";

export type MealPreference = {
  vegTravellers: number;
  nonVegTravellers: number;
  notes?: string;
  setBy: "default" | "customer" | "admin";
  setAt?: string;
};

export type BookingQuote = {
  status: "none" | "sent" | "accepted";
  version: number;
  sentAt?: string;
  acceptedAt?: string;
  hasUnread?: boolean;
  customerMessage?: string;
  totalAmount: number;
  advanceAmount: number;
  balanceAmount: number;
  breakdown: EstimatedBreakdown;
  rates: PackageRates;
};

export type BookingQuoteHistory = BookingQuote[];

export interface CustomerRecord {
  name: string;
  email: string;
  phone: string;
  phoneCountryCode?: string;
  phoneVerified?: boolean;
  phoneVerifiedAt?: string;
  otpMode?: OtpMode;
  signedUpAt: string;
}

export interface CustomerBookingRecord {
  id: string;
  databaseId?: string;
  userId?: string;
  destinationId?: string;
  destination: string;
  packageTitle: string;
  date: string;
  guests: number;
  price: string;
  totalCost: string;
  status: "Confirmed" | "Upcoming" | "Completed" | "Cancelled";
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
  estimateInput?: Omit<TripEstimateInput, "rates" | "travellers" | "transport"> & {
    transport: string;
  };
  mealPreference?: MealPreference;
  quote?: BookingQuote;
  quoteHistory?: BookingQuoteHistory;
  fullName?: string;
  customerName: string;
  email: string;
  phone: string;
  phoneCountryCode?: string;
  phoneVerified?: boolean;
  phoneVerifiedAt?: string;
  otpMode?: OtpMode;
  bookedAt: string;
}

export type CancellationRequest = {
  requestedAt: string;
  daysBeforeTravel: number;
  refundEligible: boolean;
  refundAmount: number;
  reason: string;
  status: "requested" | "approved" | "rejected" | "refund_sent";
  refundSentAt?: string;
  refundReference?: string;
};

export interface CustomerBookingDetails {
  name: string;
  email: string;
  phone: string;
  phoneCountryCode: string;
  phoneVerified: boolean;
  phoneVerifiedAt: string;
  otpMode: OtpMode;
  date: string;
  guests: number;
  policyAcceptedAt: string;
}

function readStorageArray<T>(key: string): T[] {
  const saved = localStorage.getItem(key);
  if (!saved) return [];

  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed)) {
    throw new Error(`Saved ${key} data must be an array.`);
  }
  return parsed as T[];
}

type CustomerBookingInput = {
  customer: CustomerBookingDetails;
  destination: string;
  packageTitle: string;
  date: string;
  guests: number;
  totalCost: string;
  totalAmount: number;
  displayCurrencyRate: number;
  destinationId?: string;
  tripPackage?: {
    nights: number;
    tripDays: number;
    rooms: number;
    selectedNearby: string[];
    stayOptionId: string;
    stayName: string;
    stayArea: string;
    stayTier: StayTier;
    pricePerNightAtBooking: number;
    priceSource: "estimate";
    transportMode: EstimateTransport;
    estimatedBreakdown: EstimatedBreakdown;
    ratesSnapshot: PackageRates;
    estimateInput: Omit<TripEstimateInput, "rates" | "travellers">;
  };
};

function buildCustomerBookingRecord({
  customer,
  destination,
  packageTitle,
  date,
  guests,
  totalCost,
  totalAmount,
  displayCurrencyRate,
  destinationId,
  tripPackage,
}: CustomerBookingInput): CustomerBookingRecord {
  const now = new Date().toISOString();
  const settings = readAdminSettings();
  const advancePercent = settings.advancePercent;
  const refundCutoffDays = settings.freeCancellationCutoffDays;
  const refundPercent = settings.refundPercent;
  const split = splitPaymentAmount(totalAmount, advancePercent, displayCurrencyRate);
  const booking: CustomerBookingRecord = {
    id: `WWZ-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    ...(destinationId ? { destinationId } : {}),
    destination,
    packageTitle,
    date,
    guests,
    price: totalCost,
    totalCost,
    status: "Upcoming",
    totalAmount: split.totalAmount,
    advanceAmount: split.advanceAmount,
    balanceAmount: split.balanceAmount,
    ...(tripPackage ?? {}),
    mealPreference: {
      vegTravellers: 0,
      nonVegTravellers: guests,
      setBy: "default",
    },
    quote: {
      status: "none",
      version: 0,
      totalAmount: split.totalAmount,
      advanceAmount: split.advanceAmount,
      balanceAmount: split.balanceAmount,
      breakdown: tripPackage?.estimatedBreakdown ?? {
        travel: 0,
        stay: 0,
        meals: 0,
        sightseeing: 0,
        localTransport: 0,
        serviceCharge: 0,
        total: 0,
        rooms: tripPackage?.rooms ?? Math.ceil(guests / 2),
        tripDays: tripPackage?.tripDays ?? 1,
        vehicles: Math.ceil(guests / 4),
        localVehicleDays: 0,
        costIndex: 1,
        mealSplit: { vegTravellers: 0, nonVegTravellers: guests },
      },
      rates: tripPackage?.ratesSnapshot ?? {
        vegMealsPerPersonPerDay: { Budget: 500, Comfort: 900, Premium: 1800 },
        nonVegPremiumPercent: 20,
        sightseeingPerPersonPerDay: 400,
        localVehiclePerDay: 2500,
        serviceChargePercent: 0,
      },
    },
    quoteHistory: [],
    advancePercent,
    paymentStatus: "advance_pending",
    advanceReference: "",
    policyAcceptedAt: customer.policyAcceptedAt,
    refundCutoffDays,
    refundPercent,
    statusHistory: [{ status: "Upcoming", at: now }],
    customerName: customer.name,
    email: customer.email,
    phone: toE164(customer.phoneCountryCode, customer.phone),
    phoneCountryCode: customer.phoneCountryCode,
    phoneVerified: customer.phoneVerified,
    phoneVerifiedAt: customer.phoneVerifiedAt,
    otpMode: customer.otpMode,
    bookedAt: now,
  };

  return booking;
}

export function saveCustomerBooking(input: CustomerBookingInput): CustomerBookingRecord {
  const booking = buildCustomerBookingRecord(input);
  const customers = readStorageArray<CustomerRecord>("wwz_customers");
  const existingCustomer = customers.find(
    (record) => record.email.toLowerCase() === booking.email.toLowerCase(),
  );
  const savedCustomer: CustomerRecord = {
    name: booking.customerName,
    email: booking.email,
    phone: booking.phone,
    ...(booking.phoneCountryCode ? { phoneCountryCode: booking.phoneCountryCode } : {}),
    ...(booking.phoneVerified !== undefined ? { phoneVerified: booking.phoneVerified } : {}),
    ...(booking.phoneVerifiedAt ? { phoneVerifiedAt: booking.phoneVerifiedAt } : {}),
    ...(booking.otpMode ? { otpMode: booking.otpMode } : {}),
    signedUpAt: existingCustomer?.signedUpAt ?? booking.bookedAt,
  };
  const updatedCustomers = existingCustomer
    ? customers.map((record) => record.email.toLowerCase() === booking.email.toLowerCase() ? savedCustomer : record)
    : [savedCustomer, ...customers];
  const bookings = readCustomerBookings();
  localStorage.setItem("wwz_customers", JSON.stringify(updatedCustomers));
  localStorage.setItem("wwz_bookings", JSON.stringify([booking, ...bookings]));
  window.dispatchEvent(new Event(BOOKINGS_CHANGED_EVENT));
  return booking;
}

export async function createCustomerBooking(input: CustomerBookingInput): Promise<CustomerBookingRecord> {
  const booking = buildCustomerBookingRecord(input);
  const savedBooking = await insertCustomerBooking({
    ...booking,
    destinationId: input.destinationId ?? "",
  } as CustomerBookingRecord & { destinationId: string });
  window.dispatchEvent(new Event(BOOKINGS_CHANGED_EVENT));
  createAdminNotification({
    kind: "newBooking",
    title: "New booking received",
    message: `New booking ${savedBooking.id} for ${savedBooking.destination}.`,
    dedupeKey: `new-booking:${savedBooking.id}`,
  });

  return savedBooking;
}

export function readCustomerBookings(): CustomerBookingRecord[] {
  const saved = readStorageArray<CustomerBookingRecord>("wwz_bookings");
  const clean = cleanBookingArray(saved);
  if (clean.length !== saved.length) localStorage.setItem("wwz_bookings", JSON.stringify(clean));
  return clean;
}

export function removeCustomerBookingLocalCopies(booking: Pick<CustomerBookingRecord, "id" | "databaseId">) {
  const ids = new Set([booking.id, booking.databaseId].filter((value): value is string => Boolean(value)));
  const deletedIds = markBookingDeleted(booking);
  for (const key of ["wwz_bookings", "wwz_customer_bookings"]) {
    try {
      const saved = localStorage.getItem(key);
      if (!saved) continue;
      const entries: unknown = JSON.parse(saved);
      if (!Array.isArray(entries)) continue;
      localStorage.setItem(key, JSON.stringify(entries.filter((entry) => {
        if (!entry || typeof entry !== "object") return true;
        const record = entry as { id?: unknown; databaseId?: unknown };
        return !ids.has(String(record.id ?? "")) && !ids.has(String(record.databaseId ?? ""));
      })));
    } catch {
      // Continue clearing other caches even if one legacy cache is malformed.
    }
  }
  window.dispatchEvent(new Event(BOOKINGS_CHANGED_EVENT));
  window.dispatchEvent(new Event(ADMIN_BOOKINGS_CHANGED_EVENT));
  return deletedIds;
}

export function updateCustomerBooking(
  bookingId: string,
  update: (booking: CustomerBookingRecord) => CustomerBookingRecord,
  options: { persistRemote?: boolean } = {},
): CustomerBookingRecord {
  const primaryBookings = readCustomerBookings();
  const primaryHasBooking = primaryBookings.some((booking) => booking.id === bookingId);
  const storageKey = primaryHasBooking ? "wwz_bookings" : "wwz_customer_bookings";
  const bookings =
    storageKey === "wwz_bookings"
      ? primaryBookings
      : readStorageArray<CustomerBookingRecord>(storageKey);
  const existing = bookings.find((booking) => booking.id === bookingId);
  if (!existing) {
    const remoteBooking = getCachedSupabaseBooking(bookingId);
    if (!remoteBooking) throw new Error(`Booking "${bookingId}" was not found.`);
    const updated = update(remoteBooking);
    if (
      updated.status === "Confirmed" &&
      remoteBooking.status !== "Confirmed" &&
      (updated.quote?.status !== "accepted" ||
        (getPaymentStatus(updated) !== "advance_received" &&
          getPaymentStatus(updated) !== "fully_paid"))
    ) {
      throw new Error(updated.quote?.status !== "accepted" ? "Quote not accepted yet." : "Advance not received yet.");
    }
    if (updated.databaseId && options.persistRemote !== false) {
      void persistAdminBookingChanges(updated)
        .then(() => window.dispatchEvent(new Event(BOOKINGS_CHANGED_EVENT)))
        .catch((caught: unknown) => {
          const message = caught instanceof Error ? caught.message : "Could not save booking changes.";
          window.dispatchEvent(new CustomEvent("wwz-booking-sync-error", { detail: message }));
        });
    }
    return updated;
  }
  const updated = update(existing);
  if (
    updated.status === "Confirmed" &&
    existing.status !== "Confirmed" &&
    (updated.quote?.status !== "accepted" ||
      (getPaymentStatus(updated) !== "advance_received" &&
        getPaymentStatus(updated) !== "fully_paid"))
  ) {
    throw new Error(
      updated.quote?.status !== "accepted"
        ? "Quote not accepted yet."
        : "Advance not received yet.",
    );
  }
  localStorage.setItem(
    storageKey,
    JSON.stringify(bookings.map((booking) => (booking.id === bookingId ? updated : booking))),
  );
  window.dispatchEvent(new Event(BOOKINGS_CHANGED_EVENT));
  if (storageKey === "wwz_customer_bookings") {
    window.dispatchEvent(new Event(ADMIN_BOOKINGS_CHANGED_EVENT));
  }
  return updated;
}
