import { beforeEach, describe, expect, it } from "vitest";
import { DEFAULT_PACKAGE_RATES } from "@/data/package-rates";
import { stays } from "@/data/stays";
import {
  buildWhatsAppQuoteMessage,
  canPayAdvance,
  createBookingQuote,
  getMealPreferenceEstimate,
  validateMealPreference,
} from "@/lib/quotes";
import { splitPaymentAmount } from "@/lib/booking-payments";
import type { CustomerBookingRecord } from "@/lib/customer-bookings";
import { composeTripEstimate, INR_PER_USD } from "@/lib/trip-estimate";

function installLocalStorageMock() {
  const values = new Map<string, string>();
  const storage: Storage = {
    get length() {
      return values.size;
    },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => Array.from(values.keys())[index] ?? null,
    removeItem: (key) => values.delete(key),
    setItem: (key, value) => values.set(key, String(value)),
  };
  Object.defineProperty(window, "localStorage", { configurable: true, value: storage });
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: storage });
}

function fixture(): CustomerBookingRecord {
  const stay = stays["taj-mahal"]![1]!;
  const rates = DEFAULT_PACKAGE_RATES;
  const estimateInput = {
    destinationId: "taj-mahal",
    distanceKm: 100,
    transport: "train" as const,
    nights: 2,
    rooms: 1,
    selectedNearby: [],
    stay,
    comfortStayPrice: 2800,
  };
  const breakdown = composeTripEstimate({
    ...estimateInput,
    travellers: 2,
    rates,
  });
  const totalAmount = breakdown.total / INR_PER_USD;
  const split = splitPaymentAmount(totalAmount, 75, 83);
  return {
    id: "WWZ-quote-1",
    destination: "Taj Mahal",
    packageTitle: "Agra all-inclusive package",
    date: "2027-04-15",
    guests: 2,
    price: "₹0",
    totalCost: "₹0",
    status: "Upcoming",
    totalAmount,
    advanceAmount: split.advanceAmount,
    balanceAmount: split.balanceAmount,
    paymentStatus: "advance_pending",
    customerName: "Asha Rao",
    email: "asha@example.com",
    phone: "+919876543210",
    bookedAt: "2026-12-01T10:00:00.000Z",
    nights: 2,
    tripDays: 3,
    rooms: 1,
    selectedNearby: [],
    stayName: stay.name,
    stayArea: stay.area,
    stayTier: stay.tier,
    pricePerNightAtBooking: stay.estimatedPricePerRoomPerNight,
    priceSource: "estimate",
    transportMode: "train",
    estimatedBreakdown: breakdown,
    ratesSnapshot: rates,
    estimateInput,
    mealPreference: { vegTravellers: 0, nonVegTravellers: 2, setBy: "default" },
    quote: {
      status: "none",
      version: 0,
      totalAmount,
      advanceAmount: split.advanceAmount,
      balanceAmount: split.balanceAmount,
      breakdown,
      rates,
    },
    quoteHistory: [],
  };
}

describe("meal quotes", () => {
  beforeEach(installLocalStorageMock);

  it("validates the meal split and computes advance and balance from the new total", () => {
    const preference = {
      vegTravellers: 1,
      nonVegTravellers: 1,
      notes: "No beef",
      setBy: "admin" as const,
    };
    expect(validateMealPreference(preference, 2)).toEqual([]);
    expect(validateMealPreference({ ...preference, nonVegTravellers: 0 }, 2)).toHaveLength(1);
    const booking = fixture();
    const { quote } = createBookingQuote({
      booking,
      preference,
      displayCurrencyRate: 83,
      now: "2026-12-13T00:00:00.000Z",
    });
    const expected = splitPaymentAmount(quote.totalAmount, 75, 83);
    expect(quote.advanceAmount).toBe(expected.advanceAmount);
    expect(quote.balanceAmount).toBe(quote.totalAmount - quote.advanceAmount);
    expect(quote.advanceAmount + quote.balanceAmount).toBeCloseTo(quote.totalAmount);
  });

  it("uses the saved estimate when an old booking has an unsupported transport value", () => {
    const booking = {
      ...fixture(),
      transportMode: "bike",
      estimateInput: { ...fixture().estimateInput!, transport: "bike" },
    };
    const estimate = getMealPreferenceEstimate(booking, {
      vegTravellers: 1,
      nonVegTravellers: 1,
      setBy: "admin",
    });

    expect(estimate.breakdown.travel).toBe(booking.estimatedBreakdown?.travel);
    expect(estimate.totalAmount).toBe(booking.totalAmount);
    expect(estimate.breakdown.mealSplit).toEqual({ vegTravellers: 1, nonVegTravellers: 1 });
  });

  it("increments quote versions, preserves history, and keeps received advances on revisions", () => {
    const original = fixture();
    const first = createBookingQuote({
      booking: original,
      preference: { vegTravellers: 0, nonVegTravellers: 2, setBy: "admin" },
      displayCurrencyRate: 83,
      now: "2026-12-13T00:00:00.000Z",
    });
    const sent: CustomerBookingRecord = {
      ...original,
      totalAmount: first.quote.totalAmount,
      advanceAmount: first.quote.advanceAmount,
      balanceAmount: first.quote.balanceAmount,
      quote: first.quote,
      quoteHistory: first.history,
      paymentStatus: "advance_received",
    };
    const revision = createBookingQuote({
      booking: sent,
      preference: { vegTravellers: 2, nonVegTravellers: 0, setBy: "admin" },
      displayCurrencyRate: 83,
      now: "2026-12-14T00:00:00.000Z",
    });
    expect(first.quote.version).toBe(1);
    expect(revision.quote.version).toBe(2);
    expect(revision.history).toEqual([first.quote]);
    expect(revision.quote.advanceAmount).toBe(first.quote.advanceAmount);
    expect(revision.quote.balanceAmount).toBe(
      revision.quote.totalAmount - first.quote.advanceAmount,
    );
    expect(revision.quote.breakdown.mealSplit).toEqual({
      vegTravellers: 2,
      nonVegTravellers: 0,
    });
  });

  it("gates advance payment on quote acceptance and builds the WhatsApp quote text", () => {
    expect(canPayAdvance("none", false)).toBe(false);
    expect(canPayAdvance("sent", false)).toBe(false);
    expect(canPayAdvance("accepted", true)).toBe(true);
    const booking = fixture();
    const { quote } = createBookingQuote({
      booking,
      preference: { vegTravellers: 1, nonVegTravellers: 1, notes: "Jain", setBy: "admin" },
      displayCurrencyRate: 83,
    });
    const message = buildWhatsAppQuoteMessage(booking, quote, "wander@upi", (amount) => `$${amount}`);
    expect(message).toContain("Taj Mahal");
    expect(message).toContain("1 veg, 1 non-veg");
    expect(message).toContain("UPI instructions");
    expect(message).toContain("wander@upi");
  });
});
