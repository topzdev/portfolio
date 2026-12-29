import { awards, education, jobs } from "@/lib/data/career";
import { albums, photos } from "@/lib/data/photos";

/** The numbers under the map of /me, counted from what is on it. */
export const tripNumbers = [
  { label: "places", count: albums.length },
  { label: "islands", count: new Set(albums.map(({ island }) => island)).size },
  { label: "photos", count: photos.length },
];

/** In my own words. */
export const now = ["Studying automation", "Exploring local AI models", "Working with Blender", "Game development", "Planning to build my home server", "Planning to buy a MacBook"];

/** `lat` and `lng`: where its "Soon here" stands on the map. */
export const nextTrips = [
  { place: "Vietnam", lat: 11.9, lng: 108.4 },
  { place: "Thailand", lat: 13.8, lng: 100.5 },
  { place: "Hong Kong", lat: 22.35, lng: 114.15 },
];

/** Lying on the board, all of me. */
const ON_BOARD = ["bukidnon-2025-11-02-6", "camiguin-2025-11-04-6", "samal-2024-05-12-1", "el-nido-2025-05-17-4", "guimaras-2025-02-09-2", "iloilo-2025-02-09-13"];
export const boardPhotos = photos.filter(({ file }) => ON_BOARD.includes(file));

const [degree, ict] = education;
const [webdev, freelance] = jobs;
const years = (text: string) => text.match(/\d{4}/g)!.map(Number);

/** My story, oldest first, all from career.ts but the last. What starts in the same year stays in the order given here. */
export const story = [
  ...[ict, freelance].map((item) => ({ when: item.period, year: years(item.period)[0], title: item.title, at: "place" in item ? item.place : item.company })),
  ...awards.map(({ title, from, year }) => ({ when: year, year: years(year)[0], title, at: from })),
  ...[degree, webdev].map((item) => ({ when: item.period, year: years(item.period)[0], title: item.title, at: "place" in item ? item.place : item.company })),
  { when: "Current", year: Infinity, title: "Surviving", at: "" },
].sort((a, b) => a.year - b.year);
