import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getTopWishlistDestinations,
  recordDestinationWishlistAction,
  recordExploreWishlistAction,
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

describe("public wishlist ranking", () => {
  beforeEach(() => {
    installLocalStorageMock();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("keeps event-driven counts and timestamps when the calendar advances", () => {
    vi.setSystemTime(new Date("2026-03-01T10:00:00.000Z"));
    recordDestinationWishlistAction("kyoto", true);

    vi.setSystemTime(new Date("2030-03-01T10:00:00.000Z"));
    const stored = JSON.parse(window.localStorage.getItem(WISHLIST_RANKING_STORAGE_KEY) ?? "{}");
    expect(stored.kyoto).toMatchObject({
      totalLikes: 1,
      lastReachedCountAt: "2026-03-01T10:00:00.000Z",
    });
    expect(getTopWishlistDestinations(10).find((entry) => entry.id === "kyoto")?.totalLikes).toBe(
      1,
    );

    recordDestinationWishlistAction("kyoto", false);
    const afterRemoval = JSON.parse(
      window.localStorage.getItem(WISHLIST_RANKING_STORAGE_KEY) ?? "{}",
    );
    expect(afterRemoval.kyoto).toMatchObject({
      totalLikes: 0,
      lastReachedCountAt: "2030-03-01T10:00:00.000Z",
    });
  });

  it("breaks ties by who reached the count first and promotes a destination after a new like", () => {
    vi.setSystemTime(new Date("2026-03-01T10:00:00.000Z"));
    recordDestinationWishlistAction("kyoto", true);

    vi.setSystemTime(new Date("2026-03-01T10:00:01.000Z"));
    recordDestinationWishlistAction("paris", true);
    expect(
      getTopWishlistDestinations(10)
        .filter((entry) => entry.totalLikes === 1)
        .slice(0, 2)
        .map((entry) => entry.id),
    ).toEqual(["kyoto", "paris"]);

    vi.setSystemTime(new Date("2026-03-01T10:00:02.000Z"));
    recordDestinationWishlistAction("paris", true);
    expect(getTopWishlistDestinations(10)[0]?.id).toBe("paris");
  });

  it("includes Explore bookmarks in counts and removes them from the ranking at zero", () => {
    const place = {
      countryName: "Nepal",
      regionName: "Bagmati",
      placeName: "Bandipur",
      note: "A hilltop village.",
    };
    recordExploreWishlistAction(place, true);

    expect(getTopWishlistDestinations(10).find((entry) => entry.name === "Bandipur")).toMatchObject(
      {
        country: "Nepal",
        category: "Bagmati",
        totalLikes: 1,
        image: "",
      },
    );

    recordExploreWishlistAction(place, false);
    expect(getTopWishlistDestinations(10).some((entry) => entry.name === "Bandipur")).toBe(false);
  });
});
