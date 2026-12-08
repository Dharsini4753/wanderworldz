import { describe, it, expect } from "vitest";
import { destinations } from "@/data/travel";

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
});
