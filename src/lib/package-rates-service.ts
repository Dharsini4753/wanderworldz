import { DEFAULT_PACKAGE_RATES, type PackageRates } from "@/data/package-rates";

export const PACKAGE_RATES_STORAGE_KEY = "wwz_package_rates";
export const PACKAGE_RATES_CHANGED_EVENT = "wwz-package-rates-change";

export function getPackageRates(): PackageRates {
  if (typeof window === "undefined") return DEFAULT_PACKAGE_RATES;
  const raw = window.localStorage.getItem(PACKAGE_RATES_STORAGE_KEY);
  if (!raw) return DEFAULT_PACKAGE_RATES;
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Saved package rates must be an object.");
  }
  const override = parsed as Partial<PackageRates>;
  const rates: PackageRates = {
    ...DEFAULT_PACKAGE_RATES,
    ...override,
    vegMealsPerPersonPerDay: {
      ...DEFAULT_PACKAGE_RATES.vegMealsPerPersonPerDay,
      ...(override.vegMealsPerPersonPerDay ?? {}),
    },
  };
  const amounts = [
    ...Object.values(rates.vegMealsPerPersonPerDay),
    rates.sightseeingPerPersonPerDay,
    rates.localVehiclePerDay,
  ];
  if (
    amounts.some((amount) => !Number.isFinite(amount) || amount < 0) ||
    !Number.isFinite(rates.nonVegPremiumPercent) ||
    rates.nonVegPremiumPercent < 0 ||
    rates.nonVegPremiumPercent > 100 ||
    !Number.isFinite(rates.serviceChargePercent) ||
    rates.serviceChargePercent < 0 ||
    rates.serviceChargePercent > 50
  ) {
    throw new Error("Saved package rates are invalid.");
  }
  return rates;
}

export function savePackageRates(rates: PackageRates): void {
  const errors = validatePackageRates(rates);
  if (errors.length) throw new Error(errors.join(" "));
  window.localStorage.setItem(PACKAGE_RATES_STORAGE_KEY, JSON.stringify(rates));
  window.dispatchEvent(new Event(PACKAGE_RATES_CHANGED_EVENT));
}

export function validatePackageRates(rates: PackageRates): string[] {
  const errors: string[] = [];
  const amounts = [
    ...Object.values(rates.vegMealsPerPersonPerDay),
    rates.sightseeingPerPersonPerDay,
    rates.localVehiclePerDay,
  ];
  if (
    amounts.some((amount) => !Number.isFinite(amount) || amount <= 0) ||
    !Number.isInteger(rates.nonVegPremiumPercent) ||
    !Number.isFinite(rates.nonVegPremiumPercent) ||
    rates.nonVegPremiumPercent < 0 ||
    rates.nonVegPremiumPercent > 100 ||
    !Number.isInteger(rates.serviceChargePercent) ||
    !Number.isFinite(rates.serviceChargePercent) ||
    rates.serviceChargePercent < 0 ||
    rates.serviceChargePercent > 50
  ) {
    errors.push(
      "Meal, sightseeing and vehicle rates must be positive; meal premium must be 0–100% and service charge 0–50%.",
    );
  }
  return errors;
}

export function resetPackageRates(): void {
  window.localStorage.removeItem(PACKAGE_RATES_STORAGE_KEY);
  window.dispatchEvent(new Event(PACKAGE_RATES_CHANGED_EVENT));
}
