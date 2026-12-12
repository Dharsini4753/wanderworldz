export type BestTimeEntry = {
  months: readonly number[];
  note: string;
};

export const bestTimeByDestination: Record<string, BestTimeEntry> = {
  "taj-mahal": {
    months: [1, 2, 3, 10, 11, 12],
    note: "Cool, dry season for monuments and outdoor walks",
  },
  jaipur: {
    months: [1, 2, 3, 10, 11, 12],
    note: "Comfortable weather for forts, markets and city walks",
  },
  "kerala-backwaters": {
    months: [1, 2, 3, 9, 10, 11, 12],
    note: "Milder weather for houseboats and backwater cruises",
  },
  goa: { months: [1, 2, 11, 12], note: "Dry season for beaches and coastal exploring" },
  hampi: { months: [1, 2, 10, 11, 12], note: "Pleasant days for temple visits and boulder trails" },
  munnar: {
    months: [1, 2, 3, 9, 10, 11, 12],
    note: "Clearer skies and comfortable highland walks",
  },
  srinagar: {
    months: [4, 5, 6, 7, 8, 9, 10],
    note: "Mild valley weather; winter brings colder conditions",
  },
  jaisalmer: { months: [1, 2, 11, 12], note: "Cool desert days for forts and dune outings" },
  varanasi: { months: [1, 2, 3, 10, 11, 12], note: "Cooler weather for ghats and heritage walks" },
  santorini: { months: [5, 6, 7, 8, 9, 10], note: "Warm island days before peak summer heat" },
  kyoto: { months: [3, 4, 5, 10, 11], note: "Spring blossoms and autumn foliage" },
  banff: { months: [6, 7, 8, 9], note: "Summer access to lakes and mountain trails" },
  bali: { months: [4, 5, 6, 7, 8, 9, 10], note: "Dry season with comfortable beach weather" },
  paris: { months: [4, 5, 6, 9, 10], note: "Mild temperatures for museums and city walks" },
  patagonia: {
    months: [1, 2, 3, 11, 12],
    note: "Austral summer supports trekking and longer days",
  },
  dubai: { months: [1, 2, 3, 11, 12], note: "Cooler months suit city walks and desert trips" },
  iceland: { months: [6, 7, 8], note: "Long daylight and easier road travel" },
  maldives: { months: [1, 2, 3, 4, 11, 12], note: "Dry season for calm seas and snorkeling" },
  amalfi: { months: [5, 6, 7, 8, 9], note: "Warm days for coastal walks before summer crowds" },
  swiss: { months: [1, 2, 3, 6, 7, 8, 9, 12], note: "Summer hiking and winter ski season" },
  marrakech: { months: [1, 2, 3, 4, 10, 11, 12], note: "Mild weather for souks and garden visits" },
  faroe: { months: [5, 6, 7, 8, 9], note: "Milder season for longer island walks" },
  hallstatt: {
    months: [5, 6, 7, 8, 9, 10],
    note: "Spring flowers or autumn colors around the lake",
  },
  cappadocia: {
    months: [4, 5, 6, 9, 10, 11],
    note: "Clearer skies for balloon flights and valley walks",
  },
  "araku-valley": {
    months: [1, 2, 3, 10, 11, 12],
    note: "Cooler months for valley walks and coffee estates",
  },
  tawang: {
    months: [3, 4, 5, 9, 10],
    note: "Spring and autumn offer milder roads and clearer views",
  },
  kaziranga: {
    months: [1, 2, 3, 4, 11, 12],
    note: "Cooler, drier safari season; park access varies annually",
  },
  "bodh-gaya": {
    months: [1, 2, 3, 10, 11, 12],
    note: "Cooler months suit temple visits and walking",
  },
  "chitrakote-falls": {
    months: [1, 2, 7, 8, 9, 10, 11, 12],
    note: "Monsoon swells the falls; later months ease access",
  },
  "rann-of-kutch": {
    months: [1, 2, 11, 12],
    note: "Cool, dry weather during the Rann festival season",
  },
  kurukshetra: {
    months: [1, 2, 3, 10, 11, 12],
    note: "Cooler weather for outdoor heritage and pilgrimage sites",
  },
  shimla: { months: [1, 2, 3, 4, 5, 6, 12], note: "Pleasant summer walks; winter may bring snow" },
  "hundru-falls": {
    months: [1, 2, 7, 8, 9, 10, 11, 12],
    note: "Strong monsoon flow, with easier visits after rains",
  },
  khajuraho: {
    months: [1, 2, 3, 10, 11, 12],
    note: "Mild days for temple complexes and outdoor sculpture",
  },
  "ajanta-caves": { months: [1, 2, 3, 11, 12], note: "Cooler, drier weather for cave visits" },
  "loktak-lake": {
    months: [1, 2, 3, 10, 11, 12],
    note: "Cooler season for lake visits and birdlife",
  },
  nongriat: {
    months: [1, 2, 3, 4, 10, 11, 12],
    note: "Drier months suit steep trails and bridge hikes",
  },
  "vantawng-falls": {
    months: [1, 2, 3, 11, 12],
    note: "Cooler, drier months for waterfall viewpoints",
  },
  "dzukou-valley": {
    months: [1, 2, 3, 4, 10, 11, 12],
    note: "Clearer trekking conditions; monsoon brings seasonal flowers",
  },
  "konark-sun-temple": {
    months: [1, 2, 10, 11, 12],
    note: "Comfortable months for temple visits and coastal walks",
  },
  "golden-temple": {
    months: [1, 2, 3, 10, 11, 12],
    note: "Cooler months for the complex and city visits",
  },
  gangtok: {
    months: [3, 4, 5, 10, 11, 12],
    note: "Spring and autumn offer clearer mountain views",
  },
  mahabalipuram: { months: [1, 2, 11, 12], note: "Cooler, drier weather for coastal monuments" },
  hyderabad: {
    months: [1, 2, 10, 11, 12],
    note: "Milder weather for forts, markets and food walks",
  },
  neermahal: { months: [1, 2, 3, 10, 11, 12], note: "Cooler season for palace and lake visits" },
  "valley-of-flowers": {
    months: [7, 8, 9],
    note: "Short summer bloom season; trail access is seasonal",
  },
  darjeeling: {
    months: [3, 4, 5, 10, 11, 12],
    note: "Spring blossoms or clear autumn mountain views",
  },
  "swaraj-dweep": {
    months: [1, 2, 3, 4, 11, 12],
    note: "Drier months favor beaches and boat trips",
  },
  "chandigarh-rock-garden": {
    months: [1, 2, 3, 10, 11, 12],
    note: "Comfortable weather for gardens and outdoor architecture",
  },
  diu: { months: [1, 2, 3, 10, 11, 12], note: "Dry, mild months for beaches and fort visits" },
  "red-fort-delhi": {
    months: [1, 2, 3, 10, 11, 12],
    note: "Cooler weather for Old Delhi's outdoor heritage sites",
  },
  leh: { months: [6, 7, 8, 9], note: "Main road season with milder days at altitude" },
  agatti: {
    months: [1, 2, 3, 10, 11, 12],
    note: "Calmer season for lagoon visits and island activities",
  },
  "puducherry-white-town": {
    months: [1, 2, 11, 12],
    note: "Cooler, drier months for heritage walks and beaches",
  },
};
