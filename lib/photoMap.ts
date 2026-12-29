import { PH_VIEWBOX, projectPH } from "@/lib/data/philippinesMap";
import type { Album } from "@/lib/data/photos";

const { width: W, height: H } = PH_VIEWBOX;
/** Zoom (1 is the whole country) and the map point in the top left corner. */
export type View = { k: number; x: number; y: number };
export type Pin = Album & { x: number; y: number };

export const WHOLE: View = { k: 1, x: 0, y: 0 };
/** Splits every pair of places also on a 280px wide map (scripts/check-photos.ts). */
export const MAX_ZOOM = 9;
/** Pins closer than this many pixels become one. */
const APART = 54;

export const pinsOf = (albums: Album[]): Pin[] => albums.map((album) => ({ ...album, ...projectPH(album.lat, album.lng) }));

const between = (low: number, value: number, high: number) => Math.min(high, Math.max(low, value));

/** Never past the edges of the map. */
export function clampView({ k, x, y }: View): View {
  const zoom = between(1, k, MAX_ZOOM);
  return { k: zoom, x: between(0, x, W - W / zoom), y: between(0, y, H - H / zoom) };
}

/** Zoomed to `k`, with the map point `from` now at the same place on the screen as `to` was (both as map points of `view`). */
export function zoomAt(view: View, k: number, from: { x: number; y: number }, to = from): View {
  const zoom = between(1, k, MAX_ZOOM);
  const kept = view.k / zoom;
  return clampView({ k: zoom, x: from.x - (to.x - view.x) * kept, y: from.y - (to.y - view.y) * kept });
}

/** The pins at this zoom, each a group of one or more places. `width` is the map's, in pixels. */
export function groupPins(pins: Pin[], k: number, width: number): Pin[][] {
  const scale = (k * width) / W;
  const groups: Pin[][] = [];
  for (const pin of pins) {
    const near = groups.find(([first]) => Math.hypot(first.x - pin.x, first.y - pin.y) * scale < APART);
    if (near) near.push(pin);
    else groups.push([pin]);
  }
  return groups;
}

/** Shows a group with some room around it. */
export function fitGroup(group: Pin[]): View {
  const [xs, ys] = [group.map(({ x }) => x), group.map(({ y }) => y)];
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const [wide, high] = [Math.max(...xs) - left, Math.max(...ys) - top];
  const k = between(1, 0.6 / Math.max(wide / W, high / H, 0.001), MAX_ZOOM);
  return clampView({ k, x: left + wide / 2 - W / k / 2, y: top + high / 2 - H / k / 2 });
}
