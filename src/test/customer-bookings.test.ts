import { beforeEach, describe, expect, it } from "vitest";
import {
  readCustomerBookings,
  saveCustomerBooking,
  type CustomerBookingRecord,
  type CustomerRecord,
} from "../lib/customer-bookings";
import { requireAdminSession } from "../lib/admin-session";
import { logoutDemoUser } from "../lib/demo-auth";
import { updateCustomerBooking } from "../lib/customer-bookings";
import { DEFAULT_PACKAGE_RATES } from "../data/package-rates";
import { stays } from "../data/stays";
import { PACKAGE_RATES_STORAGE_KEY } from "../lib/package-rates-service";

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

describe("public customer bookings", () => {
  beforeEach(() => {
    installLocalStorageMock();
  });

  it("saves customer registration details and a pending booking request in localStorage", () => {
    const booking = saveCustomerBooking({
      customer: {
        name: "Asha Rao",
        email: "asha@example.com",
        phone: "+919876543210",
        phoneCountryCode: "IN",
        phoneVerified: true,
        phoneVerifiedAt: "2026-12-01T10:00:00.000Z",
        otpMode: "demo",
        date: "2027-04-15",
        guests: 3,
        policyAcceptedAt: "2026-12-01T10:00:00.000Z",
      },
      destination: "Kyoto",
      packageTitle: "7-day cultural journey",
      date: "2027-04-15",
      guests: 3,
      totalCost: "₹42,000",
      totalAmount: 42000,
      displayCurrencyRate: 1,
    });

    const customers: CustomerRecord[] = JSON.parse(
      window.localStorage.getItem("wwz_customers") ?? "[]",
    );
    const bookings: CustomerBookingRecord[] = JSON.parse(
      window.localStorage.getItem("wwz_bookings") ?? "[]",
    );

    expect(customers).toHaveLength(1);
    expect(customers[0]).toMatchObject({
      name: "Asha Rao",
      email: "asha@example.com",
      phone: "+919876543210",
      phoneCountryCode: "IN",
      phoneVerified: true,
    });
    expect(customers[0]?.signedUpAt).toEqual(expect.any(String));
    expect(bookings[0]).toMatchObject({
      id: booking.id,
      customerName: "Asha Rao",
      email: "asha@example.com",
      phone: "+919876543210",
      phoneCountryCode: "IN",
      phoneVerified: true,
      destination: "Kyoto",
      packageTitle: "7-day cultural journey",
      date: "2027-04-15",
      guests: 3,
      totalCost: "₹42,000",
      status: "Upcoming",
      paymentStatus: "advance_pending",
      totalAmount: 42000,
      advanceAmount: 31500,
      balanceAmount: 10500,
      policyAcceptedAt: "2026-12-01T10:00:00.000Z",
      phoneVerifiedAt: "2026-12-01T10:00:00.000Z",
      otpMode: "demo" as const,
    });
    expect(bookings[0]?.bookedAt).toEqual(expect.any(String));
  });

  it("loads a legacy transport value as plain text", () => {
    window.localStorage.setItem(
      "wwz_bookings",
      JSON.stringify([{ id: "WWZ-legacy", transportMode: "bike" }]),
    );

    expect(readCustomerBookings()[0]?.transportMode).toBe("bike");
  });

  it("keeps one customer record and its original signup time for returning customers", () => {
    const details = {
      name: "Asha Rao",
      email: "asha@example.com",
      phone: "+91 98765 43210",
      phoneCountryCode: "IN",
      phoneVerified: true,
      phoneVerifiedAt: "2026-12-01T10:00:00.000Z",
      otpMode: "demo" as const,
      date: "2027-04-15",
      guests: 2,
      policyAcceptedAt: "2026-12-01T10:00:00.000Z",
    };
    saveCustomerBooking({
      customer: details,
      destination: "Kyoto",
      packageTitle: "Kyoto retreat",
      date: details.date,
      guests: details.guests,
      totalCost: "₹42,000",
      totalAmount: 42000,
      displayCurrencyRate: 1,
    });
    const initialCustomers: CustomerRecord[] = JSON.parse(
      window.localStorage.getItem("wwz_customers") ?? "[]",
    );
    const signupTime = initialCustomers[0]?.signedUpAt;

    saveCustomerBooking({
      customer: { ...details, name: "Asha R.", phone: "+91 90000 00000" },
      destination: "Paris",
      packageTitle: "Paris city break",
      date: "2027-05-01",
      guests: 1,
      totalCost: "₹35,000",
      totalAmount: 35000,
      displayCurrencyRate: 1,
    });

    const customers: CustomerRecord[] = JSON.parse(
      window.localStorage.getItem("wwz_customers") ?? "[]",
    );
    const bookings: CustomerBookingRecord[] = JSON.parse(
      window.localStorage.getItem("wwz_bookings") ?? "[]",
    );
    expect(customers).toHaveLength(1);
    expect(customers[0]?.signedUpAt).toBe(signupTime);
    expect(customers[0]?.name).toBe("Asha R.");
    expect(bookings).toHaveLength(2);
  });

  it("preserves customer records when the admin signs out", () => {
    const savedBooking = JSON.stringify([{ id: "WWZ-public-1" }]);
    const savedCustomer = JSON.stringify([{ email: "asha@example.com" }]);
    window.localStorage.setItem(
      "wanderworld_demo_session",
      JSON.stringify({ email: "admin@example.com" }),
    );
    window.localStorage.setItem("wwz_bookings", savedBooking);
    window.localStorage.setItem("wwz_customers", savedCustomer);

    logoutDemoUser();

    expect(window.localStorage.getItem("wanderworld_demo_session")).toBeNull();
    expect(window.localStorage.getItem("wwz_bookings")).toBe(savedBooking);
    expect(window.localStorage.getItem("wwz_customers")).toBe(savedCustomer);
  });

  it("does not treat customer data as an admin login", () => {
    window.localStorage.setItem("wwz_customers", JSON.stringify([{ email: "asha@example.com" }]));
    window.localStorage.setItem("wwz_bookings", JSON.stringify([{ id: "WWZ-public-1" }]));
    window.localStorage.setItem("wanderworld_demo_users", JSON.stringify([]));
    let redirected = false;

    try {
      requireAdminSession();
    } catch {
      redirected = true;
    }

    expect(redirected).toBe(true);
  });

  it("enforces quote acceptance and advance receipt when booking data is confirmed", () => {
    const booking: CustomerBookingRecord = {
      id: "WWZ-lock",
      destination: "Agra",
      packageTitle: "All-inclusive",
      date: "2027-04-15",
      guests: 2,
      price: "₹10,000",
      totalCost: "₹10,000",
      status: "Upcoming",
      totalAmount: 10000,
      advanceAmount: 7500,
      balanceAmount: 2500,
      paymentStatus: "advance_pending",
      customerName: "Asha",
      email: "asha@example.com",
      phone: "+919876543210",
      bookedAt: "2026-12-01T10:00:00.000Z",
    };
    window.localStorage.setItem("wwz_bookings", JSON.stringify([booking]));
    expect(() =>
      updateCustomerBooking(booking.id, (current) => ({ ...current, status: "Confirmed" })),
    ).toThrow("Quote not accepted yet.");

    const acceptedQuote = {
      status: "accepted" as const,
      version: 1,
      acceptedAt: "2026-12-02T10:00:00.000Z",
      totalAmount: 10000,
      advanceAmount: 7500,
      balanceAmount: 2500,
      breakdown: {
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
        mealSplit: { vegTravellers: 0, nonVegTravellers: 2 },
      },
      rates: {
        vegMealsPerPersonPerDay: { Budget: 500, Comfort: 900, Premium: 1800 },
        nonVegPremiumPercent: 20,
        sightseeingPerPersonPerDay: 400,
        localVehiclePerDay: 2500,
        serviceChargePercent: 0,
      },
    };
    updateCustomerBooking(booking.id, (current) => ({ ...current, quote: acceptedQuote }));
    expect(() =>
      updateCustomerBooking(booking.id, (current) => ({ ...current, status: "Confirmed" })),
    ).toThrow("Advance not received yet.");

    updateCustomerBooking(booking.id, (current) => ({
      ...current,
      paymentStatus: "advance_received",
    }));
    expect(
      updateCustomerBooking(booking.id, (current) => ({ ...current, status: "Confirmed" })).status,
    ).toBe("Confirmed");
  });

  it("saves booking estimate and rate snapshots without changing them when defaults later change", () => {
    const rates = {
      ...DEFAULT_PACKAGE_RATES,
      vegMealsPerPersonPerDay: { ...DEFAULT_PACKAGE_RATES.vegMealsPerPersonPerDay, Comfort: 975 },
    };
    const stay = stays["taj-mahal"]![1]!;
    const breakdown = {
      travel: 830,
      stay: 5600,
      meals: 6480,
      sightseeing: 2400,
      localTransport: 5000,
      serviceCharge: 0,
      total: 20310,
      rooms: 1,
      tripDays: 3,
      vehicles: 1,
      localVehicleDays: 2,
      costIndex: 1,
      mealSplit: { vegTravellers: 0, nonVegTravellers: 2 },
    };
    const tripPackage = {
      nights: 2,
      tripDays: 3,
      rooms: 1,
      selectedNearby: [],
      stayOptionId: stay.id,
      stayName: stay.name,
      stayArea: stay.area,
      stayTier: stay.tier,
      pricePerNightAtBooking: stay.estimatedPricePerRoomPerNight,
      priceSource: "estimate" as const,
      transportMode: "train" as const,
      estimatedBreakdown: breakdown,
      ratesSnapshot: rates,
      estimateInput: {
        destinationId: "taj-mahal",
        distanceKm: 100,
        transport: "train" as const,
        nights: 2,
        rooms: 1,
        selectedNearby: [],
        stay,
        comfortStayPrice: 2800,
      },
    };
    const saved = saveCustomerBooking({
      customer: {
        name: "Asha Rao",
        email: "asha@example.com",
        phone: "+919876543210",
        phoneCountryCode: "IN",
        phoneVerified: true,
        phoneVerifiedAt: "2026-12-01T10:00:00.000Z",
        otpMode: "demo",
        date: "2027-04-15",
        guests: 2,
        policyAcceptedAt: "2026-12-01T10:00:00.000Z",
      },
      destination: "Taj Mahal",
      packageTitle: "2-night all-inclusive trip",
      date: "2027-04-15",
      guests: 2,
      totalCost: "₹20,310",
      totalAmount: 20310 / 83,
      displayCurrencyRate: 83,
      tripPackage,
    });
    expect(saved).toMatchObject({
      nights: 2,
      tripDays: 3,
      stayName: stay.name,
      ratesSnapshot: rates,
      mealPreference: { vegTravellers: 0, nonVegTravellers: 2, setBy: "default" },
      quote: { status: "none", version: 0, rates },
    });
    window.localStorage.setItem(
      PACKAGE_RATES_STORAGE_KEY,
      JSON.stringify({ vegMealsPerPersonPerDay: { Comfort: 1800 } }),
    );
    const savedBookings: CustomerBookingRecord[] = JSON.parse(
      window.localStorage.getItem("wwz_bookings") ?? "[]",
    );
    expect(savedBookings[0]?.ratesSnapshot).toEqual(rates);
    expect(savedBookings[0]?.estimatedBreakdown).toEqual(breakdown);
  });
});
