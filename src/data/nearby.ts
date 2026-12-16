export type NearbyPlace = {
  id: string;
  name: string;
  note: string;
  distanceKm: number | null;
  extraTimeDays: 0.5 | 1;
};

export const nearbyPlaces: Record<string, NearbyPlace[]> = {
  "taj-mahal": [
    { id: "agra-fort", name: "Agra Fort", note: "Mughal fort and palace complex.", distanceKm: 3, extraTimeDays: 0.5 },
    { id: "mehtab-bagh", name: "Mehtab Bagh", note: "Garden views across the Yamuna toward the Taj.", distanceKm: 5, extraTimeDays: 0.5 },
    { id: "fatehpur-sikri", name: "Fatehpur Sikri", note: "Historic Mughal city and UNESCO-listed monuments.", distanceKm: 37, extraTimeDays: 1 },
  ],
  jaipur: [
    { id: "amber-fort", name: "Amber Fort", note: "Hilltop fort complex north of the city.", distanceKm: 11, extraTimeDays: 0.5 },
    { id: "nahargarh-fort", name: "Nahargarh Fort", note: "Historic fort overlooking Jaipur.", distanceKm: 8, extraTimeDays: 0.5 },
  ],
  "kerala-backwaters": [
    { id: "marari-beach", name: "Marari Beach", note: "Quiet Arabian Sea beach near Alappuzha.", distanceKm: 15, extraTimeDays: 0.5 },
    { id: "alappuzha-lighthouse", name: "Alappuzha Lighthouse", note: "Coastal lighthouse and local maritime museum.", distanceKm: 4, extraTimeDays: 0.5 },
  ],
  goa: [
    { id: "cabo-de-rama", name: "Cabo de Rama Fort", note: "Clifftop fort and coastal viewpoints.", distanceKm: 25, extraTimeDays: 0.5 },
    { id: "old-goa", name: "Old Goa", note: "Historic churches and convents.", distanceKm: 70, extraTimeDays: 1 },
  ],
  hampi: [
    { id: "vittala-temple", name: "Vittala Temple", note: "Temple complex known for its stone chariot.", distanceKm: 3, extraTimeDays: 0.5 },
    { id: "matanga-hill", name: "Matanga Hill", note: "Rocky hill with a view over the ruins.", distanceKm: 2, extraTimeDays: 0.5 },
  ],
  munnar: [
    { id: "eravikulam-national-park", name: "Eravikulam National Park", note: "Mountain park and Nilgiri tahr habitat.", distanceKm: 13, extraTimeDays: 0.5 },
    { id: "mattupetty-dam", name: "Mattupetty Dam", note: "Reservoir and mountain scenery.", distanceKm: 13, extraTimeDays: 0.5 },
  ],
  srinagar: [
    { id: "shalimar-bagh", name: "Shalimar Bagh", note: "Mughal garden beside Dal Lake.", distanceKm: 15, extraTimeDays: 0.5 },
    { id: "nishat-bagh", name: "Nishat Bagh", note: "Terraced garden overlooking Dal Lake.", distanceKm: 12, extraTimeDays: 0.5 },
  ],
  jaisalmer: [
    { id: "patwon-ki-haveli", name: "Patwon Ki Haveli", note: "Ornate historic merchant havelis.", distanceKm: 1, extraTimeDays: 0.5 },
    { id: "sam-sand-dunes", name: "Sam Sand Dunes", note: "Thar Desert dunes west of the city.", distanceKm: 40, extraTimeDays: 1 },
  ],
  varanasi: [
    { id: "sarnath", name: "Sarnath", note: "Important Buddhist pilgrimage and archaeological site.", distanceKm: 10, extraTimeDays: 0.5 },
    { id: "ramnagar-fort", name: "Ramnagar Fort", note: "Historic fort across the Ganges.", distanceKm: 14, extraTimeDays: 0.5 },
  ],
  santorini: [
    { id: "oia", name: "Oia", note: "Clifftop village known for caldera views.", distanceKm: 11, extraTimeDays: 0.5 },
    { id: "akrotiri", name: "Akrotiri Archaeological Site", note: "Excavated Bronze Age settlement.", distanceKm: 10, extraTimeDays: 0.5 },
  ],
  kyoto: [
    { id: "fushimi-inari", name: "Fushimi Inari Taisha", note: "Shrine and wooded torii-gate trails.", distanceKm: 5, extraTimeDays: 0.5 },
    { id: "arashiyama", name: "Arashiyama", note: "Riverside district with temples and bamboo grove.", distanceKm: 9, extraTimeDays: 0.5 },
  ],
  banff: [
    { id: "lake-louise", name: "Lake Louise", note: "Alpine lake in Banff National Park.", distanceKm: 58, extraTimeDays: 1 },
    { id: "johnston-canyon", name: "Johnston Canyon", note: "Canyon trail and waterfall viewpoints.", distanceKm: 26, extraTimeDays: 0.5 },
  ],
  bali: [
    { id: "tegalalang", name: "Tegalalang Rice Terraces", note: "Terraced rice fields north of Ubud.", distanceKm: 10, extraTimeDays: 0.5 },
    { id: "tanah-lot", name: "Tanah Lot", note: "Coastal temple on a rocky sea outcrop.", distanceKm: 25, extraTimeDays: 0.5 },
  ],
  paris: [
    { id: "versailles", name: "Palace of Versailles", note: "Royal palace and gardens outside Paris.", distanceKm: 21, extraTimeDays: 1 },
    { id: "fontainebleau", name: "Fontainebleau Palace", note: "Historic royal palace and forest.", distanceKm: 68, extraTimeDays: 1 },
  ],
  patagonia: [
    { id: "torres-del-paine", name: "Torres del Paine National Park", note: "Patagonian park with mountain and glacier trails.", distanceKm: null, extraTimeDays: 1 },
    { id: "laguna-azul", name: "Laguna Azul", note: "Scenic lagoon within Torres del Paine.", distanceKm: null, extraTimeDays: 1 },
  ],
  dubai: [
    { id: "al-fahidi", name: "Al Fahidi Historical Neighbourhood", note: "Traditional lanes and heritage buildings.", distanceKm: 8, extraTimeDays: 0.5 },
    { id: "dubai-marina", name: "Dubai Marina", note: "Waterfront promenade and dining district.", distanceKm: 25, extraTimeDays: 0.5 },
  ],
  iceland: [
    { id: "thingvellir", name: "Þingvellir National Park", note: "Rift valley and historic assembly site.", distanceKm: 47, extraTimeDays: 1 },
    { id: "blue-lagoon", name: "Blue Lagoon", note: "Geothermal spa near Keflavík.", distanceKm: 50, extraTimeDays: 1 },
  ],
  maldives: [
    { id: "male", name: "Malé", note: "Capital island with markets and mosques.", distanceKm: null, extraTimeDays: 1 },
    { id: "hulhumale", name: "Hulhumalé", note: "Planned island city beside Malé.", distanceKm: null, extraTimeDays: 1 },
  ],
  amalfi: [
    { id: "ravello", name: "Ravello", note: "Hilltop town with historic gardens.", distanceKm: 7, extraTimeDays: 0.5 },
    { id: "positano", name: "Positano", note: "Cliffside coastal village.", distanceKm: 16, extraTimeDays: 0.5 },
  ],
  swiss: [
    { id: "lucerne", name: "Lucerne", note: "Lakeside city with a preserved old town.", distanceKm: null, extraTimeDays: 1 },
    { id: "interlaken", name: "Interlaken", note: "Mountain resort town between two lakes.", distanceKm: null, extraTimeDays: 1 },
  ],
  marrakech: [
    { id: "jardin-majorelle", name: "Jardin Majorelle", note: "Botanical garden and Berber museum.", distanceKm: 3, extraTimeDays: 0.5 },
    { id: "ourika-valley", name: "Ourika Valley", note: "Atlas foothill valley south of Marrakech.", distanceKm: 35, extraTimeDays: 1 },
  ],
  faroe: [
    { id: "saksun", name: "Saksun", note: "Small village set beside a tidal lagoon.", distanceKm: null, extraTimeDays: 1 },
    { id: "mulafossur", name: "Múlafossur Waterfall", note: "Sea-cliff waterfall near Gásadalur.", distanceKm: null, extraTimeDays: 1 },
  ],
  hallstatt: [
    { id: "dachstein-ice-caves", name: "Dachstein Ice Caves", note: "Alpine ice caves above Obertraun.", distanceKm: 8, extraTimeDays: 0.5 },
    { id: "bad-ischl", name: "Bad Ischl", note: "Historic spa town in the Salzkammergut.", distanceKm: 20, extraTimeDays: 0.5 },
  ],
  cappadocia: [
    { id: "goreme-open-air-museum", name: "Göreme Open-Air Museum", note: "Rock-cut churches and frescoes.", distanceKm: 2, extraTimeDays: 0.5 },
    { id: "derinkuyu", name: "Derinkuyu Underground City", note: "Multi-level ancient underground settlement.", distanceKm: 35, extraTimeDays: 1 },
  ],
  "araku-valley": [
    { id: "borra-caves", name: "Borra Caves", note: "Limestone caves in the Ananthagiri hills.", distanceKm: 30, extraTimeDays: 0.5 },
    { id: "araku-tribal-museum", name: "Araku Tribal Museum", note: "Museum focused on regional tribal culture.", distanceKm: 1, extraTimeDays: 0.5 },
  ],
  tawang: [
    { id: "tawang-monastery", name: "Tawang Monastery", note: "Major Buddhist monastery overlooking Tawang.", distanceKm: 2, extraTimeDays: 0.5 },
    { id: "sela-pass", name: "Sela Pass", note: "High mountain pass on the route to Tawang.", distanceKm: 78, extraTimeDays: 1 },
  ],
  kaziranga: [
    { id: "kaziranga-western-range", name: "Kaziranga Western Range", note: "Safari area near Bagori.", distanceKm: 20, extraTimeDays: 0.5 },
    { id: "kaziranga-eastern-range", name: "Kaziranga Eastern Range", note: "Safari area near Agoratoli.", distanceKm: 35, extraTimeDays: 0.5 },
  ],
  "bodh-gaya": [
    { id: "great-buddha-statue", name: "Great Buddha Statue", note: "Large seated Buddha statue near the temple complex.", distanceKm: 1, extraTimeDays: 0.5 },
    { id: "dungeshwari-caves", name: "Dungeshwari Caves", note: "Cave shrines north-east of Bodh Gaya.", distanceKm: 12, extraTimeDays: 0.5 },
  ],
  "chitrakote-falls": [
    { id: "tirathgarh-falls", name: "Tirathgarh Falls", note: "Waterfall within Kanger Valley National Park.", distanceKm: 60, extraTimeDays: 1 },
    { id: "kanger-valley-national-park", name: "Kanger Valley National Park", note: "Forest park with caves and waterfalls.", distanceKm: 50, extraTimeDays: 1 },
  ],
  "rann-of-kutch": [
    { id: "kalo-dungar", name: "Kalo Dungar", note: "Hill viewpoint over the Great Rann.", distanceKm: 45, extraTimeDays: 1 },
    { id: "dhordo", name: "Dhordo", note: "Village gateway to the White Rann.", distanceKm: 80, extraTimeDays: 1 },
  ],
  kurukshetra: [
    { id: "jyotisar", name: "Jyotisar", note: "Sacred site associated with the Bhagavad Gita.", distanceKm: 8, extraTimeDays: 0.5 },
    { id: "brahma-sarovar", name: "Brahma Sarovar", note: "Large sacred water tank in Kurukshetra.", distanceKm: 2, extraTimeDays: 0.5 },
  ],
  shimla: [
    { id: "jakhu-temple", name: "Jakhu Temple", note: "Hilltop Hanuman temple above Shimla.", distanceKm: 3, extraTimeDays: 0.5 },
    { id: "kufri", name: "Kufri", note: "Small hill station east of Shimla.", distanceKm: 16, extraTimeDays: 0.5 },
  ],
  "hundru-falls": [
    { id: "jonha-falls", name: "Jonha Falls", note: "Waterfall south-east of Ranchi.", distanceKm: 30, extraTimeDays: 0.5 },
    { id: "ranchi-lake", name: "Ranchi Lake", note: "City lake at the foot of Ranchi Hill.", distanceKm: 40, extraTimeDays: 0.5 },
  ],
  khajuraho: [
    { id: "raneh-canyon", name: "Raneh Canyon", note: "Rock canyon on the Ken River.", distanceKm: 20, extraTimeDays: 0.5 },
    { id: "panna-national-park", name: "Panna National Park", note: "Wildlife reserve near the Ken River.", distanceKm: 45, extraTimeDays: 1 },
  ],
  "ajanta-caves": [
    { id: "ellora-caves", name: "Ellora Caves", note: "Rock-cut Buddhist, Hindu and Jain monuments.", distanceKm: 100, extraTimeDays: 1 },
    { id: "aurangabad-caves", name: "Aurangabad Caves", note: "Buddhist cave monuments near Chhatrapati Sambhajinagar.", distanceKm: 100, extraTimeDays: 1 },
  ],
  "loktak-lake": [
    { id: "keibul-lamjao", name: "Keibul Lamjao National Park", note: "Floating national park on Loktak Lake.", distanceKm: 25, extraTimeDays: 0.5 },
    { id: "sendra-viewpoint", name: "Sendra Viewpoint", note: "Lake viewpoint and tourism complex.", distanceKm: 15, extraTimeDays: 0.5 },
  ],
  nongriat: [
    { id: "tyrna-village", name: "Tyrna Village", note: "Trailhead for the Nongriat living root bridges.", distanceKm: 3, extraTimeDays: 0.5 },
    { id: "cherrapunji", name: "Cherrapunji", note: "Hill town known for waterfalls and limestone caves.", distanceKm: 15, extraTimeDays: 1 },
  ],
  "vantawng-falls": [
    { id: "thenzawl", name: "Thenzawl", note: "Hill town near the falls and handloom workshops.", distanceKm: 5, extraTimeDays: 0.5 },
    { id: "serchhip", name: "Serchhip", note: "District town east of Vantawng Falls.", distanceKm: 30, extraTimeDays: 0.5 },
  ],
  "dzukou-valley": [
    { id: "viswema-trailhead", name: "Viswema Trailhead", note: "Common approach route to Dzukou Valley.", distanceKm: 25, extraTimeDays: 1 },
    { id: "khonoma", name: "Khonoma", note: "Historic Angami village near Kohima.", distanceKm: 20, extraTimeDays: 0.5 },
  ],
  "konark-sun-temple": [
    { id: "chandrabhaga-beach", name: "Chandrabhaga Beach", note: "Beach close to the Sun Temple.", distanceKm: 3, extraTimeDays: 0.5 },
    { id: "ramachandi-temple", name: "Ramachandi Temple", note: "Temple beside the Kushabhadra River mouth.", distanceKm: 8, extraTimeDays: 0.5 },
  ],
  "golden-temple": [
    { id: "jallianwala-bagh", name: "Jallianwala Bagh", note: "Memorial garden in the old city.", distanceKm: 1, extraTimeDays: 0.5 },
    { id: "partition-museum", name: "Partition Museum", note: "Museum documenting the 1947 Partition.", distanceKm: 1, extraTimeDays: 0.5 },
  ],
  gangtok: [
    { id: "rumtek-monastery", name: "Rumtek Monastery", note: "Tibetan Buddhist monastery near Gangtok.", distanceKm: 23, extraTimeDays: 0.5 },
    { id: "tsomgo-lake", name: "Tsomgo Lake", note: "High-altitude glacial lake east of Gangtok.", distanceKm: 40, extraTimeDays: 1 },
  ],
  mahabalipuram: [
    { id: "pancha-rathas", name: "Pancha Rathas", note: "Monolithic rock-cut temple monuments.", distanceKm: 2, extraTimeDays: 0.5 },
    { id: "krishna-butterball", name: "Krishna's Butterball", note: "Large natural boulder on a granite slope.", distanceKm: 1, extraTimeDays: 0.5 },
  ],
  hyderabad: [
    { id: "golconda-fort", name: "Golconda Fort", note: "Historic fort complex west of central Hyderabad.", distanceKm: 11, extraTimeDays: 0.5 },
    { id: "qutb-shahi-tombs", name: "Qutb Shahi Tombs", note: "Royal tomb complex near Golconda.", distanceKm: 9, extraTimeDays: 0.5 },
  ],
  neermahal: [
    { id: "rudrasagar-lake", name: "Rudrasagar Lake", note: "Lake surrounding Neermahal Palace.", distanceKm: 1, extraTimeDays: 0.5 },
    { id: "melaghar", name: "Melaghar", note: "Town and access point for Neermahal.", distanceKm: 3, extraTimeDays: 0.5 },
  ],
  "valley-of-flowers": [
    { id: "hemkund-sahib", name: "Hemkund Sahib", note: "High-altitude Sikh pilgrimage site above Ghangaria.", distanceKm: 6, extraTimeDays: 1 },
    { id: "ghangaria", name: "Ghangaria", note: "Base village for Valley of Flowers treks.", distanceKm: 4, extraTimeDays: 0.5 },
  ],
  darjeeling: [
    { id: "tiger-hill", name: "Tiger Hill", note: "Sunrise viewpoint above Darjeeling.", distanceKm: 11, extraTimeDays: 0.5 },
    { id: "batasia-loop", name: "Batasia Loop", note: "Darjeeling Himalayan Railway loop and memorial.", distanceKm: 5, extraTimeDays: 0.5 },
  ],
  "swaraj-dweep": [
    { id: "radhanagar-beach", name: "Radhanagar Beach", note: "Popular west-coast beach on Swaraj Dweep.", distanceKm: 11, extraTimeDays: 0.5 },
    { id: "elephant-beach", name: "Elephant Beach", note: "Snorkelling and reef area on the island.", distanceKm: 8, extraTimeDays: 0.5 },
  ],
  "chandigarh-rock-garden": [
    { id: "sukhna-lake", name: "Sukhna Lake", note: "Reservoir and promenade in Chandigarh.", distanceKm: 3, extraTimeDays: 0.5 },
    { id: "capitol-complex", name: "Capitol Complex", note: "Le Corbusier's civic architecture ensemble.", distanceKm: 2, extraTimeDays: 0.5 },
  ],
  diu: [
    { id: "diu-fort", name: "Diu Fort", note: "Portuguese-era fort on the island coast.", distanceKm: 3, extraTimeDays: 0.5 },
    { id: "nagoa-beach", name: "Nagoa Beach", note: "Curved sandy beach in Diu.", distanceKm: 8, extraTimeDays: 0.5 },
  ],
  "red-fort-delhi": [
    { id: "jama-masjid-delhi", name: "Jama Masjid", note: "Historic mosque in Old Delhi.", distanceKm: 2, extraTimeDays: 0.5 },
    { id: "humayun-tomb", name: "Humayun's Tomb", note: "Mughal garden tomb and UNESCO site.", distanceKm: 10, extraTimeDays: 0.5 },
  ],
  leh: [
    { id: "thiksey-monastery", name: "Thiksey Monastery", note: "Hilltop monastery south-east of Leh.", distanceKm: 19, extraTimeDays: 0.5 },
    { id: "shanti-stupa", name: "Shanti Stupa", note: "White-domed stupa overlooking Leh.", distanceKm: 3, extraTimeDays: 0.5 },
  ],
  agatti: [
    { id: "agatti-lagoon", name: "Agatti Lagoon", note: "Shallow lagoon beside the island's western shore.", distanceKm: 1, extraTimeDays: 0.5 },
    { id: "agatti-village", name: "Agatti Island Village", note: "Local settlement along the island road.", distanceKm: 2, extraTimeDays: 0.5 },
  ],
  "puducherry-white-town": [
    { id: "promenade-beach", name: "Promenade Beach", note: "Seafront promenade beside White Town.", distanceKm: 1, extraTimeDays: 0.5 },
    { id: "auroville", name: "Auroville", note: "International township north of Puducherry.", distanceKm: 12, extraTimeDays: 0.5 },
  ],
};

export function getNearbyPlaces(destinationId: string): NearbyPlace[] {
  return nearbyPlaces[destinationId] ?? [];
}
