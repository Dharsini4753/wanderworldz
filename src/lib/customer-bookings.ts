import {
  BOOKINGS_CHANGED_EVENT,
  ADMIN_BOOKINGS_CHANGED_EVENT,
  readAdminSettings,
  splitPaymentAmount,
  type PaymentStatus,
} from "@/lib/booking-payments";
import { createAdminNotification } from "@/lib/admin-notifications";

export interface CustomerRecord {
  name: string;
  email: string;
  phone: string;
  signedUpAt: string;
}

export interface CustomerBookingRecord {
  id: string;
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
  customerName: string;
  email: string;
  phone: string;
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

export function saveCustomerBooking({
  customer,
  destination,
  packageTitle,
  date,
  guests,
  totalCost,
  totalAmount,
  displayCurrencyRate,
}: {
  customer: CustomerBookingDetails;
  destination: string;
  packageTitle: string;
  date: string;
  guests: number;
  totalCost: string;
  totalAmount: number;
  displayCurrencyRate: number;
}): CustomerBookingRecord {
  const customers = readStorageArray<CustomerRecord>("wwz_customers");
  const bookings = readStorageArray<CustomerBookingRecord>("wwz_bookings");
  const now = new Date().toISOString();
  const settings = readAdminSettings();
  const advancePercent = settings.advancePercent;
  const refundCutoffDays = settings.freeCancellationCutoffDays;
  const refundPercent = settings.refundPercent;
  const split = splitPaymentAmount(totalAmount, advancePercent, displayCurrencyRate);
  const existingCustomer = customers.find(
    (record) => record.email.toLowerCase() === customer.email.toLowerCase(),
  );
  const savedCustomer: CustomerRecord = {
    name: customer.name,
    email: customer.email,
    phone: customer.phone,
    signedUpAt: existingCustomer?.signedUpAt ?? now,
  };
  const booking: CustomerBookingRecord = {
    id: `WWZ-${Date.now()}`,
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
    advancePercent,
    paymentStatus: "advance_pending",
    advanceReference: "",
    policyAcceptedAt: customer.policyAcceptedAt,
    refundCutoffDays,
    refundPercent,
    statusHistory: [{ status: "Upcoming", at: now }],
    customerName: customer.name,
    email: customer.email,
    phone: customer.phone,
    bookedAt: now,
  };

  const updatedCustomers = existingCustomer
    ? customers.map((record) =>
        record.email.toLowerCase() === customer.email.toLowerCase() ? savedCustomer : record,
      )
    : [savedCustomer, ...customers];
  localStorage.setItem("wwz_customers", JSON.stringify(updatedCustomers));
  localStorage.setItem("wwz_bookings", JSON.stringify([booking, ...bookings]));
  window.dispatchEvent(new Event(BOOKINGS_CHANGED_EVENT));
  createAdminNotification({
    kind: "newBooking",
    title: "New booking received",
    message: `New booking ${booking.id} for ${booking.destination}.`,
    dedupeKey: `new-booking:${booking.id}`,
  });

  return booking;
}

export function readCustomerBookings(): CustomerBookingRecord[] {
  return readStorageArray<CustomerBookingRecord>("wwz_bookings");
}

export function updateCustomerBooking(
  bookingId: string,
  update: (booking: CustomerBookingRecord) => CustomerBookingRecord,
): CustomerBookingRecord {
  const primaryBookings = readCustomerBookings();
  const primaryHasBooking = primaryBookings.some((booking) => booking.id === bookingId);
  const storageKey = primaryHasBooking ? "wwz_bookings" : "wwz_customer_bookings";
  const bookings =
    storageKey === "wwz_bookings"
      ? primaryBookings
      : readStorageArray<CustomerBookingRecord>(storageKey);
  const existing = bookings.find((booking) => booking.id === bookingId);
  if (!existing) throw new Error(`Booking "${bookingId}" was not found.`);
  const updated = update(existing);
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
