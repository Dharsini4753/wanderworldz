/**
 * Temporary demo company location.
 *
 * Replace `name` and `address` with WanderWorld's real office later.
 * Map links are built only from these two fields. Do not add coordinates.
 */
export const COMPANY_LOCATION = {
  name: "Wanderworldz",
  address:
    "Landmark: Loyal Mill Colony, Thirumalai Nagar, 2nd Street, near Asia Forms, Kovilpatti, Tamil Nadu - 628501, India.",
} as const;

/** Exact company name and street address, used for every Google Maps link. */
export function companyLocationQuery(location = COMPANY_LOCATION) {
  return `${location.name}, ${location.address}`;
}

/** Opens the place in Google Maps. No origin and no device location. */
export function companyMapsSearchUrl(location = COMPANY_LOCATION) {
  const params = new URLSearchParams({
    api: "1",
    query: companyLocationQuery(location),
  });
  return `https://www.google.com/maps/search/?${params.toString()}`;
}

/**
 * Opens directions to the company. Destination is the address only,
 * so this site never sends the visitor's GPS position.
 */
export function companyMapsDirectionsUrl(location = COMPANY_LOCATION) {
  const params = new URLSearchParams({
    api: "1",
    destination: companyLocationQuery(location),
    travelmode: "driving",
  });
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

/** Address-based embed. Google resolves the place from the query text. */
export function companyMapsEmbedUrl(location = COMPANY_LOCATION) {
  const params = new URLSearchParams({
    q: companyLocationQuery(location),
    z: "16",
    output: "embed",
    hl: "en",
  });
  return `https://www.google.com/maps?${params.toString()}`;
}
