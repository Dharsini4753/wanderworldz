import type { Country } from "./places";

// Fixed, curated highlights: regions are browsing groups, not a complete administrative gazetteer.
const highlights = `Afghanistan|Bamyan~Bamyan Valley~Cliffside heritage and mountain scenery|Band-e Amir~Band-e Amir National Park~Deep-blue lakes among limestone cliffs|Herat~Herat Citadel~Historic fortress in the old city
Albania|Berat~Berat Old Town~Ottoman houses on the hillside|Gjirokastër~Gjirokastër Castle~Stone fortress above a heritage town|Vlorë~Butrint~Ancient ruins beside a lagoon
Algeria|Algiers~Kasbah of Algiers~Historic lanes overlooking the sea|Batna~Timgad~Roman streets and monumental arches|Illizi~Tassili n'Ajjer~Saharan rock art and sandstone formations
Andorra|Andorra la Vella~Andorra la Vella Old Town~Stone streets in the Pyrenees|Canillo~Grandvalira~Mountain trails and winter ski slopes|Encamp~Madriu-Perafita-Claror Valley~Protected alpine landscapes
Angola|Luanda~Fortress of São Miguel~Hilltop fortress overlooking the capital|Malanje~Kalandula Falls~Broad waterfalls in lush countryside|Namibe~Namib Desert~Dunes and desert landscapes
Antigua and Barbuda|Saint Paul~Nelson's Dockyard~Historic harbor and restored naval buildings|Saint John~Dickenson Bay~White sand and turquoise sea|Barbuda~Pink Sand Beach~Quiet coast with rose-tinted sand
Argentina|Santa Cruz~Perito Moreno Glacier~Towering blue ice in Patagonia|Misiones~Iguazú Falls~Vast waterfalls surrounded by rainforest|Buenos Aires~La Boca~Colorful streets and tango heritage
Armenia|Kotayk~Geghard Monastery~Rock-cut chambers in a mountain gorge|Kotayk~Garni Temple~Classical temple above a dramatic valley|Gegharkunik~Lake Sevan~Highland lake and lakeside monasteries
Austria|Vienna~Schönbrunn Palace~Imperial rooms and formal gardens|Upper Austria~Hallstatt~Lakeside village beneath alpine peaks|Salzburg~Hohensalzburg Fortress~Medieval fortress above the old town
Azerbaijan|Baku~Icherisheher~Walled old city and Maiden Tower|Gobustan~Gobustan Rock Art~Ancient carvings and rocky landscapes|Shaki~Palace of Shaki Khans~Colorful glass and painted interiors
Bahamas|New Providence~Nassau~Pastel streets and harbor history|Exuma~Exuma Cays~Clear-water islands and sandbars|Eleuthera~Pink Sands Beach~Rose-colored sand on Harbour Island
Bahrain|Northern Governorate~Bahrain Fort~Layered archaeological site by the sea|Muharraq~Pearling Path~Historic houses and pearl-diving heritage|Southern Governorate~Tree of Life~Solitary tree in the desert
Bangladesh|Dhaka~Lalbagh Fort~Mughal gardens and historic architecture|Chattogram~Cox's Bazar~Long sandy coastline|Khulna~Sundarbans~Mangrove waterways and wildlife
Barbados|Saint Michael~Bridgetown~Historic port and colorful streets|Saint Thomas~Harrison's Cave~Limestone caverns and underground streams|Saint Joseph~Bathsheba~Rugged Atlantic coast and rock formations
Belarus|Minsk Region~Nesvizh Castle~Palace complex and landscaped grounds|Grodno Region~Mir Castle~Gothic towers beside a tranquil lake|Brest Region~Białowieża Forest~Ancient woodland and European bison
Belgium|Brussels~Grand Place~Ornate guildhalls around a grand square|West Flanders~Bruges~Medieval canals and cobbled lanes|East Flanders~Ghent~Castle, canals and cathedral towers
Belize|Cayo~Xunantunich~Maya temples above the jungle|Belize District~Great Blue Hole~Circular marine sinkhole in the reef|Stann Creek~Placencia~Caribbean beaches and coastal villages
Benin|Atlantique~Ouidah~Coastal history and cultural heritage|Littoral~Cotonou~Markets and the oceanfront|Abomey~Royal Palaces of Abomey~Historic royal compounds
Bhutan|Paro~Tiger's Nest Monastery~Cliffside monastery above the valley|Punakha~Punakha Dzong~Fortress at the meeting of two rivers|Thimphu~Buddha Dordenma~Giant Buddha overlooking the capital
Bolivia|Potosí~Salar de Uyuni~Vast white salt flats|La Paz~Lake Titicaca~High-altitude waters and island communities|La Paz~Tiwanaku~Pre-Columbian stone monuments
Bosnia and Herzegovina|Herzegovina~Mostar Old Bridge~Stone bridge above the Neretva|Sarajevo~Baščaršija~Old bazaar and Ottoman heritage|Una-Sana~Una National Park~River rapids and forest waterfalls
Botswana|North-West~Okavango Delta~Water channels and rich wildlife|Chobe~Chobe National Park~Riverfront safaris and elephant herds|Central~Makgadikgadi Pans~Wide salt pans beneath open skies
Brazil|Rio de Janeiro~Christ the Redeemer~Iconic statue above the city|Paraná~Iguaçu Falls~Rainforest waterfalls and walkways|Amazonas~Manaus~Gateway to Amazon river journeys
Brunei|Brunei-Muara~Omar Ali Saifuddien Mosque~Golden dome beside a lagoon|Brunei-Muara~Kampong Ayer~Water village on the Brunei River|Temburong~Ulu Temburong National Park~Rainforest canopy and river scenery
Bulgaria|Sofia~Alexander Nevsky Cathedral~Grand domes in the capital|Kyustendil~Rila Monastery~Mountain monastery with colorful frescoes|Plovdiv~Plovdiv Old Town~Roman theater and Revival-era houses
Burkina Faso|Centre~Ouagadougou~Markets and cultural landmarks|Hauts-Bassins~Bobo-Dioulasso Grand Mosque~Traditional earthen architecture|Cascades~Banfora~Waterfalls and sandstone landscapes
Burundi|Bujumbura~Lake Tanganyika~Lakeside beaches and sunset views|Gitega~Gitega National Museum~Burundian history and traditional crafts|Kayanza~Kibira National Park~Montane rainforest and walking trails
Cabo Verde|Santiago~Cidade Velha~Historic coastal town and fortress|Sal~Santa Maria~Sandy beaches and ocean activities|Fogo~Pico do Fogo~Volcanic slopes and dramatic scenery
Cambodia|Siem Reap~Angkor Wat~Khmer temples and lotus-filled moats|Phnom Penh~Royal Palace~Golden roofs and royal architecture|Kampot~Kampot~Riverside town and pepper-growing countryside
Cameroon|South-West~Mount Cameroon~Volcanic mountain above the coast|West~Foumban Palace~Bamum royal history and craftsmanship|South~Kribi~Sandy coast and nearby Lobé Falls
Canada|Alberta~Banff National Park~Turquoise lakes and Rocky Mountain peaks|Ontario~Niagara Falls~Powerful falls along the border|British Columbia~Vancouver~Seaside parks and mountain views
Central African Republic|Sangha-Mbaéré~Dzanga-Sangha~Rainforest wildlife and forest clearings|Bangui~Bangui~Riverfront capital on the Ubangi|Ombella-Mpoko~Boali Falls~Waterfall scenery near the capital region
Chad|Ennedi~Ennedi Plateau~Saharan arches and ancient rock art|Lac~Lake Chad~Wetland landscapes and lakeside communities|Tibesti~Tibesti Mountains~Remote volcanic desert peaks
Chile|Valparaíso~Rapa Nui~Moai statues on a Pacific island|Magallanes~Torres del Paine~Granite towers and Patagonian lakes|Antofagasta~Atacama Desert~Salt flats and clear night skies
China|Beijing~Great Wall at Mutianyu~Restored wall winding over mountain ridges|Shaanxi~Terracotta Army~Ancient life-sized clay soldiers|Guangxi~Guilin and Yangshuo~Karst peaks along the Li River
Colombia|Bolívar~Cartagena Old Town~Colorful streets within historic walls|Magdalena~Tayrona National Park~Rainforest meeting Caribbean beaches|Quindío~Cocora Valley~Towering wax palms in green valleys
Comoros|Grande Comore~Mount Karthala~Volcanic slopes and highland scenery|Grande Comore~Moroni~Harbor, medina and coastal architecture|Mohéli~Mohéli National Park~Marine wildlife and island beaches
Congo (Republic of the Congo)|Brazzaville~Basilique Sainte-Anne~Distinctive green roof and modern architecture|Sangha~Odzala-Kokoua National Park~Rainforest and forest wildlife|Pointe-Noire~Diosso Gorge~Red cliffs and coastal landscapes
Costa Rica|Puntarenas~Manuel Antonio National Park~Rainforest trails and sandy coves|Alajuela~Arenal Volcano~Volcanic scenery and hot springs|Puntarenas~Monteverde~Cloud forest and canopy walks
Côte d'Ivoire|Yamoussoukro~Basilica of Our Lady of Peace~Monumental dome and spacious grounds|Sud-Comoé~Grand-Bassam~Historic coastal town|Bas-Sassandra~Taï National Park~Protected tropical rainforest
Croatia|Dubrovnik-Neretva~Dubrovnik~Walled city beside the Adriatic|Lika-Senj~Plitvice Lakes~Cascading lakes and forest boardwalks|Split-Dalmatia~Split~Diocletian's Palace and waterfront promenades
Cuba|Havana~Old Havana~Colonial plazas and colorful streets|Pinar del Río~Viñales Valley~Limestone hills and tobacco farms|Sancti Spíritus~Trinidad~Cobbled streets and colonial houses
Cyprus|Paphos~Paphos Archaeological Park~Ancient mosaics by the sea|Troodos~Troodos Mountains~Forest villages and painted churches|Famagusta~Cape Greco~Sea caves and blue-water coves
Czechia|Prague~Charles Bridge~Historic bridge lined with statues|South Bohemia~Český Krumlov~Castle and medieval riverside streets|South Moravia~Lednice-Valtice~Palaces and landscaped parkland
Democratic Republic of the Congo|North Kivu~Virunga National Park~Volcanic landscapes and mountain wildlife|South Kivu~Kahuzi-Biega National Park~Forested mountains and gorilla habitat|Kinshasa~National Museum of the DRC~History and cultural collections
Denmark|Capital Region~Copenhagen~Nyhavn harbor and royal palaces|Zealand~Kronborg Castle~Renaissance fortress on the coast|Central Denmark~Aarhus~Historic streets and modern art
Djibouti|Tadjourah~Lake Assal~Salt lake below sea level|Dikhil~Lake Abbe~Limestone chimneys and desert scenery|Djibouti~Moucha Island~Reefs and beaches in the Gulf of Tadjourah
Dominica|Saint George~Trafalgar Falls~Twin waterfalls amid tropical forest|Saint Patrick~Boiling Lake~Steaming lake reached by mountain trail|Saint John~Cabrits National Park~Coastal trails and historic Fort Shirley
Dominican Republic|Distrito Nacional~Colonial City of Santo Domingo~Historic plazas and colonial buildings|La Altagracia~Punta Cana~Palm-lined beaches|Samaná~Los Haitises National Park~Mangroves and limestone islands
Ecuador|Galápagos~Galápagos Islands~Volcanic islands and distinctive wildlife|Pichincha~Quito Old Town~Historic churches and mountain views|Cotopaxi~Cotopaxi National Park~Volcano and highland trails
Egypt|Giza~Pyramids of Giza~Ancient pyramids and the Great Sphinx|Luxor~Karnak Temple~Monumental columns and sacred courts|Aswan~Abu Simbel~Rock-cut temples above Lake Nasser
El Salvador|Santa Ana~Santa Ana Volcano~Crater lake and highland scenery|La Libertad~Joya de Cerén~Preserved ancient farming village|Sonsonate~Ruta de las Flores~Colorful towns and coffee country
Equatorial Guinea|Bioko Norte~Malabo~Coastal capital and cathedral square|Bioko Sur~Ureka~Rainforest waterfalls and remote beaches|Litoral~Monte Alén National Park~Forested mountain landscapes
Eritrea|Maekel~Asmara~Modernist architecture and cafés|Northern Red Sea~Massawa~Historic port and coral-stone buildings|Northern Red Sea~Dahlak Archipelago~Red Sea islands and marine scenery
Estonia|Harju~Tallinn Old Town~Medieval walls and cobbled lanes|Lääne-Viru~Lahemaa National Park~Forests, bogs and coastal villages|Saare~Saaremaa~Island windmills and Kuressaare Castle
Eswatini|Hhohho~Mlilwane Wildlife Sanctuary~Grasslands and wildlife trails|Lubombo~Hlane Royal National Park~Lowveld wildlife and woodland|Hhohho~Sibebe Rock~Large granite dome above the valley
Ethiopia|Amhara~Lalibela~Rock-hewn churches|Amhara~Simien Mountains~Highland cliffs and distinctive wildlife|Tigray~Aksum~Ancient stelae and archaeological heritage
Fiji|Western Division~Mamanuca Islands~White-sand islands and coral reefs|Northern Division~Taveuni~Rainforest walks and waterfalls|Central Division~Suva~Markets, gardens and the Fiji Museum
Finland|Uusimaa~Suomenlinna~Sea fortress near Helsinki|Lapland~Rovaniemi~Arctic scenery and winter experiences|Southwest Finland~Turku Archipelago~Island ferries and coastal villages
Gabon|Ogooué-Maritime~Loango National Park~Forest, lagoons and Atlantic beaches|Ogooué-Ivindo~Ivindo National Park~Rainforest rivers and waterfalls|Estuaire~Libreville~Seafront promenades and cultural sites
Gambia|North Bank~Kunta Kinteh Island~River island and historic ruins|West Coast~Abuko Nature Reserve~Woodland trails and birdlife|Banjul~Arch 22~Capital views and national history
Georgia|Tbilisi~Tbilisi Old Town~Balconied houses and sulfur baths|Mtskheta-Mtianeti~Gergeti Trinity Church~Mountain church beneath Kazbek|Samegrelo-Zemo Svaneti~Ushguli~Stone towers in the Caucasus
Germany|Bavaria~Neuschwanstein Castle~Fairytale castle in the Alps|Berlin~Brandenburg Gate~Landmark gateway and city history|Baden-Württemberg~Black Forest~Wooded hills and traditional villages
Ghana|Central Region~Cape Coast Castle~Coastal fortress and history|Greater Accra~Accra~Markets, museums and oceanfront neighborhoods|Northern Region~Mole National Park~Savanna wildlife and walking safaris
Greece|Attica~Acropolis of Athens~Ancient temples above the city|South Aegean~Santorini~Whitewashed villages and caldera views|Thessaly~Meteora~Monasteries atop towering rock pillars
Grenada|Saint George~Grand Anse Beach~Long sandy bay near the capital|Saint Andrew~Grand Etang National Park~Rainforest lake and walking trails|Carriacou~Carriacou~Quiet beaches and boatbuilding heritage
Guatemala|Petén~Tikal~Maya pyramids in tropical forest|Sacatepéquez~Antigua Guatemala~Colonial streets beneath volcanoes|Sololá~Lake Atitlán~Volcanic lake and lakeside villages
Guinea|Labé~Fouta Djallon~Highland landscapes and waterfalls|Conakry~Îles de Los~Coastal islands and sandy beaches|Nzérékoré~Mount Nimba~Mountain forests and biodiversity
Guinea-Bissau|Bolama~Bijagós Archipelago~Island wildlife and coastal communities|Bissau~Bissau Velho~Historic streets and colonial buildings|Cacheu~Cacheu~Riverfront town and historic fortress
Guyana|Potaro-Siparuni~Kaieteur Falls~Powerful waterfall over a sandstone plateau|Demerara-Mahaica~Georgetown~Wooden architecture and botanical gardens|Upper Takutu-Upper Essequibo~Rupununi~Savanna landscapes and wildlife
Haiti|Nord~Citadelle Laferrière~Mountaintop fortress and sweeping views|Nord~Sans-Souci Palace~Ruins of a royal palace|Sud-Est~Jacmel~Arts, historic houses and nearby waterfalls
Honduras|Copán~Copán Ruins~Maya carvings and ancient plazas|Bay Islands~Roatán~Coral reefs and Caribbean beaches|Atlántida~Pico Bonito National Park~Rainforest trails and mountain streams
Hungary|Budapest~Buda Castle~Royal palace overlooking the Danube|Veszprém~Lake Balaton~Lakeside towns and volcanic hills|Heves~Eger~Baroque streets and a hilltop castle
Iceland|Capital Region~Reykjavík~Colorful streets and Hallgrímskirkja|Southern Region~Golden Circle~Waterfalls, geysers and Þingvellir|Southeastern Iceland~Jökulsárlón~Glacier lagoon and floating icebergs
Indonesia|Bali~Ubud~Rice terraces and temple culture|Central Java~Borobudur~Ancient Buddhist monument|East Nusa Tenggara~Komodo National Park~Islands, coral reefs and Komodo dragons
Iran|Isfahan~Naqsh-e Jahan Square~Grand mosques and historic arcades|Fars~Persepolis~Ceremonial ruins of ancient Persia|Yazd~Yazd Old Town~Wind towers and earthen lanes
Iraq|Baghdad~Iraq Museum~Ancient Mesopotamian collections|Babil~Babylon~Archaeological remains of an ancient city|Erbil~Erbil Citadel~Historic fortified settlement
Ireland|Clare~Cliffs of Moher~Atlantic cliffs and coastal walks|Dublin~Trinity College~Historic campus and Book of Kells|Kerry~Ring of Kerry~Mountain roads and seaside villages
Israel|Jerusalem~Old City of Jerusalem~Historic quarters and religious landmarks|Southern District~Masada~Desert fortress above the Dead Sea|Haifa District~Bahá'í Gardens~Terraced gardens overlooking Haifa
Jamaica|Saint Ann~Dunn's River Falls~Terraced waterfall beside the sea|Portland~Blue Mountains~Coffee-growing slopes and forest trails|Westmoreland~Negril~Long beaches and sunset cliffs
Jordan|Ma'an~Petra~Rock-cut façades in sandstone canyons|Aqaba~Wadi Rum~Desert valleys and towering rock formations|Balqa~Dead Sea~Salt-rich water and desert shoreline
Kazakhstan|Almaty Region~Charyn Canyon~Red-rock canyon landscapes|Almaty Region~Kolsai Lakes~Mountain lakes and forest trails|Turkistan~Khoja Ahmed Yasawi Mausoleum~Timurid architecture and cultural heritage
Kenya|Narok~Maasai Mara~Savanna wildlife and seasonal migrations|Kajiado~Amboseli National Park~Elephants beneath Kilimanjaro views|Mombasa~Fort Jesus~Historic coastal fortress
Kiribati|Gilbert Islands~Tarawa~Atoll villages and lagoon scenery|Line Islands~Kiritimati~Coral atoll and birdlife|Phoenix Islands~Phoenix Islands Protected Area~Remote marine wilderness
Kuwait|Capital Governorate~Kuwait Towers~Landmark towers above the waterfront|Capital Governorate~Souq Al-Mubarakiya~Traditional market and local food|Al Asimah~Failaka Island~Archaeological sites and island history
Kyrgyzstan|Issyk-Kul~Lake Issyk-Kul~Mountain-ringed lake|Naryn~Song-Kul~Highland lake and summer pastures|Chuy~Ala Archa National Park~Alpine trails near Bishkek
Laos|Luang Prabang~Luang Prabang~Temples and riverside heritage|Luang Prabang~Kuang Si Falls~Turquoise pools and forest cascades|Champasak~Vat Phou~Ancient temple complex on a hillside
Latvia|Riga~Riga Old Town~Medieval lanes and Art Nouveau landmarks|Vidzeme~Gauja National Park~Forest trails and historic castles|Jūrmala~Jūrmala Beach~Baltic sands and wooden villas
Lebanon|Baalbek-Hermel~Baalbek~Monumental Roman temple ruins|Mount Lebanon~Jeita Grotto~Limestone caves and underground waterways|Mount Lebanon~Byblos~Ancient port and seaside old town
Lesotho|Maseru~Maletsunyane Falls~Waterfall near Semonkong|Mokhotlong~Sani Pass~Mountain road and highland views|Butha-Buthe~Ts'ehlanyane National Park~Alpine flora and valley trails
Liberia|Montserrado~Monrovia~Coastal capital and national history|Grand Cape Mount~Robertsport~Surf beaches and Lake Piso|Sinoe~Sapo National Park~Protected tropical rainforest
Libya|Tripolitania~Leptis Magna~Roman columns and coastal ruins|Tripolitania~Sabratha~Ancient theater overlooking the sea|Fezzan~Ghadames~Historic oasis town with covered lanes
Liechtenstein|Vaduz~Vaduz Castle~Hilltop royal residence viewed from outside|Triesenberg~Malbun~Alpine trails and winter sports|Balzers~Gutenberg Castle~Medieval castle on a rocky hill
Lithuania|Vilnius County~Vilnius Old Town~Baroque churches and historic streets|Vilnius County~Trakai Castle~Island castle in a lake|Klaipėda County~Curonian Spit~Dunes and coastal pine forests
Luxembourg|Luxembourg~Luxembourg Old Town~Fortifications and valley views|Vianden~Vianden Castle~Restored hilltop medieval castle|Echternach~Mullerthal~Sandstone trails and wooded gorges
Madagascar|Menabe~Avenue of the Baobabs~Towering trees along a rural road|Melaky~Tsingy de Bemaraha~Sharp limestone pinnacles|Diana~Nosy Be~Island beaches and marine life
Malawi|Southern Region~Lake Malawi National Park~Clear-water shores and freshwater fish|Southern Region~Mount Mulanje~Granite massif and hiking trails|Southern Region~Liwonde National Park~River wildlife and floodplains
Malaysia|Kuala Lumpur~Petronas Twin Towers~Skyline landmark and city views|Sabah~Kinabalu Park~Mountain forests and botanical diversity|Penang~George Town~Heritage streets and vibrant food culture
Maldives|North Malé Atoll~Malé~Markets and island-city landmarks|Baa Atoll~Hanifaru Bay~Marine life in a protected lagoon|Alif Dhaal Atoll~South Ari Atoll~Reefs and island beaches
Mali|Timbuktu~Timbuktu~Earthen mosques and manuscript heritage|Djenné~Great Mosque of Djenné~Monumental mud-brick architecture|Bandiagara~Bandiagara Escarpment~Cliff villages and cultural landscapes
Malta|Central Region~Valletta~Fortified capital and Baroque streets|Northern Region~Mdina~Walled city and quiet lanes|Gozo~Victoria and the Citadel~Hilltop fortress and island views
Marshall Islands|Majuro~Majuro Atoll~Lagoon scenery and island communities|Bikini~Bikini Atoll~Historic nuclear-test site and marine heritage|Arno~Arno Atoll~Beaches and traditional island life
Mauritania|Adrar~Chinguetti~Historic desert town and libraries|Adrar~Ouadane~Ancient caravan-town ruins|Dakhlet Nouadhibou~Banc d'Arguin National Park~Coastal wetlands and migratory birds
Mauritius|Rivière Noire~Le Morne Brabant~Mountain peninsula and lagoon views|Rivière Noire~Black River Gorges~Forested valleys and walking trails|Rivière Noire~Chamarel~Colored earth and waterfall scenery
Mexico|Yucatán~Chichén Itzá~Maya pyramids and ancient courts|Mexico City~Historic Center~Grand plazas and museums|Quintana Roo~Tulum~Clifftop ruins beside Caribbean beaches
Micronesia|Pohnpei~Nan Madol~Ancient stone city on tidal islets|Chuuk~Chuuk Lagoon~Historic wreck sites and reef waters|Yap~Stone Money Sites~Traditional villages and rai stones
Moldova|Chișinău~Chișinău~Parks, museums and city architecture|Orhei~Old Orhei~Cliffside monastery and river valley|Criuleni~Cricova~Underground wine cellars
Monaco|Monaco-Ville~Prince's Palace~Royal palace above the harbor|Monte Carlo~Casino Square~Belle Époque architecture and gardens|Monaco-Ville~Oceanographic Museum~Marine collections above the sea
Mongolia|Ulaanbaatar~Gandantegchinlen Monastery~Buddhist temples in the capital|Övörkhangai~Orkhon Valley~Steppe landscapes and historic sites|Ömnögovi~Gobi Desert~Sand dunes and dramatic desert cliffs
Montenegro|Kotor~Bay of Kotor~Medieval towns beneath coastal mountains|Žabljak~Durmitor National Park~Glacial lakes and alpine trails|Budva~Budva Old Town~Stone walls beside Adriatic beaches
Morocco|Marrakech-Safi~Marrakech~Medina lanes and Jemaa el-Fnaa|Fès-Meknès~Fes Medina~Historic workshops and old city streets|Drâa-Tafilalet~Erg Chebbi~Sahara dunes near Merzouga
Mozambique|Inhambane~Bazaruto Archipelago~Dunes, reefs and island beaches|Nampula~Island of Mozambique~Historic stone town and ocean views|Sofala~Gorongosa National Park~Wildlife and varied landscapes
Myanmar|Mandalay~Bagan~Ancient pagodas across an open plain|Shan~Inle Lake~Stilt villages and floating gardens|Yangon~Shwedagon Pagoda~Golden Buddhist landmark
Namibia|Hardap~Sossusvlei~Red dunes and desert pans|Kunene~Etosha National Park~Salt-pan scenery and wildlife|Erongo~Swakopmund~Coastal town between dunes and ocean
Nauru|Anibare~Anibare Bay~Palm-lined coast and reef scenery|Buada~Buada Lagoon~Inland lagoon surrounded by greenery|Aiwo~Command Ridge~High ground and wartime history
Nepal|Bagmati~Kathmandu Valley~Temples, stupas and royal squares|Gandaki~Pokhara~Lakeside scenery beneath the Annapurnas|Lumbini~Lumbini~Birthplace of the Buddha and monastery gardens
Netherlands|North Holland~Amsterdam~Canals and world-class museums|South Holland~Kinderdijk~Historic windmills and waterways|South Holland~Keukenhof~Seasonal tulip gardens
New Zealand|Otago~Queenstown~Lake adventures and alpine scenery|Southland~Milford Sound~Waterfalls and dramatic fjord cliffs|Bay of Plenty~Rotorua~Geothermal landscapes and Māori culture
Nicaragua|Granada~Granada~Colorful colonial streets and lake islands|León~León Cathedral~Historic cathedral and city rooftops|Rivas~Ometepe~Twin-volcano island in Lake Nicaragua
Niger|Agadez~Agadez~Earthen architecture and desert heritage|Agadez~Aïr Mountains~Saharan mountain scenery|Tillabéri~W National Park~Savanna landscapes and wildlife
Nigeria|Lagos~Lekki Conservation Centre~Wetlands and canopy walkway|Osun~Osun-Osogbo Sacred Grove~Sacred forest and Yoruba heritage|Cross River~Obudu Plateau~Highland scenery and mountain walks
North Korea|Pyongyang~Juche Tower~Monument above the Taedong River|Kaesong~Historic Monuments of Kaesong~Koryo-era heritage sites|Kangwon~Mount Kumgang~Granite peaks and mountain scenery
North Macedonia|Southwestern Region~Lake Ohrid~Lakeside churches and old town lanes|Skopje Region~Matka Canyon~Gorge, lake and monastery scenery|Pelagonia~Heraclea Lyncestis~Ancient ruins and mosaic floors
Norway|Vestland~Bergen~Bryggen wharf and mountain views|Møre og Romsdal~Geirangerfjord~Steep fjord cliffs and waterfalls|Nordland~Lofoten Islands~Fishing villages beneath rugged peaks
Oman|Muscat~Sultan Qaboos Grand Mosque~Grand architecture and landscaped courtyards|Ad Dakhiliyah~Nizwa Fort~Historic fortress and traditional souq|Ash Sharqiyah South~Wadi Shab~Canyon pools and hiking trails
Pakistan|Punjab~Lahore Fort~Mughal architecture and historic courtyards|Gilgit-Baltistan~Hunza Valley~Mountain villages and Karakoram views|Sindh~Mohenjo-daro~Ancient Indus Valley city remains
Palau|Koror~Rock Islands~Limestone islands and turquoise lagoons|Koror~Jellyfish Lake~Marine lake with distinctive jellyfish|Babeldaob~Badrulchau Stone Monoliths~Ancient basalt monuments
Palestine|Bethlehem~Church of the Nativity~Historic pilgrimage site|Jericho~Tell es-Sultan~Archaeological remains of ancient Jericho|Bethlehem~Battir~Terraced cultural landscape and ancient irrigation
Panama|Panamá~Panama Canal~Canal locks and maritime engineering|Panamá~Casco Viejo~Historic streets in Panama City|Bocas del Toro~Bocas del Toro~Caribbean islands and reef waters
Papua New Guinea|Central~Kokoda Track~Mountain trail and wartime history|Eastern Highlands~Goroka~Highland culture and seasonal festivals|Milne Bay~Milne Bay~Island scenery and marine life
Paraguay|Itapúa~Jesuit Missions of Trinidad~Historic mission ruins|Asunción~Asunción~Riverfront capital and colonial heritage|Paraguarí~Ybycuí National Park~Forest trails and waterfalls
Peru|Cusco~Machu Picchu~Inca citadel high in the Andes|Cusco~Sacred Valley~Terraces, villages and mountain views|Puno~Lake Titicaca~High-altitude lake and island communities
Philippines|Palawan~El Nido~Limestone cliffs and hidden lagoons|Bohol~Chocolate Hills~Rounded hills across an inland landscape|Ifugao~Banaue Rice Terraces~Mountain terraces and cultural heritage
Poland|Lesser Poland~Kraków Old Town~Historic square and Wawel Castle|Pomerania~Gdańsk~Colorful port-city architecture|Lesser Poland~Tatra National Park~Mountain lakes and alpine trails
Portugal|Lisbon~Belém Tower~Riverside monument and maritime history|Lisbon~Sintra~Palaces and forested hills|Faro~Algarve~Sea caves and golden coastal cliffs
Qatar|Doha~Museum of Islamic Art~Art collections beside the waterfront|Doha~Souq Waqif~Traditional market and cafés|Al Wakrah~Khor Al Adaid~Desert dunes meeting the sea
Romania|Brașov~Bran Castle~Medieval castle near the Carpathians|Sibiu~Sibiu Old Town~Historic squares and colorful houses|Tulcea~Danube Delta~Wetlands, waterways and birdlife
Russia|Saint Petersburg~Hermitage Museum~Art collections in the Winter Palace|Moscow~Red Square~Historic square and Saint Basil's Cathedral|Irkutsk~Lake Baikal~Deep freshwater lake and mountain scenery
Rwanda|Northern Province~Volcanoes National Park~Forested volcano slopes and gorilla habitat|Western Province~Lake Kivu~Lakeside scenery and island views|Southern Province~Nyungwe National Park~Rainforest trails and canopy walks
Saint Kitts and Nevis|Saint Kitts~Brimstone Hill Fortress~Hilltop fortress above the Caribbean|Saint Kitts~Basseterre~Historic capital and harbor streets|Nevis~Pinney's Beach~Sandy coastline beneath Nevis Peak
Saint Lucia|Soufrière~The Pitons~Twin volcanic peaks above the sea|Soufrière~Sulphur Springs~Geothermal pools and volcanic scenery|Gros Islet~Pigeon Island~Historic ruins and coastal trails
Saint Vincent and the Grenadines|Saint Vincent~La Soufrière~Volcanic mountain and island scenery|Grenadines~Tobago Cays~Reef lagoons and uninhabited islands|Grenadines~Bequia~Harbor villages and sandy beaches
Samoa|Upolu~To Sua Ocean Trench~Deep natural swimming pool|Savai'i~Alofaaga Blowholes~Ocean spray through volcanic rock|Upolu~Robert Louis Stevenson Museum~Historic home and tropical gardens
San Marino|City of San Marino~Guaita Tower~Medieval fortress on Mount Titano|City of San Marino~Cesta Tower~Hilltop tower and panoramic views|City of San Marino~Piazza della Libertà~Historic civic square and palace
São Tomé and Príncipe|Caué~Pico Cão Grande~Volcanic needle rising above rainforest|São Tomé~Obô Natural Park~Tropical forest and mountain scenery|Príncipe~Bom Bom~Island beaches and forested coast
Saudi Arabia|Al Madinah~Hegra~Ancient Nabataean rock-cut tombs|Riyadh~At-Turaif in Diriyah~Historic mud-brick architecture|Makkah Region~Historic Jeddah~Coral-stone houses and old town lanes
Senegal|Dakar~Gorée Island~Historic island and coastal heritage|Saint-Louis~Saint-Louis~Old island city and riverfront streets|Saint-Louis~Djoudj National Bird Sanctuary~Wetlands and migratory birds
Serbia|Belgrade~Belgrade Fortress~Historic walls above two rivers|Zlatibor~Tara National Park~Forested mountains and river viewpoints|Raška~Studenica Monastery~Medieval church art and architecture
Seychelles|Mahé~Morne Seychellois National Park~Forest trails and mountain views|Praslin~Vallée de Mai~Palm forest and coco de mer|La Digue~Anse Source d'Argent~Granite boulders and clear-water beaches
Sierra Leone|Western Area~Freetown~Historic capital and coastal scenery|Western Area~Tacugama Chimpanzee Sanctuary~Forest conservation and chimpanzees|Southern Province~Tiwai Island~River island with rainforest wildlife
Singapore|Central Area~Gardens by the Bay~Supertrees and botanical conservatories|Southern Islands~Sentosa~Island beaches and family attractions|Central Area~Singapore Botanic Gardens~Tropical gardens and orchid collections
Slovakia|Bratislava~Bratislava Castle~Hilltop landmark above the Danube|Prešov~High Tatras~Alpine peaks and glacial lakes|Prešov~Spiš Castle~Expansive medieval fortress ruins
Slovenia|Upper Carniola~Lake Bled~Island church and mountain scenery|Inner Carniola~Postojna Cave~Underground chambers and limestone formations|Coastal-Karst~Piran~Venetian-style streets beside the Adriatic
Solomon Islands|Guadalcanal~Honiara~Markets and wartime heritage|Western Province~Marovo Lagoon~Islands and coral-reef waters|Western Province~Gizo~Marine scenery and island communities
Somalia|Banaadir~Mogadishu~Historic coastal capital|Bari~Cal Madow~Mountain forests and rugged landscapes|Northwestern Somalia~Laas Geel~Ancient rock paintings
South Africa|Western Cape~Table Mountain~Plateau views above Cape Town|Mpumalanga~Kruger National Park~Savanna wildlife and safari landscapes|KwaZulu-Natal~Drakensberg~Mountain trails and rock-art heritage
South Korea|Seoul~Gyeongbokgung Palace~Royal courts and traditional architecture|Jeju~Jeju Island~Volcanic landscapes and coastal trails|North Gyeongsang~Gyeongju~Ancient royal tombs and Buddhist temples
South Sudan|Central Equatoria~Juba~Riverfront capital on the White Nile|Jonglei~Boma National Park~Savanna landscapes and migrating wildlife|Eastern Equatoria~Imatong Mountains~Highland forests and mountain scenery
Spain|Community of Madrid~Madrid~Royal palace and art museums|Catalonia~Sagrada Família~Gaudí's landmark basilica in Barcelona|Andalusia~Alhambra~Palaces and gardens above Granada
Sri Lanka|Central Province~Sigiriya~Ancient rock fortress|Central Province~Kandy~Temple of the Tooth and lakeside walks|Southern Province~Galle Fort~Walled coastal town and colonial lanes
Sudan|River Nile~Meroë Pyramids~Ancient pyramids in desert sands|Northern State~Jebel Barkal~Sacred mountain and temple ruins|Red Sea~Suakin~Historic coral-stone port remains
Suriname|Paramaribo~Paramaribo Historic Center~Wooden architecture and riverside heritage|Brokopondo~Brownsberg Nature Park~Rainforest trails and lake views|Sipaliwini~Central Suriname Nature Reserve~Protected tropical wilderness
Sweden|Stockholm~Gamla Stan~Old town lanes and royal landmarks|Norrbotten~Abisko National Park~Arctic mountains and northern skies|Gotland~Visby~Medieval walls and Baltic island charm
Switzerland|Bern~Jungfrau Region~Alpine railways and mountain panoramas|Valais~Zermatt~Village beneath the Matterhorn|Lucerne~Lake Lucerne~Lakeside scenery and historic bridges
Syria|Damascus~Old City of Damascus~Historic markets and religious architecture|Homs~Palmyra~Ancient desert-city ruins|Homs~Krak des Chevaliers~Medieval hilltop fortress
Tajikistan|Gorno-Badakhshan~Pamir Mountains~High-altitude roads and mountain valleys|Sughd~Iskanderkul~Turquoise lake beneath mountain peaks|Dushanbe~Dushanbe~Museums and landscaped city parks
Tanzania|Arusha~Serengeti National Park~Savanna wildlife and migrations|Arusha~Ngorongoro Crater~Wildlife within a vast volcanic caldera|Zanzibar~Stone Town~Historic streets and coastal architecture
Thailand|Bangkok~Grand Palace~Ornate royal buildings and temples|Chiang Mai~Doi Suthep~Hilltop temple and city views|Krabi~Railay Beach~Limestone cliffs and turquoise bays
Timor-Leste|Dili~Cristo Rei~Hilltop statue and coastal views|Atauro~Atauro Island~Coral reefs and island communities|Ainaro~Mount Ramelau~Mountain trails and sunrise vistas
Togo|Maritime~Lomé~Coastal markets and city landmarks|Kara~Koutammakou~Traditional tower-house landscapes|Plateaux~Kpalimé~Forest hills and nearby waterfalls
Tonga|Tongatapu~Ha'amonga 'a Maui~Ancient coral-stone trilithon|Vava'u~Vava'u Islands~Sailing waters and island beaches|Tongatapu~Mapu 'a Vaea Blowholes~Ocean spray along the rocky coast
Trinidad and Tobago|Port of Spain~Queen's Park Savannah~Historic houses and spacious parkland|Tobago~Pigeon Point~Palm-lined beach and clear water|Caroni~Caroni Bird Sanctuary~Mangroves and scarlet ibis
Tunisia|Tunis~Carthage~Ancient ruins beside the Mediterranean|Tunis~Sidi Bou Said~Blue-and-white hilltop village|Mahdia~El Jem Amphitheatre~Monumental Roman arena
Türkiye|Istanbul~Hagia Sophia~Historic domes and monumental architecture|Nevşehir~Cappadocia~Rock formations and cave settlements|İzmir~Ephesus~Ancient streets and the Library of Celsus
Turkmenistan|Ashgabat~Ashgabat~Monuments and city architecture|Mary~Ancient Merv~Ruins of a Silk Road city|Dashoguz~Kunya-Urgench~Historic minarets and mausoleums
Tuvalu|Funafuti~Funafuti Conservation Area~Reefs, lagoon and small islets|Funafuti~Fongafale~Island community and lagoon shoreline|Nanumea~Nanumea Atoll~Remote atoll and traditional island life
Uganda|Western Region~Bwindi Impenetrable National Park~Forest trails and gorilla habitat|Northern Region~Murchison Falls~Nile waters through a narrow gorge|Eastern Region~Jinja~River adventures near the Nile's source
Ukraine|Kyiv~Saint Sophia Cathedral~Historic mosaics and golden domes|Lviv~Lviv Old Town~Historic squares and ornate architecture|Zakarpattia~Carpathian Mountains~Forest trails and highland villages
United Arab Emirates|Dubai~Burj Khalifa~Skyline views from a landmark tower|Abu Dhabi~Sheikh Zayed Grand Mosque~White marble and grand courtyards|Sharjah~Heart of Sharjah~Restored heritage lanes and museums
United Kingdom|England~London~Royal landmarks and major museums|Scotland~Edinburgh~Castle and historic Royal Mile|Wales~Snowdonia (Eryri)~Mountain trails and lake scenery
Uruguay|Montevideo~Montevideo~Old town and waterfront promenade|Colonia~Colonia del Sacramento~Historic streets beside the Río de la Plata|Maldonado~Punta del Este~Beaches and seaside landmarks
Uzbekistan|Samarkand~Registan~Tiled madrasas around a grand square|Bukhara~Bukhara Old Town~Historic mosques and trading domes|Khorezm~Itchan Kala~Walled old city of Khiva
Vanuatu|Shefa~Port Vila~Harbor markets and island culture|Tafea~Mount Yasur~Active volcano on Tanna Island|Sanma~Champagne Beach~White sand and turquoise water
Vatican City|Vatican City~Saint Peter's Basilica~Monumental basilica and sacred art|Vatican City~Vatican Museums~Art collections and historic galleries|Vatican City~Sistine Chapel~Michelangelo's celebrated frescoes
Venezuela|Bolívar~Angel Falls~Towering waterfall in Canaima|Nueva Esparta~Margarita Island~Caribbean beaches and island towns|Mérida~Mérida Andes~Mountain villages and alpine scenery
Vietnam|Quảng Ninh~Ha Long Bay~Limestone islands and emerald waters|Quảng Nam~Hoi An Ancient Town~Lantern streets and heritage houses|Thừa Thiên Huế~Hue Imperial City~Royal citadel and historic monuments
Yemen|Sana'a~Old City of Sana'a~Traditional tower houses and decorated façades|Hadramaut~Shibam~Historic mud-brick high-rise town|Socotra~Socotra Island~Dragon blood trees and distinctive landscapes
Zambia|Southern Province~Victoria Falls~Vast waterfalls along the Zambezi|Eastern Province~South Luangwa National Park~River wildlife and safari landscapes|Central Province~Kafue National Park~Wide savannas and diverse wildlife
Zimbabwe|Matabeleland North~Victoria Falls~Waterfall viewpoints and rainforest trails|Masvingo~Great Zimbabwe~Ancient stone city ruins|Matabeleland North~Hwange National Park~Savanna wildlife and elephant herds`;

export const worldCountries: Country[] = highlights.split("\n").map((line) => {
  const [name = "", ...entries] = line.split("|");
  const regions: Country["regions"] = [];
  for (const entry of entries) {
    const [regionName = "", placeName = "", note = ""] = entry.split("~");
    let region = regions.find((r) => r.name === regionName);
    if (!region) { region = { name: regionName, places: [] }; regions.push(region); }
    region.places.push({ name: placeName, note });
  }
  return {
    id: name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
    name, regionLabel: "Region", regions,
  };
});
