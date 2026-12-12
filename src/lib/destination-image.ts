import type { SyntheticEvent } from "react";

export const DESTINATION_IMAGE_PLACEHOLDER =
  `${import.meta.env.BASE_URL}images/destination-placeholder.svg`;

export function destinationImagePath(fileName: string) {
  return `${import.meta.env.BASE_URL}images/destinations/${fileName}`;
}

export function handleDestinationImageError(event: SyntheticEvent<HTMLImageElement>) {
  const image = event.currentTarget;
  const placeholderUrl = new URL(DESTINATION_IMAGE_PLACEHOLDER, image.baseURI).href;
  if (image.src !== placeholderUrl) image.src = placeholderUrl;
}
