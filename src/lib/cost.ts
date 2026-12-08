// Travel cost rules. All amounts are in USD (the app's base currency) and are demo values.
export type Transport = "bus" | "car" | "train" | "flight";
export type Coordinates = readonly [number, number]; // [latitude, longitude]

export const CAR_SEATS = 4;
export const TAX_RATE = 0.08;

// routeFactor: how much longer the real route is than the straight line.
// ratePerKm and fee are per passenger, except for a car where they are per car.
export const TRANSPORTS: Record<Transport, { label: string; routeFactor: number; ratePerKm: number; fee: number; perVehicle: boolean }> = {
  bus: { label: "Bus", routeFactor: 1.3, ratePerKm: 0.02, fee: 1, perVehicle: false },
  car: { label: "Car", routeFactor: 1.3, ratePerKm: 0.14, fee: 5, perVehicle: true },
  train: { label: "Train", routeFactor: 1.2, ratePerKm: 0.015, fee: 2, perVehicle: false },
  flight: { label: "Flight", routeFactor: 1, ratePerKm: 0.08, fee: 25, perVehicle: false },
};

export const TRANSPORT_ORDER: Transport[] = ["bus", "car", "train", "flight"];

/** Straight-line distance between two points, in km. */
export function distanceKm(a: Coordinates, b: Coordinates) {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(b[0] - a[0]);
  const dLng = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

/** Bus, car and train run only within one country; a flight is always offered. */
export function availableTransports(fromCountry: string, toCountry: string): Transport[] {
  return fromCountry === toCountry ? TRANSPORT_ORDER : ["flight"];
}

export function calcTravelCost(o: { distanceKm: number; transport: Transport; passengers: number }) {
  const rule = TRANSPORTS[o.transport];
  const passengers = Math.max(1, Math.floor(o.passengers));
  const routeKm = Math.round(o.distanceKm * rule.routeFactor);
  const units = rule.perVehicle ? Math.ceil(passengers / CAR_SEATS) : passengers; // cars or tickets
  const fare = routeKm * rule.ratePerKm * units;
  const fees = rule.fee * units;
  const tax = (fare + fees) * TAX_RATE;
  const total = fare + fees + tax;
  return { routeKm, units, ratePerKm: rule.ratePerKm, fare, fees, tax, total, perPerson: total / passengers };
}
