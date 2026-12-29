import { albums, type Photo } from "@/lib/data/photos";

/** On these days I posted photos taken earlier, so the day in their names is not the day I was there. */
const POSTED = ["2023-05-12", "2023-11-28", "2024-06-18", "2024-11-09", "2025-02-09", "2025-05-31", "2025-07-06"];
/** The first day of a new trip right after another one. */
const NEW_TRIP = ["2026-05-16"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export type TripPhoto = Photo & { place: string; day: string; when: string };
/** `cover`: the photo of its first place that is on the map, or on another trip there its own first photo. */
export type Trip = { id: string; places: string[]; when: string; cover: string; photos: TripPhoto[] };
type Days = { from: string; to: string };

const dayOf = (file: string) => file.match(/\d{4}-\d\d-\d\d/)![0];
const isPosted = (day: string) => POSTED.includes(day);
const daysBetween = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 864e5;
const monthOf = (day: string) => `${MONTHS[+day.slice(5, 7) - 1]} ${day.slice(0, 4)}`;

/** "15–17 Apr 2023", or only the month when no day is known. */
export function span(days: string[]): string {
  const known = days.filter((day) => !isPosted(day)).sort();
  if (!known.length) return monthOf(days[0]);
  const [from, to] = [known[0], known.at(-1)!];
  if (from === to) return `${+from.slice(8)} ${monthOf(from)}`;
  if (from.slice(0, 7) === to.slice(0, 7)) return `${+from.slice(8)}–${+to.slice(8)} ${monthOf(to)}`;
  return `${+from.slice(8)} ${from.slice(0, 4) === to.slice(0, 4) ? monthOf(from).slice(0, 3) : monthOf(from)} – ${+to.slice(8)} ${monthOf(to)}`;
}

const byDay = albums
  .flatMap(({ place, photos }) => photos.map((photo) => ({ ...photo, place, day: dayOf(photo.file) })))
  .sort((a, b) => a.day.localeCompare(b.day));

const groups: (Days & { photos: typeof byDay })[] = [];
// Two days later is the same trip, and so is the same place a few days later.
for (const photo of byDay.filter(({ day }) => !isPosted(day))) {
  const last = groups.at(-1);
  const gap = last ? daysBetween(last.to, photo.day) : Infinity;
  if (last && !(gap && NEW_TRIP.includes(photo.day)) && (gap <= 2 || (gap <= 4 && last.photos.some(({ place }) => place === photo.place)))) {
    last.photos.push(photo);
    last.to = photo.day;
  } else groups.push({ from: photo.day, to: photo.day, photos: [photo] });
}
// Posted later: with the last trip to that place in the month before, or on its own.
for (const photo of byDay.filter(({ day }) => isPosted(day))) {
  const trip = groups.findLast(({ to, photos }) => daysBetween(to, photo.day) >= 0 && daysBetween(to, photo.day) <= 31 && photos.some(({ place }) => place === photo.place));
  if (trip) trip.photos.push(photo);
  else groups.push({ from: photo.day, to: photo.day, photos: [photo] });
}

const coverOf = (name: string, photos: Photo[]) => {
  const { file } = albums.find(({ place }) => place === name)!.photos[0];
  return photos.some((photo) => photo.file === file) ? file : photos[0].file;
};

/** Every trip, oldest first, made from the days in the names of the photos. */
export const trips: Trip[] = groups
  .sort((a, b) => a.from.localeCompare(b.from))
  .map(({ from, photos }) => {
    const places = [...new Set(photos.map(({ place }) => place))];
    const when = span(photos.map(({ day }) => day));
    return {
      id: `trip-${from}`,
      places,
      when,
      cover: coverOf(places[0], photos),
      photos: photos.map((photo) => ({ ...photo, when: isPosted(photo.day) ? when : span([photo.day]) })),
    };
  });

/** All photos of a place, over all my trips to it, and when I was there. */
export const visitsTo = (place: string) => {
  const own = trips.map(({ photos }) => photos.filter((photo) => photo.place === place)).filter((photos) => photos.length);
  return { photos: own.flat(), when: own.map((photos) => (photos.every(({ day }) => isPosted(day)) ? photos[0].when : span(photos.map(({ day }) => day)))) };
};

/** Where I went, in order, for the line on the map: each place once a trip. */
export const stops = trips.flatMap(({ places, when, photos }) => places.map((place) => ({ place, when, cover: coverOf(place, photos.filter((photo) => photo.place === place)) })));
