export type Photo = {
  /** public/photos/<file>.webp, and <file>-small.webp for the grid. Made by scripts/build-photos.ts. */
  file: string;
  /** What it shows, for screen readers. */
  alt: string;
};

/** My travel photos, by place. */
export const albums: { place: string; photos: Photo[] }[] = [
  { place: "Coron", photos: [
    { file: "coron-1", alt: "Tour boats between steep limestone cliffs under a blue sky" },
    { file: "coron-2", alt: "A blue lagoon with boats at a wooden walkway, seen from above" },
    { file: "coron-3", alt: "Swimming in a cave lit in blue and gold" },
  ] },
  { place: "El Nido", photos: [
    { file: "el-nido-1", alt: "The El Nido welcome arch over a street hung with colorful ribbons" },
    { file: "el-nido-2", alt: "Limestone cliffs over dark water, seen from the front of a boat" },
    { file: "el-nido-3", alt: "A hotel and its pool among palm trees at night" },
  ] },
  { place: "Puerto Princesa", photos: [
    { file: "puerto-princesa-1", alt: "Ropes and a bamboo ladder climbing to the light inside a cave" },
  ] },
  { place: "Cebu", photos: [
    { file: "cebu-1", alt: "Looking out over the city lights at night" },
    { file: "cebu-2", alt: "Clear turquoise water and a bamboo pier at Sumilon Island" },
    { file: "cebu-3", alt: "Tumalog Falls in Oslob, with people in the pool below" },
    { file: "cebu-4", alt: "Standing in green water in a red life vest, facing a waterfall" },
    { file: "cebu-5", alt: "Snorkeling next to a whale shark" },
  ] },
  { place: "Camiguin", photos: [
    { file: "camiguin-1", alt: "A tall waterfall behind a stack of balanced stones" },
    { file: "camiguin-2", alt: "The big white cross of the Sunken Cemetery, standing in the sea" },
  ] },
  { place: "Bukidnon", photos: [
    { file: "bukidnon-1", alt: "Green mountain ridges in the sun under a deep blue sky" },
  ] },
  { place: "Cagayan de Oro", photos: [
    { file: "cdo-1", alt: "A giant statue of Jesus above a garden, with the words Jesus I trust in you" },
  ] },
  { place: "Iloilo", photos: [
    { file: "iloilo-1", alt: "The Iloilo sign in front of a long bronze mural and palm trees" },
  ] },
  { place: "Puerto Galera", photos: [
    { file: "puerto-galera-1", alt: "The Port of Puerto Galera, seen from a ferry" },
  ] },
  { place: "Laguna", photos: [
    { file: "laguna-1", alt: "A waterfall coming down a rock wall into a dark pool" },
  ] },
  { place: "Batangas", photos: [
    { file: "batangas-1", alt: "Free diving in deep blue water with white fins" },
  ] },
  { place: "Baguio", photos: [
    { file: "baguio-1", alt: "Friends on pedal go-karts" },
  ] },
  { place: "Boracay", photos: [
    { file: "boracay-1", alt: "Friends in a circle, looking down at the camera" },
  ] },
];

/** All of them in the order of the albums, for the viewer. */
export const photos = albums.flatMap(({ place, photos }) => photos.map((photo) => ({ ...photo, place })));
