import { getJourneyDetail } from "@/data/journeys";
import type { Destination } from "@/data/travel";

export type ItineraryDay = { day: number; title: string; detail: string };

export function buildItinerary(destination: Destination, days: number): ItineraryDay[] {
  const total = Math.max(1, Math.floor(days));
  const journey = getJourneyDetail(destination);
  return Array.from({ length: total }, (_, index) => {
    const day = index + 1;
    if (day === 1) {
      return { day, title: `Welcome to ${destination.name}`, detail: `Arrive, settle into your stay and enjoy an easy orientation walk with a welcome dinner. Your first taste of ${destination.country} is intentionally unhurried.` };
    }
    if (day === total) {
      return { day, title: "A final morning & departure", detail: `Enjoy a relaxed breakfast, revisit a favourite corner and pick up any last keepsakes before your onward journey.` };
    }
    const highlight = journey.highlights[(index - 1) % journey.highlights.length] ?? destination.name;
    return { day, title: highlight, detail: `A curated day around ${highlight}, balanced with a local meal and free time to explore at your own pace.` };
  });
}
