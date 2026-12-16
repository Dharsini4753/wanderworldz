import { describe, it, expect } from "vitest";
import {
  destinations,
  FEATURED_DESTINATION_COUNT,
  featuredDestinations,
} from "@/data/travel";
import { getJourneyDetail } from "@/data/journeys";
import { landmarkAliases } from "@/lib/place-photo";

const normalize = (value: string) =>
  value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

describe("featured destinations include India", () => {
  const india = destinations.filter((d) => d.country === "India");

  it("shows the Taj Mahal in the featured destinations", () => {
    const taj = destinations.find((d) => d.name === "Taj Mahal");
    expect(taj).toBeDefined();
    expect(taj?.country).toBe("India");
  });

  it("lists at least 8 Indian tourist places", () => {
    expect(india.length).toBeGreaterThanOrEqual(8);
  });

  it("gives every Indian place a photo and a category that exists", () => {
    for (const d of india) {
      expect(d.image.startsWith("https://")).toBe(true);
      expect(["Beach", "Mountains", "Cities", "Culture", "Adventure"]).toContain(d.category);
    }
  });

  it("adds 32 unique Indian destinations without expanding the homepage featured list", () => {
    expect(india).toHaveLength(41);
    expect(destinations).toHaveLength(56);
    expect(new Set(destinations.map((d) => d.id)).size).toBe(destinations.length);
    expect(FEATURED_DESTINATION_COUNT).toBe(24);
    expect(featuredDestinations).toHaveLength(24);
    expect(featuredDestinations).toEqual(destinations.slice(0, 24));

    for (const destination of india.slice(9)) {
      expect(destination.rating).toBeGreaterThanOrEqual(4.3);
      expect(destination.rating).toBeLessThanOrEqual(4.9);
      expect(destination.days).toBeGreaterThanOrEqual(2);
      expect(destination.days).toBeLessThanOrEqual(12);
      expect(getJourneyDetail(destination).coordinates).not.toEqual([20, 0]);
    }
  });

  it("gives every one of the 56 destinations a unique HTTPS image URL and specific landmark search alias", () => {
    const urls = destinations.map((destination) => destination.image);
    expect(new Set(urls).size).toBe(56);

    for (const destination of destinations) {
      expect(destination.image.startsWith("https://")).toBe(true);
      expect(destination.region?.trim().length).toBeGreaterThan(0);
      expect(landmarkAliases[normalize(destination.name)]).toBeDefined();
    }

    expect(landmarkAliases["neermahal"]?.query).toBe("Neermahal Palace Rudrasagar Lake Tripura");
    expect(landmarkAliases["valley of flowers"]?.query).toBe("Valley of Flowers Uttarakhand wildflowers");
  });
});
