import { useEffect, useMemo, useState } from "react";
import { getNearbyPlaces } from "@/data/nearby";
import type { StayOption } from "@/data/stays";
import { getStayOptions, STAYS_CHANGED_EVENT } from "@/lib/stays-service";
import {
  getPackageRates,
  PACKAGE_RATES_CHANGED_EVENT,
} from "@/lib/package-rates-service";
import {
  composeTripEstimate,
  getAllVegetarianSaving,
  getTripDays,
  INR_PER_USD,
  type EstimateTransport,
  type EstimatedBreakdown,
} from "@/lib/trip-estimate";

export type TripPlanSelection = {
  nights: number;
  rooms: number;
  selectedNearby: string[];
  stayOptionId: string;
};

export function defaultTripPlanSelection(travellers: number): TripPlanSelection {
  return {
    nights: 2,
    rooms: Math.ceil(travellers / 2),
    selectedNearby: [],
    stayOptionId: "",
  };
}

export function TripCustomisation({
  destinationId,
  destinationName,
  travellers,
  distanceKm,
  transport,
  selection,
  onChange,
  onEstimate,
  money,
}: {
  destinationId: string;
  destinationName: string;
  travellers: number;
  distanceKm: number;
  transport: EstimateTransport;
  selection: TripPlanSelection;
  onChange: (selection: TripPlanSelection) => void;
  onEstimate?: (estimate: EstimatedBreakdown) => void;
  money: (amountUsd: number, digits?: number) => string;
}) {
  const [options, setOptions] = useState<StayOption[]>(() => getStayOptions(destinationId));
  const [rates, setRates] = useState(getPackageRates);
  useEffect(() => {
    const refresh = () => setOptions(getStayOptions(destinationId));
    const refreshRates = () => setRates(getPackageRates());
    window.addEventListener(STAYS_CHANGED_EVENT, refresh);
    window.addEventListener(PACKAGE_RATES_CHANGED_EVENT, refreshRates);
    return () => {
      window.removeEventListener(STAYS_CHANGED_EVENT, refresh);
      window.removeEventListener(PACKAGE_RATES_CHANGED_EVENT, refreshRates);
    };
  }, [destinationId]);

  const comfort = options.find((option) => option.tier === "Comfort") ?? options[0];
  const selectedStay =
    options.find((option) => option.id === selection.stayOptionId) ?? comfort;
  useEffect(() => {
    if (selectedStay && selectedStay.id !== selection.stayOptionId) {
      onChange({ ...selection, stayOptionId: selectedStay.id });
    }
  }, [onChange, selectedStay, selection]);

  const estimate = useMemo(
    () =>
      selectedStay
        ? composeTripEstimate({
            destinationId,
            distanceKm,
            transport,
            travellers,
            nights: selection.nights,
            rooms: selection.rooms,
            stay: selectedStay,
            comfortStayPrice:
              comfort?.estimatedPricePerRoomPerNight ??
              selectedStay.estimatedPricePerRoomPerNight,
            selectedNearby: selection.selectedNearby,
            rates,
          })
        : null,
    [destinationId, distanceKm, transport, travellers, selection, selectedStay, rates],
  );
  useEffect(() => {
    if (estimate) onEstimate?.(estimate);
  }, [estimate, onEstimate]);

  const nearby = getNearbyPlaces(destinationId);
  const selectedPlaces = nearby.filter((place) => selection.selectedNearby.includes(place.id));
  const addedDays = selectedPlaces.reduce((sum, place) => sum + place.extraTimeDays, 0);
  const recommendedNights = Math.ceil(addedDays);
  const displayInr = (amount: number) => money(amount / INR_PER_USD);

  const breakdownRows: [string, number][] = estimate
    ? [
        ["Travel", estimate.travel],
        ["Stay", estimate.stay],
        ["Meals (non-veg default)", estimate.meals],
        ["Sightseeing and entry tickets", estimate.sightseeing],
        [
          `Local transport (${estimate.vehicles} vehicle${estimate.vehicles === 1 ? "" : "s"} · ${estimate.localVehicleDays} days)`,
          estimate.localTransport,
        ],
        ...(estimate.serviceCharge > 0 ? [["Service charge", estimate.serviceCharge] as [string, number]] : []),
      ]
    : [];
  const vegetarianSaving = selectedStay
    ? getAllVegetarianSaving({
        destinationId,
        distanceKm,
        transport,
        travellers,
        nights: selection.nights,
        rooms: selection.rooms,
        stay: selectedStay,
        comfortStayPrice:
          comfort?.estimatedPricePerRoomPerNight ??
          selectedStay.estimatedPricePerRoomPerNight,
        selectedNearby: selection.selectedNearby,
        rates,
      })
    : 0;

  return (
    <section className="min-w-0 rounded-3xl bg-card p-5 shadow-card sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            Customise your trip
          </p>
          <h2 className="mt-1 font-display text-2xl">Stay, meals and nearby places</h2>
        </div>
        <span className="rounded-full bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
          Estimated package
        </span>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <label className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-border px-3 py-2.5">
          <span className="text-sm font-medium">Nights / days</span>
          <span className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              aria-label="Fewer nights"
              onClick={() => onChange({ ...selection, nights: Math.max(1, selection.nights - 1) })}
              disabled={selection.nights <= 1}
              className="h-8 w-8 rounded-full bg-muted font-semibold disabled:opacity-40"
            >
              −
            </button>
            <span className="min-w-20 text-center text-sm font-semibold">
              {selection.nights} / {getTripDays(selection.nights)}
            </span>
            <button
              type="button"
              aria-label="More nights"
              onClick={() => onChange({ ...selection, nights: Math.min(14, selection.nights + 1) })}
              disabled={selection.nights >= 14}
              className="h-8 w-8 rounded-full bg-muted font-semibold disabled:opacity-40"
            >
              +
            </button>
          </span>
        </label>
        <label className="flex items-center justify-between gap-3 rounded-xl border border-border px-3 py-2.5">
          <span className="text-sm font-medium">Rooms</span>
          <span className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Fewer rooms"
              onClick={() => onChange({ ...selection, rooms: Math.max(1, selection.rooms - 1) })}
              disabled={selection.rooms <= 1}
              className="h-8 w-8 rounded-full bg-muted font-semibold disabled:opacity-40"
            >
              −
            </button>
            <span className="w-6 text-center text-sm font-semibold">{selection.rooms}</span>
            <button
              type="button"
              aria-label="More rooms"
              onClick={() => onChange({ ...selection, rooms: Math.min(20, selection.rooms + 1) })}
              disabled={selection.rooms >= 20}
              className="h-8 w-8 rounded-full bg-muted font-semibold disabled:opacity-40"
            >
              +
            </button>
          </span>
        </label>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {selection.nights} {selection.nights === 1 ? "night" : "nights"} / {getTripDays(selection.nights)} days · one room is
        estimated for every two travellers.
      </p>

      {nearby.length > 0 && (
        <fieldset className="mt-5">
          <legend className="text-sm font-semibold">Nearby places</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {nearby.map((place) => (
              <label
                key={place.id}
                className="flex min-w-0 items-start gap-2 rounded-xl border border-border p-3 text-sm"
              >
                <input
                  type="checkbox"
                  checked={selection.selectedNearby.includes(place.id)}
                  onChange={(event) =>
                    onChange({
                      ...selection,
                      selectedNearby: event.target.checked
                        ? [...selection.selectedNearby, place.id]
                        : selection.selectedNearby.filter((id) => id !== place.id),
                    })
                  }
                  className="mt-0.5 h-4 w-4 shrink-0 accent-accent"
                />
                <span className="min-w-0">
                  <span className="font-semibold">
                    {place.name} ·{" "}
                    {place.distanceKm === null ? "distance varies" : `~${place.distanceKm} km`}
                  </span>
                  <span className="block text-xs leading-relaxed text-muted-foreground">
                    {place.note} · extra {place.extraTimeDays} day
                    {place.extraTimeDays === 1 ? "" : "s"}
                  </span>
                </span>
              </label>
            ))}
          </div>
          {recommendedNights > 0 && (
            <p className="mt-2 rounded-xl bg-accent/10 p-3 text-xs leading-relaxed text-accent">
              These nearby places add about {addedDays} day{addedDays === 1 ? "" : "s"}. Consider
              adding {recommendedNights} night{recommendedNights === 1 ? "" : "s"}; your chosen
              {` ${selection.nights} nights`} remain unchanged unless you adjust them.
            </p>
          )}
        </fieldset>
      )}

      <fieldset className="mt-5">
        <legend className="text-sm font-semibold">Choose your stay</legend>
        <div className="mt-2 grid gap-3 lg:grid-cols-3">
          {options.map((option) => {
            const active = selectedStay?.id === option.id;
            return (
              <label
                key={option.id}
                className={`min-w-0 cursor-pointer rounded-2xl border p-4 transition ${
                  active ? "border-accent bg-accent/5 ring-1 ring-accent" : "border-border"
                }`}
              >
                <input
                  type="radio"
                  name={`stay-${destinationId}`}
                  value={option.id}
                  checked={active}
                  onChange={() => onChange({ ...selection, stayOptionId: option.id })}
                  className="sr-only"
                />
                <span className="text-xs font-bold uppercase tracking-wider text-accent">
                  {option.tier}
                </span>
                <span className="mt-1 block break-words font-semibold">{option.name}</span>
                <span className="mt-1 block text-xs text-muted-foreground">{option.area}</span>
                <span className="mt-2 block text-xs leading-relaxed text-muted-foreground">
                  {option.description}
                </span>
                <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                  {option.highlights.slice(0, 3).map((highlight) => (
                    <li key={highlight}>• {highlight}</li>
                  ))}
                </ul>
                <span className="mt-3 block text-sm font-semibold">
                  {displayInr(option.estimatedPricePerRoomPerNight)} / room / night
                </span>
                <span className="mt-1 block text-xs text-muted-foreground">
                  Stay total:{" "}
                  {displayInr(
                    selection.nights *
                      selection.rooms *
                      option.estimatedPricePerRoomPerNight,
                  )}
                </span>
                <span className="mt-1 block text-[10px] text-muted-foreground">
                  Estimate · availability and rates may differ
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {estimate && (
        <div className="mt-5 rounded-2xl bg-muted/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold">All-inclusive package estimate</h3>
          </div>
          <dl className="mt-3 space-y-2 text-sm">
            {breakdownRows.map(([label, amount]) => (
              <div key={label} className="flex min-w-0 justify-between gap-3">
                <dt className="min-w-0 text-muted-foreground">{label}</dt>
                <dd className="shrink-0 font-medium">{displayInr(amount)}</dd>
              </div>
            ))}
            <div className="flex justify-between gap-3 border-t border-border pt-3 font-semibold">
              <dt>Total</dt>
              <dd className="text-accent">{displayInr(estimate.total)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            Package includes: Travel, Stay, Meals, Sightseeing and local transport. Not included:
            personal shopping and personal expenses.
          </p>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            This estimate includes non-veg meals. If your group is vegetarian the price will be
            lower. We confirm meal preferences when we contact you.
          </p>
          <p className="mt-1 text-xs font-medium text-accent">
            If all travellers are vegetarian you could save about {displayInr(vegetarianSaving)}.
          </p>
          <p className="mt-3 text-xs font-medium text-muted-foreground">
            Estimated, not a live rate. Final prices are confirmed when we contact you.
          </p>
        </div>
      )}
    </section>
  );
}
