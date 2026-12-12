import { describe, expect, it } from "vitest";
import { filterTripsWithinBudget } from "@/lib/budget-filter";

const estimates = [
  { destination: "Far", totalUsd: 400 },
  { destination: "Exact", totalUsd: 250 },
  { destination: "Cheap", totalUsd: 100 },
];

describe("filterTripsWithinBudget", () => {
  it("includes the budget boundary and sorts matches cheapest first", () => {
    expect(filterTripsWithinBudget(estimates, 250)).toEqual([
      { destination: "Cheap", totalUsd: 100 },
      { destination: "Exact", totalUsd: 250 },
    ]);
  });

  it("returns no destinations when the budget is below every estimate", () => {
    expect(filterTripsWithinBudget(estimates, 99)).toEqual([]);
  });
});
