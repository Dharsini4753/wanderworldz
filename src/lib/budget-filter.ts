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
