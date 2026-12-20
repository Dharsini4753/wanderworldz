import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
 * Last-resort art keyed on the destination id, used only when no photo could be
 * resolved. Two destinations never share it: the palette comes from the id, so
 * it reads as that destination's own placeholder instead of one reused picture.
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
  const primaryImage = destination.image?.trim() ?? "";

  const [source, setSource] = useState(primaryImage || fallback);
  const [resolving, setResolving] = useState(false);

  // Only the newest lookup may touch the image, and the id guards against a
  // result landing after the card has already been reused for another place.
  const requestIdRef = useRef(0);
  const lookupsRef = useRef(0);

  const requestPlacePhoto = useCallback(
    (rejectedSource: string) => {
      lookupsRef.current += 1;
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      setResolving(true);

      void resolvePlacePhoto(destination.name, destination.region, destination.country)
        .then((photo) => {
          if (requestId !== requestIdRef.current) return;
          const url = photo?.url?.trim();
          setSource(url && url !== rejectedSource ? url : fallback);
        })
        .catch((error: unknown) => {
          if (requestId !== requestIdRef.current) return;
          console.error("Destination photo lookup failed", error);
          setSource(fallback);
        })
        .finally(() => {
          if (requestId === requestIdRef.current) setResolving(false);
        });
    },
    [destination.name, destination.region, destination.country, fallback],
  );

  /**
   * The lookup runs on mount, not just on a failed request: a destination with no
   * verified image would otherwise never fire `onError` and sat on the generated
   * art forever. Cards that do have an image only look one up if it breaks.
   */
  useEffect(() => {
    // Each destination gets its own lookup budget, request slot and in-flight
    // flag, so a discarded lookup cannot block this one from recovering.
    lookupsRef.current = 0;
    setResolving(false);
    setSource(primaryImage || fallback);
    if (primaryImage) return;

    requestPlacePhoto(fallback);
    return () => {
      // Discard anything still in flight for the destination being replaced.
      requestIdRef.current += 1;
    };
  }, [destination.id, primaryImage, fallback, requestPlacePhoto]);

  const handleError = () => {
    // The generated art is the end of the chain; retrying it would loop.
    if (source === fallback) return;
    // A lookup is already on its way and will decide what to show.
    if (resolving) return;

    if (lookupsRef.current > 0) {
      setSource(fallback);
      return;
    }

    requestPlacePhoto(source);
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
