import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HomePage } from "@/components/HomePage";
import { CurrencyProvider } from "@/lib/currency";
import { TravelStateProvider } from "@/lib/travel-state";

describe("Home page navigation", () => {
  it("places the active Home link before Destinations", async () => {
    const rootRoute = createRootRoute();
    const homeRoute = createRoute({
      getParentRoute: () => rootRoute,
      path: "/",
      component: HomePage,
    });
    const router = createRouter({
      routeTree: rootRoute.addChildren([homeRoute]),
      history: createMemoryHistory({ initialEntries: ["/"] }),
    });
    await router.load();

    render(
      <CurrencyProvider>
        <TravelStateProvider>
          <RouterProvider router={router} />
        </TravelStateProvider>
      </CurrencyProvider>,
    );

    const navigationLinks = within(screen.getByRole("navigation")).getAllByRole("link");
    expect(navigationLinks[0]).toHaveTextContent("Home");
    expect(navigationLinks[1]).toHaveTextContent("Destinations");
    expect(navigationLinks[0]).toHaveClass("text-accent");
    expect(navigationLinks[0]).toHaveAttribute("aria-current", "page");
  });
});
