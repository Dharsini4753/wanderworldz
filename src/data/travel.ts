const wm = (path: string, w = 1280) => `https://upload.wikimedia.org/wikipedia/commons/thumb/${path}/${w}px-${path.split("/").pop()}`;

export type Destination = { id: string; name: string; country: string; region?: string; category: string; rating: number; days: number; image: string; blurb: string };

export type VerifiedPlacePhoto = {
  url: string;
  source: string;
  credit: string;
  license: string;
};

const commonsThumbnail = (hashPath: string, fileName: string) => {
  const encodedFileName = encodeURIComponent(fileName.replaceAll(" ", "_"));
  return `https://upload.wikimedia.org/wikipedia/commons/thumb/${hashPath}/${encodedFileName}/1280px-${encodedFileName}`;
};

// Each entry points to a Commons file page whose description identifies the named place.
// Add only exact landmark photographs here; missing entries intentionally render without a photo.
export const verifiedPlacePhotos: Record<string, VerifiedPlacePhoto> = {
  "jodhpur|rajasthan|india": {
    url: commonsThumbnail("4/44", "Mehrangarh fort jodhpur.jpg"),
    source: "https://commons.wikimedia.org/wiki/File:Mehrangarh_fort_jodhpur.jpg",
    credit: "Suncity rajasthan",
    license: "CC BY-SA 4.0",
  },
  "udaipur|rajasthan|india": {
    url: commonsThumbnail("4/42", "Lake Pichola, Udaipur, Rajasthan.jpg"),
    source: "https://commons.wikimedia.org/wiki/File:Lake_Pichola,_Udaipur,_Rajasthan.jpg",
    credit: "Jahnavi14",
    license: "CC BY-SA 4.0",
  },
  "thekkady|kerala|india": {
    url: commonsThumbnail("8/81", "Thekkady, Periyar Lake.JPG"),
    source: "https://commons.wikimedia.org/wiki/File:Thekkady,_Periyar_Lake.JPG",
    credit: "Sibyperiyar",
    license: "CC BY-SA 3.0",
  },
  "mysuru|karnataka|india": {
    url: commonsThumbnail("9/93", "Mysore Palace, Mysuru, Karnataka, India.jpg"),
    source: "https://commons.wikimedia.org/wiki/File:Mysore_Palace,_Mysuru,_Karnataka,_India.jpg",
    credit: "Naveen R Gowda",
    license: "CC BY-SA 4.0",
  },
  "baga beach|goa|india": {
    url: commonsThumbnail("5/53", "Baga Beach, Goa.jpg"),
    source: "https://commons.wikimedia.org/wiki/File:Baga_Beach,_Goa.jpg",
    credit: "Slyronit",
    license: "CC BY-SA 4.0",
  },
  "rock garden|chandigarh|india": {
    url: commonsThumbnail("6/6c", "Rock Garden, Chandigarh, Punjab, India.jpg"),
    source: "https://commons.wikimedia.org/wiki/File:Rock_Garden,_Chandigarh,_Punjab,_India.jpg",
    credit: "JitendraSharma009",
    license: "CC BY-SA 4.0",
  },
};

const normalizePlacePhotoKey = (value: string) =>
  value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export function getVerifiedPlacePhoto(name: string, region = "", country = "") {
  const key = [name, region, country].map(normalizePlacePhotoKey).join("|");
  const catalogPhoto = verifiedPlacePhotos[key];
  if (catalogPhoto) return catalogPhoto;

  const normalizedName = normalizePlacePhotoKey(name);
  const existingCommonsDestination = destinations.find((destination) => {
    const destinationName = normalizePlacePhotoKey(destination.name);
    return destination.country.toLowerCase() === country.toLowerCase() &&
      (!destination.region || !region || normalizePlacePhotoKey(destination.region) === normalizePlacePhotoKey(region)) &&
      (destinationName === normalizedName || destinationName.startsWith(`${normalizedName} `) || normalizedName.startsWith(`${destinationName} `)) &&
      destination.image.startsWith("https://upload.wikimedia.org/wikipedia/commons/thumb/");
  });
  if (!existingCommonsDestination) return undefined;

  const fileName = decodeURIComponent(existingCommonsDestination.image.split("/").at(-1) ?? "").replace(/^\d+px-/, "");
  return {
    url: existingCommonsDestination.image,
    source: `https://commons.wikimedia.org/wiki/File:${fileName}`,
    credit: "Wikimedia Commons contributor",
    license: "See source page",
  } satisfies VerifiedPlacePhoto;
}

export const categories = ["All", "Beach", "Mountains", "Cities", "Culture", "Adventure"] as const;

export const destinationCatalog: Destination[] = [
  { id: "taj-mahal", name: "Taj Mahal", country: "India", region: "Uttar Pradesh", category: "Culture", rating: 4.9, days: 5, image: "", blurb: "Dawn light on white marble by the Yamuna." },
  { id: "jaipur", name: "Jaipur", country: "India", region: "Rajasthan", category: "Culture", rating: 4.8, days: 6, image: "", blurb: "The Pink City, its forts and lakes." },
  { id: "kerala-backwaters", name: "Alleppey Backwaters", country: "India", region: "Kerala", category: "Beach", rating: 4.8, days: 5, image: "", blurb: "A houseboat drifting through palm-lined canals." },
  { id: "goa", name: "Palolem, Goa", country: "India", region: "Goa", category: "Beach", rating: 4.7, days: 5, image: "", blurb: "A crescent bay of sand, palms and slow evenings." },
  { id: "hampi", name: "Hampi", country: "India", region: "Karnataka", category: "Adventure", rating: 4.8, days: 4, image: "", blurb: "Ancient temple ruins among boulder hills." },
  { id: "munnar", name: "Munnar", country: "India", region: "Kerala", category: "Mountains", rating: 4.7, days: 5, image: "", blurb: "Rolling tea estates in the Western Ghats." },
  { id: "srinagar", name: "Srinagar", country: "India", region: "Jammu and Kashmir", category: "Mountains", rating: 4.8, days: 6, image: "", blurb: "Shikaras gliding across Dal Lake at sunrise." },
  { id: "jaisalmer", name: "Jaisalmer", country: "India", region: "Rajasthan", category: "Adventure", rating: 4.7, days: 5, image: "", blurb: "The Golden Fort rising out of the Thar desert." },
  { id: "varanasi", name: "Varanasi", country: "India", region: "Uttar Pradesh", category: "Culture", rating: 4.7, days: 4, image: "", blurb: "Lamps and chanting on the Ganges ghats." },
  { id: "santorini", name: "Santorini", country: "Greece", region: "South Aegean", category: "Beach", rating: 4.9, days: 7, image: "", blurb: "Whitewashed cliffs above an endless Aegean blue." },
  { id: "kyoto", name: "Kyoto", country: "Japan", region: "Kyoto", category: "Culture", rating: 4.9, days: 9, image: "", blurb: "Temples, lanterns and quiet bamboo groves." },
  { id: "banff", name: "Banff", country: "Canada", region: "Alberta", category: "Mountains", rating: 4.8, days: 6, image: "", blurb: "Turquoise lakes framed by the Rockies." },
  { id: "bali", name: "Bali", country: "Indonesia", region: "Bali", category: "Beach", rating: 4.8, days: 10, image: "", blurb: "Jungle temples, rice terraces and warm surf." },
  { id: "paris", name: "Paris", country: "France", region: "Île-de-France", category: "Cities", rating: 4.7, days: 5, image: "", blurb: "Golden boulevards and late-night cafés." },
  { id: "patagonia", name: "Patagonia", country: "Chile", region: "Magallanes", category: "Adventure", rating: 4.9, days: 12, image: "", blurb: "Granite towers at the edge of the world." },
  { id: "dubai", name: "Dubai", country: "UAE", region: "Dubai", category: "Cities", rating: 4.6, days: 5, image: "", blurb: "Desert dunes meet a glittering skyline." },
  { id: "iceland", name: "Reykjavík", country: "Iceland", region: "Capital Region", category: "Adventure", rating: 4.8, days: 8, image: "", blurb: "Glaciers, geysers and the northern lights." },
  { id: "maldives", name: "Maldives", country: "Maldives", region: "North Malé Atoll", category: "Beach", rating: 4.9, days: 6, image: "", blurb: "Overwater villas above a luminous blue lagoon." },
  { id: "amalfi", name: "Amalfi Coast", country: "Italy", region: "Campania", category: "Beach", rating: 4.8, days: 6, image: "", blurb: "Lemon-scented villages above the Mediterranean." },
  { id: "swiss", name: "Swiss Alps", country: "Switzerland", region: "Valais", category: "Mountains", rating: 4.9, days: 7, image: "", blurb: "Panoramic railways, alpine lakes and soaring peaks." },
  { id: "marrakech", name: "Marrakech", country: "Morocco", region: "Marrakech-Safi", category: "Culture", rating: 4.7, days: 5, image: "", blurb: "Hidden riads, vibrant souks and Atlas views." },
  { id: "faroe", name: "Faroe Islands", country: "Denmark", region: "Vágar", category: "Adventure", rating: 4.8, days: 7, image: "", blurb: "Grass-roofed villages on wind-carved cliffs." },
  { id: "hallstatt", name: "Hallstatt", country: "Austria", region: "Upper Austria", category: "Mountains", rating: 4.8, days: 5, image: "", blurb: "A fairytale lake town tucked under the Alps." },
  { id: "cappadocia", name: "Cappadocia", country: "Türkiye", region: "Nevşehir", category: "Adventure", rating: 4.9, days: 5, image: "", blurb: "Sunrise balloons over chimney rock valleys." },
  { id: "udaipur", name: "Udaipur", country: "India", region: "Rajasthan", category: "Culture", rating: 4.8, days: 4, image: "", blurb: "Lake Pichola, island palaces and the layered streets of Rajasthan's City of Lakes." },
  { id: "baga-beach", name: "Baga Beach", country: "India", region: "Goa", category: "Beach", rating: 4.6, days: 3, image: "", blurb: "A lively North Goa shoreline for beach days, watersports and sunset cafés." },
  { id: "araku-valley", name: "Araku Valley", country: "India", region: "Andhra Pradesh", category: "Mountains", rating: 4.6, days: 3, image: "", blurb: "Ride through forested Eastern Ghats to coffee estates, tribal art and cool valley viewpoints." },
  { id: "tawang", name: "Tawang", country: "India", region: "Arunachal Pradesh", category: "Culture", rating: 4.8, days: 5, image: "", blurb: "Explore a hilltop monastery and high Himalayan passes in Arunachal Pradesh." },
  { id: "kaziranga", name: "Kaziranga National Park", country: "India", region: "Assam", category: "Adventure", rating: 4.8, days: 3, image: "", blurb: "Search the Brahmaputra grasslands for rhinos, wild elephants and rich birdlife." },
  { id: "bodh-gaya", name: "Bodh Gaya", country: "India", region: "Bihar", category: "Culture", rating: 4.8, days: 2, image: "", blurb: "Visit the Mahabodhi Temple complex, a landmark of Buddhist pilgrimage and history." },
  { id: "chitrakote-falls", name: "Chitrakote Falls", country: "India", region: "Chhattisgarh", category: "Adventure", rating: 4.5, days: 3, image: "", blurb: "See the broad Indravati River cascade framed by the forests of Bastar." },
  { id: "rann-of-kutch", name: "Rann of Kutch", country: "India", region: "Gujarat", category: "Adventure", rating: 4.7, days: 4, image: "", blurb: "Cross a vast white salt desert and discover Kutch's crafts and seasonal festival." },
  { id: "kurukshetra", name: "Kurukshetra", country: "India", region: "Haryana", category: "Culture", rating: 4.5, days: 2, image: "", blurb: "Trace epic traditions and sacred sites around the historic fields of Kurukshetra." },
  { id: "shimla", name: "Shimla", country: "India", region: "Himachal Pradesh", category: "Mountains", rating: 4.6, days: 4, image: "", blurb: "Wander the Ridge and Mall Road, with cedar forests and Himalayan views nearby." },
  { id: "hundru-falls", name: "Hundru Falls", country: "India", region: "Jharkhand", category: "Adventure", rating: 4.4, days: 2, image: "", blurb: "Follow the Subarnarekha River to a dramatic waterfall set among rocky forested hills." },
  { id: "khajuraho", name: "Khajuraho", country: "India", region: "Madhya Pradesh", category: "Culture", rating: 4.8, days: 3, image: "", blurb: "Discover intricately carved temple groups recognized for their remarkable medieval art." },
  { id: "ajanta-caves", name: "Ajanta Caves", country: "India", region: "Maharashtra", category: "Culture", rating: 4.8, days: 3, image: "", blurb: "Step into rock-cut halls adorned with celebrated Buddhist murals and sculpture." },
  { id: "loktak-lake", name: "Loktak Lake", country: "India", region: "Manipur", category: "Adventure", rating: 4.5, days: 3, image: "", blurb: "Cruise past floating phumdis and lakeside villages in Manipur's remarkable wetland." },
  { id: "nongriat", name: "Nongriat Living Root Bridges", country: "India", region: "Meghalaya", category: "Adventure", rating: 4.7, days: 3, image: "", blurb: "Hike down forested Khasi hills to living root bridges and clear natural pools." },
  { id: "vantawng-falls", name: "Vantawng Falls", country: "India", region: "Mizoram", category: "Adventure", rating: 4.5, days: 2, image: "", blurb: "Take in Mizoram's high forest waterfall from scenic viewpoints near Thenzawl." },
  { id: "dzukou-valley", name: "Dzukou Valley", country: "India", region: "Nagaland", category: "Mountains", rating: 4.7, days: 3, image: "", blurb: "Trek across a quiet high valley known for seasonal flowers and rolling green ridges." },
  { id: "konark-sun-temple", name: "Konark Sun Temple", country: "India", region: "Odisha", category: "Culture", rating: 4.8, days: 2, image: "", blurb: "Admire the carved stone chariot temple on Odisha's historic Bay of Bengal coast." },
  { id: "golden-temple", name: "Golden Temple", country: "India", region: "Punjab", category: "Culture", rating: 4.9, days: 2, image: "", blurb: "Experience the serene marble complex and community kitchen at Amritsar's sacred shrine." },
  { id: "gangtok", name: "Gangtok", country: "India", region: "Sikkim", category: "Mountains", rating: 4.6, days: 4, image: "", blurb: "Enjoy monastery visits, hillside markets and clear-day views toward the eastern Himalaya." },
  { id: "mahabalipuram", name: "Mahabalipuram", country: "India", region: "Tamil Nadu", category: "Culture", rating: 4.7, days: 2, image: "", blurb: "Explore Pallava-era shore temples, carved reliefs and stone monuments beside the sea." },
  { id: "hyderabad", name: "Hyderabad", country: "India", region: "Telangana", category: "Cities", rating: 4.7, days: 4, image: "", blurb: "Pair the Charminar and Golconda Fort with the city's celebrated Deccan food culture." },
  { id: "neermahal", name: "Neermahal", country: "India", region: "Tripura", category: "Culture", rating: 4.4, days: 2, image: "", blurb: "Visit a former royal summer palace rising from the waters of Rudrasagar Lake." },
  { id: "valley-of-flowers", name: "Valley of Flowers", country: "India", region: "Uttarakhand", category: "Mountains", rating: 4.8, days: 5, image: "", blurb: "Trek through a high-altitude national park famed for its monsoon wildflower meadows." },
  { id: "darjeeling", name: "Darjeeling", country: "India", region: "West Bengal", category: "Mountains", rating: 4.7, days: 4, image: "", blurb: "Ride the Himalayan railway past tea gardens and look for Kanchenjunga on clear mornings." },
  { id: "swaraj-dweep", name: "Swaraj Dweep", country: "India", region: "Andaman and Nicobar Islands", category: "Beach", rating: 4.7, days: 5, image: "", blurb: "Relax on island beaches and explore coral reefs in the Andaman Sea." },
  { id: "chandigarh-rock-garden", name: "Chandigarh Rock Garden", country: "India", region: "Chandigarh", category: "Cities", rating: 4.5, days: 2, image: "", blurb: "Walk through a distinctive sculpture garden built from reclaimed materials." },
  { id: "diu", name: "Diu", country: "India", region: "Dadra and Nagar Haveli and Daman and Diu", category: "Beach", rating: 4.6, days: 3, image: "", blurb: "Explore a Portuguese-era seaside fort, quiet coves and laid-back island streets." },
  { id: "red-fort-delhi", name: "Red Fort, Delhi", country: "India", region: "Delhi", category: "Culture", rating: 4.8, days: 3, image: "", blurb: "Tour the monumental Mughal fort and nearby lanes of Old Delhi's historic quarter." },
  { id: "leh", name: "Leh", country: "India", region: "Ladakh", category: "Adventure", rating: 4.7, days: 5, image: "", blurb: "Discover Ladakhi monasteries and high desert landscapes while acclimatizing at altitude." },
  { id: "agatti", name: "Agatti Island", country: "India", region: "Lakshadweep", category: "Beach", rating: 4.6, days: 4, image: "", blurb: "Stay amid a slender coral atoll, turquoise lagoons and quiet island scenery." },
  { id: "puducherry-white-town", name: "Puducherry White Town", country: "India", region: "Puducherry", category: "Cities", rating: 4.6, days: 3, image: "", blurb: "Stroll pastel colonial streets, seaside promenades and cafés in the historic French Quarter." },
];

const unsplashDestinationImage = (photoId: string) =>
  `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=900&q=80`;

// Curated per-destination photographs (verified Wikimedia Commons landmark photos
// and tested Unsplash photographs) so every card depicts its exact destination.
const destinationImages: Record<string, string> = {
  "taj-mahal": wm("7/74/Taj_Mahal%2C_Agra%2C_India_edit2.jpg"),
  jaipur: wm("f/f7/Jaipur_03-2016_02_Amber_Fort.jpg"),
  "kerala-backwaters": wm("f/f1/Houseboat_on_Alleppey_backwaters_%28Kerala%2C_India_2023%29_%2852703799667%29.jpg"),
  goa: wm("9/9d/Sunloungers_at_Palolem_beach.jpg"),
  hampi: wm("8/8d/Krishna_Pushkarani_-_Hampi_Ruins.jpg"),
  munnar: wm("0/09/Munnar_-_Tea_Plantations.jpg"),
  srinagar: wm("1/16/Empty_shikara_on_Dal_Lake%2C_Srinagar%2C_India_2013-08-23_%28flickr_9967093983%29.jpg"),
  jaisalmer: wm("1/1e/Corner_Battlements_Jaisalmer_Fort_Dec14_DSC_6282.jpg"),
  varanasi: wm("3/3a/Varanasi_Munshi_Ghat3.jpg"),
  santorini: unsplashDestinationImage("photo-1613395877344-13d4a8e0d49e"),
  kyoto: unsplashDestinationImage("photo-1493976040374-85c8e12f0c0e"),
  banff: unsplashDestinationImage("photo-1503614472-8c93d56e92ce"),
  bali: unsplashDestinationImage("photo-1537996194471-e657df975ab4"),
  paris: unsplashDestinationImage("photo-1502602898657-3e91760cbb34"),
  patagonia: commonsThumbnail("7/76", "Cuernos del Paine in Torres del Paine National Park.jpg"),
  dubai: unsplashDestinationImage("photo-1512453979798-5ea266f8880c"),
  iceland: unsplashDestinationImage("photo-1476610182048-b716b8518aae"),
  maldives: unsplashDestinationImage("photo-1514282401047-d79a71a590e8"),
  amalfi: commonsThumbnail("3/3d", "Amalfi Coast (Italy, October 2020) - 75 (50558355441).jpg"),
  swiss: unsplashDestinationImage("photo-1506905925346-21bda4d32df4"),
  marrakech: unsplashDestinationImage("photo-1539020140153-e479b8c22e70"),
  faroe: commonsThumbnail("d/d0", "Gásadalur (51256491640).jpg"),
  hallstatt: commonsThumbnail("b/b0", "Hallstatt - Zentrum .JPG"),
  cappadocia: unsplashDestinationImage("photo-1641128324972-af3212f0f6bd"),
  udaipur: commonsThumbnail("4/42", "Lake Pichola, Udaipur, Rajasthan.jpg"),
  "baga-beach": commonsThumbnail("5/53", "Baga Beach, Goa.jpg"),
  "araku-valley": commonsThumbnail("3/30", "Araku Valley from Galikonda View Point, Panoramic.jpg"),
  tawang: commonsThumbnail("d/d9", "PT Tso, Tawang, India.jpg"),
  kaziranga: commonsThumbnail("0/07", "One horned rhinoceros, Kaziranga National Park.jpg"),
  "bodh-gaya": commonsThumbnail("e/e1", "Mahabodhi temple at Bodhgaya in Bihar 16.jpg"),
  "chitrakote-falls": commonsThumbnail("d/da", "CHITRAKOT FALLS INDIA 02.jpg"),
  "rann-of-kutch": commonsThumbnail("e/ec", "Rann of Kutch - White Desert 2.jpg"),
  kurukshetra: commonsThumbnail("0/0c", "Brahma Sarovar, Kurukshetra.jpg"),
  shimla: commonsThumbnail("f/f4", "Christ Church and Hawa Ghar Mall road, Shimla.jpg"),
  "hundru-falls": commonsThumbnail("9/91", "Hundru Falls, Jharkhand, India.jpg"),
  khajuraho: commonsThumbnail("e/e5", "0121821 Vishvanath temple, Khajuraho Madhya Pradesh 016.jpg"),
  "ajanta-caves": commonsThumbnail("1/1d", "Ajanta Caves, India, Ajanta basalt cliffs and caves.jpg"),
  "loktak-lake": commonsThumbnail("7/70", "Loktak Lake View.jpg"),
  nongriat: commonsThumbnail("1/1f", "A double decker living bridge in Meghalaya, December 2011.jpg"),
  "vantawng-falls": commonsThumbnail("7/7b", "Vantawng waterfall, Mizoram.JPG"),
  "dzukou-valley": commonsThumbnail("8/8d", "Dzükou Valley, Viswema, Nagaland 2.jpg"),
  "konark-sun-temple": commonsThumbnail("c/c4", "Konark Sun Temple Puri district, Odisha, India.jpg"),
  "golden-temple": commonsThumbnail("6/63", "Golden Temple nighttime.jpg"),
  gangtok: commonsThumbnail("e/eb", "View of Gangtok city from Ropeway.jpg"),
  mahabalipuram: commonsThumbnail("0/0e", "Mamallapuram, Shore Temple, India.jpg"),
  hyderabad: commonsThumbnail("6/69", "Charminar in evening light.jpg"),
  neermahal: commonsThumbnail("5/55", "Neermahal, Tripura Agartala, India.jpg"),
  "valley-of-flowers": commonsThumbnail("5/50", "Valley of flowers national park, Uttarakhand, India 03 (edit).jpg"),
  darjeeling: commonsThumbnail("4/45", "Tea plantation Darjeeling.JPG"),
  "swaraj-dweep": commonsThumbnail("1/19", "Havelock Island, Sandy lagoon, Andaman Islands.jpg"),
  "chandigarh-rock-garden": commonsThumbnail("5/5d", "Chandigarh Rock Garden 1.jpg"),
  diu: commonsThumbnail("d/d6", "Diu Fortress and lighthouse, Aug. 2012.jpg"),
  "red-fort-delhi": commonsThumbnail("9/90", "Walls and entry gates of Red Fort in Delhi 01.jpg"),
  leh: commonsThumbnail("a/a1", "Leh Palace, Ladakh, India.jpg"),
  agatti: commonsThumbnail("5/58", "Lakshadweep - Agatti Islands.jpg"),
  "puducherry-white-town": commonsThumbnail("e/e0", "Our Lady of Angels Church, a Greco Roman structure at White town in Pondicherry 10.jpg"),
};

export const destinations: Destination[] = destinationCatalog.map((destination) => {
  const image = destinationImages[destination.id];
  if (!image) throw new Error(`Missing static destination photo for ${destination.id}`);
  return { ...destination, image };
});

const destinationImageById = new Map(destinations.map((destination) => [destination.id, destination.image]));

export const FEATURED_DESTINATION_COUNT = 24;
export const featuredDestinations = destinations.slice(0, FEATURED_DESTINATION_COUNT);

export const trending = [
  { id: "maldives", name: "Maldives", tag: "+48% this month", image: destinationImageById.get("maldives") ?? "" },
  { id: "amalfi", name: "Amalfi Coast", tag: "+36% this month", image: destinationImageById.get("amalfi") ?? "" },
  { id: "swiss", name: "Swiss Alps", tag: "+29% this month", image: destinationImageById.get("swiss") ?? "" },
  { id: "marrakech", name: "Marrakech", tag: "+22% this month", image: destinationImageById.get("marrakech") ?? "" },
];

export const gems = [
  { id: "faroe", name: "Faroe Islands", country: "Denmark", image: destinationImageById.get("faroe") ?? "", note: "Grass-roofed villages on wind-carved cliffs." },
  { id: "hallstatt", name: "Hallstatt", country: "Austria", image: destinationImageById.get("hallstatt") ?? "", note: "A fairytale lake town tucked under the Alps." },
  { id: "cappadocia", name: "Cappadocia", country: "Türkiye", image: destinationImageById.get("cappadocia") ?? "", note: "Sunrise balloons over chimney rock valleys." },
];
