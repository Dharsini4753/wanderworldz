import { describe, expect, it } from "vitest";
import { countries } from "@/data/places";

describe("worldwide Explore directory", () => {
  it("covers 195 distinct countries with usable tourist highlights", () => {
    expect(countries).toHaveLength(195);
    expect(new Set(countries.map((c) => c.id)).size).toBe(195);
    expect(new Set(countries.map((c) => c.name)).size).toBe(195);
    for (const country of countries) {
      expect(country.regions.reduce((n, r) => n + r.places.length, 0)).toBeGreaterThanOrEqual(3);
      expect(new Set(country.regions.map((r) => r.name)).size).toBe(country.regions.length);
      for (const region of country.regions) {
        expect(region.name.trim()).not.toBe("");
        for (const place of region.places) {
          expect(place.name.trim()).not.toBe("");
          expect(place.note.trim()).not.toBe("");
        }
      }
    }
  });

  it("includes both UN observer countries and countries across continents", () => {
    const names = countries.map((c) => c.name);
    for (const name of ["Palestine", "Vatican City", "Egypt", "Brazil", "Canada", "New Zealand", "Thailand", "United Kingdom", "Zimbabwe"]) {
      expect(names).toContain(name);
    }
  });

  it("covers India's 28 states and 8 union territories, including the Taj Mahal", () => {
    const india = countries.find((c) => c.id === "india");
    expect(india?.regions).toHaveLength(36);
    const up = india?.regions.find((r) => r.name === "Uttar Pradesh");
    expect(up?.places.map((p) => p.name)).toContain("Taj Mahal");
    for (const name of ["Delhi", "Ladakh", "Puducherry", "Jammu and Kashmir", "Lakshadweep"]) {
      expect(india?.regions.map((r) => r.name)).toContain(name);
    }
  });
});