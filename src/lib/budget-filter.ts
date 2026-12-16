import type { TripEstimateInput } from "@/lib/trip-estimate";
import { composeTripEstimate, INR_PER_USD } from "@/lib/trip-estimate";

export type TripEstimate<T> = {
  destination: T;
  totalUsd: number;
};

export function filterTripsWithinBudget<T>(
  estimates: readonly TripEstimate<T>[],
  budgetUsd: number,
): TripEstimate<T>[] {
  return estimates
    .filter((estimate) => estimate.totalUsd <= budgetUsd)
    .slice()
    .sort((a, b) => a.totalUsd - b.totalUsd);
}

export function estimateBudgetPackage(input: TripEstimateInput): {
  totalUsd: number;
  breakdown: ReturnType<typeof composeTripEstimate>;
} {
  const breakdown = composeTripEstimate({
    ...input,
    selectedNearby: [],
    vegTravellers: 0,
    nonVegTravellers: input.travellers,
  });
  return { totalUsd: breakdown.total / INR_PER_USD, breakdown };
}
