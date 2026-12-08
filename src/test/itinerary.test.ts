import { describe, expect, it } from "vitest";
import { destinations } from "@/data/travel";
import { buildItinerary } from "@/lib/itinerary";

describe("itinerary planning", () => {
  it("creates exactly one itinerary entry for each selected day", () => {
    const tajMahal = destinations.find((destination) => destination.id === "taj-mahal");
    expect(tajMahal).toBeDefined();
    const itinerary = buildItinerary(tajMahal!, 5);
    expect(itinerary).toHaveLength(5);
    expect(itinerary.map((day) => day.day)).toEqual([1, 2, 3, 4, 5]);
  });
});
