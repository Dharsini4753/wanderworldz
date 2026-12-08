import { worldCountries } from "./world-places";
import { additionalIndiaRegions } from "./india-places";

export type Region = { name: string; places: { name: string; note: string }[] };
export type Country = { id: string; name: string; regionLabel: string; regions: Region[] };

const r = (name: string, places: [string, string][]): Region => ({ name, places: places.map(([n, note]) => ({ name: n, note })) });

export const countries: Country[] = [
  { id: "india", name: "India", regionLabel: "State", regions: [
    r("Tamil Nadu", [["Ooty", "Misty hill station with tea gardens"], ["Kodaikanal", "Princess of hill stations"], ["Madurai", "Meenakshi Amman Temple"], ["Kanyakumari", "Sunrise where three seas meet"], ["Mahabalipuram", "UNESCO shore temples"], ["Rameswaram", "Sacred island and Pamban Bridge"]]),
    r("Kerala", [["Munnar", "Rolling tea estates"], ["Alleppey", "Houseboat backwaters"], ["Varkala", "Cliffside beaches"], ["Thekkady", "Periyar wildlife sanctuary"], ["Kochi", "Chinese fishing nets and Fort Kochi"]]),
    r("Rajasthan", [["Jaipur", "The Pink City and Amber Fort"], ["Udaipur", "City of lakes"], ["Jaisalmer", "Golden fort and desert camps"], ["Jodhpur", "Blue City beneath Mehrangarh"], ["Pushkar", "Holy lake and camel fair"]]),
    r("Goa", [["Baga Beach", "Nightlife and water sports"], ["Palolem", "Crescent bay with calm waters"], ["Old Goa", "Portuguese-era churches"], ["Dudhsagar Falls", "Four-tiered milky waterfall"]]),
    r("Himachal Pradesh", [["Manali", "Gateway to snow peaks"], ["Shimla", "Colonial hill capital"], ["Dharamshala", "Home of the Dalai Lama"], ["Spiti Valley", "High-altitude cold desert"], ["Kasol", "Riverside trekking base"]]),
    r("Karnataka", [["Coorg", "Coffee country in the clouds"], ["Hampi", "Boulder-strewn ancient ruins"], ["Mysuru", "Royal palace lit at night"], ["Gokarna", "Quiet temple-town beaches"]]),
    r("Uttarakhand", [["Rishikesh", "Yoga capital on the Ganges"], ["Nainital", "Lake-ringed hill town"], ["Valley of Flowers", "Alpine meadows in bloom"], ["Mussoorie", "Queen of the hills"]]),
    r("Jammu and Kashmir", [["Srinagar", "Shikaras on Dal Lake"], ["Gulmarg", "Gondola and ski slopes"], ["Pahalgam", "Valley of shepherds"], ["Sonamarg", "Meadow of gold"]]),
    ...additionalIndiaRegions,
  ]},
  { id: "usa", name: "United States", regionLabel: "State", regions: [
    r("California", [["San Francisco", "Golden Gate and cable cars"], ["Yosemite", "Granite cliffs and waterfalls"], ["Los Angeles", "Hollywood and Santa Monica"], ["Big Sur", "Dramatic Pacific coast drive"]]),
    r("New York", [["New York City", "Times Square and Central Park"], ["Niagara Falls", "Thundering border falls"], ["The Hamptons", "Beach estates and vineyards"]]),
    r("Arizona", [["Grand Canyon", "A mile-deep wonder"], ["Sedona", "Red rock vortexes"], ["Antelope Canyon", "Light-sculpted slot canyon"]]),
    r("Hawaii", [["Maui", "Road to Hana and Haleakalā"], ["Honolulu", "Waikiki and Pearl Harbor"], ["Kauai", "Nā Pali Coast cliffs"]]),
    r("Florida", [["Miami", "Art deco and South Beach"], ["Orlando", "Theme park capital"], ["Florida Keys", "Island-hopping to Key West"]]),
  ]},
  { id: "japan", name: "Japan", regionLabel: "Prefecture", regions: [
    r("Tokyo", [["Shibuya", "The world's busiest crossing"], ["Asakusa", "Sensō-ji temple"], ["Shinjuku Gyoen", "Cherry blossom gardens"]]),
    r("Kyoto", [["Fushimi Inari", "Thousands of torii gates"], ["Arashiyama", "Bamboo grove"], ["Kinkaku-ji", "The Golden Pavilion"], ["Gion", "Geisha district"]]),
    r("Hokkaido", [["Sapporo", "Snow festival"], ["Furano", "Lavender fields"], ["Niseko", "Powder snow skiing"]]),
    r("Okinawa", [["Naha", "Shuri Castle"], ["Ishigaki", "Coral reefs"], ["Kerama Islands", "Turquoise diving waters"]]),
  ]},
  { id: "italy", name: "Italy", regionLabel: "Region", regions: [
    r("Lazio", [["Rome", "Colosseum and Vatican"], ["Tivoli", "Villa d'Este fountains"]]),
    r("Tuscany", [["Florence", "Renaissance art and Duomo"], ["Pisa", "The Leaning Tower"], ["Siena", "Medieval Piazza del Campo"], ["Val d'Orcia", "Cypress-lined hills"]]),
    r("Veneto", [["Venice", "Gondolas and canals"], ["Verona", "Romeo and Juliet's city"], ["Dolomites", "Jagged alpine peaks"]]),
    r("Campania", [["Amalfi Coast", "Cliffside pastel villages"], ["Pompeii", "City frozen in time"], ["Capri", "Blue Grotto"]]),
  ]},
  { id: "australia", name: "Australia", regionLabel: "State", regions: [
    r("New South Wales", [["Sydney", "Opera House and Bondi"], ["Blue Mountains", "Eucalyptus-haze valleys"], ["Byron Bay", "Surf and lighthouse"]]),
    r("Queensland", [["Great Barrier Reef", "World's largest reef"], ["Whitsundays", "Whitehaven Beach"], ["Gold Coast", "Surf and theme parks"]]),
    r("Victoria", [["Melbourne", "Laneways and coffee"], ["Great Ocean Road", "Twelve Apostles"], ["Phillip Island", "Penguin parade"]]),
  ]},
  { id: "france", name: "France", regionLabel: "Region", regions: [
    r("Île-de-France", [["Paris", "Eiffel Tower and Louvre"], ["Versailles", "Palace of the Sun King"]]),
    r("Provence", [["Nice", "Promenade des Anglais"], ["Valensole", "Lavender fields"], ["Avignon", "Palace of the Popes"]]),
    r("Normandy", [["Mont-Saint-Michel", "Abbey on a tidal island"], ["Étretat", "Chalk cliff arches"]]),
  ]},
  ...worldCountries,
];
