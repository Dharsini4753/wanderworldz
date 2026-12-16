export type PackageRates = {
  vegMealsPerPersonPerDay: Record<"Budget" | "Comfort" | "Premium", number>;
  nonVegPremiumPercent: number;
  sightseeingPerPersonPerDay: number;
  localVehiclePerDay: number;
  serviceChargePercent: number;
};

export const DEFAULT_PACKAGE_RATES: PackageRates = {
  vegMealsPerPersonPerDay: { Budget: 500, Comfort: 900, Premium: 1800 },
  nonVegPremiumPercent: 20,
  sightseeingPerPersonPerDay: 400,
  localVehiclePerDay: 2500,
  serviceChargePercent: 0,
};
