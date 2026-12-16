import { beforeEach, describe, expect, it, vi } from "vitest";

const { updateMock, eqMock, bookingsRows, profileRows } = vi.hoisted(() => ({
  updateMock: vi.fn(),
  eqMock: vi.fn(),
  bookingsRows: [
    {
      id: "db-past-1",
      booking_code: "WWZ-SB-1",
      user_id: "user-1",
      destination: "Goa",
      package_title: "Coastal escape",
      travel_date: "2025-01-10",
      nights: 2,
      trip_days: 3,
      guests: 2,
      customer_name: "Old Booking Name",
      customer_email: "meera@example.com",
      customer_phone: "+919111122222",
      status: "Confirmed",
      payment_status: "fully_paid",
      total_amount: 400,
      advance_amount: 300,
      balance_amount: 100,
      estimate_snapshot: { totalCost: "$400.00" },
      status_history: [],
      booking_payment_submissions: [],
      booking_cancellation_requests: [],
    },
    {
      id: "db-future-1",
      booking_code: "WWZ-SB-2",
      user_id: "user-2",
      destination: "Kyoto",
      package_title: "Heritage tour",
      travel_date: "2027-06-15",
      nights: 4,
      trip_days: 5,
      guests: 2,
      customer_name: "Vikram Sen",
      customer_email: "vikram@example.com",
      customer_phone: "+919333344444",
      status: "Confirmed",
      payment_status: "advance_received",
      total_amount: 800,
      advance_amount: 600,
      balance_amount: 200,
      estimate_snapshot: { totalCost: "$800.00" },
      status_history: [],
      booking_payment_submissions: [],
      booking_cancellation_requests: [],
    },
  ],
  profileRows: [
    {
      id: "user-1",
      full_name: "Meera Nair",
      phone: "+919111122222",
      phone_country_code: "+91",
    },
  ],
}));

vi.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: { id: "admin-1" } }, error: null }),
    },
    from: vi.fn((table: string) => {
      if (table === "admin_users") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: () => Promise.resolve({ data: { user_id: "admin-1" }, error: null }),
            }),
          }),
        };
      }
      if (table === "profiles") {
        return {
          select: () => ({
            in: () => Promise.resolve({ data: profileRows, error: null }),
          }),
        };
      }
      if (table === "bookings") {
        return {
          select: () => ({
            order: () => Promise.resolve({ data: bookingsRows, error: null }),
          }),
          update: (payload: Record<string, unknown>) => {
            updateMock(payload);
            return {
              eq: (col: string, val: string) => {
                eqMock(col, val);
                return Promise.resolve({ error: null });
              },
            };
          },
        };
      }
      throw new Error(`Unexpected table ${table}`);
    }),
  },
}));

import { loadBookingsForAdmin } from "../lib/supabase-bookings";

describe("Supabase admin bookings completion & profile enrichment", () => {
  beforeEach(() => {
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
    updateMock.mockClear();
    eqMock.mockClear();
  });

  it("enriches profile full_name and auto-completes past fully paid bookings in public.bookings", async () => {
    const bookings = await loadBookingsForAdmin();

    expect(bookings).toHaveLength(2);
    expect(bookings[0]).toMatchObject({
      id: "WWZ-SB-1",
      fullName: "Meera Nair",
      status: "Completed",
      paymentStatus: "fully_paid",
    });
    expect(bookings[1]).toMatchObject({
      id: "WWZ-SB-2",
      status: "Confirmed",
      paymentStatus: "advance_received",
    });

    expect(updateMock).toHaveBeenCalledTimes(1);
    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "Completed",
        payment_status: "fully_paid",
      }),
    );
    expect(eqMock).toHaveBeenCalledWith("id", "db-past-1");
  });
});
