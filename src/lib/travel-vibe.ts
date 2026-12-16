import type { Destination } from "@/data/travel";

export const TRAVEL_VIBES = [
  "Mountains",
  "Beaches",
  "Culture & Heritage",
  "Nature",
  "Adventure",
  "Luxury",
] as const;

export type TravelVibe = (typeof TRAVEL_VIBES)[number];

const VIBE_MATCHERS: ReadonlyArray<{
  triggers: readonly string[];
  categories?: readonly string[];
  keywords: readonly string[];
  minRating?: number;
}> = [
  {
    triggers: ["mountains", "mountain", "hills", "hill", "himalaya", "alpine", "peaks", "valley", "trek"],
    categories: ["Mountains"],
    keywords: ["mountain", "hill", "valley", "alps", "himalaya", "peak", "rockies", "ghats", "tea"],
  },
  {
    triggers: ["beaches", "beach", "coast", "coastal", "island", "sea", "ocean", "lagoon", "surf"],
    categories: ["Beach"],
    keywords: ["beach", "bay", "sand", "coast", "island", "lagoon", "atoll", "coral", "sea"],
  },
  {
    triggers: ["culture & heritage", "culture", "heritage", "history", "temple", "fort", "palace", "monastery"],
    categories: ["Culture"],
    keywords: ["temple", "fort", "palace", "monastery", "heritage", "historic", "ancient", "ruins", "ghats", "mughal", "caves", "colonial"],
  },
  {
    triggers: ["nature", "wildlife", "forest", "waterfall", "falls", "lake", "flowers", "park", "eco"],
    keywords: ["national park", "wildlife", "rhinos", "elephants", "forest", "waterfall", "falls", "lake", "meadow", "wildflower", "flowers", "wetland", "tea", "backwaters", "lagoon"],
  },
  {
    triggers: ["adventure", "safari", "desert", "diving", "hiking", "trekking"],
    categories: ["Adventure"],
    keywords: ["trek", "hike", "safari", "desert", "waterfall", "falls", "reef", "cliff", "glacier", "dune", "balloon"],
  },
  {
    triggers: ["luxury", "villa", "overwater", "resort", "romantic", "scenic", "boutique"],
    keywords: ["overwater", "villa", "palace", "lagoon", "alps", "boulevard", "riads", "caldera", "houseboat"],
    minRating: 4.8,
  },
];

const STOPWORDS = new Set([
  "the", "and", "for", "with", "love", "loves", "like", "trip", "trips", "travel",
  "style", "vibe", "want", "looking", "prefer", "preferred", "places", "vacation",
]);

/** Combine quick-select vibes and an optional short note into a clean profile bio string. */
export function buildTravelVibeBio(selectedVibes: readonly string[], note: string): string {
  const vibes = selectedVibes.map((item) => item.trim()).filter(Boolean);
  const trimmedNote = note.trim();
  if (vibes.length > 0 && trimmedNote) return `${vibes.join(", ")} — ${trimmedNote}`;
  if (vibes.length > 0) return vibes.join(", ");
  return trimmedNote;
}

/** Rank destinations matching a customer's saved travel bio/vibe preferences. */
export function matchDestinationsForVibe(
  bio: string,
  catalog: readonly Destination[],
  limit = 4,
): Destination[] {
  const normalizedBio = bio.trim().toLowerCase();
  if (!normalizedBio) return [];

  const activeMatchers = VIBE_MATCHERS.filter((matcher) =>
    matcher.triggers.some((trigger) => normalizedBio.includes(trigger)),
  );
  const noteTokens = normalizedBio
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 3 && !STOPWORDS.has(token));

  const scored = catalog
    .map((destination, index) => {
      const searchable = `${destination.name} ${destination.region ?? ""} ${destination.country} ${destination.category} ${destination.blurb}`.toLowerCase();
      let score = 0;

      for (const matcher of activeMatchers) {
        let matchedThisVibe = false;
        if (matcher.categories?.includes(destination.category)) {
          score += 3;
          matchedThisVibe = true;
        }
        const keywordHits = matcher.keywords.filter((keyword) => searchable.includes(keyword)).length;
        if (keywordHits > 0) {
          score += Math.min(keywordHits, 3);
          matchedThisVibe = true;
        }
        if (matcher.minRating && destination.rating >= matcher.minRating && keywordHits > 0) {
          score += 1;
        }
        if (matchedThisVibe) score += 1;
      }

      for (const token of noteTokens) {
        if (searchable.includes(token)) score += 2;
      }

      return { destination, score, index };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) =>
      b.score - a.score ||
      b.destination.rating - a.destination.rating ||
      a.index - b.index,
    );

  return scored.slice(0, limit).map((entry) => entry.destination);
}
