import { projectPH } from "@/lib/data/philippinesMap";
import type { Album } from "@/lib/data/photos";

/** All that is drawn, in the map points of the Philippines (public/south-east-asia.svg). */
export const MAP = { left: -830, top: -230, width: 1400, height: 1000 };
/** The Philippines, which public/map-philippines.webp shows more closely. */
export const DETAIL = { left: -20, top: -10, width: 350, height: 540 };
/** What the map opens with: from Bangkok to well past the Philippines. */
export const HOME = { left: -520, top: -112, width: 1060, height: 663 };

/** Zoom (1 is how the map opens) and the map point in the top left corner. */
export type View = { k: number; x: number; y: number };
/** The size of the map on the screen, in pixels. */
export type Frame = { width: number; height: number };
export type Pin = Album & { x: number; y: number };

/** Splits every pair of places also on the map of a small phone (scripts/check-photos.ts). */
export const MAX_ZOOM = 27;
/** From here on the islands have their names, and no longer the countries. */
export const CLOSE = 1.9;
/** Pins closer than this many pixels become one. */
const APART = 56;

export const pinsOf = <T extends { lat: number; lng: number }>(places: T[]) => places.map((place) => ({ ...place, ...projectPH(place.lat, place.lng) }));

const between = (low: number, value: number, high: number) => Math.min(high, Math.max(low, value));

/** Pixels for one map point. */
export const scaleOf = ({ width, height }: Frame, k: number) => Math.max(width / HOME.width, height / HOME.height) * k;

/** Never past the edges of the map. */
export function clampView({ k, x, y }: View, frame: Frame): View {
  const zoom = between(1, k, MAX_ZOOM);
  const scale = scaleOf(frame, zoom);
  return { k: zoom, x: between(MAP.left, x, MAP.left + MAP.width - frame.width / scale), y: between(MAP.top, y, MAP.top + MAP.height - frame.height / scale) };
}

/** A frame of another shape is filled by less of HOME, with the Philippines in the middle as far as that goes. */
export function homeOf(frame: Frame): View {
  const scale = scaleOf(frame, 1);
  return { k: 1, x: between(HOME.left, 160 - frame.width / scale / 2, HOME.left + HOME.width - frame.width / scale), y: HOME.top + (HOME.height - frame.height / scale) / 2 };
}

/** Zoomed to `k`, with the map point `from` now at the same place on the screen as `to` was (both as map points of `view`). */
export function zoomAt(view: View, k: number, frame: Frame, from: { x: number; y: number }, to = from): View {
  const zoom = between(1, k, MAX_ZOOM);
  const kept = view.k / zoom;
  return clampView({ k: zoom, x: from.x - (to.x - view.x) * kept, y: from.y - (to.y - view.y) * kept }, frame);
}

/** The pins at this zoom, each a group of one or more places. */
export function groupPins(pins: Pin[], k: number, frame: Frame): Pin[][] {
  const apart = APART / scaleOf(frame, k);
  const groups: Pin[][] = [];
  for (const pin of pins) {
    const near = groups.find(([first]) => Math.hypot(first.x - pin.x, first.y - pin.y) < apart);
    if (near) near.push(pin);
    else groups.push([pin]);
  }
  return groups;
}

/** The middle of a group. */
export const middleOf = (group: Pin[]) => ({ x: group.reduce((sum, pin) => sum + pin.x, 0) / group.length, y: group.reduce((sum, pin) => sum + pin.y, 0) / group.length });

/** How many times its first size each group's photo is: it grows with the zoom, but not over the nearest other one. */
export function growthOf(groups: Pin[][], k: number, frame: Frame): number[] {
  const middles = groups.map(middleOf);
  return middles.map(({ x, y }, i) => {
    const near = Math.min(...middles.map((other, j) => (i === j ? Infinity : Math.hypot(other.x - x, other.y - y)))) * scaleOf(frame, k);
    return between(1, near / (APART * 1.15), Math.min(3, k ** 0.45));
  });
}

type Point = { x: number; y: number };
/** How close the map is at a stop of my trips. */
const AT_STOP = 6;
/** How far down the picture what travels is: the photo of a stop stands above it. */
const DOWN = 0.62;

/** What a view looks at and its zoom. */
const cameraOf = ({ k, x, y }: View, frame: Frame) => ({ k, x: x + frame.width / scaleOf(frame, k) / 2, y: y + (frame.height / scaleOf(frame, k)) * DOWN });

/** On the way to a stop: over what travels there, further away in the middle of a long way. `from` is the stop before it, or what the map showed. */
export function tripView(from: Point | View, to: Point, part: number, frame: Frame): View {
  const start = "k" in from ? cameraOf(from, frame) : { ...from, k: AT_STOP };
  const way = Math.hypot(to.x - start.x, to.y - start.y);
  const near = Math.min(start.k, AT_STOP);
  const both = between(1, (0.6 * Math.min(frame.width, frame.height)) / (way * scaleOf(frame, 1) || 1), near); // shows both ends
  const k = start.k ** (1 - part) * AT_STOP ** part * (both / near) ** Math.sin(Math.PI * part);
  const scale = scaleOf(frame, k);
  return clampView({ k, x: start.x + (to.x - start.x) * part - frame.width / scale / 2, y: start.y + (to.y - start.y) * part - (frame.height / scale) * DOWN }, frame);
}

/** Shows a group with some room around it. */
export function fitGroup(group: Pin[], frame: Frame): View {
  const [xs, ys] = [group.map(({ x }) => x), group.map(({ y }) => y)];
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const [wide, high] = [Math.max(...xs) - left, Math.max(...ys) - top];
  const one = scaleOf(frame, 1);
  const k = between(1, 0.6 / Math.max((wide * one) / frame.width, (high * one) / frame.height, 0.001), MAX_ZOOM);
  const scale = scaleOf(frame, k);
  return clampView({ k, x: left + wide / 2 - frame.width / scale / 2, y: top + high / 2 - frame.height / scale / 2 }, frame);
}
