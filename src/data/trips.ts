export type TripStatus = "visited" | "upcoming";
export type Trip = {
  id: string;
  destinationId: string;
  startDate: string;
  endDate: string;
  travellers: number;
  status: TripStatus;
  rating?: number;
  feedback?: string;
};

export const seedTrips: Trip[] = [
  { id: "trip-taj", destinationId: "taj-mahal", startDate: "2026-02-12", endDate: "2026-02-16", travellers: 2, status: "visited", rating: 5, feedback: "Seeing the Taj at sunrise was unforgettable. The pacing felt thoughtful and never rushed." },
  { id: "trip-kyoto", destinationId: "kyoto", startDate: "2025-11-03", endDate: "2025-11-11", travellers: 2, status: "visited", rating: 5, feedback: "The early Fushimi Inari visit and the Gion walk were the perfect mix of iconic and intimate." },
  { id: "trip-santorini", destinationId: "santorini", startDate: "2025-09-14", endDate: "2025-09-20", travellers: 2, status: "visited" },
  { id: "trip-bali", destinationId: "bali", startDate: "2027-02-08", endDate: "2027-02-17", travellers: 2, status: "upcoming" },
  { id: "trip-swiss", destinationId: "swiss", startDate: "2027-06-18", endDate: "2027-06-24", travellers: 3, status: "upcoming" },
  { id: "trip-cappadocia", destinationId: "cappadocia", startDate: "2027-09-09", endDate: "2027-09-13", travellers: 1, status: "upcoming" },
];
