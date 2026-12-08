import type { Region } from "./places";

const highlights = `Andhra Pradesh|Tirupati~Sacred hill temples|Araku Valley~Coffee plantations and mountain scenery|Gandikota~Fort above the Penna River gorge
Arunachal Pradesh|Tawang~Mountain monastery and alpine lakes|Ziro Valley~Green hills and cultural landscapes|Namdapha National Park~Eastern Himalayan rainforest
Assam|Kaziranga National Park~Grasslands and one-horned rhinoceroses|Majuli~River island and traditional monasteries|Guwahati~Kamakhya Temple and Brahmaputra views
Bihar|Bodh Gaya~Mahabodhi Temple and Buddhist heritage|Nalanda~Ancient university ruins|Rajgir~Historic hills and sacred sites
Chhattisgarh|Chitrakote Falls~Broad waterfall on the Indravati|Sirpur~Ancient temples and Buddhist remains|Kanger Valley National Park~Forests and limestone caves
Gujarat|Statue of Unity~Monument overlooking the Narmada|Rann of Kutch~White salt desert|Somnath~Seaside temple and pilgrimage town
Haryana|Kurukshetra~Sacred tanks and cultural heritage|Pinjore Gardens~Terraced Mughal-style gardens|Sultanpur National Park~Wetland birdwatching
Jharkhand|Deoghar~Baidyanath temple and pilgrimage heritage|Hundru Falls~Waterfall near Ranchi|Betla National Park~Forests and wildlife
Madhya Pradesh|Khajuraho~UNESCO temples with intricate carvings|Sanchi~Ancient Buddhist stupas|Kanha National Park~Forest safaris and wildlife
Maharashtra|Ajanta Caves~Ancient Buddhist murals and rock-cut halls|Ellora Caves~Rock-cut temples and Kailasa Temple|Mumbai~Gateway of India and coastal promenades
Manipur|Loktak Lake~Floating islands and lake scenery|Kangla Fort~Historic royal site in Imphal|Keibul Lamjao National Park~Floating wetland and sangai deer habitat
Meghalaya|Shillong~Hill-city scenery and nearby waterfalls|Nongriat~Living root bridges|Dawki~Clear-water river near the border
Mizoram|Aizawl~Hilltop city and cultural landmarks|Reiek~Mountain views and forest trails|Vantawng Falls~High waterfall amid green hills
Nagaland|Kohima~Hill-city heritage and war cemetery|Dzukou Valley~Mountain meadows and seasonal flowers|Khonoma~Traditional village and forest conservation
Odisha|Konark Sun Temple~Stone chariot-shaped UNESCO temple|Puri~Jagannath Temple and sandy beach|Chilika Lake~Lagoon scenery and migratory birds
Punjab|Golden Temple~Sacred complex in Amritsar|Wagah-Attari Border~Border ceremony near Amritsar|Anandpur Sahib~Historic Sikh pilgrimage town
Sikkim|Gangtok~Mountain city and monastery visits|Tsomgo Lake~High-altitude glacial lake|Pelling~Kanchenjunga views and historic monasteries
Telangana|Hyderabad~Charminar and historic city streets|Golconda Fort~Hilltop fortress and royal history|Ramappa Temple~UNESCO temple with intricate stonework
Tripura|Ujjayanta Palace~Royal palace and museum in Agartala|Neermahal~Lake palace on Rudrasagar|Unakoti~Ancient rock-cut sculptures
Uttar Pradesh|Taj Mahal~White-marble UNESCO monument in Agra|Varanasi~Ganges ghats and sacred city heritage|Fatehpur Sikri~Historic Mughal capital|Ayodhya~Temple city on the Sarayu
West Bengal|Kolkata~Victoria Memorial and cultural neighborhoods|Darjeeling~Tea gardens and Himalayan railway|Sundarbans~Mangrove waterways and wildlife
Andaman and Nicobar Islands|Swaraj Dweep~Radhanagar Beach and island scenery|Sri Vijaya Puram~Cellular Jail and coastal heritage|Shaheed Dweep~Quiet beaches and coral waters
Chandigarh|Rock Garden~Sculptures made from reused materials|Sukhna Lake~Lakeside walking and boating|Capitol Complex~Modernist UNESCO architecture
Dadra and Nagar Haveli and Daman and Diu|Diu Fort~Seaside Portuguese-era fortress|Daman~Historic forts and beaches|Silvassa~Gardens and tribal cultural heritage
Delhi|Red Fort~Mughal fortress and UNESCO heritage|Qutub Minar~Historic tower and archaeological complex|Humayun's Tomb~Garden tomb and Mughal architecture
Ladakh|Pangong Tso~High-altitude lake and mountain views|Nubra Valley~Cold-desert dunes and monasteries|Leh~Historic palace and hilltop monasteries
Lakshadweep|Agatti~Coral island and turquoise lagoon|Bangaram~Quiet island and sandy beaches|Kavaratti~Island culture and lagoon scenery
Puducherry|White Town~French-era streets and colorful houses|Promenade Beach~Seafront walks and city landmarks|Paradise Beach~Sandy beach reached across the backwaters`;

export const additionalIndiaRegions: Region[] = highlights.split("\n").map((line) => {
  const [name = "", ...entries] = line.split("|");
  return { name, places: entries.map((entry) => {
    const [place = "", note = ""] = entry.split("~");
    return { name: place, note };
  }) };
});
