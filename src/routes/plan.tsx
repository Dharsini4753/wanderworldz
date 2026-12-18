import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Bus,
  Car,
  CheckCircle2,
  ChevronDown,
  Copy,
  MapPin,
  MessageCircle,
  Plane,
  TrainFront,
} from "lucide-react";
import { toast } from "sonner";
import { CurrencySelect } from "@/components/CurrencySelect";
import { CustomerBookingModal } from "@/components/CustomerBookingModal";
import { PageShell } from "@/components/PageShell";
import { buildWhatsAppUrl } from "@/components/WhatsAppButton";
import { destinations, getVerifiedPlacePhoto, type Destination } from "@/data/travel";
import { countries } from "@/data/places";
import { getJourneyDetail, journeyDetails } from "@/data/journeys";
import { usePlacePhoto } from "@/lib/place-photo";
import { origins } from "@/data/origins";
import {
  availableTransports,
  calcTravelCost,
  distanceKm,
  CAR_SEATS,
  TAX_RATE,
  TRANSPORTS,
  TRANSPORT_ORDER,
  type Transport,
} from "@/lib/cost";
import { CURRENCIES, useCurrency } from "@/lib/currency";
import { createCustomerBooking, type CustomerBookingDetails } from "@/lib/customer-bookings";
import { buildItinerary } from "@/lib/itinerary";
import { useTravelState } from "@/lib/travel-state";
import {
  estimateBudgetPackage,
  filterTripsWithinBudget,
  type TripEstimate,
} from "@/lib/budget-filter";
import { splitPaymentAmount } from "@/lib/booking-payments";
import { useAdminSettings } from "@/lib/use-admin-settings";
import {
  defaultTripPlanSelection,
  TripCustomisation,
  type TripPlanSelection,
} from "@/components/TripCustomisation";
import {
  getStayOptions,
  STAYS_CHANGED_EVENT,
  STAYS_STORAGE_KEY,
  syncStayOverridesFromSupabase,
} from "@/lib/stays-service";
import type { StayOption } from "@/data/stays";
import { getPackageRates } from "@/lib/package-rates-service";
import { getNearbyPlaces } from "@/data/nearby";
import {
  clampNights,
  composeTripEstimate,
  getTripDays,
  INR_PER_USD,
  type EstimateTransport,
} from "@/lib/trip-estimate";

type DestinationBudgetEstimate = {
  destination: Destination;
  totalUsd: number | null;
};

type AvailableDestinationEstimate = TripEstimate<Destination>;

export const Route = createFileRoute("/plan")({
  validateSearch: (
    search: Record<string, unknown>,
  ): {
    destination?: string;
    to?: string;
    place?: string;
    state?: string;
    country?: string;
    nights?: number;
    days?: number;
    book?: boolean;
  } => ({
    ...(typeof search["destination"] === "string" ? { destination: search["destination"] } : {}),
    ...(typeof search["to"] === "string" ? { to: search["to"] } : {}),
    ...(typeof search["place"] === "string" ? { place: search["place"] } : {}),
    ...(typeof search["state"] === "string" ? { state: search["state"] } : {}),
    ...(typeof search["country"] === "string" ? { country: search["country"] } : {}),
    ...(typeof search["nights"] === "number" && Number.isFinite(search["nights"])
      ? { nights: search["nights"] }
      : typeof search["nights"] === "string" && /^\d+$/.test(search["nights"])
        ? { nights: Number(search["nights"]) }
        : {}),
    ...(typeof search["days"] === "number" && Number.isFinite(search["days"])
      ? { days: search["days"] }
      : typeof search["days"] === "string" && /^\d+$/.test(search["days"])
        ? { days: Number(search["days"]) }
        : {}),
    ...(search["book"] === true || search["book"] === "true" ? { book: true } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Plan Your Trip & Cost — WanderWorld" },
      {
        name: "description",
        content:
          "Choose From, To, transport and passengers to see your travel cost per person and in total.",
      },
      { property: "og:title", content: "Plan Your Trip & Cost — WanderWorld" },
      {
        property: "og:description",
        content:
          "Choose From, To, transport and passengers to see your travel cost per person and in total.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Plan,
});

const ICONS = { bus: Bus, car: Car, train: TrainFront, flight: Plane } as const;
const ROUTE_WORD: Record<Transport, string> = {
  bus: "by road",
  car: "by road",
  train: "by rail",
  flight: "by air",
};

function resolvePlanDestination(search: {
  destination?: string;
  place?: string;
  state?: string;
  country?: string;
  to?: string;
}) {
  const parts = (search.to ?? "").split(",").map((part) => part.trim()).filter(Boolean);
  const knownCountries = new Set([...destinations.map((destination) => destination.country), ...countries.map((entry) => entry.name)].map((name) => name.toLowerCase()));
  const countryFromTo = parts.length > 1 && knownCountries.has(parts[parts.length - 1]!.toLowerCase())
    ? parts[parts.length - 1]
    : undefined;
  const country = (search.country ?? countryFromTo)?.trim().toLowerCase();
  const place = (search.place ?? parts[0] ?? "").trim().toLowerCase();
  const explorePlace = countries.flatMap((entry) => entry.regions.flatMap((region) =>
    region.places.map((item) => ({ item, region: region.name, country: entry.name })),
  )).find(({ item, region, country: catalogCountry }) =>
    item.name.toLowerCase() === place && (!country || catalogCountry.toLowerCase() === country) &&
    (!search.state || region.toLowerCase() === search.state.toLowerCase()),
  );
  if (explorePlace) {
    const existing = destinations.find((destination) => destination.name.toLowerCase() === place);
    const photoUrl = getVerifiedPlacePhoto(explorePlace.item.name, explorePlace.region, explorePlace.country)?.url ?? "";
    if (existing) return { ...existing, region: explorePlace.region, image: photoUrl };
    return {
      id: `explore-${place.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`,
      name: explorePlace.item.name,
      country: explorePlace.country,
      region: explorePlace.region,
      category: "Culture",
      rating: 4.6,
      days: 4,
      image: photoUrl,
      blurb: explorePlace.item.note,
    } satisfies Destination;
  }
  const placeMatch = destinations.find((destination) => {
    if (country && destination.country.toLowerCase() !== country) return false;
    const name = `${destination.name} ${destination.id}`.toLowerCase();
    return place.length >= 3 && (name.includes(place) || place.includes(destination.name.toLowerCase()));
  });
  if (placeMatch) return placeMatch;
  const inferredState = search.state ?? (countryFromTo && parts.length > 2 ? parts[parts.length - 2] : parts.length > 1 ? parts[parts.length - 1] : undefined);
  const state = inferredState?.trim().toLowerCase();
  const stateMatch = destinations.find((destination) =>
    (!country || destination.country.toLowerCase() === country) &&
    Boolean(state && (
      destination.region?.toLowerCase() === state ||
      destination.name.toLowerCase().includes(state)
    )),
  );
  if (stateMatch) return stateMatch;
  const byId = destinations.find((destination) => destination.id === search.destination);
  if (byId) return byId;
  const requestedName = (search.place ?? parts[0] ?? "").trim();
  const lastPart = parts.at(-1);
  const requestedCountry = search.country ?? (lastPart && knownCountries.has(lastPart.toLowerCase()) ? lastPart : undefined)
    ?? countries.find((entry) => entry.regions.some((region) => region.name.toLowerCase() === (parts[1] ?? "").toLowerCase()))?.name
    ?? "India";
  const requestedRegion = search.state ?? (parts.length > 1
    ? (lastPart && knownCountries.has(lastPart.toLowerCase()) ? parts.at(-2) : parts[1])
    : undefined);
  return {
    id: "custom-trip-destination",
    name: requestedName || "Your destination",
    country: requestedCountry,
    ...(requestedRegion ? { region: requestedRegion } : {}),
    category: "Culture",
    rating: 4.5,
    days: 4,
    image: "",
    blurb: "A place to explore at your own pace.",
  } satisfies Destination;
}

const exploreCoordinates: Record<string, [number, number]> = {
  thekkady: [9.6031, 77.1611], "rock-garden": [30.7525, 76.8074], "sukhna-lake": [30.7421, 76.8188],
  ooty: [11.4102, 76.695], kodaikanal: [10.2381, 77.4892], madurai: [9.9252, 78.1198], kanyakumari: [8.0883, 77.5385],
  mahabalipuram: [12.6208, 80.1945], rameswaram: [9.2876, 79.3129], munnar: [10.0889, 77.0595], alleppey: [9.4981, 76.3388],
  varkala: [8.7379, 76.7163], kochi: [9.9312, 76.2673], jaipur: [26.9124, 75.7873], udaipur: [24.5854, 73.7125],
  jaisalmer: [26.9157, 70.9083], jodhpur: [26.2389, 73.0243], pushkar: [26.4899, 74.5511], "baga-beach": [15.5553, 73.7517],
  palolem: [15.0099, 74.0232], manali: [32.2432, 77.1892], shimla: [31.1048, 77.1734], dharamshala: [32.219, 76.3234],
  hampi: [15.335, 76.46], mysuru: [12.2958, 76.6394], rishikesh: [30.0869, 78.2676], nainital: [29.3919, 79.4542],
  srinagar: [34.0837, 74.7973], gulmarg: [34.0484, 74.3805], leh: [34.1526, 77.5771], hyderabad: [17.385, 78.4867],
  amritsar: [31.634, 74.8723], varanasi: [25.3176, 82.9739], darjeeling: [27.041, 88.2663], gangtok: [27.3389, 88.6065],
};
const regionCoordinates: Record<string, [number, number]> = {
  "Tamil Nadu": [11.1271, 78.6569], Kerala: [10.8505, 76.2711], Rajasthan: [27.0238, 74.2179], Goa: [15.2993, 74.124],
  "Himachal Pradesh": [31.1048, 77.1734], Karnataka: [15.3173, 75.7139], Uttarakhand: [30.0668, 79.0193],
  "Jammu and Kashmir": [33.7782, 76.5762], Chandigarh: [30.7333, 76.7794], "Andhra Pradesh": [15.9129, 79.74],
  "Arunachal Pradesh": [28.218, 94.7278], Assam: [26.2006, 92.9376], Bihar: [25.0961, 85.3131], Chhattisgarh: [21.2787, 81.8661],
  Gujarat: [22.2587, 71.1924], Haryana: [29.0588, 76.0856], Jharkhand: [23.6102, 85.2799], "Madhya Pradesh": [22.9734, 78.6569],
  Maharashtra: [19.7515, 75.7139], Manipur: [24.6637, 93.9063], Meghalaya: [25.467, 91.3662], Mizoram: [23.1645, 92.9376],
  Nagaland: [26.1584, 94.5624], Odisha: [20.9517, 85.0985], Punjab: [31.1471, 75.3412], Sikkim: [27.533, 88.5122],
  Telangana: [18.1124, 79.0193], Tripura: [23.9408, 91.9882], "Uttar Pradesh": [26.8467, 80.9462], "West Bengal": [22.9868, 87.855],
  "New South Wales": [-31.2532, 146.9211], Queensland: [-20.9176, 142.7028], Victoria: [-36.4856, 144.3584], California: [36.7783, -119.4179],
  "New York": [40.7128, -74.006], Arizona: [34.0489, -111.0937], Tokyo: [35.6762, 139.6503], Kyoto: [35.0116, 135.7681],
  Tuscany: [43.7711, 11.2486], Lazio: [41.9028, 12.4964], Provence: [43.9352, 6.0679], "Île-de-France": [48.8566, 2.3522],
};

function locationForDestination(destination: Destination): [number, number] {
  const slug = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  const placeSlug = slug(destination.name);
  const known = exploreCoordinates[placeSlug] ?? journeyDetails[destination.id]?.coordinates;
  if (known) return known;
  const region = destination.region && regionCoordinates[destination.region];
  if (region) return region;
  const sameCountryOrigin = origins.find((origin) => origin.country.toLowerCase() === destination.country.toLowerCase());
  if (sameCountryOrigin) return sameCountryOrigin.coordinates;
  return [20, 0];
}

const FALLBACK_STAY: StayOption = {
  id: "custom-comfort-stay",
  tier: "Comfort",
  name: "Comfort stay estimate",
  area: "Near your destination",
  description: "A sample comfort stay used while destination-specific options are unavailable.",
  highlights: ["Private room", "Breakfast option", "Local support"],
  estimatedPricePerRoomPerNight: 4500,
  priceSource: "estimate",
};

function getSafeStayOptions(destinationId: string): StayOption[] {
  const configured = getStayOptions(destinationId);
  if (configured.length > 0) return configured;
  const fallbackId = destinations.find((destination) => getStayOptions(destination.id).length > 0)?.id;
  return fallbackId ? getStayOptions(fallbackId) : [FALLBACK_STAY];
}

function findDestinationFromTo(value: string) {
  const normalized = value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, " ").trim();
  const tokens = new Set(normalized.split(/\s+/).filter(Boolean));
  if (!normalized) return undefined;
  const lastToken = normalized.split(/\s+/).at(-1);
  const country = destinations.find((destination) => destination.country.toLowerCase() === lastToken)?.country;
  return destinations
    .filter((destination) => {
      if (country && destination.country !== country) return false;
      const name = destination.name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, " ").trim();
      if (normalized === name || normalized.startsWith(`${name} `)) return true;
      const significantNameTokens = name.split(/\s+/).filter((token) => token.length > 2);
      return significantNameTokens.length > 0 && significantNameTokens.every((token) => tokens.has(token));
    })
    .sort((first, second) => second.name.length - first.name.length)[0];
}

function Plan() {
  const search = Route.useSearch();
  const { money, currency } = useCurrency();
  const { settings, error: settingsError } = useAdminSettings();
  const { passengers, setPassengers, travelDate, setTravelDate } = useTravelState();

  const incomingDestination = resolvePlanDestination(search);
  const incomingTo = search.to
    ?? (search.place ? `${search.place}${search.state ? `, ${search.state}` : ""}` : `${incomingDestination.name}, ${incomingDestination.country}`);
  const [fromId, setFromId] = useState(origins[0]?.id ?? "");
  const [destId, setDestId] = useState(incomingDestination.id);
  const [toValue, setToValue] = useState(incomingTo);
  const [date, setDate] = useState(travelDate);
  const [transport, setTransport] = useState<Transport>("train");
  const [selection, setSelection] = useState<TripPlanSelection>(() => {
    const initial = defaultTripPlanSelection(passengers);
    const nights = search.nights ?? search.days;
    return nights ? { ...initial, nights: clampNights(nights) } : initial;
  });
  const [errors, setErrors] = useState<string[]>([]);
  const [bookingOpen, setBookingOpen] = useState(search.book === true);
  const [done, setDone] = useState<string | null>(null);
  const [completedCustomerName, setCompletedCustomerName] = useState("");
  const [budgetLimitUsd, setBudgetLimitUsd] = useState<number | null>(null);
  const [staysRevision, setStaysRevision] = useState(0);

  useEffect(() => {
    const bumpStays = () => setStaysRevision((revision) => revision + 1);
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === STAYS_STORAGE_KEY) bumpStays();
    };
    window.addEventListener(STAYS_CHANGED_EVENT, bumpStays);
    window.addEventListener("storage", onStorage);
    void syncStayOverridesFromSupabase();
    return () => {
      window.removeEventListener(STAYS_CHANGED_EVENT, bumpStays);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => {
    const nextDestination = resolvePlanDestination(search);
    setDestId(nextDestination.id);
    if (search.to) setToValue(search.to);
    else if (search.place) setToValue(`${search.place}${search.state ? `, ${search.state}` : ""}`);
    else if (nextDestination) setToValue(`${nextDestination.name}, ${nextDestination.country}`);
    if (search.nights || search.days) {
      setSelection((current) => ({
        ...current,
        nights: clampNights(search.nights ?? search.days ?? current.nights),
      }));
    }
    if (search.book) setBookingOpen(true);
  }, [search.destination, search.to, search.place, search.state, search.country, search.nights, search.days, search.book]);

  const from = origins.find((o) => o.id === fromId) ?? origins[0]!;
  const destinationFromTo = findDestinationFromTo(toValue);
  const resolvedTo = resolvePlanDestination({ to: toValue });
  const selectedDestination = toValue.trim() ? resolvedTo : destinations.find((d) => d.id === destId) ?? resolvedTo;
  const selectedPhoto = getVerifiedPlacePhoto(selectedDestination.name, selectedDestination.region ?? "", selectedDestination.country);
  const dest = { ...selectedDestination, image: selectedPhoto?.url ?? "" };
  const summaryToName = toValue.trim() || dest.name;
  const placePhoto = usePlacePhoto(dest.name, dest.region ?? "", dest.country, dest.blurb);
  const exactCuratedDestination = destinations.some((destination) =>
    toValue.trim().toLowerCase() === destination.name.toLowerCase() ||
    toValue.trim().toLowerCase() === `${destination.name}, ${destination.country}`.toLowerCase(),
  );
  const placeCuratedDestination = destinationFromTo;
  const placeTokens = [search.place, search.state].filter(Boolean).map((value) => value!.toLowerCase());
  const toMatchesCuratedDestination = exactCuratedDestination || Boolean(placeCuratedDestination) || (
    placeTokens.length > 0 && placeTokens.every((token) => dest.name.toLowerCase().includes(token))
  );
  const journey = {
    ...getJourneyDetail(dest),
    coordinates: journeyDetails[dest.id]?.coordinates ?? locationForDestination(dest),
  };
  const straightKm = distanceKm(from.coordinates, journey.coordinates);
  const available = availableTransports(from.country, dest.country);
  const mode: Transport = available.includes(transport) ? transport : "flight";
  const rule = TRANSPORTS[mode];
  const displayCurrencyRate = CURRENCIES.find((item) => item.code === currency)?.rate ?? 1;
  const cost = calcTravelCost({
    distanceKm: straightKm,
    transport: mode,
    passengers,
  });
  const samePlace = straightKm < 5;
  const tripDays = getTripDays(selection.nights);
  const itinerary = buildItinerary(dest, tripDays);
  const destinationStayOptions = getSafeStayOptions(dest.id);
  const selectedStay: StayOption =
    destinationStayOptions.find((option) => option.id === selection.stayOptionId) ??
    destinationStayOptions.find((option) => option.tier === "Comfort") ??
    destinationStayOptions[0] ?? FALLBACK_STAY;
  const rates = getPackageRates();
  const estimateFor = (
    destinationId: string,
    distance: number,
    transportMode: EstimateTransport,
    travellers: number,
    nights: number,
    rooms: number,
    stay = getSafeStayOptions(destinationId).find((option) => option.tier === "Comfort") ?? selectedStay!,
    selectedNearby: string[] = [],
  ) =>
    composeTripEstimate({
      destinationId,
      distanceKm: distance,
      transport: transportMode,
      travellers,
      nights,
      rooms,
      stay,
      selectedNearby,
      comfortStayPrice:
        getSafeStayOptions(destinationId).find((option) => option.tier === "Comfort")
          ?.estimatedPricePerRoomPerNight ?? stay.estimatedPricePerRoomPerNight,
      rates,
    });
  const packageEstimate = estimateFor(
    dest.id,
    straightKm,
    mode,
    passengers,
    selection.nights,
    selection.rooms,
    selectedStay,
    selection.selectedNearby,
  );
  const bookingEstimate = packageEstimate;
  const budgetEstimates = useMemo<DestinationBudgetEstimate[]>(
    () =>
      destinations.map((destination) => {
        const detail = journeyDetails[destination.id];
        if (!detail) return { destination, totalUsd: null };

        const destinationTransports = availableTransports(from.country, destination.country);
        const destinationTransport: Transport = destinationTransports.includes(transport)
          ? transport
          : "flight";
        const distance = distanceKm(from.coordinates, detail.coordinates);
        const destinationStay = getStayOptions(destination.id).find(
          (option) => option.tier === "Comfort",
        );
        if (!destinationStay) return { destination, totalUsd: null };
        const estimate = estimateBudgetPackage({
          destinationId: destination.id,
          distanceKm: distance,
          transport: destinationTransport,
          travellers: passengers,
          nights: selection.nights,
          rooms: Math.ceil(passengers / 2),
          stay: destinationStay,
          comfortStayPrice: destinationStay.estimatedPricePerRoomPerNight,
          rates,
        });

        return {
          destination,
          totalUsd: Number.isFinite(estimate.totalUsd) ? estimate.totalUsd : null,
        };
      }),
    [from, passengers, transport, selection.nights, staysRevision],
  );
  const availableBudgetEstimates = useMemo(
    () =>
      budgetEstimates.filter(
        (estimate): estimate is AvailableDestinationEstimate =>
          typeof estimate.totalUsd === "number" && Number.isFinite(estimate.totalUsd),
      ),
    [budgetEstimates],
  );
  const unavailableBudgetEstimates = useMemo(
    () =>
      budgetEstimates.filter(
        (estimate) => typeof estimate.totalUsd !== "number" || !Number.isFinite(estimate.totalUsd),
      ),
    [budgetEstimates],
  );
  const minimumBudget = availableBudgetEstimates.length
    ? Math.min(...availableBudgetEstimates.map((estimate) => estimate.totalUsd))
    : 0;
  const maximumBudget = availableBudgetEstimates.length
    ? Math.max(...availableBudgetEstimates.map((estimate) => estimate.totalUsd))
    : 0;
  const budgetCeiling = Math.min(
    maximumBudget,
    Math.max(minimumBudget, budgetLimitUsd ?? minimumBudget),
  );
  const rankedBudgetEstimates = useMemo(
    () => filterTripsWithinBudget(availableBudgetEstimates, Number.POSITIVE_INFINITY),
    [availableBudgetEstimates],
  );
  const tripsWithinBudget = useMemo(
    () => filterTripsWithinBudget(availableBudgetEstimates, budgetCeiling),
    [availableBudgetEstimates, budgetCeiling],
  );
  const internationalEstimates = useMemo(
    () => budgetEstimates.filter((estimate) => estimate.destination.country !== from.country),
    [budgetEstimates, from.country],
  );
  const km = cost.routeKm.toLocaleString("en-IN");
  const people = `${passengers} ${passengers === 1 ? "traveller" : "travellers"}`;
  const input =
    "w-full rounded-xl border border-border bg-background px-4 py-3 outline-hidden transition focus:border-accent";
  const fieldLabel =
    "mb-1.5 block text-xs font-semibold uppercase tracking-widest text-muted-foreground";

  const handleDateChange = (nextDate: string) => {
    setDate(nextDate);
    setTravelDate(nextDate);
  };

  const handleCopyEstimate = async () => {
    const summary = `WanderWorld All-inclusive Package Estimate\nRoute: ${from.name} -> ${summaryToName}\nTransport: ${rule.label} (${km} km ${ROUTE_WORD[mode]})\nPassengers: ${people}\nNights / days: ${selection.nights} / ${tripDays}\nTotal: ${money(packageEstimate.total / INR_PER_USD)}`;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(summary);
      }
      toast.success("Price estimate copied to clipboard!");
    } catch {
      toast.info("Estimate ready to share.");
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: string[] = [];
    if (samePlace) er.push("From and To are the same place. Choose a different city.");
    setErrors(er);
    if (er.length) {
      toast.error("Choose a valid route before booking.");
      return;
    }

    setBookingOpen(true);
  };

  const confirmBooking = async (details: CustomerBookingDetails) => {
    const { name, date: bookingDate, guests } = details;
    const bookingEstimate = estimateFor(
      dest.id,
      straightKm,
      mode,
      guests,
      selection.nights,
      selection.rooms,
      selectedStay,
      selection.selectedNearby,
    );
    const booking = await createCustomerBooking({
      customer: { ...details, date: bookingDate },
      destination: summaryToName,
      destinationId: dest.id,
      packageTitle: `${selection.nights}-night / ${tripDays}-day ${rule.label} all-inclusive journey from ${from.name}`,
      date: bookingDate,
      guests,
      totalAmount: bookingEstimate.total / INR_PER_USD,
      displayCurrencyRate,
      totalCost: money(bookingEstimate.total / INR_PER_USD),
      tripPackage: {
        nights: selection.nights,
        tripDays,
        rooms: selection.rooms,
        selectedNearby: selection.selectedNearby,
        stayOptionId: selectedStay.id,
        stayName: selectedStay.name,
        stayArea: selectedStay.area,
        stayTier: selectedStay.tier,
        pricePerNightAtBooking: selectedStay.estimatedPricePerRoomPerNight,
        priceSource: selectedStay.priceSource,
        transportMode: mode,
        estimatedBreakdown: bookingEstimate,
        ratesSnapshot: rates,
        estimateInput: {
          destinationId: dest.id,
          distanceKm: straightKm,
          transport: mode,
          nights: selection.nights,
          rooms: selection.rooms,
          selectedNearby: selection.selectedNearby,
          stay: selectedStay,
          comfortStayPrice:
            destinationStayOptions.find((option) => option.tier === "Comfort")
              ?.estimatedPricePerRoomPerNight ?? selectedStay.estimatedPricePerRoomPerNight,
        },
      },
    });
    setPassengers(guests);
    setDate(bookingDate);
    setTravelDate(bookingDate);
    setCompletedCustomerName(name);
    setDone(booking.id);
    toast.success(`Booking request ${booking.id} saved to your account.`);
  };

  if (done) {
    const waText = `Hi WanderWorld! I just submitted booking request ${done}: ${from.name} to ${summaryToName} (${rule.label}, ${people}, ${date}, ${selection.nights} nights). Package estimate: ${money(packageEstimate.total / INR_PER_USD)}.`;
    return (
      <PageShell eyebrow="Booking request received" title="We’ve received your request">
        <div className="mx-auto max-w-lg rounded-3xl bg-card p-8 text-center shadow-elegant animate-in zoom-in-95">
          <CheckCircle2 className="mx-auto h-14 w-14 text-accent" />
          <p className="mt-4 text-muted-foreground">
            Thank you, {completedCustomerName}. Booking reference
          </p>
          <p className="font-display text-3xl">{done}</p>
          <p className="mt-4">
            {from.name} → {summaryToName} · {rule.label} · {people} · {date}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">{money(cost.perPerson)} per person</p>
          <p className="text-2xl font-semibold text-accent">{money(cost.total)}</p>
          <p className="mt-3 rounded-2xl bg-accent/10 px-4 py-2.5 text-xs font-medium text-accent">
            No payment is requested now. We will contact you to confirm details; your booking is
            confirmed only after the advance payment is verified.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/trips"
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground shadow-glow transition hover:scale-105"
            >
              View in My Trips <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href={buildWhatsAppUrl(waText)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-[#25D366]/40 px-5 py-2.5 text-sm font-semibold text-emerald-900 transition hover:bg-[#25D366]/10"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp Summary
            </a>
            <button
              type="button"
              onClick={() => setDone(null)}
              className="rounded-xl border border-border px-5 py-2.5 text-sm transition hover:border-accent hover:text-accent"
            >
              Edit booking
            </button>
          </div>
        </div>
      </PageShell>
    );
  }

  const stepper = (
    label: string,
    v: number,
    set: (n: number) => void,
    min: number,
    max: number,
  ) => (
    <div className="flex items-center justify-between rounded-xl border border-border px-4 py-2.5">
      <span className="text-sm">{label}</span>
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label={`Fewer ${label}`}
          onClick={() => set(Math.max(min, v - 1))}
          className="h-8 w-8 rounded-full bg-muted transition hover:bg-accent hover:text-accent-foreground active:scale-90"
        >
          −
        </button>
        <span
          className="w-6 text-center font-semibold"
          data-testid={`count-${label.toLowerCase()}`}
        >
          {v}
        </span>
        <button
          type="button"
          aria-label={`More ${label}`}
          onClick={() => set(Math.min(max, v + 1))}
          className="h-8 w-8 rounded-full bg-muted transition hover:bg-accent hover:text-accent-foreground active:scale-90"
        >
          +
        </button>
      </div>
    </div>
  );

  const choice = (active: boolean) =>
    `rounded-xl border p-4 text-left transition active:scale-[0.98] ${
      active ? "border-accent bg-accent/10 shadow-card" : "border-border hover:border-accent"
    }`;

  const rows: [string, string][] = [
    ["Distance", `${km} km ${ROUTE_WORD[mode]}`],
    [
      rule.perVehicle ? "Rate per km, per car" : "Rate per km, per person",
      money(cost.ratePerKm, 2),
    ],
    [
      rule.perVehicle
        ? `Car hire × ${cost.units} ${cost.units === 1 ? "car" : "cars"}`
        : `${rule.label} fare × ${people}`,
      money(cost.fare),
    ],
    [
      rule.perVehicle ? "Driver & toll fee" : "Booking fee",
      money(cost.fees),
    ],
    [
      `Taxes (${Math.round(TAX_RATE * 100)}%)`,
      money(cost.tax),
    ],
  ];

  return (
    <PageShell eyebrow="Plan & calculate" title="Your route, your travel cost">
      <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 space-y-8">
          <section className="rounded-3xl bg-card p-7 shadow-card">
            <h2 className="font-display text-2xl">Your journey</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <label>
                <span className={fieldLabel}>From</span>
                <select
                  className={input}
                  aria-label="From"
                  value={from.id}
                  onChange={(e) => setFromId(e.target.value)}
                >
                  {origins.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}, {o.country}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={fieldLabel}>To</span>
                <input
                  className={input}
                  aria-label="To"
                  list="plan-destination-options"
                  value={toValue}
                  onChange={(event) => {
                    const value = event.target.value;
                    setToValue(value);
                    const selected = destinations.find((destination) =>
                      value.trim().toLowerCase() === destination.name.toLowerCase() ||
                      value.trim().toLowerCase() === `${destination.name}, ${destination.country}`.toLowerCase(),
                    );
                    const match = selected ?? findDestinationFromTo(value) ?? resolvePlanDestination({ to: value });
                    if (match && (selected || findDestinationFromTo(value) || value.trim().length >= 6)) {
                      setDestId(match.id);
                    }
                  }}
                  placeholder="Enter a place, region, or destination"
                />
                <datalist id="plan-destination-options">
                  {destinations.map((d) => (
                    <option key={d.id} value={`${d.name}, ${d.country}`}>
                      {d.name}, {d.country}
                    </option>
                  ))}
                </datalist>
                {!toMatchesCuratedDestination && (
                  <span className="mt-1 block text-xs font-medium text-slate-700">
                    Cost estimates use the nearest supported destination: {dest.name}, {dest.country}.
                  </span>
                )}
              </label>
              <label>
                <span className={fieldLabel}>Travel date</span>
                <input
                  className={input}
                  type="date"
                  aria-label="Travel date"
                  value={date}
                  onChange={(e) => handleDateChange(e.target.value)}
                />
              </label>
            </div>
            <p className={`${fieldLabel} mt-6`}>Transport</p>
            <div
              className="grid grid-cols-2 gap-3 sm:grid-cols-4"
              role="radiogroup"
              aria-label="Transport"
            >
              {TRANSPORT_ORDER.map((t) => {
                const Icon = ICONS[t];
                const ok = available.includes(t);
                return (
                  <button
                    type="button"
                    role="radio"
                    aria-checked={mode === t}
                    key={t}
                    disabled={!ok}
                    onClick={() => setTransport(t)}
                    className={`${choice(mode === t)} disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-border`}
                  >
                    <Icon className="h-5 w-5 text-accent" />
                    <span className="mt-2 block font-semibold">{TRANSPORTS[t].label}</span>
                    <span className="block text-xs text-muted-foreground">
                      {ok
                        ? `${money(TRANSPORTS[t].ratePerKm, 2)}/km ${TRANSPORTS[t].perVehicle ? "per car" : "each"}`
                        : "Not on this route"}
                    </span>
                  </button>
                );
              })}
            </div>
            {available.length === 1 && (
              <p className="mt-3 text-sm text-muted-foreground">
                Bus, car and train are offered only when From and To are in the same country, so
                this route is by flight.
              </p>
            )}
            <p className={`${fieldLabel} mt-6`}>Passengers</p>
            <div className="grid grid-cols-4 gap-3" role="radiogroup" aria-label="Passengers">
              {[1, 2, 3].map((n) => (
                <button
                  type="button"
                  role="radio"
                  aria-checked={passengers === n}
                  key={n}
                  onClick={() => setPassengers(n)}
                  className={`${choice(passengers === n)} text-center font-semibold`}
                >
                  {n}
                </button>
              ))}
              <button
                type="button"
                role="radio"
                aria-checked={passengers >= 4}
                aria-label="4 or more"
                onClick={() => setPassengers(Math.max(4, passengers))}
                className={`${choice(passengers >= 4)} text-center font-semibold`}
              >
                4+
              </button>
            </div>
            {passengers >= 4 && (
              <div className="mt-3 sm:max-w-xs animate-in fade-in slide-in-from-top-1">
                {stepper("Passengers", passengers, setPassengers, 4, 20)}
              </div>
            )}
            {mode === "car" && (
              <p className="mt-3 text-sm text-muted-foreground">
                Each car seats {CAR_SEATS}. The car cost is shared equally between your passengers.
              </p>
            )}
          </section>

          <section className="rounded-3xl bg-card p-7 shadow-card" aria-labelledby="plan-hotel-stay-heading">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="plan-hotel-stay-heading" className="font-display text-2xl">
                Hotel stay
              </h2>
              <span className="text-xs text-muted-foreground">
                {selection.rooms} {selection.rooms === 1 ? "room" : "rooms"} · {selection.nights}{" "}
                {selection.nights === 1 ? "night" : "nights"}
              </span>
            </div>
            <div
              className="mt-4 grid gap-3 md:grid-cols-3"
              role="radiogroup"
              aria-label="Hotel stay"
            >
              {destinationStayOptions.map((option) => {
                const isSelected = selectedStay.id === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() =>
                      setSelection((current) => ({ ...current, stayOptionId: option.id }))
                    }
                    className={`${choice(isSelected)} flex flex-col justify-between gap-3`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-accent/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent">
                          {option.tier}
                        </span>
                        <span className="text-xs font-semibold text-foreground">
                          {money(option.estimatedPricePerRoomPerNight / INR_PER_USD)}/night
                        </span>
                      </div>
                      <p className="mt-2 font-semibold text-foreground">{option.name}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{option.area}</p>
                      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                        {option.description}
                      </p>
                    </div>
                    {option.highlights.length > 0 && (
                      <ul className="flex flex-wrap gap-1.5 border-t border-border pt-2 text-[11px] text-muted-foreground">
                        {option.highlights.map((highlight) => (
                          <li key={highlight} className="rounded-md bg-muted px-2 py-0.5">
                            {highlight}
                          </li>
                        ))}
                      </ul>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          <TripCustomisation
            destinationId={dest.id}
            destinationName={summaryToName}
            travellers={passengers}
            distanceKm={straightKm}
            transport={mode}
            selection={selection}
            onChange={setSelection}
            money={money}
          />

          <section className="rounded-3xl bg-card p-7 shadow-card">
            <details open>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
                <span>
                  <span className="flex items-center gap-2 font-display text-2xl">
                    <MapPin className="h-5 w-5 text-accent" />
                    Your {selection.nights}-night / {tripDays}-day itinerary
                  </span>
                  <span className="mt-1 block text-sm text-muted-foreground">
                    A day-by-day sample for {summaryToName}. One night includes two trip days.
                  </span>
                </span>
                <ChevronDown className="h-5 w-5 shrink-0 text-accent" />
              </summary>
              <div className="mt-5 space-y-3">
                {itinerary.map((item) => (
                  <div
                    key={item.day}
                    className="grid grid-cols-[42px_1fr] gap-4 rounded-2xl bg-muted p-4 transition hover:bg-muted/80"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary font-display text-primary-foreground">
                      {item.day}
                    </span>
                    <div>
                      <h3 className="font-semibold">{item.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </details>
          </section>
        </div>

        <aside className="h-fit overflow-hidden rounded-3xl bg-hero text-hero-foreground shadow-elegant lg:sticky lg:top-6">
          <img
            src={placePhoto.url}
            alt={`${summaryToName} photograph`}
            onError={(event) => {
              const image = event.currentTarget;
              if (image.src !== placePhoto.fallbackUrl) image.src = placePhoto.fallbackUrl;
              else image.remove();
            }}
            className="h-44 w-full object-cover"
          />
          {placePhoto.sourcePage && (
            <p className="px-4 pt-2 text-right text-[10px] text-hero-foreground">
              Photo source: <a className="underline" href={placePhoto.sourcePage} target="_blank" rel="noreferrer">Wikimedia / Wikipedia</a>
            </p>
          )}
          <div className="p-7">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">
                Package estimate
              </p>
              <CurrencySelect dark />
            </div>
            <h2 className="mt-3 flex flex-wrap items-center gap-2 font-display text-2xl">
              {from.name} <ArrowRight className="h-5 w-5 text-accent" /> {summaryToName}
            </h2>
            <p className="text-sm text-hero-foreground">
              {rule.label} · {people} · {selection.nights} nights / {tripDays} days
              {date ? ` · ${date}` : ""}
            </p>
            {samePlace ? (
              <p className="mt-6 text-sm text-hero-foreground">
                From and To are the same place. Choose a different city to see a travel cost.
              </p>
            ) : (
              <>
                <p className="mt-6 text-xs font-semibold uppercase tracking-wider text-hero-foreground">
                  Existing travel-cost details
                </p>
                <dl className="mt-3 space-y-3 text-sm">
                  {rows.map(([l, v]) => (
                    <div key={l} className="flex justify-between gap-4">
                      <dt className="text-hero-foreground">{l}</dt>
                      <dd className="shrink-0 font-medium">{v}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-5 border-t border-hero-foreground/15 pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-hero-foreground">
                    Trip cost summary
                  </p>
                  <dl className="mt-3 space-y-2.5 text-sm">
                    <div className="flex justify-between gap-4">
                      <dt className="text-hero-foreground/85">Travel</dt>
                      <dd className="shrink-0 font-medium">
                        {money(bookingEstimate.travel / INR_PER_USD)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-hero-foreground/85">
                        Stay ({selectedStay.tier} · {selection.nights}n · {selection.rooms}{" "}
                        {selection.rooms === 1 ? "room" : "rooms"})
                      </dt>
                      <dd className="shrink-0 font-medium">
                        {money(bookingEstimate.stay / INR_PER_USD)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-hero-foreground/85">Meals</dt>
                      <dd className="shrink-0 font-medium">
                        {money(bookingEstimate.meals / INR_PER_USD)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-hero-foreground/85">Sightseeing</dt>
                      <dd className="shrink-0 font-medium">
                        {money(bookingEstimate.sightseeing / INR_PER_USD)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-hero-foreground/85">Local transport</dt>
                      <dd className="shrink-0 font-medium">
                        {money(bookingEstimate.localTransport / INR_PER_USD)}
                      </dd>
                    </div>
                    {bookingEstimate.serviceCharge > 0 && (
                      <div className="flex justify-between gap-4">
                        <dt className="text-hero-foreground/85">Service charge</dt>
                        <dd className="shrink-0 font-medium">
                          {money(bookingEstimate.serviceCharge / INR_PER_USD)}
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>
                <div className="mt-4 flex items-end justify-between gap-4 border-t border-hero-foreground/15 pt-4">
                  <span className="text-sm">All-inclusive package total</span>
                  <span
                    className="font-display text-4xl text-accent transition-all"
                    data-testid="total"
                  >
                    {money(bookingEstimate.total / INR_PER_USD)}
                  </span>
                </div>
              </>
            )}
            {errors.length > 0 && (
              <ul className="mt-4 space-y-1 text-sm text-destructive animate-in fade-in">
                {errors.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            )}
            <button
              type="submit"
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-3.5 font-semibold text-accent-foreground shadow-glow transition hover:scale-[1.02] active:scale-[0.98] disabled:opacity-80"
            >
              Confirm Booking
            </button>
            {!samePlace && (
              <button
                type="button"
                onClick={handleCopyEstimate}
                className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl border border-hero-foreground/15 py-2.5 text-xs font-semibold text-hero-foreground transition hover:border-accent hover:text-accent"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy price estimate
              </button>
            )}
            <p className="mt-3 text-center text-xs text-hero-foreground">
              Estimated, not a live rate. Final prices are confirmed when we contact you.
            </p>
          </div>
        </aside>
      </form>
      <section className="mt-8 rounded-3xl bg-card p-5 shadow-card sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl sm:text-2xl">Find trips within my budget</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Estimated all-inclusive package for {passengers} travellers from {from.name}, using
              your selected transport and {selection.nights} nights / {tripDays} days.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Comfort stay, no nearby places and default non-veg meals. Your planner night count is
              used for every destination.
            </p>
          </div>
          <span className="rounded-full bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
            Estimate only
          </span>
        </div>
        <div className="mt-5">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="budget-slider" className="text-sm font-semibold">
              Maximum budget
            </label>
            <output htmlFor="budget-slider" className="text-sm font-bold text-accent">
              {money(budgetCeiling)}
            </output>
          </div>
          <input
            id="budget-slider"
            aria-label="Maximum budget"
            aria-valuetext={money(budgetCeiling)}
            type="range"
            min={minimumBudget}
            max={maximumBudget}
            step="any"
            value={budgetCeiling}
            disabled={availableBudgetEstimates.length === 0 || minimumBudget === maximumBudget}
            onChange={(event) => setBudgetLimitUsd(Number(event.target.value))}
            className="mt-3 w-full accent-accent disabled:opacity-50"
          />
          <div className="flex justify-between gap-2 text-xs text-muted-foreground">
            <span>{money(minimumBudget)}</span>
            <span>{money(maximumBudget)}</span>
          </div>
        </div>
        {unavailableBudgetEstimates.length > 0 && (
          <p className="mt-4 rounded-xl border border-border bg-muted/50 p-3 text-xs leading-relaxed text-muted-foreground">
            Not included because journey coordinates or a valid estimate are unavailable:{" "}
            {unavailableBudgetEstimates.map(({ destination }) => destination.name).join(", ")}.
          </p>
        )}
        {internationalEstimates.length > 0 && (
          <details className="mt-3 rounded-xl border border-accent/20 bg-accent/5 p-3 text-xs">
            <summary className="cursor-pointer font-semibold">
              International routes use rough sample estimates ({internationalEstimates.length})
            </summary>
            <p className="mt-2 leading-relaxed text-muted-foreground">
              These estimates use the existing straight-line distance and per-kilometre flight
              formula, not live fares, so actual international airfare may be substantially higher:{" "}
              {internationalEstimates.map(({ destination }) => destination.name).join(", ")}.
            </p>
          </details>
        )}
        {tripsWithinBudget.length === 0 ? (
          <div className="mt-5 rounded-2xl bg-muted/60 p-4">
            <p className="text-sm font-semibold">
              No destinations fit this budget. Try increasing it.
            </p>
            {rankedBudgetEstimates[0] && (
              <p className="mt-1 text-sm text-muted-foreground">
                Cheapest option: {rankedBudgetEstimates[0].destination.name} at{" "}
                {money(rankedBudgetEstimates[0].totalUsd)}.
              </p>
            )}
          </div>
        ) : (
          <>
            <p className="mt-5 text-xs text-muted-foreground">
              {tripsWithinBudget.length}{" "}
              {tripsWithinBudget.length === 1 ? "destination" : "destinations"} within budget
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {tripsWithinBudget.map(({ destination, totalUsd }) => (
                <article
                  key={destination.id}
                  className="flex min-w-0 items-center gap-3 rounded-2xl border border-border p-3"
                >
                  <Link
                    to="/destinations/$id"
                    params={{ id: destination.id }}
                    aria-label={`View ${destination.name}`}
                    className="h-16 w-20 shrink-0 overflow-hidden rounded-xl"
                  >
                    {getVerifiedPlacePhoto(destination.name, destination.region ?? "", destination.country) ? (
                      <img
                        src={getVerifiedPlacePhoto(destination.name, destination.region ?? "", destination.country)!.url}
                        alt={`${destination.name} landmark`}
                        onError={(event) => event.currentTarget.remove()}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center bg-slate-100 text-[10px] font-medium text-slate-700">No verified photo</span>
                    )}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      to="/destinations/$id"
                      params={{ id: destination.id }}
                      className="block truncate text-sm font-semibold hover:text-accent"
                    >
                      {destination.name}
                    </Link>
                    <p className="truncate text-xs text-muted-foreground">{destination.country}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Estimated total{" "}
                      <span className="font-bold text-foreground">{money(totalUsd)}</span>
                    </p>
                  </div>
                  <Link
                    to="/plan"
                    search={{ destination: destination.id, nights: selection.nights }}
                    className="shrink-0 rounded-lg border border-border px-2 py-1.5 text-[10px] font-semibold transition hover:border-accent hover:text-accent"
                  >
                    Estimate cost
                  </Link>
                </article>
              ))}
            </div>
          </>
        )}
      </section>
      <CustomerBookingModal
        open={bookingOpen}
        onOpenChange={setBookingOpen}
        destination={summaryToName}
        packageTitle={`${selection.nights}-night / ${tripDays}-day ${rule.label} all-inclusive journey from ${from.name}`}
        cancellationPolicy={settings.cancellationPolicy}
        freeCancellationCutoffDays={settings.freeCancellationCutoffDays}
        settingsError={settingsError}
        getTotalCost={(guests) =>
          money(
            estimateFor(
              dest.id,
              straightKm,
              mode,
              guests,
              selection.nights,
              selection.rooms,
              selectedStay,
              selection.selectedNearby,
            ).total / INR_PER_USD,
          )
        }
        getPriceSplit={(guests) => {
          const split = splitPaymentAmount(
            estimateFor(
              dest.id,
              straightKm,
              mode,
              guests,
              selection.nights,
              selection.rooms,
              selectedStay,
              selection.selectedNearby,
            ).total / INR_PER_USD,
            settings.advancePercent,
            displayCurrencyRate,
          );
          return {
            total: money(split.totalAmount),
            advance: money(split.advanceAmount),
            balance: money(split.balanceAmount),
            advancePercent: settings.advancePercent,
          };
        }}
        getPackageEstimate={(guests) =>
          estimateFor(
            dest.id,
            straightKm,
            mode,
            guests,
            selection.nights,
            selection.rooms,
            selectedStay,
            selection.selectedNearby,
          )
        }
        formatEstimateAmount={(amountInr) => money(amountInr / INR_PER_USD)}
        nights={selection.nights}
        tripDays={tripDays}
        rooms={selection.rooms}
        stayName={selectedStay.name}
        stayArea={selectedStay.area}
        selectedNearbyNames={selection.selectedNearby.map(
          (id) => getNearbyPlaces(dest.id).find((place) => place.id === id)?.name ?? id,
        )}
        transportMode={mode}
        initialDate={date}
        initialGuests={passengers}
        onConfirm={confirmBooking}
      />
    </PageShell>
  );
}
