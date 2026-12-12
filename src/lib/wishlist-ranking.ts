import { destinations, type Destination } from "@/data/travel";

export const WISHLIST_RANKING_STORAGE_KEY = "wwz_wishlist_ranking";
export const PUBLIC_FAVOURITES_STORAGE_KEY = "wwz_public_favourites";
export const PUBLIC_EXPLORE_FAVOURITES_STORAGE_KEY = "wwz_public_explore_favourites";
export const WISHLIST_RANKING_EVENT = "wwz:wishlist-ranking-updated";

export interface ExploreWishlistPlace {
  countryName: string;
  regionName: string;
  placeName: string;
  note: string;
}

export interface WishlistRankingEntry {
  id: string;
  name: string;
  country: string;
  category: string;
  image: string;
  totalLikes: number;
  lastReachedCountAt: string | null;
}

function getLocalStorage(): Storage | undefined {
  if (typeof window === "undefined") return undefined;
  return window.localStorage ?? undefined;
}

function readStorageArray<T>(key: string): T[] {
  const storage = getLocalStorage();
  if (!storage) return [];
  const raw = storage.getItem(key);
  if (raw === null) return [];

  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error(`Saved ${key} data must be an array.`);
  }
  return parsed as T[];
}

function readWishlistEntries(): Record<string, WishlistRankingEntry> {
  const storage = getLocalStorage();
  if (!storage) return {};
  const raw = storage.getItem(WISHLIST_RANKING_STORAGE_KEY);
  if (raw === null) return {};

  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Saved wishlist ranking data must be an object.");
  }

  for (const [id, value] of Object.entries(parsed)) {
    if (
      !value ||
      typeof value !== "object" ||
      !("id" in value) ||
      value.id !== id ||
      !("name" in value) ||
      typeof value.name !== "string" ||
      !("country" in value) ||
      typeof value.country !== "string" ||
      !("category" in value) ||
      typeof value.category !== "string" ||
      !("image" in value) ||
      typeof value.image !== "string" ||
      !("totalLikes" in value) ||
      typeof value.totalLikes !== "number" ||
      !Number.isInteger(value.totalLikes) ||
      value.totalLikes < 0 ||
      !("lastReachedCountAt" in value) ||
      (value.lastReachedCountAt !== null &&
        (typeof value.lastReachedCountAt !== "string" ||
          !Number.isFinite(Date.parse(value.lastReachedCountAt))))
    ) {
      throw new Error(`Saved wishlist ranking entry "${id}" is invalid.`);
    }
  }

  return parsed as Record<string, WishlistRankingEntry>;
}

export function readPublicFavouriteIds() {
  return readStorageArray<string>(PUBLIC_FAVOURITES_STORAGE_KEY);
}

export function writePublicFavouriteIds(ids: string[]) {
  getLocalStorage()?.setItem(PUBLIC_FAVOURITES_STORAGE_KEY, JSON.stringify(ids));
}

export function readPublicExploreFavourites() {
  return readStorageArray<ExploreWishlistPlace>(PUBLIC_EXPLORE_FAVOURITES_STORAGE_KEY);
}

export function writePublicExploreFavourites(places: ExploreWishlistPlace[]) {
  getLocalStorage()?.setItem(PUBLIC_EXPLORE_FAVOURITES_STORAGE_KEY, JSON.stringify(places));
}

function recordWishlistAction(destination: Destination | WishlistRankingEntry, added: boolean) {
  const storage = getLocalStorage();
  if (!storage || typeof window === "undefined") return;
  const entries = readWishlistEntries();
  const existing = entries[destination.id];
  const previousCount = existing?.totalLikes ?? 0;
  const nextCount = previousCount + (added ? 1 : -1);
  if (nextCount < 0) return;

  entries[destination.id] = {
    id: destination.id,
    name: destination.name,
    country: destination.country,
    category: destination.category,
    image: destination.image,
    totalLikes: nextCount,
    lastReachedCountAt: new Date().toISOString(),
  };
  storage.setItem(WISHLIST_RANKING_STORAGE_KEY, JSON.stringify(entries));
  window.dispatchEvent(new Event(WISHLIST_RANKING_EVENT));
}

export function recordDestinationWishlistAction(destinationId: string, added: boolean) {
  const destination = destinations.find((item) => item.id === destinationId);
  if (!destination) {
    throw new Error(`Cannot record a wishlist action for unknown destination "${destinationId}".`);
  }
  recordWishlistAction(destination, added);
}

function normalizePlaceName(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

export function recordExploreWishlistAction(place: ExploreWishlistPlace, added: boolean) {
  const matchingDestination = destinations.find(
    (destination) =>
      normalizePlaceName(destination.name) === normalizePlaceName(place.placeName) &&
      normalizePlaceName(destination.country) === normalizePlaceName(place.countryName),
  );
  if (matchingDestination) {
    recordWishlistAction(matchingDestination, added);
    return;
  }

  const id = `explore:${normalizePlaceName(place.countryName)}:${normalizePlaceName(place.placeName)}`;
  recordWishlistAction(
    {
      id,
      name: place.placeName,
      country: place.countryName,
      category: place.regionName,
      image: "",
      totalLikes: 0,
      lastReachedCountAt: null,
    },
    added,
  );
}

export function getTopWishlistDestinations(limit = 10): WishlistRankingEntry[] {
  const entries = readWishlistEntries();
  const catalogEntries = destinations.map((destination) => ({
    ...destination,
    totalLikes: entries[destination.id]?.totalLikes ?? 0,
    lastReachedCountAt: entries[destination.id]?.lastReachedCountAt ?? null,
  }));
  const exploredEntries = Object.values(entries).filter(
    (entry) => entry.id.startsWith("explore:") && entry.totalLikes > 0,
  );

  return [...catalogEntries, ...exploredEntries]
    .sort((first, second) => {
      if (first.totalLikes !== second.totalLikes) {
        return second.totalLikes - first.totalLikes;
      }

      const firstReachedAt = first.lastReachedCountAt
        ? Date.parse(first.lastReachedCountAt)
        : Number.POSITIVE_INFINITY;
      const secondReachedAt = second.lastReachedCountAt
        ? Date.parse(second.lastReachedCountAt)
        : Number.POSITIVE_INFINITY;
      if (firstReachedAt !== secondReachedAt) return firstReachedAt - secondReachedAt;

      return first.name.localeCompare(second.name) || first.id.localeCompare(second.id);
    })
    .slice(0, limit);
}
