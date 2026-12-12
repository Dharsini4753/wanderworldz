import { beforeEach, describe, expect, it } from "vitest";
import {
  saveCustomerBooking,
  type CustomerBookingRecord,
  type CustomerRecord,
} from "../lib/customer-bookings";
import { requireAdminSession } from "../lib/admin-session";
import { logoutDemoUser } from "../lib/demo-auth";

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
        phone: "+91 98765 43210",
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
      phone: "+91 98765 43210",
    });
    expect(customers[0]?.signedUpAt).toEqual(expect.any(String));
    expect(bookings[0]).toMatchObject({
      id: booking.id,
      customerName: "Asha Rao",
      email: "asha@example.com",
      phone: "+91 98765 43210",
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
    });
    expect(bookings[0]?.bookedAt).toEqual(expect.any(String));
  });

  it("keeps one customer record and its original signup time for returning customers", () => {
    const details = {
      name: "Asha Rao",
      email: "asha@example.com",
      phone: "+91 98765 43210",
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
});
