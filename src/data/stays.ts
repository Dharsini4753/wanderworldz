import { destinations } from "@/data/travel";

export type StayTier = "Budget" | "Comfort" | "Premium";
export type StayOption = {
  id: string;
  tier: StayTier;
  name: string;
  area: string;
  description: string;
  highlights: string[];
  estimatedPricePerRoomPerNight: number;
  priceSource: "estimate";
};

const highCost = new Set(["santorini", "banff", "amalfi", "faroe", "iceland", "swaraj-dweep", "agatti"]);
const upperCost = new Set(["kyoto", "bali", "hallstatt", "cappadocia", "patagonia", "srinagar", "goa", "marrakech"]);
const lowerCost = new Set(["hampi", "araku-valley", "kaziranga", "bodh-gaya", "chitrakote-falls", "rann-of-kutch", "kurukshetra", "hundru-falls", "neermahal", "nongriat", "vantawng-falls", "dzukou-valley"]);

function ratesFor(destinationId: string): [number, number, number] {
  if (destinationId === "taj-mahal") return [1200, 2800, 6500];
  if (destinationId === "maldives") return [18000, 40000, 85000];
  if (destinationId === "swiss") return [12000, 24000, 48000];
  if (destinationId === "paris") return [9000, 18000, 38000];
  if (destinationId === "dubai") return [7000, 14000, 30000];
  if (destinationId === "kerala-backwaters") return [1800, 3800, 8500];
  if (highCost.has(destinationId)) return [6500, 13500, 28000];
  if (upperCost.has(destinationId)) return [2200, 4800, 10500];
  if (lowerCost.has(destinationId)) return [800, 1600, 3600];
  if (destinationId === "jaipur" || destinationId === "varanasi" || destinationId === "hyderabad" || destinationId === "red-fort-delhi") {
    return [1500, 3200, 7200];
  }
  return [1100, 2400, 5200];
}

function buildStayOptions(destinationId: string, destinationName: string): StayOption[] {
  const [budget, comfort, premium] = ratesFor(destinationId);
  return [
    {
      id: `${destinationId}-budget`,
      tier: "Budget",
      name: "Budget stay near the visitor area",
      area: `Near ${destinationName}`,
      description: "A simple, practical base with essential comforts.",
      highlights: ["Private room", "Essential amenities"],
      estimatedPricePerRoomPerNight: budget,
      priceSource: "estimate",
    },
    {
      id: `${destinationId}-comfort`,
      tier: "Comfort",
      name: "Comfort 3-star stay near the visitor area",
      area: `Near ${destinationName}`,
      description: "A comfortable stay with convenient access to local sights.",
      highlights: ["Private room", "Breakfast option", "Convenient location"],
      estimatedPricePerRoomPerNight: comfort,
      priceSource: "estimate",
    },
    {
      id: `${destinationId}-premium`,
      tier: "Premium",
      name: "Premium stay near the visitor area",
      area: `Near ${destinationName}`,
      description: "A higher-comfort stay with upgraded facilities and service.",
      highlights: ["Private room", "Upgraded amenities", "Enhanced service"],
      estimatedPricePerRoomPerNight: premium,
      priceSource: "estimate",
    },
  ];
}

export const stays: Record<string, StayOption[]> = Object.fromEntries(
  destinations.map((destination) => [
    destination.id,
    buildStayOptions(destination.id, destination.name),
  ]),
);
