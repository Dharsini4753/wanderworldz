import { beforeEach, describe, expect, it } from "vitest";
import { DEFAULT_PACKAGE_RATES } from "@/data/package-rates";
import { destinations } from "@/data/travel";
import { nearbyPlaces } from "@/data/nearby";
import { journeyDetails } from "@/data/journeys";
import { stays } from "@/data/stays";
import { estimateBudgetPackage } from "@/lib/budget-filter";
import {
  getCostIndex,
  getAllVegetarianSaving,
  getTripDays,
  clampNights,
  composeTripEstimate,
  INR_PER_USD,
} from "@/lib/trip-estimate";
import { getPackageRates, PACKAGE_RATES_STORAGE_KEY } from "@/lib/package-rates-service";
import { getStayOptions, STAYS_STORAGE_KEY } from "@/lib/stays-service";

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

describe("all-inclusive package estimates", () => {
  beforeEach(installLocalStorageMock);

  it("defines nearby places and exactly three increasingly priced rounded stay tiers per destination", () => {
    for (const destination of destinations) {
      expect(nearbyPlaces[destination.id]?.length, destination.id).toBeGreaterThanOrEqual(2);
      expect(nearbyPlaces[destination.id]?.length, destination.id).toBeLessThanOrEqual(3);
      const options = stays[destination.id]!;
      expect(options).toHaveLength(3);
      expect(options.map((option) => option.tier)).toEqual(["Budget", "Comfort", "Premium"]);
      for (const option of options) {
        expect(option.estimatedPricePerRoomPerNight).toBeGreaterThan(0);
        expect(option.estimatedPricePerRoomPerNight % 100).toBe(0);
        expect(option.priceSource).toBe("estimate");
      }
      expect(options[0]!.estimatedPricePerRoomPerNight).toBeLessThan(
        options[1]!.estimatedPricePerRoomPerNight,
      );
      expect(options[1]!.estimatedPricePerRoomPerNight).toBeLessThan(
        options[2]!.estimatedPricePerRoomPerNight,
      );
    }
  });

  it.each(["maldives", "patagonia", "swiss", "faroe"])(
    "does not assign a km distance to broad-region nearby places for %s",
    (destinationId) => {
      expect(nearbyPlaces[destinationId]?.every((place) => place.distanceKm === null)).toBe(true);
    },
  );

  it("keeps Taj Mahal nearby places distinct from the journey highlights", () => {
    const nearbyNames = nearbyPlaces["taj-mahal"]!.map((place) => place.name.toLowerCase());
    const journey = journeyDetails["taj-mahal"]!;
    const journeyText = [journey.description, ...journey.highlights].join(" ").toLowerCase();

    expect(new Set(nearbyNames).size).toBe(nearbyNames.length);
    expect(nearbyNames.some((name) => journeyText.includes(name))).toBe(false);
  });

  it("clamps nights to 1–14 and derives days as nights plus one", () => {
    expect(clampNights(-5)).toBe(1);
    expect(getTripDays(1)).toBe(2);
    expect(getTripDays(14)).toBe(15);
    expect(clampNights(99)).toBe(14);
  });

  it("uses nights, rooms, split meals, default non-veg meals and sightseeing", () => {
    const input = {
      destinationId: "taj-mahal",
      distanceKm: 0,
      transport: "train" as const,
      travellers: 3,
      nights: 2,
      rooms: 2,
      stay: stays["taj-mahal"]![1]!,
      rates: DEFAULT_PACKAGE_RATES,
    };
    const split = composeTripEstimate({
      ...input,
      vegTravellers: 2,
      nonVegTravellers: 1,
    });
    expect(split.stay).toBe(2 * 2 * 2800);
    expect(split.meals).toBe(2 * 3 * 900 + 1 * 3 * 1080);
    expect(split.sightseeing).toBe(3 * 3 * 400);
    expect(split.tripDays).toBe(3);

    const allNonVeg = composeTripEstimate(input);
    expect(allNonVeg.mealSplit).toEqual({ vegTravellers: 0, nonVegTravellers: 3 });
    expect(allNonVeg.meals).toBe(3 * 3 * 1080);
  });

  it.each([
    [1, 1],
    [4, 1],
    [5, 2],
    [9, 3],
  ])("prices local vehicles for %i travellers", (travellers, vehicles) => {
    const result = composeTripEstimate({
      destinationId: "taj-mahal",
      distanceKm: 0,
      transport: "train",
      travellers,
      nights: 1,
      stay: stays["taj-mahal"]![1]!,
      rates: DEFAULT_PACKAGE_RATES,
    });
    expect(result.vehicles).toBe(vehicles);
    expect(result.localTransport).toBe(vehicles * 2 * 2500);
  });

  it("applies service charge only when configured and clamps destination cost index", () => {
    const base = {
      destinationId: "taj-mahal",
      distanceKm: 0,
      transport: "train" as const,
      travellers: 1,
      nights: 1,
      stay: stays["taj-mahal"]![1]!,
    };
    const noCharge = composeTripEstimate({ ...base, rates: DEFAULT_PACKAGE_RATES });
    const withCharge = composeTripEstimate({
      ...base,
      rates: { ...DEFAULT_PACKAGE_RATES, serviceChargePercent: 10 },
    });
    expect(noCharge.serviceCharge).toBe(0);
    expect(withCharge.serviceCharge).toBeCloseTo(
      (withCharge.total - withCharge.serviceCharge) * 0.1,
    );
    expect(getCostIndex(100)).toBe(0.6);
    expect(getCostIndex(10000)).toBe(2.5);
  });

  it("returns the all-vegetarian saving from the saved/default meal rates", () => {
    const saving = getAllVegetarianSaving({
      destinationId: "taj-mahal",
      distanceKm: 0,
      transport: "train",
      travellers: 2,
      nights: 1,
      stay: stays["taj-mahal"]![1]!,
      rates: DEFAULT_PACKAGE_RATES,
    });
    expect(saving).toBe(2 * 2 * 900 * 0.2);
  });

  it("merges local stay and rate overrides over defaults", () => {
    const customComfort = { ...stays["taj-mahal"]![1]!, name: "Custom comfort", estimatedPricePerRoomPerNight: 3000 };
    window.localStorage.setItem(
      STAYS_STORAGE_KEY,
      JSON.stringify({ "taj-mahal": [customComfort] }),
    );
    window.localStorage.setItem(
      PACKAGE_RATES_STORAGE_KEY,
      JSON.stringify({ vegMealsPerPersonPerDay: { Comfort: 1000 }, serviceChargePercent: 5 }),
    );
    expect(getStayOptions("taj-mahal")[1]).toMatchObject(customComfort);
    expect(getStayOptions("taj-mahal")[0]).toEqual(stays["taj-mahal"]![0]);
    expect(getPackageRates()).toMatchObject({
      vegMealsPerPersonPerDay: { Budget: 500, Comfort: 1000, Premium: 1800 },
      serviceChargePercent: 5,
    });
  });

  it("uses the complete Comfort package total in budget estimates", () => {
    const estimate = estimateBudgetPackage({
      destinationId: "taj-mahal",
      distanceKm: 0,
      transport: "train",
      travellers: 2,
      nights: 1,
      rooms: 1,
      stay: stays["taj-mahal"]![1]!,
      comfortStayPrice: 2800,
      rates: DEFAULT_PACKAGE_RATES,
    });
    expect(estimate.breakdown.stay).toBe(2800);
    expect(estimate.breakdown.mealSplit).toEqual({ vegTravellers: 0, nonVegTravellers: 2 });
    expect(estimate.totalUsd).toBe(estimate.breakdown.total / INR_PER_USD);
    expect(estimate.totalUsd).toBeGreaterThan(estimate.breakdown.travel / INR_PER_USD);
  });
});
