import { pictureUrl } from "../../lib/pictureUrl";

/** The still pictures of the 3D desk, drawn by `bun scripts/render-covers.mjs home`. The 3D takes their place, so each has the shape of one of its views. */
type Still = {
  name: "phone" | "tall" | "wide" | "ultra";
  /** Width divided by height. */
  shape: number;
  /** The first one that fits is used. The 3D has another view when the hero is higher than wide, and the hero is at least 36rem high on a narrow screen. */
  media?: string;
  /** How wide the picture is when it covers the hero, not how wide the screen is. */
  sizes: string;
  widths: number[];
};

export const STILLS: Still[] = [
  { name: "ultra", shape: 7 / 3, media: "(min-aspect-ratio: 7/3) and (min-width: 84rem)", sizes: "max(100vw, 233.3vh)", widths: [1920, 2560, 3440, 5120] },
  // The vh are rounded down: a hair over 1920 would get a 1080p screen the next file up. A phone with very small dots is fine with about two for each CSS pixel.
  { name: "wide", shape: 16 / 9, media: "(min-aspect-ratio: 1/1) and (min-width: 36rem)", sizes: "(max-width: 64rem) and (max-height: 36rem) and (min-resolution: 2.5dppx) 75vw, max(100vw, 177.7vh, 64rem)", widths: [1024, 1600, 1920, 2560, 3840] },
  // Narrower than this, my boi stands on the other corner of the monitor (fits in setup/home.ts).
  { name: "phone", shape: 0.588, media: "(max-aspect-ratio: 147/250)", sizes: "(max-width: 36rem) and (min-resolution: 2.5dppx) max(71vw, 41vh, 15rem), max(100vw, 58.8vh, 21.2rem)", widths: [540, 864, 1136, 2240] },
  { name: "tall", shape: 0.68, sizes: "(max-width: 36rem) and (min-resolution: 2.5dppx) max(71vw, 48vh, 17rem), max(100vw, 68vh, 24.5rem)", widths: [612, 816, 1224, 1632, 2048] },
];
/** The same for /setup, always at night: its files are called home-setup-…. Up to a shape of 2 its camera stays at one distance and beyond it stands further back (look in setup/scene.ts), so "wide" has to be exactly 2. The view is only 80% of a phone's height (.view in setup/setup.module.css). */
export const SETUP_STILLS: Still[] = [
  { name: "ultra", shape: 3, media: "(min-aspect-ratio: 2/1), (pointer: coarse) and (min-aspect-ratio: 8/5)", sizes: "max(100vw, 300vh)", widths: [1280, 1920, 2560, 3840] },
  { name: "wide", shape: 2, media: "(min-aspect-ratio: 6/5), (pointer: coarse) and (min-aspect-ratio: 1/1)", sizes: "max(100vw, 200vh)", widths: [1024, 1600, 1920, 2160, 2880, 3840] },
  { name: "tall", shape: 0.56, sizes: "(max-width: 36rem) and (min-resolution: 2.5dppx) max(71vw, 32vh), (max-width: 47.99rem) max(100vw, 45vh), max(100vw, 56vh)", widths: [540, 720, 816, 1224, 1632] },
];
type Look = "day" | "night" | "setup";
/** These sizes have no number in their name: the blog shows them too. */
const PLAIN = [816, 1600];

/** Its name in public. The page asks for stillUrl. */
export const stillFile = (look: Look, name: string, width: number) => `/desk/home-${look}-${name}${PLAIN.includes(width) ? "" : `-${width}`}.webp`;
export const stillUrl = (...still: Parameters<typeof stillFile>) => pictureUrl(stillFile(...still));
/** AVIF is much smaller. The WebP is for phones too old to read it. */
export const stillSet = (look: Look, { name, widths }: Still, type: "avif" | "webp") => widths.map((width) => `${stillUrl(look, name, width).replace("webp", type)} ${width}w`).join(", ");

const choices = (look: "day" | "night") => STILLS.map((still) => [still.media ?? "all", stillSet(look, still, "avif"), still.sizes]);
/** Runs before the page is drawn: asks for the one picture this visitor will see, because only the browser knows their theme. */
export const stillPreload = `(function(){var d=document,s=${JSON.stringify({ day: choices("day"), night: choices("night") })}[d.documentElement.classList.contains('dark')?'night':'day'].find(function(x){return matchMedia(x[0]).matches}),l=d.createElement('link');l.rel='preload';l.as='image';l.type='image/avif';l.fetchPriority='high';l.imageSizes=s[2];l.imageSrcset=s[1];d.head.appendChild(l)})();`;
