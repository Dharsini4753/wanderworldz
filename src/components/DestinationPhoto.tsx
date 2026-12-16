import { useState } from "react";
import { getScenicFallbackPhoto, resolvePlacePhoto } from "@/lib/place-photo";

export interface DestinationPhotoDetails {
  id: string;
  name: string;
  country: string;
  image: string;
  region?: string;
  blurb?: string;
}

const SCENIC_SVG_FALLBACK = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 675"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#38bdf8"/><stop offset="1" stop-color="#fde68a"/></linearGradient><linearGradient id="water" x2="0" y2="1"><stop stop-color="#0ea5e9"/><stop offset="1" stop-color="#075985"/></linearGradient></defs><rect width="900" height="675" fill="url(#sky)"/><circle cx="690" cy="150" r="72" fill="#fff7c2"/><path d="M0 390 210 220l190 190 150-150 350 185v230H0z" fill="#166534"/><path d="m0 450 220-140 180 170 165-165 335 155v205H0z" fill="#15803d"/><path d="M0 455q180-46 360 0t360 0 180 0v220H0z" fill="url(#water)"/><path d="M0 520q160-28 320 0t320 0 260 0" fill="none" stroke="#bae6fd" stroke-width="12" opacity=".75"/></svg>`)}`;

export function DestinationPhoto({
  destination,
  loading = "eager",
  className = "h-full w-full object-cover",
}: {
  destination: DestinationPhotoDetails;
  loading?: "eager" | "lazy";
  className?: string;
}) {
  const [source, setSource] = useState(destination.image || getScenicFallbackPhoto(destination.name, destination.region, destination.blurb));
  const [resolutionAttempted, setResolutionAttempted] = useState(false);

  const handleError = () => {
    if (source === SCENIC_SVG_FALLBACK) return;
    if (resolutionAttempted) {
      const scenicFallback = getScenicFallbackPhoto(destination.name, destination.region, destination.blurb);
      setSource(source === scenicFallback ? SCENIC_SVG_FALLBACK : scenicFallback);
      return;
    }

    setResolutionAttempted(true);
    void resolvePlacePhoto(destination.name, destination.region, destination.country)
      .then((photo) => {
        const scenicFallback = getScenicFallbackPhoto(destination.name, destination.region, destination.blurb);
        setSource(photo?.url && photo.url !== source ? photo.url : scenicFallback);
      })
      .catch((error: unknown) => {
        console.error("Destination photo lookup failed", error);
        setSource(getScenicFallbackPhoto(destination.name, destination.region, destination.blurb));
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
