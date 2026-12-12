import { readFileSync } from "node:fs";
import { join } from "node:path";
import { QueryClient } from "@tanstack/react-query";
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AdminApp } from "@/components/AdminApp";
import { CurrencySelect } from "@/components/CurrencySelect";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { CONTACT_INFO, buildWhatsAppUrl } from "@/lib/contact";
import { CurrencyProvider, useCurrency } from "@/lib/currency";
import { TravelStateProvider, useTravelState } from "@/lib/travel-state";
import { routeTree } from "@/routeTree.gen";

function InteractiveHarness() {
  const { money } = useCurrency();
  const { favourites, toggleFavourite, passengers, setPassengers, trips, addDemoTrip } =
    useTravelState();
  return (
    <div>
      <CurrencySelect />
      <span data-testid="sample-money">{money(100)}</span>
      <button type="button" onClick={() => toggleFavourite("kyoto")}>
        Toggle Kyoto ({favourites.includes("kyoto") ? "saved" : "unsaved"})
      </button>
      <button type="button" onClick={() => setPassengers(passengers + 1)}>
        Guests: {passengers}
      </button>
      <button
        type="button"
        onClick={() =>
          addDemoTrip({
            destinationId: "kyoto",
            startDate: "2027-04-01",
            endDate: "2027-04-06",
            travellers: passengers,
            status: "upcoming",
          })
        }
      >
        Trips: {trips.length}
      </button>
    </div>
  );
}

describe("WanderWorld interactive UI controls", () => {
  it("renders a floating WhatsApp chat link pointing to https://wa.me/919042397935", () => {
    render(<WhatsAppButton />);
    const link = screen.getByRole("link", { name: /chat with wanderworld on whatsapp/i });
    expect(link).toHaveAttribute("href", "https://wa.me/919042397935");
    expect(link).toHaveAttribute("target", "_blank");
    expect(CONTACT_INFO.telHref).toBe("tel:+919042397935");
    expect(buildWhatsAppUrl("Hello")).toBe("https://wa.me/919042397935?text=Hello");
  });

  it("matches /contact, /admin, and /admin/* routes and does not expose /map", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/contact").at(-1)?.routeId).toBe("/contact");
    expect(router.matchRoutes("/admin").at(-1)?.routeId).toBe("/admin/");
    expect(router.matchRoutes("/admin/").at(-1)?.routeId).toBe("/admin/");
    expect(router.matchRoutes("/admin/dashboard").at(-1)?.routeId).toBe("/admin/dashboard");
    expect(router.matchRoutes("/map").at(-1)?.routeId).not.toBe("/map");
  });

  it("provides a valid standalone PWA manifest targeting /wanderworldz/admin", () => {
    const manifest = JSON.parse(
      readFileSync(join(process.cwd(), "public", "manifest.webmanifest"), "utf8"),
    );
    expect(manifest.display).toBe("standalone");
    expect(manifest.start_url).toBe("/wanderworldz/admin");
    expect(manifest.scope).toBe("/wanderworldz/");
    expect(manifest.short_name).toBe("WanderWorld");
    const sizes = manifest.icons.map((icon: { sizes: string }) => icon.sizes);
    expect(sizes).toContain("192x192");
    expect(sizes).toContain("512x512");
  });

  it("renders the dedicated full-screen AdminApp workspace without public website footer", async () => {
    const rootRoute = createRootRoute({ component: AdminApp });
    const indexRoute = createRoute({
      getParentRoute: () => rootRoute,
      path: "/",
      component: () => null,
    });
    const adminRoute = createRoute({
      getParentRoute: () => rootRoute,
      path: "/admin",
      component: AdminApp,
    });
    const testRouter = createRouter({
      routeTree: rootRoute.addChildren([indexRoute, adminRoute]),
      history: createMemoryHistory({ initialEntries: ["/admin"] }),
    });
    await testRouter.load();

    render(
      <CurrencyProvider>
        <TravelStateProvider>
          <RouterProvider router={testRouter} />
        </TravelStateProvider>
      </CurrencyProvider>,
    );

    expect(screen.getByRole("heading", { name: /welcome back, traveller/i })).toBeInTheDocument();
    expect(screen.queryByText(/follow our travel stories/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /cost calculator/i }));
    expect(screen.getByRole("heading", { name: /trip cost & demo booking/i })).toBeInTheDocument();
  });

  it("updates currency, favourites, passengers and demo trips in React state", () => {
    render(
      <CurrencyProvider>
        <TravelStateProvider>
          <InteractiveHarness />
        </TravelStateProvider>
      </CurrencyProvider>,
    );

    expect(screen.getByTestId("sample-money")).toHaveTextContent("₹8,300");
    fireEvent.change(screen.getByLabelText("Display currency"), { target: { value: "USD" } });
    expect(screen.getByTestId("sample-money")).toHaveTextContent("$100");

    const favBtn = screen.getByRole("button", { name: /toggle kyoto/i });
    expect(favBtn).toHaveTextContent("unsaved");
    fireEvent.click(favBtn);
    expect(favBtn).toHaveTextContent("saved");

    const guestBtn = screen.getByRole("button", { name: /guests:/i });
    expect(guestBtn).toHaveTextContent("Guests: 2");
    fireEvent.click(guestBtn);
    expect(guestBtn).toHaveTextContent("Guests: 3");

    const tripBtn = screen.getByRole("button", { name: /trips:/i });
    const initialCount = Number(tripBtn.textContent?.replace("Trips: ", ""));
    fireEvent.click(tripBtn);
    expect(tripBtn).toHaveTextContent(`Trips: ${initialCount + 1}`);
  });
});
