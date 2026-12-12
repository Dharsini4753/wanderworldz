import { describe, expect, it } from "vitest";
import { bestTimeByDestination } from "@/data/best-time";
import { destinations } from "@/data/travel";
import { formatBestMonths } from "@/lib/best-time";

describe("best-time data", () => {
  it("has one valid entry with a short note for every destination", () => {
    expect(Object.keys(bestTimeByDestination).sort()).toEqual(
      destinations.map((destination) => destination.id).sort(),
    );

    for (const destination of destinations) {
      const entry = bestTimeByDestination[destination.id];
      expect(entry, destination.id).toBeDefined();
      expect(entry?.months.length, destination.id).toBeGreaterThan(0);
      expect(
        entry?.months.every((month) => Number.isInteger(month) && month >= 1 && month <= 12),
      ).toBe(true);
      expect(entry?.note.trim().split(/\s+/).length, destination.id).toBeLessThanOrEqual(12);
    }
  });

  it("formats month ranges that wrap across the end of the year", () => {
    expect(formatBestMonths([11, 12, 1, 2])).toBe("Nov-Feb");
    expect(formatBestMonths([1, 2, 3, 10, 11, 12])).toBe("Oct-Mar");
  });
});
