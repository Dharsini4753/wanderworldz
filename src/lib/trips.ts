import type { TripStatus } from "@/data/trips";

export function canReviewTrip(status: TripStatus) {
  return status === "visited";
}
