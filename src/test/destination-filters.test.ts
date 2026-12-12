import { describe, expect, it } from "vitest";
import type { Destination } from "@/data/travel";
import { filterDestinations, type DestinationFilterOptions } from "@/lib/destination-filters";

const sampleDestinations: Destination[] = [
  {
    id: "kyoto",
    name: "Kyoto",
    country: "Japan",
    category: "Culture",
    rating: 4.9,
    days: 9,
    image: "",
    blurb: "Historic temples",
  },
  {
    id: "paris",
    name: "Paris",
    country: "France",
    category: "Cities",
    rating: 4.6,
    days: 3,
    image: "",
    blurb: "Romantic streets",
  },
  {
    id: "bali",
    name: "Bali",
    country: "Indonesia",
    category: "Beach",
    rating: 4.8,
    days: 5,
    image: "",
    blurb: "Island temples",
  },
];

const defaultOptions: DestinationFilterOptions = {
  query: "",
  category: "All",
  country: "All",
  minDays: 0,
  maxDays: Infinity,
  sortBy: "featured",
  savedOnly: false,
  favourites: [],
};

describe("filterDestinations", () => {
  it("searches destination names and countries case-insensitively", () => {
    expect(
      filterDestinations(sampleDestinations, { ...defaultOptions, query: "jApAn" }).map(
        (destination) => destination.id,
      ),
    ).toEqual(["kyoto"]);
    expect(
      filterDestinations(sampleDestinations, { ...defaultOptions, query: "temples" }),
    ).toHaveLength(0);
  });

  it("combines category, country, trip length, and saved-only filters", () => {
    const destinations = [
      ...sampleDestinations,
      { ...sampleDestinations[0]!, id: "tokyo", name: "Tokyo", days: 4 },
    ];

    expect(
      filterDestinations(destinations, {
        ...defaultOptions,
        category: "Culture",
        country: "Japan",
        minDays: 5,
        maxDays: 10,
        savedOnly: true,
        favourites: ["kyoto", "paris"],
      }).map((destination) => destination.id),
    ).toEqual(["kyoto"]);
  });

  it("sorts by rating, trip length, and name in the requested direction", () => {
    expect(
      filterDestinations(sampleDestinations, { ...defaultOptions, sortBy: "rating" }).map(
        (destination) => destination.id,
      ),
    ).toEqual(["kyoto", "bali", "paris"]);
    expect(
      filterDestinations(sampleDestinations, { ...defaultOptions, sortBy: "shortest" }).map(
        (destination) => destination.id,
      ),
    ).toEqual(["paris", "bali", "kyoto"]);
    expect(
      filterDestinations(sampleDestinations, { ...defaultOptions, sortBy: "name" }).map(
        (destination) => destination.id,
      ),
    ).toEqual(["bali", "kyoto", "paris"]);
  });
});
