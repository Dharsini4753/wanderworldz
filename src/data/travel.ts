import { destinationImagePath } from "@/lib/destination-image";

const u = (id: string, w = 1200) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;
const wm = (path: string, w = 1280) => `https://thumb.wikimedia.org/wikipedia/commons/thumb/${path}/${w}px-${path.split("/").pop()}`;

export type Destination = { id: string; name: string; country: string; category: string; rating: number; days: number; image: string; blurb: string };

export const categories = ["All", "Beach", "Mountains", "Cities", "Culture", "Adventure"] as const;

export const destinations: Destination[] = [
  { id: "taj-mahal", name: "Taj Mahal", country: "India", category: "Culture", rating: 4.9, days: 5, image: wm("7/74/Taj_Mahal%2C_Agra%2C_India_edit2.jpg"), blurb: "Dawn light on white marble by the Yamuna." },
  { id: "jaipur", name: "Jaipur", country: "India", category: "Culture", rating: 4.8, days: 6, image: wm("f/f7/Jaipur_03-2016_02_Amber_Fort.jpg"), blurb: "The Pink City, its forts and lakes." },
  { id: "kerala-backwaters", name: "Alleppey Backwaters", country: "India", category: "Beach", rating: 4.8, days: 5, image: wm("f/f1/Houseboat_on_Alleppey_backwaters_%28Kerala%2C_India_2023%29_%2852703799667%29.jpg"), blurb: "A houseboat drifting through palm-lined canals." },
  { id: "goa", name: "Palolem, Goa", country: "India", category: "Beach", rating: 4.7, days: 5, image: wm("9/9d/Sunloungers_at_Palolem_beach.jpg"), blurb: "A crescent bay of sand, palms and slow evenings." },
  { id: "hampi", name: "Hampi", country: "India", category: "Adventure", rating: 4.8, days: 4, image: wm("8/8d/Krishna_Pushkarani_-_Hampi_Ruins.jpg"), blurb: "Ancient temple ruins among boulder hills." },
  { id: "munnar", name: "Munnar", country: "India", category: "Mountains", rating: 4.7, days: 5, image: wm("0/09/Munnar_-_Tea_Plantations.jpg"), blurb: "Rolling tea estates in the Western Ghats." },
  { id: "srinagar", name: "Srinagar", country: "India", category: "Mountains", rating: 4.8, days: 6, image: wm("1/16/Empty_shikara_on_Dal_Lake%2C_Srinagar%2C_India_2013-08-23_%28flickr_9967093983%29.jpg"), blurb: "Shikaras gliding across Dal Lake at sunrise." },
  { id: "jaisalmer", name: "Jaisalmer", country: "India", category: "Adventure", rating: 4.7, days: 5, image: wm("1/1e/Corner_Battlements_Jaisalmer_Fort_Dec14_DSC_6282.jpg"), blurb: "The Golden Fort rising out of the Thar desert." },
  { id: "varanasi", name: "Varanasi", country: "India", category: "Culture", rating: 4.7, days: 4, image: wm("3/3a/Varanasi_Munshi_Ghat3.jpg"), blurb: "Lamps and chanting on the Ganges ghats." },
  { id: "santorini", name: "Santorini", country: "Greece", category: "Beach", rating: 4.9, days: 7, image: u("photo-1570077188670-e3a8d69ac5ff"), blurb: "Whitewashed cliffs above an endless Aegean blue." },
  { id: "kyoto", name: "Kyoto", country: "Japan", category: "Culture", rating: 4.9, days: 9, image: u("photo-1493976040374-85c8e12f0c0e"), blurb: "Temples, lanterns and quiet bamboo groves." },
  { id: "banff", name: "Banff", country: "Canada", category: "Mountains", rating: 4.8, days: 6, image: u("photo-1503614472-8c93d56e92ce"), blurb: "Turquoise lakes framed by the Rockies." },
  { id: "bali", name: "Bali", country: "Indonesia", category: "Beach", rating: 4.8, days: 10, image: u("photo-1537996194471-e657df975ab4"), blurb: "Jungle temples, rice terraces and warm surf." },
  { id: "paris", name: "Paris", country: "France", category: "Cities", rating: 4.7, days: 5, image: u("photo-1502602898657-3e91760cbb34"), blurb: "Golden boulevards and late-night cafés." },
  { id: "patagonia", name: "Patagonia", country: "Chile", category: "Adventure", rating: 4.9, days: 12, image: u("photo-1464822759023-fed622ff2c3b"), blurb: "Granite towers at the edge of the world." },
  { id: "dubai", name: "Dubai", country: "UAE", category: "Cities", rating: 4.6, days: 5, image: u("photo-1512453979798-5ea266f8880c"), blurb: "Desert dunes meet a glittering skyline." },
  { id: "iceland", name: "Reykjavík", country: "Iceland", category: "Adventure", rating: 4.8, days: 8, image: u("photo-1504893524553-b855bce32c67"), blurb: "Glaciers, geysers and the northern lights." },
  { id: "maldives", name: "Maldives", country: "Maldives", category: "Beach", rating: 4.9, days: 6, image: u("photo-1514282401047-d79a71a590e8"), blurb: "Overwater villas above a luminous blue lagoon." },
  { id: "amalfi", name: "Amalfi Coast", country: "Italy", category: "Beach", rating: 4.8, days: 6, image: u("photo-1533105079780-92b9be482077"), blurb: "Lemon-scented villages above the Mediterranean." },
  { id: "swiss", name: "Swiss Alps", country: "Switzerland", category: "Mountains", rating: 4.9, days: 7, image: u("photo-1506905925346-21bda4d32df4"), blurb: "Panoramic railways, alpine lakes and soaring peaks." },
  { id: "marrakech", name: "Marrakech", country: "Morocco", category: "Culture", rating: 4.7, days: 5, image: u("photo-1597212618440-806262de4f6b"), blurb: "Hidden riads, vibrant souks and Atlas views." },
  { id: "faroe", name: "Faroe Islands", country: "Denmark", category: "Adventure", rating: 4.8, days: 7, image: u("photo-1505672678657-cc7037095e60"), blurb: "Grass-roofed villages on wind-carved cliffs." },
  { id: "hallstatt", name: "Hallstatt", country: "Austria", category: "Mountains", rating: 4.8, days: 5, image: u("photo-1527838832700-5059252407fa"), blurb: "A fairytale lake town tucked under the Alps." },
  { id: "cappadocia", name: "Cappadocia", country: "Türkiye", category: "Adventure", rating: 4.9, days: 5, image: u("photo-1641128324972-af3212f0f6bd"), blurb: "Sunrise balloons over chimney rock valleys." },
  // TODO: image - replace placeholder with a verified Wikimedia Commons photo.
  { id: "araku-valley", name: "Araku Valley", country: "India", category: "Mountains", rating: 4.6, days: 3, image: destinationImagePath("araku-valley.jpg"), blurb: "Ride through forested Eastern Ghats to coffee estates, tribal art and cool valley viewpoints." },
  // TODO: image - replace placeholder with a verified Wikimedia Commons photo.
  { id: "tawang", name: "Tawang", country: "India", category: "Culture", rating: 4.8, days: 5, image: destinationImagePath("tawang.jpg"), blurb: "Explore a hilltop monastery and high Himalayan passes in Arunachal Pradesh." },
  // TODO: image - replace placeholder with a verified Wikimedia Commons photo.
  { id: "kaziranga", name: "Kaziranga National Park", country: "India", category: "Adventure", rating: 4.8, days: 3, image: destinationImagePath("kaziranga.jpg"), blurb: "Search the Brahmaputra grasslands for rhinos, wild elephants and rich birdlife." },
  // TODO: image - replace placeholder with a verified Wikimedia Commons photo.
  { id: "bodh-gaya", name: "Bodh Gaya", country: "India", category: "Culture", rating: 4.8, days: 2, image: destinationImagePath("bodh-gaya.jpg"), blurb: "Visit the Mahabodhi Temple complex, a landmark of Buddhist pilgrimage and history." },
  // TODO: image - replace placeholder with a verified Wikimedia Commons photo.
  { id: "chitrakote-falls", name: "Chitrakote Falls", country: "India", category: "Adventure", rating: 4.5, days: 3, image: destinationImagePath("chitrakote-falls.jpg"), blurb: "See the broad Indravati River cascade framed by the forests of Bastar." },
  // TODO: image - replace placeholder with a verified Wikimedia Commons photo.
  { id: "rann-of-kutch", name: "Rann of Kutch", country: "India", category: "Adventure", rating: 4.7, days: 4, image: destinationImagePath("rann-of-kutch.jpg"), blurb: "Cross a vast white salt desert and discover Kutch's crafts and seasonal festival." },
  // TODO: image - replace placeholder with a verified Wikimedia Commons photo.
  { id: "kurukshetra", name: "Kurukshetra", country: "India", category: "Culture", rating: 4.5, days: 2, image: destinationImagePath("kurukshetra.jpg"), blurb: "Trace epic traditions and sacred sites around the historic fields of Kurukshetra." },
  // TODO: image - replace placeholder with a verified Wikimedia Commons photo.
  { id: "shimla", name: "Shimla", country: "India", category: "Mountains", rating: 4.6, days: 4, image: destinationImagePath("shimla.jpg"), blurb: "Wander the Ridge and Mall Road, with cedar forests and Himalayan views nearby." },
  // TODO: image - replace placeholder with a verified Wikimedia Commons photo.
  { id: "hundru-falls", name: "Hundru Falls", country: "India", category: "Adventure", rating: 4.4, days: 2, image: destinationImagePath("hundru-falls.jpg"), blurb: "Follow the Subarnarekha River to a dramatic waterfall set among rocky forested hills." },
  // TODO: image - replace placeholder with a verified Wikimedia Commons photo.
  { id: "khajuraho", name: "Khajuraho", country: "India", category: "Culture", rating: 4.8, days: 3, image: destinationImagePath("khajuraho.jpg"), blurb: "Discover intricately carved temple groups recognized for their remarkable medieval art." },
  // TODO: image - replace placeholder with a verified Wikimedia Commons photo.
  { id: "ajanta-caves", name: "Ajanta Caves", country: "India", category: "Culture", rating: 4.8, days: 3, image: destinationImagePath("ajanta-caves.jpg"), blurb: "Step into rock-cut halls adorned with celebrated Buddhist murals and sculpture." },
  // TODO: image - replace placeholder with a verified Wikimedia Commons photo.
  { id: "loktak-lake", name: "Loktak Lake", country: "India", category: "Adventure", rating: 4.5, days: 3, image: destinationImagePath("loktak-lake.jpg"), blurb: "Cruise past floating phumdis and lakeside villages in Manipur's remarkable wetland." },
  // TODO: image - replace placeholder with a verified Wikimedia Commons photo.
  { id: "nongriat", name: "Nongriat Living Root Bridges", country: "India", category: "Adventure", rating: 4.7, days: 3, image: destinationImagePath("nongriat.jpg"), blurb: "Hike down forested Khasi hills to living root bridges and clear natural pools." },
  // TODO: image - replace placeholder with a verified Wikimedia Commons photo.
  { id: "vantawng-falls", name: "Vantawng Falls", country: "India", category: "Adventure", rating: 4.5, days: 2, image: destinationImagePath("vantawng-falls.jpg"), blurb: "Take in Mizoram's high forest waterfall from scenic viewpoints near Thenzawl." },
  // TODO: image - replace placeholder with a verified Wikimedia Commons photo.
  { id: "dzukou-valley", name: "Dzukou Valley", country: "India", category: "Mountains", rating: 4.7, days: 3, image: destinationImagePath("dzukou-valley.jpg"), blurb: "Trek across a quiet high valley known for seasonal flowers and rolling green ridges." },
  // TODO: image - replace placeholder with a verified Wikimedia Commons photo.
  { id: "konark-sun-temple", name: "Konark Sun Temple", country: "India", category: "Culture", rating: 4.8, days: 2, image: destinationImagePath("konark-sun-temple.jpg"), blurb: "Admire the carved stone chariot temple on Odisha's historic Bay of Bengal coast." },
  // TODO: image - replace placeholder with a verified Wikimedia Commons photo.
  { id: "golden-temple", name: "Golden Temple", country: "India", category: "Culture", rating: 4.9, days: 2, image: destinationImagePath("golden-temple.jpg"), blurb: "Experience the serene marble complex and community kitchen at Amritsar's sacred shrine." },
  // TODO: image - replace placeholder with a verified Wikimedia Commons photo.
  { id: "gangtok", name: "Gangtok", country: "India", category: "Mountains", rating: 4.6, days: 4, image: destinationImagePath("gangtok.jpg"), blurb: "Enjoy monastery visits, hillside markets and clear-day views toward the eastern Himalaya." },
  // TODO: image - replace placeholder with a verified Wikimedia Commons photo.
  { id: "mahabalipuram", name: "Mahabalipuram", country: "India", category: "Culture", rating: 4.7, days: 2, image: destinationImagePath("mahabalipuram.jpg"), blurb: "Explore Pallava-era shore temples, carved reliefs and stone monuments beside the sea." },
  // TODO: image - replace placeholder with a verified Wikimedia Commons photo.
  { id: "hyderabad", name: "Hyderabad", country: "India", category: "Cities", rating: 4.7, days: 4, image: destinationImagePath("hyderabad.jpg"), blurb: "Pair the Charminar and Golconda Fort with the city's celebrated Deccan food culture." },
  // TODO: image - replace placeholder with a verified Wikimedia Commons photo.
  { id: "neermahal", name: "Neermahal", country: "India", category: "Culture", rating: 4.4, days: 2, image: destinationImagePath("neermahal.jpg"), blurb: "Visit a former royal summer palace rising from the waters of Rudrasagar Lake." },
  // TODO: image - replace placeholder with a verified Wikimedia Commons photo.
  { id: "valley-of-flowers", name: "Valley of Flowers", country: "India", category: "Mountains", rating: 4.8, days: 5, image: destinationImagePath("valley-of-flowers.jpg"), blurb: "Trek through a high-altitude national park famed for its monsoon wildflower meadows." },
  // TODO: image - replace placeholder with a verified Wikimedia Commons photo.
  { id: "darjeeling", name: "Darjeeling", country: "India", category: "Mountains", rating: 4.7, days: 4, image: destinationImagePath("darjeeling.jpg"), blurb: "Ride the Himalayan railway past tea gardens and look for Kanchenjunga on clear mornings." },
  // TODO: image - replace placeholder with a verified Wikimedia Commons photo.
  { id: "swaraj-dweep", name: "Swaraj Dweep", country: "India", category: "Beach", rating: 4.7, days: 5, image: destinationImagePath("swaraj-dweep.jpg"), blurb: "Relax on island beaches and explore coral reefs in the Andaman Sea." },
  // TODO: image - replace placeholder with a verified Wikimedia Commons photo.
  { id: "chandigarh-rock-garden", name: "Chandigarh Rock Garden", country: "India", category: "Cities", rating: 4.5, days: 2, image: destinationImagePath("chandigarh-rock-garden.jpg"), blurb: "Walk through a distinctive sculpture garden built from reclaimed materials." },
  // TODO: image - replace placeholder with a verified Wikimedia Commons photo.
  { id: "diu", name: "Diu", country: "India", category: "Beach", rating: 4.6, days: 3, image: destinationImagePath("diu.jpg"), blurb: "Explore a Portuguese-era seaside fort, quiet coves and laid-back island streets." },
  // TODO: image - replace placeholder with a verified Wikimedia Commons photo.
  { id: "red-fort-delhi", name: "Red Fort, Delhi", country: "India", category: "Culture", rating: 4.8, days: 3, image: destinationImagePath("red-fort-delhi.jpg"), blurb: "Tour the monumental Mughal fort and nearby lanes of Old Delhi's historic quarter." },
  // TODO: image - replace placeholder with a verified Wikimedia Commons photo.
  { id: "leh", name: "Leh", country: "India", category: "Adventure", rating: 4.7, days: 5, image: destinationImagePath("leh.jpg"), blurb: "Discover Ladakhi monasteries and high desert landscapes while acclimatizing at altitude." },
  // TODO: image - replace placeholder with a verified Wikimedia Commons photo.
  { id: "agatti", name: "Agatti Island", country: "India", category: "Beach", rating: 4.6, days: 4, image: destinationImagePath("agatti.jpg"), blurb: "Stay amid a slender coral atoll, turquoise lagoons and quiet island scenery." },
  // TODO: image - replace placeholder with a verified Wikimedia Commons photo.
  { id: "puducherry-white-town", name: "Puducherry White Town", country: "India", category: "Cities", rating: 4.6, days: 3, image: destinationImagePath("puducherry-white-town.jpg"), blurb: "Stroll pastel colonial streets, seaside promenades and cafés in the historic French Quarter." },
];

export const FEATURED_DESTINATION_COUNT = 24;
export const featuredDestinations = destinations.slice(0, FEATURED_DESTINATION_COUNT);

export const trending = [
  { id: "maldives", name: "Maldives", tag: "+48% this month", image: u("photo-1514282401047-d79a71a590e8", 900) },
  { id: "amalfi", name: "Amalfi Coast", tag: "+36% this month", image: u("photo-1533105079780-92b9be482077", 900) },
  { id: "swiss", name: "Swiss Alps", tag: "+29% this month", image: u("photo-1506905925346-21bda4d32df4", 900) },
  { id: "marrakech", name: "Marrakech", tag: "+22% this month", image: u("photo-1597212618440-806262de4f6b", 900) },
];

export const gems = [
  { id: "faroe", name: "Faroe Islands", country: "Denmark", image: u("photo-1505672678657-cc7037095e60", 900), note: "Grass-roofed villages on wind-carved cliffs." },
  { id: "hallstatt", name: "Hallstatt", country: "Austria", image: u("photo-1527838832700-5059252407fa", 900), note: "A fairytale lake town tucked under the Alps." },
  { id: "cappadocia", name: "Cappadocia", country: "Türkiye", image: u("photo-1641128324972-af3212f0f6bd", 900), note: "Sunrise balloons over chimney rock valleys." },
];
