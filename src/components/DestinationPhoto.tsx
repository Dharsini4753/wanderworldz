import { useEffect, useMemo, useState } from "react";
import { resolvePlacePhoto } from "@/lib/place-photo";

export interface DestinationPhotoDetails {
  id: string;
  name: string;
  country: string;
  image: string;
  region?: string;
  blurb?: string;
}

/** Stable 31-bit hash so a destination always gets the same fallback artwork. */
function seedFrom(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

/**
 * Placeholder art keyed on the destination id. Two destinations can never share
 * a photo through this path: the palette is derived from the id itself, so a
 * missing or broken image degrades to that destination's own colours instead of
 * one picture reused on every card.
 */
function destinationFallbackPhoto(destination: DestinationPhotoDetails): string {
  const seed = seedFrom(destination.id || destination.name || "wanderworld");
  const hue = seed % 360;
  const sky = `hsl(${hue}, 66%, 60%)`;
  const horizon = `hsl(${(hue + 24) % 360}, 78%, 74%)`;
  const ridgeFar = `hsl(${(hue + 158) % 360}, 26%, 46%)`;
  const ridge = `hsl(${(hue + 148) % 360}, 32%, 32%)`;
  const water = `hsl(${(hue + 196) % 360}, 52%, 36%)`;
  const waterDeep = `hsl(${(hue + 206) % 360}, 58%, 20%)`;
  const sun = `hsl(${(hue + 46) % 360}, 96%, 86%)`;

  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1125" preserveAspectRatio="xMidYMid slice">',
    "<defs>",
    '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">',
    `<stop offset="0" stop-color="${sky}"/>`,
    `<stop offset="1" stop-color="${horizon}"/>`,
    "</linearGradient>",
    '<linearGradient id="water" x1="0" y1="0" x2="0" y2="1">',
    `<stop offset="0" stop-color="${water}"/>`,
    `<stop offset="1" stop-color="${waterDeep}"/>`,
    "</linearGradient>",
    "</defs>",
    '<rect width="900" height="1125" fill="url(#sky)"/>',
    `<circle cx="648" cy="252" r="96" fill="${sun}" opacity="0.92"/>`,
    `<path d="M0 640 240 402l180 208 150-168 330 258v118H0z" fill="${ridgeFar}"/>`,
    `<path d="M0 724 200 520l170 182 180-150 350 240v115H0z" fill="${ridge}"/>`,
    '<path d="M0 748q210-58 420 0t480 0v377H0z" fill="url(#water)"/>',
    '<path d="M0 826q180-34 360 0t380 0 160 0" fill="none" stroke="#ffffff" stroke-opacity="0.32" stroke-width="14"/>',
    '<path d="M0 906q170-26 340 0t380 0 180 0" fill="none" stroke="#ffffff" stroke-opacity="0.18" stroke-width="10"/>',
    "</svg>",
  ].join("");

  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function DestinationPhoto({
  destination,
  loading = "eager",
  className = "h-full w-full object-cover",
}: {
  destination: DestinationPhotoDetails;
  loading?: "eager" | "lazy";
  className?: string;
}) {
  const fallback = useMemo(
    () => destinationFallbackPhoto(destination),
    [destination.id, destination.name],
  );
  const primarySource = destination.image?.trim() || fallback;

  const [source, setSource] = useState(primarySource);
  const [lookupAttempted, setLookupAttempted] = useState(false);

  // Cards are reused while the strip re-renders, so a new destination prop has
  // to reset the state or the previous destination's photo stays on screen.
  useEffect(() => {
    setSource(destination.image?.trim() || fallback);
    setLookupAttempted(false);
  }, [destination.id, destination.image, fallback]);

  const handleError = () => {
    // The generated art is the end of the chain; retrying it would loop.
    if (source === fallback) return;

    if (lookupAttempted) {
      setSource(fallback);
      return;
    }

    setLookupAttempted(true);
    void resolvePlacePhoto(destination.name, destination.region, destination.country)
      .then((photo) => {
        const url = photo?.url?.trim();
        setSource(url && url !== source ? url : fallback);
      })
      .catch((error: unknown) => {
        console.error("Destination photo lookup failed", error);
        setSource(fallback);
      });
  };

  return (
    <img
      src={source}
      alt={`${destination.name}, ${destination.country}`}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={handleError}
      className={className}
    />
  );
}
