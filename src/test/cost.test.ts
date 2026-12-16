import { describe, it, expect } from "vitest";
import { availableTransports, calcTravelCost, distanceKm } from "@/lib/cost";
import { destinations } from "@/data/travel";
import { journeyDetails } from "@/data/journeys";
import { origins } from "@/data/origins";

describe("travel cost", () => {
  it("charges each passenger by distance and transport type, plus 8% tax", () => {
    const r = calcTravelCost({ distanceKm: 1000, transport: "train", passengers: 2 });
    expect(r.routeKm).toBe(1200);
    expect(r.fare).toBeCloseTo(36);
    expect(r.fees).toBeCloseTo(4);
    expect(r.tax).toBeCloseTo(3.2);
    expect(r.total).toBeCloseTo(43.2);
    expect(r.perPerson).toBeCloseTo(21.6);
  });
  it("total grows with passengers while the per-person cost stays the same", () => {
    const one = calcTravelCost({ distanceKm: 500, transport: "bus", passengers: 1 });
    const six = calcTravelCost({ distanceKm: 500, transport: "bus", passengers: 6 });
    expect(six.total).toBeCloseTo(one.total * 6);
    expect(six.perPerson).toBeCloseTo(one.perPerson);
  });
  it("a longer distance and a flight both cost more", () => {
    const near = calcTravelCost({ distanceKm: 300, transport: "bus", passengers: 1 });
    const far = calcTravelCost({ distanceKm: 900, transport: "bus", passengers: 1 });
    const fly = calcTravelCost({ distanceKm: 900, transport: "flight", passengers: 1 });
    expect(far.total).toBeGreaterThan(near.total);
    expect(fly.total).toBeGreaterThan(far.total);
  });
  it("a car is priced per car of 4 seats and shared between passengers", () => {
    const r = calcTravelCost({ distanceKm: 100, transport: "car", passengers: 5 });
    expect(r.units).toBe(2);
    expect(r.total).toBeCloseTo((130 * 0.14 * 2 + 10) * 1.08);
    expect(r.perPerson).toBeCloseTo(r.total / 5);
    expect(calcTravelCost({ distanceKm: 100, transport: "car", passengers: 4 }).units).toBe(1);
  });
  it("offers bus, car and train only within one country", () => {
    expect(availableTransports("India", "India")).toEqual(["bus", "car", "train", "flight"]);
    expect(availableTransports("India", "Japan")).toEqual(["flight"]);
  });

  it("measures a realistic distance and has a location for every place", () => {
    const chennai = origins.find((o) => o.id === "chennai")!;
    const km = distanceKm(chennai.coordinates, journeyDetails["munnar"]!.coordinates);
    expect(km).toBeGreaterThan(400);
    expect(km).toBeLessThan(520);
    for (const d of destinations) expect(journeyDetails[d.id], d.id).toBeDefined();
  });
});
