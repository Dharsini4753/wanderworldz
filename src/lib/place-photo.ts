import { useEffect, useState } from "react";
import { getVerifiedPlacePhoto } from "@/data/travel";

const STORAGE_KEY = "wwz_wikimedia_place_photos_v3";
const LEGACY_STORAGE_KEYS = ["wwz_wikimedia_place_photos_v1", "wwz_wikimedia_place_photos_v2"];
const memoryCache = new Map<string, PhotoResult>();
let legacyCacheCleared = false;

export type PhotoResult = { url: string; sourcePage?: string; width?: number; height?: number };
type ImageCandidate = { source?: string; width?: number; height?: number };
type WikipediaSummary = {
  title?: string;
  originalimage?: ImageCandidate;
  thumbnail?: ImageCandidate;
  content_urls?: { desktop?: { page?: string } };
};
type MediaWikiSearch = {
  query?: { pages?: Record<string, { title?: string; original?: ImageCandidate; thumbnail?: ImageCandidate }> };
};

const normalize = (value: string) =>
  value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const placeKey = (name: string, region: string, country: string) =>
  [name, region, country].map(normalize).join("|");

function readPhotoCache(key: string): PhotoResult | undefined {
  const inMemory = memoryCache.get(key);
  if (inMemory) return inMemory;
  try {
    if (!legacyCacheCleared) {
      LEGACY_STORAGE_KEYS.forEach((storageKey) => window.localStorage.removeItem(storageKey));
      legacyCacheCleared = true;
    }
    const value: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
    if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
    const cached = (value as Record<string, unknown>)[key];
    const cachedUrl = cached && typeof cached === "object" && "url" in cached && typeof cached.url === "string"
      ? cached.url
      : undefined;
    const cachedWidth = cached && typeof cached === "object" && "width" in cached && typeof cached.width === "number"
      ? cached.width
      : undefined;
    const cachedHeight = cached && typeof cached === "object" && "height" in cached && typeof cached.height === "number"
      ? cached.height
      : undefined;
    if (
      isLandscapePhoto(cachedUrl, cachedWidth, cachedHeight) &&
      typeof cachedWidth === "number" &&
      typeof cachedHeight === "number"
    ) {
      const cachedSource = cached && typeof cached === "object" && "sourcePage" in cached && typeof cached.sourcePage === "string"
        ? cached.sourcePage
        : undefined;
      const result = {
        url: cachedUrl,
        width: cachedWidth,
        height: cachedHeight,
        ...(cachedSource ? { sourcePage: cachedSource } : {}),
      };
      memoryCache.set(key, result);
      return result;
    }
  } catch {
    // Caching is optional; keep the lookup usable when storage is unavailable.
  }
  return undefined;
}

function isLandscapePhoto(value: string | undefined, width: number | undefined, height: number | undefined): value is string {
  if (!value) return false;
  if (!Number.isFinite(width) || !Number.isFinite(height) || width! <= height! || height! <= 0) return false;
  try {
    const parsed = new URL(value);
    const path = decodeURIComponent(parsed.pathname).toLowerCase();
    const allowedHost = parsed.hostname === "upload.wikimedia.org" || parsed.hostname === "commons.wikimedia.org";
    const allowedFormat = /\.(?:jpe?g|png|webp)$/.test(path);
    const unwanted = /\.svg|logo|emblem|coat[_ -]?of[_ -]?arms|seal|flag|map|icon|diagram|railway|station/.test(path);
    return allowedHost && allowedFormat && !unwanted;
  } catch {
    return false;
  }
}

function selectLandscapePhoto(...candidates: Array<ImageCandidate | undefined>): (ImageCandidate & { source: string; width: number; height: number }) | undefined {
  return candidates.find((candidate): candidate is ImageCandidate & { source: string; width: number; height: number } =>
    typeof candidate?.width === "number" &&
    typeof candidate.height === "number" &&
    isLandscapePhoto(candidate.source, candidate.width, candidate.height),
  );
}

function writePhotoCache(key: string, result: PhotoResult) {
  if (!isLandscapePhoto(result.url, result.width, result.height)) return;
  memoryCache.set(key, result);
  try {
    const current: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
    const cache = current && typeof current === "object" && !Array.isArray(current)
      ? current as Record<string, unknown>
      : {};
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...cache, [key]: result }));
  } catch {
    // The in-memory cache remains available if localStorage is full or disabled.
  }
}

async function getJson<T>(url: string): Promise<T | undefined> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 7000);
  try {
    const response = await fetch(url, { signal: controller.signal, headers: { Accept: "application/json" } });
    if (!response.ok) return undefined;
    return await response.json() as T;
  } catch {
    return undefined;
  } finally {
    window.clearTimeout(timer);
  }
}

function titleMatchesPlace(title: string | undefined, name: string) {
  if (!title) return false;
  const titleText = normalize(title);
  const ignored = new Set(["of", "the", "and", "in", "on", "at", "to"]);
  const tokens = normalize(name).split(" ").filter((token) => token.length > 1 && !ignored.has(token));
  return tokens.length > 0 && tokens.every((token) => titleText.includes(token));
}

export const landmarkAliases: Record<string, { query: string; title: string }> = {
  // Specific landmark + state/region queries for all 56 curated destinations and Explore aliases
  mysuru: { query: "Mysore Palace Mysuru Karnataka", title: "Mysore Palace" },
  jodhpur: { query: "Mehrangarh Fort Jodhpur Rajasthan", title: "Mehrangarh Fort" },
  gokarna: { query: "Om Beach Gokarna Karnataka", title: "Om Beach" },
  thekkady: { query: "Periyar National Park Thekkady Kerala", title: "Periyar National Park" },
  udaipur: { query: "Lake Pichola Udaipur Rajasthan", title: "Lake Pichola" },
  "taj mahal": { query: "Taj Mahal Agra Uttar Pradesh", title: "Taj Mahal" },
  jaipur: { query: "Amber Fort Hawa Mahal Jaipur Rajasthan", title: "Amber Fort" },
  "alleppey backwaters": { query: "Alleppey Backwaters Vembanad Lake Kerala", title: "Kerala backwaters" },
  "palolem goa": { query: "Palolem Beach Canacona Goa", title: "Palolem Beach" },
  hampi: { query: "Virupaksha Temple Vittala Hampi Karnataka", title: "Hampi" },
  munnar: { query: "Munnar Tea Plantations Idukki Kerala", title: "Munnar" },
  srinagar: { query: "Dal Lake Shikara Srinagar Jammu Kashmir", title: "Dal Lake" },
  jaisalmer: { query: "Jaisalmer Fort Thar Desert Rajasthan", title: "Jaisalmer Fort" },
  varanasi: { query: "Dashashwamedh Ghat Varanasi Ganges Uttar Pradesh", title: "Ghats in Varanasi" },
  santorini: { query: "Oia Santorini Caldera South Aegean Greece", title: "Santorini" },
  kyoto: { query: "Kiyomizu-dera Yasaka Pagoda Kyoto Japan", title: "Kyoto" },
  banff: { query: "Moraine Lake Banff National Park Alberta Canada", title: "Banff National Park" },
  bali: { query: "Pura Ulun Danu Bratan Bali Indonesia", title: "Pura Ulun Danu Bratan" },
  paris: { query: "Eiffel Tower Champ de Mars Paris Ile-de-France", title: "Eiffel Tower" },
  patagonia: { query: "Torres del Paine Cuernos Patagonia Magallanes Chile", title: "Torres del Paine" },
  dubai: { query: "Burj Khalifa Downtown Dubai UAE", title: "Burj Khalifa" },
  reykjavik: { query: "Hallgrimskirkja Reykjavik Capital Region Iceland", title: "Hallgrímskirkja" },
  maldives: { query: "Maldives Atoll Lagoon Coral Reef", title: "Maldives" },
  "amalfi coast": { query: "Positano Amalfi Coast Campania Italy", title: "Amalfi Coast" },
  "swiss alps": { query: "Matterhorn Zermatt Pennine Alps Switzerland", title: "Matterhorn" },
  marrakech: { query: "Jemaa el-Fnaa Koutoubia Marrakech Morocco", title: "Marrakesh" },
  "faroe islands": { query: "Gasadalur Mulafossur Waterfall Faroe Islands", title: "Gásadalur" },
  hallstatt: { query: "Hallstatt Lake Dachstein Upper Austria", title: "Hallstatt" },
  cappadocia: { query: "Goreme Fairy Chimneys Cappadocia Nevsehir Turkey", title: "Cappadocia" },
  "baga beach": { query: "Baga Beach North Goa", title: "Baga, Goa" },
  "araku valley": { query: "Araku Valley Eastern Ghats Visakhapatnam Andhra Pradesh", title: "Araku Valley" },
  tawang: { query: "Tawang Monastery Arunachal Pradesh", title: "Tawang Monastery" },
  "kaziranga national park": { query: "Kaziranga National Park One-horned Rhinoceros Assam", title: "Kaziranga National Park" },
  "bodh gaya": { query: "Mahabodhi Temple Bodh Gaya Bihar", title: "Mahabodhi Temple" },
  "chitrakote falls": { query: "Chitrakote Falls Indravati River Bastar Chhattisgarh", title: "Chitrakote Falls" },
  "rann of kutch": { query: "Great Rann of Kutch White Salt Desert Gujarat", title: "Rann of Kutch" },
  kurukshetra: { query: "Brahma Sarovar Kurukshetra Haryana", title: "Brahma Sarovar" },
  shimla: { query: "Christ Church The Ridge Mall Road Shimla Himachal Pradesh", title: "Shimla" },
  "hundru falls": { query: "Hundru Falls Subarnarekha River Ranchi Jharkhand", title: "Hundru Falls" },
  khajuraho: { query: "Khajuraho Group of Monuments Temples Madhya Pradesh", title: "Khajuraho Group of Monuments" },
  "ajanta caves": { query: "Ajanta Caves Basalt Cliffs Aurangabad Maharashtra", title: "Ajanta Caves" },
  "loktak lake": { query: "Loktak Lake Phumdis Keibul Lamjao Manipur", title: "Loktak Lake" },
  "nongriat living root bridges": { query: "Double Decker Living Root Bridge Nongriat Meghalaya", title: "Living root bridge" },
  "vantawng falls": { query: "Vantawng Falls Thenzawl Serchhip Mizoram", title: "Vantawng Falls" },
  "dzukou valley": { query: "Dzukou Valley Kohima Nagaland", title: "Dzüko Valley" },
  "konark sun temple": { query: "Konark Sun Temple Stone Chariot Puri Odisha", title: "Konark Sun Temple" },
  "golden temple": { query: "Harmandir Sahib Golden Temple Amritsar Punjab", title: "Golden Temple" },
  gangtok: { query: "Gangtok Himalayan Viewpoint Monastery Sikkim", title: "Gangtok" },
  mahabalipuram: { query: "Shore Temple Mahabalipuram Pallava Tamil Nadu", title: "Mahabalipuram" },
  hyderabad: { query: "Charminar Golconda Fort Hyderabad Telangana", title: "Charminar" },
  neermahal: { query: "Neermahal Palace Rudrasagar Lake Tripura", title: "Neermahal" },
  "valley of flowers": { query: "Valley of Flowers Uttarakhand wildflowers", title: "Valley of Flowers National Park" },
  darjeeling: { query: "Darjeeling Tea Gardens Himalayan Railway West Bengal", title: "Darjeeling" },
  "swaraj dweep": { query: "Radhanagar Beach Havelock Swaraj Dweep Andaman Islands", title: "Swaraj Dweep" },
  "chandigarh rock garden": { query: "Rock Garden of Chandigarh Nek Chand", title: "Rock Garden of Chandigarh" },
  "rock garden": { query: "Rock Garden of Chandigarh Nek Chand", title: "Rock Garden of Chandigarh" },
  diu: { query: "Diu Fort Naida Caves Diu Island", title: "Diu Fort" },
  "red fort delhi": { query: "Red Fort Lal Qila Old Delhi", title: "Red Fort" },
  leh: { query: "Leh Palace Shanti Stupa Leh Ladakh", title: "Leh Palace" },
  "agatti island": { query: "Agatti Island Coral Lagoon Lakshadweep", title: "Agatti Island" },
  "puducherry white town": { query: "White Town French Quarter Promenade Beach Puducherry", title: "Pondicherry" },
};

function buildLandmarkSearches(name: string, region: string, country: string) {
  const alias = landmarkAliases[normalize(name)];
  const contextual = [name, region, country].filter(Boolean).join(" ");
  const searches = [
    ...(alias ? [{ query: alias.query, title: alias.title }] : []),
    { query: `${name} tourism ${region} ${country}`.trim(), title: name },
    { query: `${name} landmark ${region} ${country}`.trim(), title: name },
    { query: contextual, title: name },
  ];
  return Array.from(new Map(searches.map((search) => [normalize(search.query), search])).values());
}

async function searchWikipediaPhoto(query: string, title: string): Promise<PhotoResult | undefined> {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    origin: "*",
    prop: "pageimages",
    piprop: "original|thumbnail",
    pithumbsize: "1000",
    generator: "search",
    gsrsearch: query,
    gsrlimit: "8",
  });
  const result = await getJson<MediaWikiSearch>(`https://en.wikipedia.org/w/api.php?${params.toString()}`);
  const pages = Object.values(result?.query?.pages ?? {});
  for (const page of pages) {
    if (!titleMatchesPlace(page.title, title)) continue;
    const image = selectLandscapePhoto(page.original, page.thumbnail);
    if (!image) continue;
    return {
      url: image.source,
      width: image.width,
      height: image.height,
      sourcePage: `https://en.wikipedia.org/wiki/${encodeURIComponent(page.title?.replaceAll(" ", "_") ?? title)}`,
    };
  }
  return undefined;
}

async function fetchWikipediaPhoto(name: string, region: string, country: string): Promise<PhotoResult | undefined> {
  const alias = landmarkAliases[normalize(name)];
  if (alias) {
    const aliasPhoto = await searchWikipediaPhoto(alias.query, alias.title);
    if (aliasPhoto) return aliasPhoto;
  }

  // Try the lightweight REST summary when no landmark alias matched so cards
  // without a curated URL get a real destination photo quickly.
  const title = encodeURIComponent(name.trim().replaceAll(" ", "_"));
  const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${title}`;
  const summary = await getJson<WikipediaSummary>(summaryUrl);
  if (summary && titleMatchesPlace(summary.title, name)) {
    const image = selectLandscapePhoto(summary.originalimage, summary.thumbnail);
    if (image) {
      const sourcePage = summary.content_urls?.desktop?.page;
      return {
        url: image.source,
        width: image.width,
        height: image.height,
        ...(sourcePage ? { sourcePage } : {}),
      };
    }
  }

  for (const search of buildLandmarkSearches(name, region, country)) {
    const photo = await searchWikipediaPhoto(search.query, search.title);
    if (photo) return photo;
  }
  return undefined;
}

export function getScenicFallbackPhoto(name: string, region = "", note = "") {
  const text = `${name} ${region} ${note}`.toLowerCase();
  if (/beach|island|coast|reef|lagoon|sea|ocean|shore/.test(text)) return "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1600&q=85";
  if (/mountain|hill|valley|peak|himalaya|alpine|fort|city|palace|temple|heritage|historic/.test(text)) return "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1600&q=85";
  if (/fall|waterfall|lake|river|water|backwater/.test(text)) return "https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=1600&q=85";
  if (/forest|park|wildlife|garden|jungle|tea|grassland/.test(text)) return "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1600&q=85";
  return "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1600&q=85";
}

/** Resolve a destination photo only when the card's bundled URL fails. */
export async function resolvePlacePhoto(name: string, region = "", country = "") {
  const key = placeKey(name, region, country);
  const cached = readPhotoCache(key);
  if (cached) return cached;
  const photo = await fetchWikipediaPhoto(name, region, country);
  if (photo) writePhotoCache(key, photo);
  return photo;
}

export function usePlacePhoto(name: string, region = "", country = "", note = "") {
  const key = placeKey(name, region, country);
  const fallbackUrl = getScenicFallbackPhoto(name, region, note);
  const [result, setResult] = useState<{ key: string; photo: PhotoResult }>({ key: "", photo: { url: fallbackUrl } });
  const staticPhoto = getVerifiedPlacePhoto(name, region, country);
  const currentPhoto = result.key === key
    ? result.photo
    : staticPhoto
      ? { url: staticPhoto.url, sourcePage: staticPhoto.source }
      : { url: fallbackUrl };

  useEffect(() => {
    let active = true;
    if (!name.trim()) return () => { active = false; };

    const cached = readPhotoCache(key);
    if (cached) {
      setResult({ key, photo: cached });
      return () => { active = false; };
    }

    void fetchWikipediaPhoto(name, region, country).then((photo) => {
      if (!active || !photo) return;
      writePhotoCache(key, photo);
      setResult({ key, photo });
    });

    return () => { active = false; };
  }, [key, name, region, country]);

  return { ...currentPhoto, fallbackUrl };
}
