export type Photo = {
  /** public/photos/<file>.webp, and <file>-small.webp for the grid. Made by scripts/build-photos.ts. */
  file: string;
  /** What it shows, for screen readers. */
  alt: string;
};

/** `lat` and `lng`: the town or island, never closer than that. The first photo is the one on the map. */
export type Album = { place: string; island: string; lat: number; lng: number; photos: Photo[] };

/** My travel photos, by place. On the desk's phone and on the map of /me. */
export const albums: Album[] = [
  { place: "Coron", island: "Busuanga", lat: 12, lng: 120.2, photos: [
    { file: "coron-2", alt: "A blue lagoon with boats at a wooden walkway, seen from above" },
    { file: "coron-1", alt: "Outrigger boats between steep limestone cliffs under a blue sky" },
    { file: "coron-3", alt: "Swimming in a cave lit in blue and gold" },
    { file: "coron-4", alt: "A plane on the runway, three of us in a mirror, and Coron’s airport" },
    { file: "coron-5", alt: "A hotel lobby with a large wavy glass chandelier" },
    { file: "coron-6", alt: "Drinks with friends at a bar while a band plays" },
    { file: "coron-7", alt: "A hotel pool and deck with green hills behind" },
    { file: "coron-8", alt: "Paddling a clear kayak on green water below dark cliffs" },
    { file: "coron-9", alt: "A big group around a long table of food under a thatched roof" },
    { file: "coron-10", alt: "People bathing in a hot spring at dusk, with lanterns in the trees" },
    { file: "coron-11", alt: "Rocky green cliffs across deep blue water, seen from a boat" },
    { file: "coron-12", alt: "Me in a sun hat, looking over a turquoise bay to the mountains" },
    { file: "coron-13", alt: "Two boats on clear green water in front of forested hills" },
    { file: "coron-14", alt: "The hill with the cross and the Coron sign above the harbor" },
    { file: "coron-15", alt: "A woman cracking cashew nuts by hand" },
  ] },
  { place: "El Nido", island: "Palawan", lat: 11.18, lng: 119.39, photos: [
    { file: "el-nido-2", alt: "Limestone cliffs over dark water, seen from the front of a boat" },
    { file: "el-nido-1", alt: "The El Nido welcome arch over a street hung with colorful ribbons" },
    { file: "el-nido-3", alt: "A hotel and its pool among palm trees at night" },
    { file: "el-nido-4", alt: "Me with a big backpack in an airport hall" },
    { file: "el-nido-5", alt: "Three of us in sunglasses in a mirror" },
    { file: "el-nido-6", alt: "The Molave restaurant lit up at night" },
    { file: "el-nido-7", alt: "Me sitting on the front of a boat, with islands far behind" },
    { file: "el-nido-8", alt: "Green water between tall cliffs, with kayaks far away" },
    { file: "el-nido-9", alt: "Three photos of kayaking between the cliffs of a lagoon" },
    { file: "el-nido-10", alt: "A bar with woven lamps and blue and white tiles" },
    { file: "el-nido-11", alt: "The counter of a gelato shop and bistro" },
    { file: "el-nido-12", alt: "Checking in at the Isla Amara hotel with backpacks on" },
    { file: "el-nido-13", alt: "A hotel room with green leaves painted on the wall" },
    { file: "el-nido-14", alt: "A signpost with the names of shops next to a painted jeepney at night" },
    { file: "el-nido-15", alt: "Curry, rice and a mango drink on a full table" },
  ] },
  { place: "Puerto Princesa", island: "Palawan", lat: 9.74, lng: 118.74, photos: [
    { file: "puerto-princesa-1", alt: "Ropes and a bamboo ladder climbing to the light inside a cave" },
    { file: "puerto-princesa-2", alt: "The welcome sign of the Underground River among tropical trees" },
    { file: "puerto-princesa-3", alt: "Three photos of lit rocks inside a dark cave" },
    { file: "puerto-princesa-4", alt: "Burgers and fries on paper printed like a newspaper" },
    { file: "puerto-princesa-5", alt: "The Ugong Rock Adventures sign above pink and green plants" },
    { file: "puerto-princesa-6", alt: "Rough cave rock in a strip of daylight" },
    { file: "puerto-princesa-7", alt: "Joke posters and notices on the wall of a burger place" },
  ] },
  { place: "Cebu", island: "Cebu", lat: 10.32, lng: 123.89, photos: [
    { file: "cebu-2", alt: "Clear turquoise water and a bamboo pier at Sumilon Island" },
    { file: "cebu-1", alt: "Looking out over the city lights at night" },
    { file: "cebu-3", alt: "Tumalog Falls in Oslob, with people in the pool below" },
    { file: "cebu-4", alt: "Standing in green water in a red life vest, facing a waterfall" },
    { file: "cebu-5", alt: "Snorkeling next to a whale shark" },
    { file: "cebu-6", alt: "My action camera, suitcase and bag at the airport" },
    { file: "cebu-7", alt: "The Mactan-Cebu International Airport sign at night" },
    { file: "cebu-8", alt: "Me in sunglasses in the mirror of elevator doors" },
    { file: "cebu-9", alt: "A white tower with wavy balconies above dark trees" },
    { file: "cebu-10", alt: "Me in sunglasses and a floral shirt in front of green hills" },
    { file: "cebu-11", alt: "Me in a snorkel mask and life vest under water, thumbs up" },
    { file: "cebu-12", alt: "Me with open arms in the pool under Tumalog Falls" },
    { file: "cebu-13", alt: "Floating down a turquoise river between rock walls in Badian" },
  ] },
  { place: "Camiguin", island: "Camiguin", lat: 9.17, lng: 124.73, photos: [
    { file: "camiguin-1", alt: "A tall waterfall behind a stack of balanced stones" },
    { file: "camiguin-2", alt: "The big white cross of the Sunken Cemetery, standing in the sea" },
    { file: "camiguin-3", alt: "A blue and white ferry at the Port of Benoni" },
    { file: "camiguin-4", alt: "A brown and white dog with its paw on my lap" },
    { file: "camiguin-5", alt: "A blue snorkel mask and fins on dark sand by the waves" },
    { file: "camiguin-6", alt: "A path between mossy walls under tall trees" },
    { file: "camiguin-7", alt: "A painted map of Camiguin island" },
    { file: "camiguin-8", alt: "A souvenir stall with key rings, wood carvings and a misspelled sign" },
  ] },
  { place: "Bukidnon", island: "Mindanao", lat: 8.37, lng: 124.86, photos: [
    { file: "bukidnon-1", alt: "Green mountain ridges in the sun under a deep blue sky" },
    { file: "bukidnon-2", alt: "Me under the sign of Dahilayan Adventure Park" },
    { file: "bukidnon-3", alt: "Zip lines between tall pine trees in the mist" },
    { file: "bukidnon-4", alt: "My wrist with park bands, holding an action camera" },
    { file: "bukidnon-5", alt: "Beef with rice, salad and fruit next to an action camera" },
    { file: "bukidnon-6", alt: "Me sitting on the roof of a parked red car, with mountains behind" },
    { file: "bukidnon-7", alt: "Green mountains behind a big tree and a pond" },
    { file: "bukidnon-8", alt: "Me with my head down on a toilet in a bamboo hut, with a view of the valley" },
  ] },
  { place: "Cagayan de Oro", island: "Mindanao", lat: 8.48, lng: 124.65, photos: [
    { file: "cdo-1", alt: "A giant statue of Jesus above a garden, with the words Jesus I trust in you" },
    { file: "cdo-2", alt: "Me with a paddle on my shoulder next to a brown river and yellow rafts" },
    { file: "cdo-3", alt: "Four photos of a Filipino restaurant: the food, two paintings and me" },
    { file: "cdo-4", alt: "Four photos of a cafe: old bicycles, iced coffee, framed art and the bar" },
    { file: "cdo-5", alt: "A busy night market with a fruit shake stall" },
    { file: "cdo-6", alt: "Four photos of a seafood place: its sign, a tray of shrimp, a bib and the tables" },
    { file: "cdo-7", alt: "Me in a sun hat with a big backpack, flexing in a mirror" },
    { file: "cdo-8", alt: "The counter of Milestone Coffee" },
  ] },
  { place: "Iloilo", island: "Panay", lat: 10.7, lng: 122.56, photos: [
    { file: "iloilo-1", alt: "The Iloilo sign in front of a long bronze mural and palm trees" },
  ] },
  { place: "Boracay", island: "Boracay", lat: 11.97, lng: 121.92, photos: [
    { file: "boracay-1", alt: "Friends in a circle, looking down at the camera" },
  ] },
  { place: "Puerto Galera", island: "Mindoro", lat: 13.5, lng: 120.95, photos: [
    { file: "puerto-galera-1", alt: "The Port of Puerto Galera, seen from a ferry" },
  ] },
  { place: "Batangas", island: "Luzon", lat: 13.76, lng: 121.06, photos: [
    { file: "batangas-1", alt: "Free diving in deep blue water with white fins" },
  ] },
  { place: "Laguna", island: "Luzon", lat: 14.27, lng: 121.46, photos: [
    { file: "laguna-1", alt: "A waterfall coming down a rock wall into a dark pool" },
    { file: "laguna-2", alt: "Tall halo-halo and purple rice cake on a banana leaf" },
    { file: "laguna-3", alt: "Iced coffees with friends around a small table outside" },
    { file: "laguna-4", alt: "Sitting in a big cave where sunlight falls in from above" },
    { file: "laguna-5", alt: "Three photos of me in a red helmet in a cave with water" },
  ] },
  { place: "Rizal", island: "Luzon", lat: 14.5, lng: 121.29, photos: [
    { file: "rizal-2", alt: "Four domes of fried rice with eggs, chicken and vegetables" },
    { file: "rizal-1", alt: "Three motorcycles parked under a blue sky" },
    { file: "rizal-3", alt: "Three of us in front of a waterfall and a green pool" },
  ] },
  { place: "Baguio", island: "Luzon", lat: 16.41, lng: 120.6, photos: [
    { file: "baguio-1", alt: "Friends on pedal go-karts" },
  ] },
];

/** All of them in the order of the albums, for the viewer. */
export const photos = albums.flatMap(({ place, photos }) => photos.map((photo) => ({ ...photo, place })));
