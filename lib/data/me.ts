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

export const nextTrips = ["Vietnam", "Thailand", "Hong Kong"];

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
