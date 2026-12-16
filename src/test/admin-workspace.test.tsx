import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { WanderProvider } from "../context/WanderContext";
import { WanderWebApp } from "../pages/admin/WanderWebApp";
import { CurrencyProvider } from "../lib/currency";
import {
  recordDestinationWishlistAction,
  WISHLIST_RANKING_STORAGE_KEY,
} from "../lib/wishlist-ranking";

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

function renderWorkspace() {
  return render(
    <CurrencyProvider>
      <WanderProvider>
        <WanderWebApp onLogout={() => {}} />
      </WanderProvider>
    </CurrencyProvider>,
  );
}

describe("Admin workspace travel actions", () => {
  beforeEach(() => {
    installLocalStorageMock();
  });

  it("shows an operations overview with booking and wishlist quick actions", () => {
    renderWorkspace();

    expect(screen.getByRole("heading", { name: "Welcome back, Dharsini." })).toBeInTheDocument();
    expect(
      screen.getByText(
        "Manage incoming travel bookings, follow up with customers, and track top-performing destinations.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Recent Booking Requests Needing Follow-Up")).toBeInTheDocument();
    expect(screen.getByText("No booking requests are waiting for follow-up.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /review booking requests/i }));
    expect(screen.getAllByRole("heading", { name: /customer bookings/i })).toHaveLength(2);
  });

  it("shows public booking details, direct contact links, and saves admin follow-up", () => {
    window.localStorage.setItem(
      "wwz_bookings",
      JSON.stringify([
        {
          id: "WWZ-public-1",
          destination: "Kyoto",
          packageTitle: "7-day cultural journey",
          date: "2027-04-15",
          guests: 3,
          price: "₹42,000",
          totalCost: "₹42,000",
          customerName: "Asha Rao",
          email: "asha@example.com",
          phone: "+91 98765 43210",
          bookedAt: "2026-12-11T12:30:00.000Z",
          status: "Confirmed",
        },
      ]),
    );
    renderWorkspace();
    fireEvent.click(screen.getByRole("button", { name: /customer bookings/i }));
    expect(screen.getByLabelText("1 pending follow-up")).toBeInTheDocument();

    expect(screen.getByText("Asha Rao")).toBeInTheDocument();
    expect(screen.getByText("asha@example.com")).toBeInTheDocument();
    expect(screen.getByText("+91 98765 43210")).toBeInTheDocument();
    expect(screen.getByText("Kyoto · 7-day cultural journey")).toBeInTheDocument();
    expect(screen.getByText("₹42,000")).toBeInTheDocument();
    expect(screen.getByText(/12\/11\/2026|11\/12\/2026|2026/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /call/i })).toHaveAttribute(
      "href",
      "tel:+919876543210",
    );
    const whatsappLink = screen.getByRole("link", { name: /^whatsapp$/i });
    expect(whatsappLink).toHaveAttribute(
      "href",
      expect.stringContaining("https://wa.me/919876543210?text="),
    );
    expect(decodeURIComponent(whatsappLink.getAttribute("href") ?? "")).toContain(
      "thank you for booking Kyoto",
    );

    fireEvent.change(screen.getByRole("combobox", { name: /admin status for asha rao/i }), {
      target: { value: "Contacted" },
    });

    expect(screen.queryByLabelText("1 pending follow-up")).not.toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox", { name: /admin follow-up note for asha rao/i }), {
      target: { value: "Sent the itinerary by email." },
    });

    expect(
      JSON.parse(window.localStorage.getItem("wwz_admin_booking_followups") ?? "{}")[
        "WWZ-public-1"
      ],
    ).toEqual({ status: "Contacted", note: "Sent the itinerary by email." });
  });

  it("disables and rejects Confirmed while an advance is still pending", () => {
    window.localStorage.setItem(
      "wwz_bookings",
      JSON.stringify([
        {
          id: "WWZ-pending-1",
          destination: "Kyoto",
          packageTitle: "Cultural trip",
          date: "2027-04-15",
          guests: 2,
          price: "₹42,000",
          totalCost: "₹42,000",
          customerName: "Asha Rao",
          email: "asha@example.com",
          phone: "9876543210",
          bookedAt: "2026-12-11T12:30:00.000Z",
          paymentStatus: "advance_pending",
        },
      ]),
    );
    renderWorkspace();
    fireEvent.click(screen.getByRole("button", { name: /customer bookings/i }));

    expect(screen.getByText("Quote not accepted yet")).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Confirmed" })).toBeDisabled();
    fireEvent.change(screen.getByRole("combobox", { name: /admin status for asha rao/i }), {
      target: { value: "Confirmed" },
    });

    expect(window.localStorage.getItem("wwz_admin_booking_followups")).toBeNull();
  });

  it("shows the available destination and package catalog", () => {
    renderWorkspace();
    fireEvent.click(screen.getByRole("button", { name: /packages & destinations/i }));

    expect(screen.getAllByRole("heading", { name: /packages & destinations/i })).toHaveLength(2);
    expect(screen.getAllByText("India Signature Experience").length).toBeGreaterThan(0);
    expect(screen.getAllByText("5-day curated package").length).toBeGreaterThan(0);
  });

  it("builds the registered customer directory from customer and booking records", () => {
    window.localStorage.setItem(
      "wwz_customers",
      JSON.stringify([
        {
          name: "Asha Rao",
          email: "asha@example.com",
          phone: "+91 98765 43210",
          signedUpAt: "2026-10-01T10:00:00.000Z",
        },
      ]),
    );
    window.localStorage.setItem(
      "wwz_customer_bookings",
      JSON.stringify([
        {
          id: "WWZ-legacy-1",
          destination: "Kyoto",
          packageTitle: "Cultural journey",
          date: "2027-04-15",
          guests: 2,
          totalCost: "₹42,000",
          customer: {
            name: "Asha Rao",
            email: "asha@example.com",
            phone: "+91 98765 43210",
          },
          bookedAt: "2026-12-11T12:30:00.000Z",
        },
      ]),
    );

    renderWorkspace();
    fireEvent.click(screen.getByRole("button", { name: /^customers/i }));

    expect(screen.getAllByRole("heading", { name: "Customers" })).toHaveLength(2);
    expect(screen.getByText("Asha Rao")).toBeInTheDocument();
    expect(screen.getByText("+91 98765 43210")).toBeInTheDocument();
    expect(screen.getByText("1", { selector: "p" })).toBeInTheDocument();
  });

  it("shows the live public Top 10 wishlist and refreshes on a like event", async () => {
    renderWorkspace();
    fireEvent.click(screen.getByRole("button", { name: /^wishlist analytics$/i }));

    expect(screen.getAllByRole("heading", { name: /^wishlist analytics$/i })).toHaveLength(2);
    expect(screen.getAllByRole("progressbar")).toHaveLength(10);

    recordDestinationWishlistAction("kyoto", true);
    await waitFor(() => {
      const kyotoCard = screen.getByRole("heading", { name: "Kyoto" }).closest("article");
      expect(kyotoCard).toHaveTextContent("#1");
      expect(kyotoCard).toHaveTextContent("Japan · Culture");
      expect(kyotoCard).toHaveTextContent("1");
    });
  });

  it("reloads wishlist rankings from cross-tab storage updates", async () => {
    renderWorkspace();
    fireEvent.click(screen.getByRole("button", { name: /^wishlist analytics$/i }));

    const ranking = {
      kyoto: {
        id: "kyoto",
        name: "Kyoto",
        country: "Japan",
        category: "Culture",
        image: "kyoto.jpg",
        totalLikes: 3,
        lastReachedCountAt: "2026-03-01T10:00:00.000Z",
      },
    };
    window.localStorage.setItem(WISHLIST_RANKING_STORAGE_KEY, JSON.stringify(ranking));
    window.dispatchEvent(
      new StorageEvent("storage", {
        key: WISHLIST_RANKING_STORAGE_KEY,
        newValue: JSON.stringify(ranking),
      }),
    );

    await waitFor(() => {
      const kyotoCard = screen.getByRole("heading", { name: "Kyoto" }).closest("article");
      expect(kyotoCard).toHaveTextContent("#1");
      expect(kyotoCard).toHaveTextContent("3");
    });
  });

  it("toggles the dashboard theme and restores the saved selection", async () => {
    const workspace = renderWorkspace();
    fireEvent.click(screen.getByRole("button", { name: /settings/i }));
    const themeSwitch = screen.getByRole("switch", { name: /dark mode/i });

    expect(themeSwitch).toHaveAttribute("aria-checked", "false");
    fireEvent.click(themeSwitch);

    await waitFor(() => {
      expect(document.querySelector("[data-admin-theme]")).toHaveAttribute(
        "data-admin-theme",
        "dark",
      );
      expect(window.localStorage.getItem("wwz_admin_theme")).toBe("dark");
    });

    workspace.unmount();
    renderWorkspace();

    await waitFor(() => {
      expect(document.querySelector("[data-admin-theme]")).toHaveAttribute(
        "data-admin-theme",
        "dark",
      );
    });
    fireEvent.click(screen.getByRole("button", { name: /settings/i }));
    expect(screen.getByRole("switch", { name: /dark mode/i })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  it("moves manually completed bookings out of Customer Bookings and into Customer Details", async () => {
    window.localStorage.setItem(
      "wwz_bookings",
      JSON.stringify([
        {
          id: "WWZ-manual-complete",
          destination: "Kyoto",
          packageTitle: "7-day cultural journey",
          date: "2027-04-15",
          nights: 3,
          guests: 2,
          price: "₹42,000",
          totalCost: "₹42,000",
          totalAmount: 500,
          advanceAmount: 375,
          balanceAmount: 125,
          paymentStatus: "fully_paid",
          customerName: "Asha Rao",
          email: "asha@example.com",
          phone: "+91 98765 43210",
          bookedAt: "2026-12-11T12:30:00.000Z",
          status: "Confirmed",
        },
      ]),
    );
    renderWorkspace();
    fireEvent.click(screen.getByRole("button", { name: /customer bookings/i }));
    expect(screen.getByText("WWZ-manual-complete")).toBeInTheDocument();

    fireEvent.change(screen.getByRole("combobox", { name: /admin status for asha rao/i }), {
      target: { value: "Completed" },
    });

    await waitFor(() => {
      expect(screen.queryByText("WWZ-manual-complete")).not.toBeInTheDocument();
    });
    expect(screen.getByText("All active bookings are completed")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^customer details/i }));
    expect(screen.getAllByRole("heading", { name: "Customer Details" })).toHaveLength(2);
    expect(screen.getByText("WWZ-manual-complete")).toBeInTheDocument();
    expect(screen.getAllByText("Asha Rao").length).toBeGreaterThan(0);
    expect(screen.getByText("asha@example.com")).toBeInTheDocument();
    expect(screen.getByText("+91 98765 43210")).toBeInTheDocument();
    expect(screen.getAllByText(/Completed/).length).toBeGreaterThan(0);

    const savedBookings = JSON.parse(window.localStorage.getItem("wwz_bookings") ?? "[]");
    expect(savedBookings[0]?.status).toBe("Completed");
  });

  it("auto-completes past fully paid trips, excludes them from Customer Bookings, and supports searching Customer Details", async () => {
    window.localStorage.setItem(
      "wwz_bookings",
      JSON.stringify([
        {
          id: "WWZ-past-paid",
          destination: "Goa",
          packageTitle: "Coastal escape",
          date: "2025-01-10",
          nights: 2,
          guests: 2,
          price: "$400",
          totalCost: "$400",
          totalAmount: 400,
          advanceAmount: 300,
          balanceAmount: 100,
          paymentStatus: "fully_paid",
          customerName: "Meera Nair",
          email: "meera@example.com",
          phone: "+91 91111 22222",
          bookedAt: "2024-12-01T10:00:00.000Z",
          status: "Confirmed",
        },
        {
          id: "WWZ-active-1",
          destination: "Manali",
          packageTitle: "Mountain retreat",
          date: "2027-06-15",
          nights: 3,
          guests: 4,
          price: "$600",
          totalCost: "$600",
          totalAmount: 600,
          advanceAmount: 450,
          balanceAmount: 150,
          paymentStatus: "advance_received",
          customerName: "Vikram Sen",
          email: "vikram@example.com",
          phone: "+91 93333 44444",
          bookedAt: "2026-12-10T10:00:00.000Z",
          status: "Confirmed",
        },
      ]),
    );

    renderWorkspace();

    await waitFor(() => {
      const stored = JSON.parse(window.localStorage.getItem("wwz_bookings") ?? "[]");
      expect(stored.find((item: { id: string }) => item.id === "WWZ-past-paid")?.status).toBe(
        "Completed",
      );
      expect(stored.find((item: { id: string }) => item.id === "WWZ-active-1")?.status).toBe(
        "Confirmed",
      );
    });

    fireEvent.click(screen.getByRole("button", { name: /customer bookings/i }));
    expect(screen.getByText("WWZ-active-1")).toBeInTheDocument();
    expect(screen.queryByText("WWZ-past-paid")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^customer details/i }));
    expect(screen.getByText("WWZ-past-paid")).toBeInTheDocument();
    expect(screen.queryByText("WWZ-active-1")).not.toBeInTheDocument();

    const searchInput = screen.getByRole("searchbox", {
      name: /search completed customers and tours/i,
    });
    fireEvent.change(searchInput, { target: { value: "no-match-xyz" } });
    expect(screen.getByText("No completed customer records match your search.")).toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: "Meera" } });
    expect(screen.getByText("WWZ-past-paid")).toBeInTheDocument();
  });

  it("auto-completes a past trip when remaining balance is marked received", async () => {
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    window.localStorage.setItem(
      "wwz_bookings",
      JSON.stringify([
        {
          id: "WWZ-past-balance",
          destination: "Ooty",
          packageTitle: "Nilgiri Hills",
          date: "2025-02-01",
          nights: 2,
          guests: 2,
          price: "$300",
          totalCost: "$300",
          totalAmount: 300,
          advanceAmount: 225,
          balanceAmount: 75,
          paymentStatus: "advance_received",
          customerName: "Kiran Dev",
          email: "kiran@example.com",
          phone: "+91 94444 55555",
          bookedAt: "2025-01-10T10:00:00.000Z",
          status: "Confirmed",
        },
      ]),
    );

    try {
      renderWorkspace();
      fireEvent.click(screen.getByRole("button", { name: /customer bookings/i }));
      expect(screen.getByText("WWZ-past-balance")).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: /mark balance received/i }));

      await waitFor(() => {
        expect(screen.queryByText("WWZ-past-balance")).not.toBeInTheDocument();
      });

      const stored = JSON.parse(window.localStorage.getItem("wwz_bookings") ?? "[]");
      expect(stored[0]?.paymentStatus).toBe("fully_paid");
      expect(stored[0]?.status).toBe("Completed");

      fireEvent.click(screen.getByRole("button", { name: /^customer details/i }));
      expect(screen.getByText("WWZ-past-balance")).toBeInTheDocument();
      expect(screen.getAllByText("Kiran Dev").length).toBeGreaterThan(0);
    } finally {
      confirmSpy.mockRestore();
    }
  });

  it("shows Upcoming Trips Alert banner, card badges, and sidebar/header reminder counts for trips within 3 days", () => {
    const localIsoDate = (offsetDays: number) => {
      const now = new Date();
      const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offsetDays);
      const year = target.getFullYear();
      const month = String(target.getMonth() + 1).padStart(2, "0");
      const day = String(target.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    };

    window.localStorage.setItem(
      "wwz_bookings",
      JSON.stringify([
        {
          id: "WWZ-soon-0",
          destination: "Coorg",
          packageTitle: "Coffee Estate",
          date: localIsoDate(0),
          nights: 2,
          guests: 2,
          price: "$300",
          totalCost: "$300",
          totalAmount: 300,
          advanceAmount: 225,
          balanceAmount: 75,
          paymentStatus: "advance_received",
          customerName: "Ananya Roy",
          email: "ananya@example.com",
          phone: "+91 95555 11111",
          bookedAt: "2026-12-01T10:00:00.000Z",
          status: "Confirmed",
        },
        {
          id: "WWZ-soon-1",
          destination: "Jaipur",
          packageTitle: "Royal Palaces",
          date: localIsoDate(1),
          nights: 2,
          guests: 2,
          price: "$400",
          totalCost: "$400",
          totalAmount: 400,
          advanceAmount: 300,
          balanceAmount: 100,
          paymentStatus: "fully_paid",
          customerName: "Rohan Verma",
          email: "rohan@example.com",
          phone: "+91 95555 22222",
          bookedAt: "2026-12-02T10:00:00.000Z",
          status: "Upcoming",
        },
        {
          id: "WWZ-soon-2",
          destination: "Munnar",
          packageTitle: "Tea Hills",
          date: localIsoDate(2),
          nights: 2,
          guests: 2,
          price: "$250",
          totalCost: "$250",
          totalAmount: 250,
          advanceAmount: 180,
          balanceAmount: 70,
          paymentStatus: "advance_pending",
          customerName: "Divya Menon",
          email: "divya@example.com",
          phone: "+91 95555 33333",
          bookedAt: "2026-12-03T10:00:00.000Z",
          status: "Upcoming",
        },
        {
          id: "WWZ-later-5",
          destination: "Leh",
          packageTitle: "Mountain Expedition",
          date: localIsoDate(5),
          nights: 4,
          guests: 2,
          price: "$700",
          totalCost: "$700",
          totalAmount: 700,
          paymentStatus: "advance_received",
          customerName: "Farhan Ali",
          email: "farhan@example.com",
          phone: "+91 95555 44444",
          bookedAt: "2026-12-04T10:00:00.000Z",
          status: "Confirmed",
        },
        {
          id: "WWZ-cancelled-1",
          destination: "Hampi",
          packageTitle: "Ruins Walk",
          date: localIsoDate(1),
          nights: 1,
          guests: 2,
          price: "$150",
          totalCost: "$150",
          totalAmount: 150,
          paymentStatus: "advance_pending",
          customerName: "Cancelled Guest",
          email: "cancel@example.com",
          phone: "+91 95555 55555",
          bookedAt: "2026-12-04T10:00:00.000Z",
          status: "Cancelled",
        },
        {
          id: "WWZ-completed-1",
          destination: "Udaipur",
          packageTitle: "Lake Retreat",
          date: localIsoDate(1),
          nights: 1,
          guests: 2,
          price: "$200",
          totalCost: "$200",
          totalAmount: 200,
          paymentStatus: "fully_paid",
          customerName: "Completed Guest",
          email: "done@example.com",
          phone: "+91 95555 66666",
          bookedAt: "2026-12-04T10:00:00.000Z",
          status: "Completed",
        },
      ]),
    );

    renderWorkspace();

    // Header and sidebar reminder badges
    expect(screen.getByRole("button", { name: "3 upcoming trip reminders" })).toHaveTextContent(
      "3 Upcoming",
    );
    expect(screen.getByLabelText("3 trips starting within 3 days")).toHaveTextContent("3 soon");

    // Dashboard alert banner
    const dashboardAlert = screen.getByRole("region", { name: "Upcoming Trips Alert" });
    expect(dashboardAlert).toHaveTextContent("Ananya Roy");
    expect(dashboardAlert).toHaveTextContent("Starts Today");
    expect(dashboardAlert).toHaveTextContent("Balance Pending");
    expect(dashboardAlert).toHaveTextContent("Rohan Verma");
    expect(dashboardAlert).toHaveTextContent("Starts Tomorrow");
    expect(dashboardAlert).toHaveTextContent("Balance Paid");
    expect(dashboardAlert).toHaveTextContent("Divya Menon");
    expect(dashboardAlert).toHaveTextContent("Starts in 2 days");
    expect(dashboardAlert).not.toHaveTextContent("Farhan Ali");
    expect(dashboardAlert).not.toHaveTextContent("Cancelled Guest");
    expect(dashboardAlert).not.toHaveTextContent("Completed Guest");

    // Navigate to Customer Bookings via header reminder button
    fireEvent.click(screen.getByRole("button", { name: "3 upcoming trip reminders" }));

    // Bookings page alert banner and highlighted booking card badges
    expect(screen.getByRole("region", { name: "Upcoming Trips Alert" })).toBeInTheDocument();
    expect(screen.getByText("Upcoming Today")).toBeInTheDocument();
    expect(screen.getByText("Upcoming Tomorrow")).toBeInTheDocument();
    expect(screen.getByText("Upcoming in 2 days")).toBeInTheDocument();
  });
});
