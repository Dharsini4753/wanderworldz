import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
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

    expect(screen.getByText("Advance not received yet")).toBeInTheDocument();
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
});
