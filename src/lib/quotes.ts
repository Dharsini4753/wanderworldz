import { getPackageRates } from "@/lib/package-rates-service";
import {
  getPaymentStatus,
  readAdminSettings,
  splitPaymentAmount,
} from "@/lib/booking-payments";
import { TRANSPORT_ORDER, type Transport } from "@/lib/cost";
import {
  composeTripEstimate,
  INR_PER_USD,
  type EstimatedBreakdown,
} from "@/lib/trip-estimate";
import type {
  BookingQuote,
  CustomerBookingRecord,
  MealPreference,
} from "@/lib/customer-bookings";
import type { PackageRates } from "@/data/package-rates";

function isEstimateTransport(value: string): value is Transport {
  return TRANSPORT_ORDER.some((transport) => transport === value);
}

export function validateMealPreference(preference: MealPreference, travellers: number): string[] {
  const errors: string[] = [];
  if (
    !Number.isInteger(preference.vegTravellers) ||
    !Number.isInteger(preference.nonVegTravellers) ||
    preference.vegTravellers < 0 ||
    preference.nonVegTravellers < 0
  ) {
    errors.push("Meal counts must be non-negative whole numbers.");
  } else if (preference.vegTravellers + preference.nonVegTravellers !== travellers) {
    errors.push("Vegetarian and non-vegetarian counts must equal the number of travellers.");
  }
  return errors;
}

export function getMealPreferenceEstimate(
  booking: CustomerBookingRecord,
  preference: MealPreference,
): { totalAmount: number; breakdown: EstimatedBreakdown } {
  const errors = validateMealPreference(preference, booking.guests);
  if (errors.length) throw new Error(errors.join(" "));
  const estimateInput = booking.estimateInput;
  const estimateTransport = estimateInput?.transport;
  if (
    estimateInput &&
    booking.ratesSnapshot &&
    estimateTransport &&
    isEstimateTransport(estimateTransport)
  ) {
    const breakdown = composeTripEstimate({
      ...estimateInput,
      transport: estimateTransport,
      travellers: booking.guests,
      vegTravellers: preference.vegTravellers,
      nonVegTravellers: preference.nonVegTravellers,
      rates: booking.ratesSnapshot,
    });
    return { totalAmount: breakdown.total / INR_PER_USD, breakdown };
  }
  if (booking.estimatedBreakdown) {
    const previous = booking.estimatedBreakdown;
    return {
      totalAmount: booking.totalAmount ?? booking.quote?.totalAmount ?? 0,
      breakdown: {
        ...previous,
        mealSplit: {
          vegTravellers: preference.vegTravellers,
          nonVegTravellers: preference.nonVegTravellers,
        },
      },
    };
  }
  const breakdown = booking.quote?.breakdown ?? {
    travel: 0,
    stay: 0,
    meals: 0,
    sightseeing: 0,
    localTransport: 0,
    serviceCharge: 0,
    total: (booking.totalAmount ?? 0) * INR_PER_USD,
    rooms: booking.rooms ?? Math.ceil(booking.guests / 2),
    tripDays: booking.tripDays ?? 1,
    vehicles: Math.ceil(booking.guests / 4),
    localVehicleDays: 0,
    costIndex: 1,
    mealSplit: { vegTravellers: preference.vegTravellers, nonVegTravellers: preference.nonVegTravellers },
  };
  return { totalAmount: booking.totalAmount ?? 0, breakdown };
}

export function createBookingQuote({
  booking,
  preference,
  displayCurrencyRate,
  now = new Date().toISOString(),
  rates = booking.ratesSnapshot ?? getPackageRates(),
}: {
  booking: CustomerBookingRecord;
  preference: MealPreference;
  displayCurrencyRate: number;
  now?: string;
  rates?: PackageRates;
}): { quote: BookingQuote; history: BookingQuote[]; breakdown: EstimatedBreakdown } {
  const errors = validateMealPreference(preference, booking.guests);
  if (errors.length) throw new Error(errors.join(" "));
  const estimate = getMealPreferenceEstimate(booking, preference);
  const split = splitPaymentAmount(
    estimate.totalAmount,
    readAdminSettings().advancePercent,
    displayCurrencyRate,
  );
  const paidAdvance =
    getPaymentStatus(booking) === "advance_received" ||
    getPaymentStatus(booking) === "fully_paid";
  const advanceAmount = paidAdvance ? booking.advanceAmount ?? 0 : split.advanceAmount;
  if (estimate.totalAmount < advanceAmount) {
    throw new Error("The revised quote is below the advance already received; review the amount before sending.");
  }
  const quote: BookingQuote = {
    status: "sent",
    version: (booking.quote?.version ?? 0) + 1,
    sentAt: now,
    totalAmount: split.totalAmount,
    advanceAmount,
    balanceAmount: paidAdvance ? split.totalAmount - advanceAmount : split.balanceAmount,
    breakdown: estimate.breakdown,
    rates,
  };
  const history =
    booking.quote && booking.quote.version > 0
      ? [...(booking.quoteHistory ?? []), booking.quote]
      : [...(booking.quoteHistory ?? [])];
  return { quote, history, breakdown: estimate.breakdown };
}

export function canPayAdvance(quoteStatus: BookingQuote["status"], accepted: boolean): boolean {
  return (quoteStatus === "sent" || quoteStatus === "accepted") && accepted;
}

export function buildWhatsAppQuoteMessage(
  booking: CustomerBookingRecord,
  quote: BookingQuote,
  upiId: string,
  formatAmount: (amount: number) => string,
): string {
  const meal = quote.breakdown.mealSplit ?? booking.mealPreference ?? {
    vegTravellers: 0,
    nonVegTravellers: booking.guests,
    setBy: "default" as const,
  };
  return [
    `Your WanderWorld quote for ${booking.destination}`,
    `Date: ${booking.date}`,
    `Stay: ${booking.nights ?? "to be confirmed"} nights`,
    `Travellers: ${booking.guests}`,
    `Meals: ${meal.vegTravellers} veg, ${meal.nonVegTravellers} non-veg`,
    `Total: ${formatAmount(quote.totalAmount)}`,
    `Advance: ${formatAmount(quote.advanceAmount)}`,
    `Balance after the trip: ${formatAmount(quote.balanceAmount)}`,
    `UPI instructions: Pay the advance to ${upiId || "the UPI ID shared by WanderWorld"} and submit your UTR in My Trips.`,
  ].join("\n");
}
