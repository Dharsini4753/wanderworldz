// Sample departure cities for the trip planner. `country` must match Destination.country spelling.
export type Origin = { id: string; name: string; country: string; coordinates: [number, number] };

export const origins: Origin[] = [
  { id: "chennai", name: "Chennai", country: "India", coordinates: [13.0827, 80.2707] },
  { id: "coimbatore", name: "Coimbatore", country: "India", coordinates: [11.0168, 76.9558] },
  { id: "madurai", name: "Madurai", country: "India", coordinates: [9.9252, 78.1198] },
  { id: "bengaluru", name: "Bengaluru", country: "India", coordinates: [12.9716, 77.5946] },
  { id: "kochi", name: "Kochi", country: "India", coordinates: [9.9312, 76.2673] },
  { id: "hyderabad", name: "Hyderabad", country: "India", coordinates: [17.385, 78.4867] },
  { id: "mumbai", name: "Mumbai", country: "India", coordinates: [19.076, 72.8777] },
  { id: "delhi", name: "Delhi", country: "India", coordinates: [28.6139, 77.209] },
  { id: "kolkata", name: "Kolkata", country: "India", coordinates: [22.5726, 88.3639] },
  { id: "ahmedabad", name: "Ahmedabad", country: "India", coordinates: [23.0225, 72.5714] },
  { id: "dubai-city", name: "Dubai", country: "UAE", coordinates: [25.2048, 55.2708] },
  { id: "singapore", name: "Singapore", country: "Singapore", coordinates: [1.3521, 103.8198] },
  { id: "london", name: "London", country: "United Kingdom", coordinates: [51.5074, -0.1278] },
  { id: "new-york", name: "New York", country: "USA", coordinates: [40.7128, -74.006] },
  { id: "tokyo", name: "Tokyo", country: "Japan", coordinates: [35.6762, 139.6503] },
  { id: "sydney", name: "Sydney", country: "Australia", coordinates: [-33.8688, 151.2093] },
];
