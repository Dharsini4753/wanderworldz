import type { Destination } from "./travel";

export type JourneyDetail = {
  coordinates: [number, number];
  bestTime: string;
  pace: string;
  description: string;
  highlights: [string, string, string];
};

export const journeyDetails: Record<string, JourneyDetail> = {
  "taj-mahal": { coordinates: [27.1751, 78.0421], bestTime: "October to March", pace: "Culture & heritage", description: "Trace the Mughal story from Agra Fort to the Taj Mahal, with time for marble workshops, old-city flavours and a quiet sunrise by the Yamuna.", highlights: ["Taj Mahal at sunrise", "Agra Fort and its royal chambers", "Mehtab Bagh across the Yamuna"] },
  jaipur: { coordinates: [26.9124, 75.7873], bestTime: "October to March", pace: "Royal cities", description: "Explore rose-coloured boulevards, hilltop forts and craft bazaars with a locally paced journey through Rajasthan's capital.", highlights: ["Amber Fort", "City Palace and Hawa Mahal", "Johari Bazaar crafts"] },
  "kerala-backwaters": { coordinates: [9.4981, 76.3388], bestTime: "September to March", pace: "Slow water journeys", description: "Drift through narrow canals on a traditional houseboat, pause in lakeside villages and taste Kerala's coastal cooking.", highlights: ["Private houseboat cruise", "Village canoe ride", "Kerala sadya lunch"] },
  goa: { coordinates: [15.01, 74.0232], bestTime: "November to February", pace: "Beach & leisure", description: "Balance slow mornings on Palolem's crescent beach with Old Goa churches, spice gardens and a sunset kayak.", highlights: ["Palolem beach", "Old Goa heritage walk", "Cabo de Rama sunset"] },
  hampi: { coordinates: [15.335, 76.46], bestTime: "October to February", pace: "History & soft adventure", description: "Cycle between temple complexes and surreal granite hills in the former Vijayanagara capital.", highlights: ["Virupaksha Temple", "Vittala Temple stone chariot", "Matanga Hill sunset"] },
  munnar: { coordinates: [10.0889, 77.0595], bestTime: "September to March", pace: "Mountains & tea", description: "Wind through emerald tea gardens, shola forests and cool mountain lookouts in Kerala's high country.", highlights: ["Tea estate walk", "Eravikulam National Park", "Top Station viewpoint"] },
  srinagar: { coordinates: [34.0837, 74.7973], bestTime: "April to October", pace: "Lakes & mountains", description: "Stay beside Dal Lake, glide by shikara through floating gardens and wander Srinagar's old-city craft lanes.", highlights: ["Dal Lake shikara ride", "Mughal gardens", "Old Srinagar craft walk"] },
  jaisalmer: { coordinates: [26.9157, 70.9083], bestTime: "November to February", pace: "Desert adventure", description: "Discover carved havelis and a living sandstone fort before an evening among the Thar dunes.", highlights: ["Jaisalmer Fort", "Patwon Ki Haveli", "Sam sand dunes"] },
  varanasi: { coordinates: [25.3176, 82.9739], bestTime: "October to March", pace: "Spiritual & cultural", description: "Experience the Ganges at dawn, maze-like old-city lanes and the evening lamps of Dashashwamedh Ghat.", highlights: ["Sunrise Ganges boat", "Kashi Vishwanath lanes", "Ganga aarti ceremony"] },
  santorini: { coordinates: [36.3932, 25.4615], bestTime: "May to October", pace: "Island romance", description: "Sail the caldera, taste Assyrtiko wines and settle into the island's slower rhythm beyond the sunset crowds.", highlights: ["Oia castle sunset", "Caldera sailing", "Pyrgos and a winery"] },
  kyoto: { coordinates: [35.0116, 135.7681], bestTime: "March to May and October to November", pace: "Temples & tradition", description: "Move between lantern-lit lanes, contemplative gardens and mountain temples with room for tea ceremonies and seasonal food.", highlights: ["Fushimi Inari at dawn", "Arashiyama bamboo grove", "Gion evening walk"] },
  banff: { coordinates: [51.1784, -115.5708], bestTime: "June to September", pace: "Alpine adventure", description: "Base yourself in the Rockies for turquoise lakes, scenic drives and guided walks beneath dramatic peaks.", highlights: ["Lake Louise shoreline", "Moraine Lake sunrise", "Icefields Parkway"] },
  bali: { coordinates: [-8.4095, 115.1889], bestTime: "April to October", pace: "Wellness & island life", description: "Combine Ubud's rice terraces and temples with warm-water beaches, nourishing food and unhurried spa time.", highlights: ["Tegalalang rice terraces", "Uluwatu Temple", "Ubud cooking and crafts"] },
  paris: { coordinates: [48.8566, 2.3522], bestTime: "April to June and September to October", pace: "Art & city life", description: "See Paris through neighbourhood mornings, world-class collections and long evenings beside the Seine.", highlights: ["Louvre highlights tour", "Montmartre and Sacré-Cœur", "Seine evening cruise"] },
  patagonia: { coordinates: [-50.9423, -73.4068], bestTime: "November to March", pace: "Remote trekking", description: "Journey into a landscape of granite towers, electric-blue glaciers and vast Patagonian skies.", highlights: ["Base Torres trail", "Grey Glacier viewpoint", "Lago Nordenskjöld"] },
  dubai: { coordinates: [25.2048, 55.2708], bestTime: "November to March", pace: "Modern city & desert", description: "Pair architectural icons with old Dubai's creek, fragrant souks and a carefully paced desert evening.", highlights: ["Burj Khalifa observation deck", "Al Fahidi and Dubai Creek", "Desert conservation drive"] },
  iceland: { coordinates: [64.1466, -21.9426], bestTime: "June to August and September to March for aurora", pace: "Roads & natural wonders", description: "Use Reykjavík as a base for geothermal lagoons, volcanic coastlines and thundering waterfalls.", highlights: ["Golden Circle", "South Coast waterfalls", "Blue Lagoon"] },
  maldives: { coordinates: [3.2028, 73.2207], bestTime: "November to April", pace: "Barefoot luxury", description: "Slow down in an overwater villa with reef snorkelling, sandbank picnics and endless Indian Ocean horizons.", highlights: ["House reef snorkelling", "Dolphin sunset cruise", "Private sandbank picnic"] },
  amalfi: { coordinates: [40.634, 14.6027], bestTime: "May to September", pace: "Coastal elegance", description: "Follow the coast between pastel villages, lemon groves and clear swimming coves at an unhurried pace.", highlights: ["Positano waterfront", "Ravello gardens", "Amalfi Coast boat day"] },
  swiss: { coordinates: [46.8182, 8.2275], bestTime: "June to September and December to March", pace: "Scenic rail & alpine air", description: "Link panoramic trains, lakeside towns and high alpine viewpoints into one seamless Swiss journey.", highlights: ["Jungfraujoch railway", "Lake Lucerne cruise", "Zermatt and the Matterhorn"] },
  marrakech: { coordinates: [31.6295, -7.9811], bestTime: "October to April", pace: "Souks & design", description: "Step inside riads, gardens and artisan workshops, then watch Jemaa el-Fnaa come alive after dark.", highlights: ["Medina and souk walk", "Jardin Majorelle", "Atlas Mountains day trip"] },
  faroe: { coordinates: [62.0079, -6.7902], bestTime: "May to September", pace: "Wild islands", description: "Drive dramatic island roads to grass-roofed villages, sea cliffs and waterfalls shaped by the North Atlantic.", highlights: ["Múlafossur waterfall", "Saksun village", "Mykines seabird cliffs"] },
  hallstatt: { coordinates: [47.5622, 13.6493], bestTime: "May to October", pace: "Lakeside calm", description: "Wake beside Lake Hallstatt, wander timbered lanes and rise above the village for sweeping alpine views.", highlights: ["Lake Hallstatt boat ride", "Skywalk viewing platform", "Historic market square"] },
  cappadocia: { coordinates: [38.6431, 34.8289], bestTime: "April to June and September to November", pace: "Valleys & cave hotels", description: "Watch balloons rise over sculpted valleys, then explore underground cities and rock-cut churches.", highlights: ["Sunrise balloon flight", "Göreme Open-Air Museum", "Derinkuyu underground city"] },
};

export function getJourneyDetail(destination: Destination): JourneyDetail {
  return journeyDetails[destination.id] ?? {
    coordinates: [20, 0],
    bestTime: "Check local seasonal guidance",
    pace: destination.category,
    description: destination.blurb,
    highlights: [destination.name, `${destination.country} local experiences`, "A free day to explore"],
  };
}
