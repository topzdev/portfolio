/** Shown on /me and given to the AI assistant. One with a `photo` (lib/data/photos.ts) gets its own card. */
export const hobbies: { name: string; note: string; photo?: string }[] = [
  { name: "Gaming", note: "" },
  { name: "Building PCs and tech", note: "" },
  { name: "Travel and the outdoors", note: "" },
  { name: "Motorcycle riding", note: "Honda ADV 160", photo: "baguio-2023-11-28-2" },
  { name: "3D printing", note: "Planning to get into it" },
];

export type Place = { name: string; region: string; note: string; lat: number; lng: number };

/** Suggestions for a next trip. These are not a list of places already visited. */
export const places: Place[] = [
  { name: "Batanes", region: "Batanes", note: "Rolling hills and stone houses", lat: 20.45, lng: 121.97 },
  { name: "Vigan", region: "Ilocos Sur", note: "Cobbled streets and old houses", lat: 17.57, lng: 120.39 },
  { name: "Sagada", region: "Mountain Province", note: "Caves, pine trees and cold mornings", lat: 17.08, lng: 120.9 },
  { name: "San Juan", region: "La Union", note: "Surf and coffee", lat: 16.67, lng: 120.33 },
  { name: "Coron", region: "Palawan", note: "Lakes, reefs and shipwrecks", lat: 12.0, lng: 120.2 },
  { name: "El Nido", region: "Palawan", note: "Limestone cliffs and lagoons", lat: 11.2, lng: 119.42 },
  { name: "Moalboal", region: "Cebu", note: "Swimming beside the sardine run", lat: 9.95, lng: 123.4 },
  { name: "Siquijor", region: "Siquijor", note: "Waterfalls and quiet roads", lat: 9.2, lng: 123.52 },
  { name: "Siargao", region: "Surigao del Norte", note: "Surf, palms and island hopping", lat: 9.8, lng: 126.13 },
  { name: "Camiguin", region: "Camiguin", note: "Volcanoes and hot springs", lat: 9.17, lng: 124.73 },
  { name: "Mount Apo", region: "Davao", note: "The country’s highest peak", lat: 6.99, lng: 125.27 },
];
