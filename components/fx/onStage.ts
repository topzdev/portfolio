/** The places at the edge of a section where he does something (Peek.tsx). */
export type Spot = "projects" | "skills" | "music" | "testimonials" | "contact";
/** Where "Ask me" is (ChatGuy.tsx). "out" is not on the screen: someone else is him there, or the hero asks already. */
export type Place = "out" | "corner" | Spot;

/** How a spot is on the screen: whether anything of it is, and how much is clear of the header, the bottom and the music player. */
export type View = { name: Spot; seen: boolean; clear: number };

/** Where he belongs, so that there is one of him at a time. He only sets off for a section when the page is still. */
export function nextPlace({ at, claimed, corner, open, still, spots }: { at: Place; claimed: boolean; corner: boolean; open: boolean; still: boolean; spots: View[] }): Place {
  if (claimed) return "out"; // About me and the footer have their own of him
  const here = spots.find(({ name }) => name === at);
  if (here?.seen && (open || !still || here.clear >= 0.5)) return here.name;
  if (still && !open) {
    const [best] = spots.filter(({ clear }) => clear >= 0.75).sort((a, b) => b.clear - a.clear);
    if (best) return best.name;
  }
  return corner && !open ? "corner" : "out";
}

/** He teleports to and from the sections where only half of him is drawn, and flies to the others. */
export const teleports = (from: Place, to: Place) => [from, to].some((place) => place === "projects" || place === "skills" || place === "testimonials");

/** One of the three poses he teleports in (`teleport` in scenes.ts), never the same one twice in a row. */
export const anotherPose = (last: number, random = Math.random()) => (last < 0 ? Math.floor(random * 3) : (last + 1 + Math.floor(random * 2)) % 3);

/** The ways he gets somewhere: when he teleports, when he flies off, and to a section he does not teleport to. The first half of each needs nothing new. */
const WAYS = { teleport: ["blink", "portal"], leave: ["fly", "armor"], visit: ["fly", "rope", "armor", "web"] } as const;
export type Way = (typeof WAYS)[keyof typeof WAYS][number];
/** One of them. The new ones only once the page has loaded. */
export function anyWay<Trip extends keyof typeof WAYS>(trip: Trip, random = Math.random(), loaded = document.readyState === "complete"): (typeof WAYS)[Trip][number] {
  const ways = WAYS[trip];
  return ways[Math.floor((random * ways.length) / (loaded ? 1 : 2))];
}

export const spots = new Map<Spot, HTMLElement>();
const claims = new Map<HTMLElement, "about" | "lift">();
const listeners = new Set<() => void>();
let guyIsOut = false;
const tell = () => listeners.forEach((listener) => listener());

/** Calls `listener` when any of this changes. Returns how to stop that. */
export const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

export function addSpot(name: Spot, element: HTMLElement) {
  spots.set(name, element);
  tell();
  return () => {
    spots.delete(name);
    tell();
  };
}

/** About me or the footer says that he is there, or about to come. "Ask me" leaves then. */
export function claim(element: HTMLElement, who: "about" | "lift", on: boolean): void {
  if (on === claims.has(element)) return;
  if (on) claims.set(element, who);
  else claims.delete(element);
  tell();
}

export const claimed = () => claims.size > 0;
/** The one in the footer, while he is on the screen. */
export const lifter = () => [...claims].find(([, who]) => who === "lift")?.[0];

/** Whether "Ask me" himself is on the screen. */
export const isGuyHere = () => !guyIsOut;
export function setGuyHere(here: boolean): void {
  if (here !== guyIsOut) return;
  guyIsOut = !here;
  tell();
}
