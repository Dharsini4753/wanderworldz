import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches the photo credits page", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes("/credits").at(-1)?.routeId).toBe("/credits");
  });

  it("opens a destination on its own page, separate from the destinations list", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes("/destinations/kyoto").map((match) => match.routeId)).toEqual([
      rootRouteId,
      "/destinations/$id",
    ]);
    expect(router.matchRoutes("/destinations").at(-1)?.routeId).toBe("/destinations/");
  });

  it("keeps the legacy admin dashboard and matches every route-backed traveler view", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes("/admin/dashboard").at(-1)?.routeId).toBe("/admin/dashboard");
    expect(router.matchRoutes("/dashboard").at(-1)?.routeId).toBe("/dashboard/");

    for (const tab of [
      "explore",
      "packages",
      "bookings",
      "customer-details",
      "customers",
      "wishlist",
      "reviews",
      "feedback",
      "profile",
      "settings",
    ]) {
      expect(router.matchRoutes(`/dashboard/${tab}`).at(-1)?.routeId).toBe("/dashboard/$tab");
    }
  });
});
