import type { Destination } from "@/data/travel";

export type DestinationSortOption = "featured" | "rating" | "shortest" | "longest" | "name";

export type DestinationFilterOptions = {
  query: string;
  category: string;
  country: string;
  minDays: number;
  maxDays: number;
  sortBy: DestinationSortOption;
  savedOnly: boolean;
  favourites: readonly string[];
};

export function filterDestinations(
  destinations: readonly Destination[],
  options: DestinationFilterOptions,
): Destination[] {
  const term = options.query.trim().toLowerCase();
  const matching = destinations.filter(
    (destination) =>
      (!term ||
        destination.name.toLowerCase().includes(term) ||
        destination.country.toLowerCase().includes(term)) &&
      (options.category === "All" || destination.category === options.category) &&
      (options.country === "All" || destination.country === options.country) &&
      destination.days >= options.minDays &&
      destination.days <= options.maxDays &&
      (!options.savedOnly || options.favourites.includes(destination.id)),
  );

  if (options.sortBy === "rating") {
    return [...matching].sort((a, b) => b.rating - a.rating);
  }
  if (options.sortBy === "shortest") {
    return [...matching].sort((a, b) => a.days - b.days);
  }
  if (options.sortBy === "longest") {
    return [...matching].sort((a, b) => b.days - a.days);
  }
  if (options.sortBy === "name") {
    return [...matching].sort((a, b) => a.name.localeCompare(b.name));
  }
  return matching;
}
