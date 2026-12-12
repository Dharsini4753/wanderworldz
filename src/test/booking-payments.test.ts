import { beforeEach, describe, expect, it } from "vitest";
import {
  buildUpiLink,
  buildWhatsAppLink,
  calculateCancellationRefund,
  canSetConfirmed,
  getPaymentStatus,
  splitPaymentAmount,
  transitionPaymentStatus,
} from "../lib/booking-payments";
import {
  processTripReminderNotifications,
  readAdminNotifications,
  readReminderMilestones,
} from "../lib/admin-notifications";
import { readCustomerBookings } from "../lib/customer-bookings";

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

describe("booking payment rules", () => {
  beforeEach(() => installLocalStorageMock());

  it.each([
    [101, 75],
    [999, 10],
    [1001, 63],
    [1, 100],
  ])("splits odd total %i at %i percent without losing any amount", (total, percent) => {
    const split = splitPaymentAmount(total, percent, 1);
    expect(split.advanceDisplayAmount + split.balanceDisplayAmount).toBe(split.totalDisplayAmount);
    expect(split.advanceAmount + split.balanceAmount).toBeCloseTo(split.totalAmount);
  });

  it("locks confirmation until the advance has been received", () => {
    expect(canSetConfirmed("Contacted", "advance_pending")).toBe(false);
    expect(canSetConfirmed("Contacted", "advance_submitted")).toBe(false);
    expect(canSetConfirmed("Contacted", "advance_received")).toBe(true);
    expect(canSetConfirmed("Contacted", "fully_paid")).toBe(true);
    expect(canSetConfirmed("Confirmed", "advance_pending")).toBe(true);
  });

  it.each([
    [3, false],
    [4, true],
    [2, false],
    [-1, false],
  ])("calculates cancellation refund %i days before travel", (daysBeforeTravel, eligible) => {
    expect(
      calculateCancellationRefund({
        daysBeforeTravel,
        cutoffDays: 3,
        advanceAmount: 1001,
        refundPercent: 75,
        paymentStatus: "advance_received",
      }),
    ).toEqual({
      refundEligible: eligible,
      refundAmount: eligible ? 750.75 : 0,
    });
  });

  it("only allows valid payment status transitions", () => {
    expect(transitionPaymentStatus("advance_pending", "advance_submitted")).toBe(
      "advance_submitted",
    );
    expect(transitionPaymentStatus("advance_pending", "advance_received")).toBe("advance_received");
    expect(transitionPaymentStatus("advance_received", "fully_paid")).toBe("fully_paid");
    expect(() => transitionPaymentStatus("advance_submitted", "fully_paid")).toThrow(
      "Payment status cannot change",
    );
  });

  it("builds encoded WhatsApp and UPI links", () => {
    const whatsapp = buildWhatsAppLink("98765 43210", "Trip to Kyoto & UPI?");
    expect(whatsapp).toBe(
      `https://wa.me/919876543210?text=${encodeURIComponent("Trip to Kyoto & UPI?")}`,
    );
    expect(buildWhatsAppLink(undefined, "message")).toBeNull();

    const upi = buildUpiLink({
      upiId: "wander@upi",
      businessName: "Wander World",
      amountInRupees: 1250.5,
      bookingId: "WWZ-123",
    });
    const params = new URLSearchParams(upi.split("?")[1]);
    expect(upi.startsWith("upi://pay?")).toBe(true);
    expect(Object.fromEntries(params.entries())).toEqual({
      pa: "wander@upi",
      pn: "Wander World",
      am: "1250.50",
      cu: "INR",
      tn: "WWZ-123",
    });
  });

  it("deduplicates each confirmed-trip reminder milestone", () => {
    const now = new Date(2027, 0, 1, 12);
    const trip = [{ id: "WWZ-trip-1", destination: "Kyoto", date: "2027-01-08" }];
    const followUps = { "WWZ-trip-1": { status: "Confirmed" } };

    expect(processTripReminderNotifications(trip, followUps, now)).toBe(1);
    expect(processTripReminderNotifications(trip, followUps, now)).toBe(0);
    expect(readAdminNotifications()).toHaveLength(1);
    expect(readReminderMilestones()).toEqual({ "WWZ-trip-1": [7] });
  });

  it("loads legacy bookings without changing their status or payment fields", () => {
    const legacy = {
      id: "WWZ-legacy",
      destination: "Kyoto",
      packageTitle: "Cultural trip",
      date: "2027-04-15",
      guests: 2,
      price: "₹42,000",
      totalCost: "₹42,000",
      status: "Confirmed",
      customerName: "Asha Rao",
      email: "asha@example.com",
      phone: "9876543210",
      bookedAt: "2026-12-11T12:30:00.000Z",
    };
    window.localStorage.setItem("wwz_bookings", JSON.stringify([legacy]));

    const [booking] = readCustomerBookings();
    expect(booking).toMatchObject({ status: "Confirmed" });
    expect(getPaymentStatus(booking!)).toBe("advance_pending");
    expect(booking).not.toHaveProperty("paymentStatus");
  });
});
