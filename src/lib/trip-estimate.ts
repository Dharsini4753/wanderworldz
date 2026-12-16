import type { PackageRates } from "@/data/package-rates";
import { getNearbyPlaces } from "@/data/nearby";
import type { StayOption, StayTier } from "@/data/stays";
import { getPackageRates } from "@/lib/package-rates-service";
import { getStayOptions } from "@/lib/stays-service";
import { calcTravelCost, type Transport } from "@/lib/cost";

export const MIN_NIGHTS = 1;
export const MAX_NIGHTS = 14;
export const INR_PER_USD = 83;

export type EstimateTransport = Transport;
export type TripEstimateInput = {
  destinationId: string;
  distanceKm: number;
  transport: EstimateTransport;
  travellers: number;
  nights: number;
  rooms?: number;
  stay: Pick<StayOption, "tier" | "estimatedPricePerRoomPerNight">;
  comfortStayPrice?: number;
  selectedNearby?: string[];
  vegTravellers?: number;
  nonVegTravellers?: number;
  rates?: PackageRates;
};
export type EstimatedBreakdown = {
  travel: number;
  stay: number;
  meals: number;
  sightseeing: number;
  localTransport: number;
  serviceCharge: number;
  total: number;
  rooms: number;
  tripDays: number;
  vehicles: number;
  localVehicleDays: number;
  costIndex: number;
  mealSplit: { vegTravellers: number; nonVegTravellers: number };
};

export function clampNights(nights: number): number {
  if (!Number.isFinite(nights)) throw new Error("Nights must be a finite number.");
  return Math.max(MIN_NIGHTS, Math.min(MAX_NIGHTS, Math.floor(nights)));
}

export function getTripDays(nights: number): number {
  return clampNights(nights) + 1;
}

export function getCostIndex(comfortStayPrice: number): number {
  return Math.max(0.6, Math.min(2.5, comfortStayPrice / 2800));
}

function getTravelInInr(input: TripEstimateInput): number {
  const travellers = Math.max(1, Math.floor(input.travellers));
  return (
    calcTravelCost({
      distanceKm: input.distanceKm,
      transport: input.transport,
      passengers: travellers,
    }).total * INR_PER_USD
  );
}

export function composeTripEstimate(input: TripEstimateInput): EstimatedBreakdown {
  if (!Number.isInteger(input.travellers) || input.travellers < 1) {
    throw new Error("Travellers must be a positive integer.");
  }
  const nights = clampNights(input.nights);
  const tripDays = nights + 1;
  const rooms = input.rooms ?? Math.ceil(input.travellers / 2);
  if (!Number.isInteger(rooms) || rooms < 1) throw new Error("Rooms must be a positive integer.");
  const rates = input.rates ?? getPackageRates();
  const nearby = getNearbyPlaces(input.destinationId);
  const selected = (input.selectedNearby ?? []).map((id) => {
    const place = nearby.find((item) => item.id === id);
    if (!place) throw new Error(`Unknown nearby place "${id}" for ${input.destinationId}.`);
    return place;
  });
  const vegTravellers = input.vegTravellers ?? 0;
  const nonVegTravellers = input.nonVegTravellers ?? input.travellers - vegTravellers;
  if (
    !Number.isInteger(vegTravellers) ||
    !Number.isInteger(nonVegTravellers) ||
    vegTravellers < 0 ||
    nonVegTravellers < 0 ||
    vegTravellers + nonVegTravellers !== input.travellers
  ) {
    throw new Error("Vegetarian and non-vegetarian counts must be non-negative integers totaling travellers.");
  }
  const comfortStayPrice =
    input.comfortStayPrice ??
    getStayOptions(input.destinationId).find((option) => option.tier === "Comfort")
      ?.estimatedPricePerRoomPerNight ??
    input.stay.estimatedPricePerRoomPerNight;
  const costIndex = getCostIndex(comfortStayPrice);
  const vegRate = rates.vegMealsPerPersonPerDay[input.stay.tier as StayTier] * costIndex;
  const nonVegRate = vegRate * (1 + rates.nonVegPremiumPercent / 100);
  const meals = (vegTravellers * vegRate + nonVegTravellers * nonVegRate) * tripDays;
  const sightseeing =
    input.travellers * tripDays * rates.sightseeingPerPersonPerDay * costIndex;
  const vehicles = Math.ceil(input.travellers / 4);
  const extraVehicleDays = selected.reduce(
    (total, place) =>
      total +
      Math.max(place.extraTimeDays, Math.ceil((place.distanceKm ?? 0) / 100) * 0.5),
    0,
  );
  const localVehicleDays = tripDays + extraVehicleDays;
  const travel = getTravelInInr(input);
  const stay =
    nights * rooms * input.stay.estimatedPricePerRoomPerNight;
  const localTransport = vehicles * localVehicleDays * rates.localVehiclePerDay;
  const subtotal = travel + stay + meals + sightseeing + localTransport;
  const serviceCharge = subtotal * (rates.serviceChargePercent / 100);
  return {
    travel,
    stay,
    meals,
    sightseeing,
    localTransport,
    serviceCharge,
    total: subtotal + serviceCharge,
    rooms,
    tripDays,
    vehicles,
    localVehicleDays,
    costIndex,
    mealSplit: { vegTravellers, nonVegTravellers },
  };
}

export function getAllVegetarianSaving(input: TripEstimateInput): number {
  const rates = input.rates ?? getPackageRates();
  const current = composeTripEstimate({ ...input, rates });
  const vegetarian = composeTripEstimate({
    ...input,
    rates,
    vegTravellers: input.travellers,
    nonVegTravellers: 0,
  });
  return Math.max(0, current.total - vegetarian.total);
}
