"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { flushSync } from "react-dom";
import { usePathname } from "next/navigation";
import { afterLoad } from "@/components/fx/afterLoad";
import { anotherPose, anyWay, claimed, lifter, nextPlace, setGuyHere, spots, subscribe, teleports, type Place, type Spot, type Way } from "@/components/fx/onStage";
import heads from "@/components/fx/heads.json";
import outlines from "@/components/fx/outlines.json";
import { all, changes, COME, DANCE_IN, DANCE_OUT, FRAME, GAZE, gazeAt, GO, LIFT_OFF, NOD_OFF, pictureAt, playScene, REACTIONS, SCENES, tween, type Reaction, type Scene } from "@/components/fx/scenes";
import { Icon } from "@/components/icons/Icons";
import { useMusic } from "@/components/providers/MusicProvider";
import { pictureUrl } from "@/lib/pictureUrl";
import { cn, prefersReducedMotion } from "@/lib/utils";
import styles from "./ChatGuy.module.css";

type Sheet = keyof typeof SCENES;
const { size, still } = SCENES.corner;
const ASK = "Ask me";

/** Where he can be, the best first. */
const PLACES = ["", "small", "left", "left small"];
/** What he must not cover: whatever takes a click, the music player, and him elsewhere, with the legs he walks on. */
const IN_THE_WAY = 'a[href], button, input, textarea, select, summary, [aria-label="Music player"], [data-state="walking"] :is(canvas, [aria-hidden])';

/** How much of each place in `places` would be on top of one of those, in square pixels. */
function covered(guy: HTMLElement, places = PLACES): number[] {
  const others = [...document.querySelectorAll<HTMLElement>(IN_THE_WAY)]
    .filter((other) => !guy.contains(other) && other !== guy && !other.closest("[inert], [data-dock]") && (other.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }) ?? true))
    .map((other) => {
      const { left, right, top, bottom, width } = other.getBoundingClientRect();
      // Walking, he is much narrower than the box he is drawn in.
      const walker = other.closest('[data-state="walking"]');
      const air = walker ? width * 0.2 : 0;
      // Without an edge to step past, the line under About hides his legs.
      const spot = walker?.parentElement;
      const floor = spot && !spot.style.getPropertyValue("--edge") ? spot.getBoundingClientRect().bottom : bottom;
      return { left: left + air, right: right - air, top, bottom: Math.min(bottom, floor) };
    })
    .filter((box) => box.right > box.left && box.bottom > box.top);
  // On a phone he is one size: something is nearly always under him there, and he was small most of the time.
  const phone = window.matchMedia("(width < 40rem), (width < 80rem) and (height < 32rem)").matches;
  const now = guy.dataset.place ?? "";
  const areas = places.map((place) => {
    if (phone && place.endsWith("small")) return Infinity;
    guy.dataset.place = place;
    const box = guy.getBoundingClientRect();
    const bubble = guy.lastElementChild as HTMLElement;
    // The small music player floats at the bottom, on the left or from side to side. Its top is his floor: he stands on it, on the left.
    const dock = document.querySelector<HTMLElement>("[data-dock]");
    const floor = dock?.offsetTop ?? window.innerHeight; // not moved by the card's way in
    const [x, y] = [box.left + bubble.offsetLeft - bubble.offsetWidth / 2, box.top + bubble.offsetTop];
    // His own shape in the picture, and the bubble. Offsets leave out its pop.
    const mine = [[box.left + box.width * 0.05, box.top + box.height * 0.08, box.left + box.width * 0.8, floor], [x, y, x + bubble.offsetWidth, y + bubble.offsetHeight]];
    let area = 0;
    for (const [left, top, right, bottom] of mine) {
      for (const other of others) area += Math.max(0, Math.min(right, other.right) - Math.max(left, other.left)) * Math.max(0, Math.min(bottom, other.bottom, floor) - Math.max(top, other.top));
    }
    return dock && !place.startsWith("left") ? Infinity : area;
  });
  guy.dataset.place = now;
  return areas;
}

const onLeft = (place: number) => PLACES[place].startsWith("left");

/** The first free place on the side of `at`, or else the least covered one there. */
function onSideOf(at: number, areas: number[]) {
  const near = areas.map((_, i) => i).filter((i) => onLeft(i) === onLeft(at));
  return near.reduce((best, i) => (areas[i] < areas[best] ? i : best));
}

const sheetOf = (name: Sheet) => pictureUrl(`/desk/peek-${name}.webp`);
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const between = (from: number, to: number) => from + Math.random() * (to - from);
const pictures = new Map<Sheet, { picture: HTMLImageElement; there: Promise<void> }>(); // kept, so that each is unpacked once and not every time he is back
const load = (name: Sheet) => {
  let one = pictures.get(name);
  if (!one) {
    const picture = new Image();
    picture.src = sheetOf(name);
    one = { picture, there: picture.decode() };
    pictures.set(name, one);
    one.there.catch(() => pictures.delete(name)); // the next one tries again
  }
  return one.there;
};
let portal: typeof import("@/components/fx/portal").portal | undefined;
const loadPortal = () => import("@/components/fx/portal").then((module) => { portal = module.portal; });

/** What the bubble is over in a picture: his head, or his hands where they are up over it. How far that is from the left, and above the edge, in metres. While he looks around or flexes it stays where it is. */
function headAt(name: Sheet, frame: number) {
  const [sheet, at] = name === "gaze" || name === "antics" ? (["corner", still] as const) : [name, frame];
  const [x, y] = heads[sheet][at];
  const hands = sheet === "contact" ? 0.06 : (sheet === "fly" || sheet === "armor") && at > 1 ? FLY.above : -Infinity;
  return { x: x * SCENES[sheet].size.width, y: Math.max(y, hands) };
}

/** Puts the bubble over his head in one picture of a sheet. */
function label(actor: HTMLElement, name: Sheet, frame: number) {
  const { x, y } = headAt(name, frame);
  const bubble = actor.parentElement!.lastElementChild as HTMLElement;
  const under = name === "skills" || name === "web"; // upside down
  Object.assign(bubble.style, {
    left: `calc(${x} * var(--m) + var(--nudge, 0px))`,
    top: under ? `calc(${SCENES[name].size.above - y} * var(--m) + 0.5rem)` : "",
    bottom: under ? "auto" : `calc(${y} * var(--m) + 0.5rem)`,
  });
}

let sway = [0, 0]; // how far the bubble goes to the left and right of its place in what he does now, in pixels

/** Moves the bubble to the side as far as it would be off the screen there. */
function keepIn(actor: HTMLElement) {
  const button = actor.parentElement!;
  const bubble = button.lastElementChild as HTMLElement;
  bubble.style.removeProperty("--nudge");
  const left = button.getBoundingClientRect().left + bubble.offsetLeft - bubble.offsetWidth / 2;
  const nudge = Math.max(10 - sway[0], Math.min(left, document.documentElement.clientWidth - bubble.offsetWidth - 10 - sway[1])) - left; // it gets bigger for a moment as it pops up
  if (nudge) bubble.style.setProperty("--nudge", `${nudge}px`);
}

/** Puts one picture of a sheet on him. */
function show(actor: HTMLElement, name: Sheet, frame: number) {
  label(actor, name, frame);
  Object.assign(actor.style, { backgroundImage: `url(${sheetOf(name)})`, backgroundSize: `${all(SCENES[name]) * 100}% 100%`, backgroundPositionX: pictureAt(SCENES[name], frame) });
}

const FLY = SCENES.fly.size;
/** Where a picture of him flying is: its left top corner, and how big a metre of his is. */
type Box = { x: number; y: number; m: number };
/** What he comes down on: where it is in the width of the picture, and how far it goes on below it, in metres. The thread ends in his hands. */
const LINES = { rope: { x: 0.76, below: 0.2 }, web: { x: 0.5, below: -1.2 } };
const HEAD = 0.34; // how high his head is, with his hair, in metres
const PAUSE = 250; // how long the page has to be still before he sets off
const QUIET = 45_000; // how long nobody has to touch the page before he nods off

/** What he does at a section for as long as he is there: his scene without the way in and out, and a rest. */
const stay = ({ play }: Scene) => [...play.slice(COME.length, -GO.length), ...Array.from({ length: 30 }, () => 6), 7, 7];

/** On the page, where he is flying as he comes to one of the sections he flies to, or leaves it. */
function flyingAt(name: Spot): Box {
  const { left, top, width } = spots.get(name)!.getBoundingClientRect();
  const m = width / SCENES[name].size.width;
  const edge = top + SCENES[name].size.above * m;
  const x = left + (width - FLY.width * m) / 2;
  const y = name === "music" ? top - 0.4 * m : edge - 0.15 * m; // his head stays where it is, or his fist is at the line
  return { x: x + window.scrollX, y: y + window.scrollY, m };
}

/** The pages he comes along to. */
const PAGES = ["/me", "/blog"];

const isSpot = (place: Place): place is Spot => place !== "corner" && place !== "out";

/** The keyframes of a flight that ends in `to`, in a bow. */
function flight(from: Box, to: Box) {
  const top = Math.min(from.y, to.y) - Math.min(90, Math.abs(from.x - to.x) * 0.2 + 20);
  return Array.from({ length: 25 }, (_, i) => {
    const t = i / 24;
    const go = t * t * (3 - 2 * t);
    const y = (1 - go) ** 2 * from.y + 2 * go * (1 - go) * top + go * go * to.y;
    return { translate: `${(from.x - to.x) * (1 - go)}px ${y - to.y}px`, scale: `${(from.m + (to.m - from.m) * go) / to.m}` };
  });
}

/** Changes what the bubble says. The name of the button stays the same, so a screen reader does not hear of it. */
function say(actor: HTMLElement, line = ASK) {
  const button = actor.parentElement!;
  const bubble = button.lastElementChild!;
  if (bubble.textContent === line) return;
  bubble.textContent = line;
  keepIn(actor);
  bubble.getAnimations().forEach((one) => { if (one.id === "pop") one.cancel(); });
  bubble.animate([{ transform: "scale(0.8)" }, { transform: "scale(1.06)", offset: 0.6 }, { transform: "none" }], { id: "pop", duration: 260, easing: "ease-out" });
}

/** Everything he does goes through here: whatever he was at stops, and with it the line he said. */
function perform(actor: HTMLElement, name: Sheet, frames: number[], options?: KeyframeAnimationOptions) {
  actor.getAnimations().forEach((one) => one.cancel());
  const last = frames[frames.length - 1];
  show(actor, name, last);
  say(actor);
  // The bubble follows his head.
  const bubble = actor.parentElement!.lastElementChild!;
  bubble.getAnimations().forEach((one) => { if (one.id === "follow") one.cancel(); });
  const end = headAt(name, last);
  const shown = tween(SCENES[name], frames, options?.iterations === Infinity);
  const way = changes([...shown, last], (frame) => {
    const { x, y } = headAt(name, frame);
    return { translate: `calc(-50% + ${x - end.x} * var(--m)) calc(${end.y - y} * var(--m))` };
  });
  const metre = actor.offsetWidth / SCENES[name].size.width;
  const far = shown.map((frame) => (headAt(name, frame).x - end.x) * metre);
  sway = [Math.min(0, ...far), Math.max(0, ...far)];
  keepIn(actor);
  bubble.animate(way, { id: "follow", duration: frames.length * FRAME, ...options });
  return playScene(actor, SCENES[name], shown, { fill: "none", ...options });
}

function react(actor: HTMLElement, { scene, play, line }: Reaction, done?: () => void) {
  const move = perform(actor, scene, play);
  say(actor, line);
  move.onfinish = () => {
    show(actor, "corner", still);
    say(actor);
    done?.();
  };
}

/** Whether a line fits where he is, without covering anything. */
function fits(actor: HTMLElement, line: string) {
  const button = actor.parentElement!;
  const bubble = button.lastElementChild!;
  bubble.textContent = line;
  const free = !covered(button, [button.dataset.place ?? ""])[0];
  bubble.textContent = ASK;
  return free;
}

/** The place in a row of GAZE that is closest to `to`. */
const closest = (row: number[], to: number) => row.reduce((best, one, i) => (Math.abs(one - to) < Math.abs(row[best] - to) ? i : best), 0);
const AHEAD = { x: GAZE.x.length >> 1, y: GAZE.y.length - 1 };

let greeted = false; // he waves once for each visit

/** Tells `music` whether any plays. On its own, as the player tells its time four times a second. */
function Ears({ music }: { music: RefObject<boolean> }) {
  const { playing } = useMusic();
  useEffect(() => {
    // Between two songs it stops for a moment.
    const timer = setTimeout(() => { music.current = playing; }, playing ? 0 : 1500);
    return () => clearTimeout(timer);
  }, [music, playing]);
  return null;
}

/** While he stands in the corner: his head and eyes follow the mouse or the last touch, he blinks and glances around, and now and then he does one of REACTIONS. He dances to `music`, and sleeps while he is `tired`. Returns how to stop that. */
function live(actor: HTMLElement, music: RefObject<boolean>, tired: RefObject<boolean>) {
  const button = actor.parentElement!;
  const pointer = { x: 0, y: 0, at: -Infinity, touch: false };
  const now = { ...AHEAD };
  let glance = AHEAD;
  let glanceAt = 0;
  let blinkAt = performance.now() + between(1500, 4000);
  let reactAt = performance.now() + (greeted ? between(9000, 18000) : 0);
  let last = "";
  let next: Reaction | null = null;
  let scrolledAt = performance.now();
  let shown = -1;
  let mode: "" | "dance" | "asleep" = "";
  const sheets = new Map<Sheet, boolean>();
  /** Whether a sheet is there. Gets it if not. */
  const have = (name: Sheet) => {
    if (!sheets.has(name)) {
      sheets.set(name, false);
      load(name).then(() => sheets.set(name, true), () => {});
    }
    return sheets.get(name);
  };

  const follow = (event: PointerEvent) => Object.assign(pointer, { x: event.clientX, y: event.clientY, at: performance.now(), touch: event.pointerType !== "mouse" });
  const scrolled = () => { scrolledAt = performance.now(); };
  const tick = () => {
    if (document.hidden) return;
    if (button.dataset.moving !== undefined || button.dataset.flying !== undefined || button.dataset.at) {
      shown = -1;
      mode = "";
      return;
    }
    if (mode === "asleep" && !tired.current) {
      mode = "";
      return react(actor, fits(actor, REACTIONS.awake.line) ? REACTIONS.awake : { ...REACTIONS.awake, line: ASK });
    }
    if (mode === "dance" && !music.current) {
      mode = "";
      perform(actor, "dance", DANCE_OUT).onfinish = () => show(actor, "corner", still);
      return;
    }
    if (actor.getAnimations().length) {
      shown = -1;
      return;
    }
    if (tired.current && have("doze")) {
      if (mode !== "asleep") perform(actor, "doze", NOD_OFF);
      else {
        const { scene, play, line } = REACTIONS.asleep;
        perform(actor, scene, play, { iterations: Infinity });
        say(actor, line);
      }
      mode = "asleep";
      return;
    }
    if (music.current && have("dance")) {
      if (mode !== "dance") perform(actor, "dance", DANCE_IN);
      else perform(actor, "dance", SCENES.dance.play, { iterations: Infinity });
      mode = "dance";
      return;
    }
    const time = performance.now();
    const quiet = time - pointer.at;
    let to = glance;
    if (next) to = AHEAD;
    else if (quiet < (pointer.touch ? 3000 : 8000)) {
      const box = button.getBoundingClientRect();
      const depth = Math.min(450, window.innerWidth / 2); // how far in front of him the page is, so to speak
      const steps = (far: number) => Math.atan2(far, depth) / 0.35;
      to = { x: closest(GAZE.x, steps(pointer.x - box.left - box.width * 0.5)), y: closest(GAZE.y, steps(pointer.y - box.top - box.height * 0.25)) };
    } else if (time > glanceAt) {
      glance = Math.random() < 0.6 ? AHEAD : { x: Math.floor(between(0, GAZE.x.length)), y: Math.floor(between(0, GAZE.y.length)) };
      glanceAt = time + between(2500, 6000);
    }
    // One picture at a time, so that his head turns and does not jump.
    now.x += Math.sign(to.x - now.x);
    now.y += Math.sign(to.y - now.y);
    if (time > blinkAt + 2 * FRAME) blinkAt = time + between(2500, 6000);
    const frame = gazeAt(now.x, now.y, time > blinkAt);
    if (frame !== shown) show(actor, "gaze", frame);
    shown = frame;

    if (next) {
      if (now.x !== AHEAD.x || now.y !== AHEAD.y) return;
      // Only seen to the end, the wave counts.
      if (fits(actor, next.line)) react(actor, next, next === REACTIONS.wave ? () => { greeted = true; reactAt = performance.now() + between(14000, 28000); } : undefined);
      next = null;
      reactAt = time + (greeted ? between(14000, 28000) : 2000);
    } else if (!greeted && time > reactAt && time > scrolledAt + 600) {
      last = "wave";
      next = REACTIONS.wave;
    } else if (time > reactAt && time > scrolledAt + 600 && !button.matches(":hover, :focus-visible")) {
      const names = (["wave", "biceps", "chest", "yawn"] as const).filter((name) => name !== last && (name !== "yawn" || quiet > 20000));
      last = names[Math.floor(Math.random() * names.length)];
      next = REACTIONS[last as (typeof names)[number]];
    }
  };
  const every = setInterval(tick, FRAME);
  window.addEventListener("pointermove", follow, { passive: true });
  window.addEventListener("pointerdown", follow, { passive: true });
  window.addEventListener("scroll", scrolled, { passive: true });
  return () => {
    clearInterval(every);
    window.removeEventListener("pointermove", follow);
    window.removeEventListener("pointerdown", follow);
    window.removeEventListener("scroll", scrolled);
  };
}

/** The button that goes back to the top. On small screens, where it is over the text, only on the way up and at the end of the page. */
function ToTop({ alone, onClick, onIntent }: { alone: boolean; onClick: () => void; onIntent: () => void }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    let before = window.scrollY;
    const look = () => {
      const { scrollY: y, innerHeight: height } = window;
      const end = y + height > document.documentElement.scrollHeight - 80;
      const wide = window.matchMedia("(min-width: 80rem)").matches;
      if (y < height) setShown(false);
      else if (wide || end || y < before - 4) setShown(true);
      else if (y > before + 4) setShown(false);
      before = y;
    };
    look();
    window.addEventListener("scroll", look, { passive: true });
    return () => window.removeEventListener("scroll", look);
  }, []);
  return (
    <button type="button" onClick={onClick} onPointerEnter={onIntent} onFocus={onIntent} aria-label="Back to top" title="Back to top" data-hidden={shown ? undefined : ""} data-alone={alone ? "" : undefined} className={cn(styles.top, "print:hidden")}>
      <Icon name="send" />
    </button>
  );
}

/** Takes the page to the top at a pace that can be watched, and leaves it to the visitor once they touch it. */
function glide(taken: () => boolean) {
  const [from, begun] = [window.scrollY, performance.now()];
  return new Promise<void>((done) => {
    const step = (now: number) => {
      if (taken()) return done();
      const t = Math.min(1, Math.max(0, now - begun) / 1800);
      const left = t < 0.5 ? 1 - 4 * t ** 3 : 4 * (1 - t) ** 3;
      window.scrollTo({ top: from * left, behavior: "instant" });
      if (t < 1) requestAnimationFrame(step);
      else done();
    };
    requestAnimationFrame(step);
  });
}

/** Christian, as the button that opens the chat. He is at the bottom of the screen, and when the visitor stops at a section with a spot (Peek.tsx) he flies there: always this one button, so that there is one of him. About me and the footer have their own, and he leaves for them. `corner` is whether he can be at the bottom of the screen, `open` whether the chat is. */
export function ChatGuy({ corner, open, onClick, ref }: { corner: boolean; open: boolean; onClick: () => void; ref: RefObject<HTMLButtonElement | null> }) {
  const me = useRef<HTMLSpanElement>(null);
  const guy = useRef<HTMLButtonElement>(null);
  const line = useRef<HTMLSpanElement>(null); // the rope
  const [ready, setReady] = useState(false);
  const [focused, setFocused] = useState(false);
  const [place, setPlace] = useState<"out" | "corner" | "away">("out"); // "away" is at a section, or in the air
  const placeBefore = useRef(place);
  const at = useRef<Place>("out");
  const flying = useRef(false);
  const rising = useRef(false); // from the click on "Back to top" until he has landed, or on a new page until he is there
  const landed = useRef(false);
  const abort = useRef<(() => void) | null>(null);
  const quiet = useRef(false); // he is in the corner already, and does not come up
  const lastPose = useRef(-1);
  const music = useRef(false);
  const tired = useRef(false); // nobody touched the page for QUIET
  const closed = useRef({ open, at: -Infinity }); // when the chat was
  const ride = useRef<{ from: Place; to: Place; by: Way }>({ from: "out", to: "out", by: "fly" }); // how he goes there
  const nextUp = useRef<"fly" | "armor" | null>(null); // and to the top
  const nextPage = useRef<"blink" | "portal" | null>(null); // and to another page
  /** How he stands in the corner, in metres: how far his head is from the right of the screen, and lower than in a pose. */
  const stance = useRef({ right: 0.6, low: 1.2 });
  const can = useRef({ corner, open });
  const loaded = useRef(new Map<Sheet | "portal", boolean>()); // false while it is on its way
  const up = place === "corner";

  useEffect(() => {
    let gone = false;
    // Also when it fails: the bubble alone works as the button.
    const cancel = afterLoad(() => { load("corner").catch(() => {}).then(() => { if (!gone) setReady(true); }); });
    return () => {
      gone = true;
      cancel();
    };
  }, []);

  /** Where he belongs now. */
  const next = (still: boolean) => {
    const floor = Math.min(window.innerHeight * 0.88, (document.querySelector<HTMLElement>("[data-dock]")?.offsetTop ?? Infinity) - 8);
    return nextPlace({
      ...can.current,
      at: at.current,
      claimed: claimed(),
      still,
      // Tired, he goes to the corner and sleeps there.
      spots: tired.current ? [] : [...spots].map(([name, element]) => {
        const { top, bottom, height } = element.getBoundingClientRect();
        return { name, seen: bottom > 0 && top < window.innerHeight, clear: Math.max(0, Math.min(bottom, floor) - Math.max(top, 104)) / height };
      }),
    });
  };

  /** Whether the pictures for the way to `to` are there. Gets them if not, and looks again then. */
  const hasPictures = (to: Place) => {
    const from = at.current;
    if (ride.current.from !== from || ride.current.to !== to) ride.current = { from, to, by: anyWay(teleports(from, to) ? "teleport" : isSpot(to) ? "visit" : "leave") };
    const { by } = ride.current;
    const sheets: (Sheet | "portal")[] = isSpot(to) ? [to] : [];
    if (!prefersReducedMotion()) {
      if (teleports(from, to) && from !== "out") sheets.push("teleport");
      if (by !== "blink") sheets.push(by);
    }
    for (const name of sheets) {
      if (loaded.current.has(name)) continue;
      loaded.current.set(name, false);
      (name === "portal" ? loadPortal() : load(name)).then(() => {
        loaded.current.set(name, true);
        again.current();
      }, () => {
        loaded.current.delete(name);
        if (name !== ride.current.by || name === "fly") return;
        ride.current.by = name === "portal" ? "blink" : "fly";
        again.current();
      });
    }
    return sheets.every((name) => loaded.current.get(name));
  };

  /** Puts the box of a scene on him, with its left top corner at a point of the page. */
  const put = (name: Sheet, { x, y, m }: Box) => {
    const [button, actor] = [guy.current!, me.current!];
    const { width, above, below } = SCENES[name].size;
    for (const [key, value] of Object.entries({ width, height: above, below, m: `${m}px`, x: `${x}px`, y: `${y}px` })) button.style.setProperty(`--${key}`, `${value}`);
    (actor.nextElementSibling as HTMLElement).style.clipPath = outlines[name as keyof typeof outlines];
    delete button.dataset.place;
    button.dataset.at = name;
    show(actor, name, SCENES[name].still);
    keepIn(actor);
  };

  const putAt = (name: Spot) => {
    const { left, top, width } = spots.get(name)!.getBoundingClientRect();
    put(name, { x: left + window.scrollX, y: top + window.scrollY, m: width / SCENES[name].size.width });
  };

  /** Back to being the one at the bottom of the screen, or out of sight there. */
  const settle = (to: "corner" | "out") => {
    const [button, actor] = [guy.current!, me.current!];
    const { width, above, below } = SCENES.corner.size;
    for (const [key, value] of Object.entries({ width, height: above, below })) button.style.setProperty(`--${key}`, `${value}`);
    for (const key of ["--m", "--x", "--y", "--cut"]) button.style.removeProperty(key);
    (actor.nextElementSibling as HTMLElement).style.clipPath = outlines.corner;
    [button, actor, line.current!].forEach((one) => one.getAnimations().forEach((move) => { if (!(move instanceof CSSTransition)) move.cancel(); }));
    actor.parentElement!.lastElementChild!.getAnimations().forEach((move) => { if (move.id === "follow") move.cancel(); });
    say(actor);
    show(actor, "corner", to === "corner" && placeBefore.current === "corner" ? still : 0); // stopped before he had left
    for (const key of ["at", "mirrored", "flying"]) delete button.dataset[key];
    keepIn(actor); // the bubble is still going
    delete document.documentElement.dataset.up;
    at.current = to;
    flushSync(() => setPlace(to));
  };

  /** How big a metre of his is in the corner, while he is somewhere else. */
  const cornerMetre = () => {
    const button = guy.current!;
    const m = button.style.getPropertyValue("--m");
    button.style.removeProperty("--m");
    if (document.querySelector("[data-dock]")) button.dataset.place = "left";
    const metre = button.offsetWidth / Number(button.style.getPropertyValue("--width"));
    delete button.dataset.place;
    if (m) button.style.setProperty("--m", m);
    return metre;
  };

  /** Streaks around him, also where his clothes change. */
  const flash = () => guy.current!.animate([{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], { pseudoElement: "::before", duration: 340 });

  /** Gone in a blink, or there. */
  const blink = (way: "out" | "in") => {
    const [button, actor] = [guy.current!, me.current!];
    const options = { duration: 170, easing: "ease-in", direction: way === "out" ? "normal" : "reverse", fill: "both" } as const;
    flash();
    button.lastElementChild!.animate([{ opacity: 1 }, { opacity: 0 }], { ...options, id: "follow" });
    return actor.animate([{ scale: "1", opacity: 1 }, { scale: "0.55 1.15", opacity: 1, offset: 0.5 }, { scale: "0.04 1.3", opacity: 0 }], options);
  };

  const vanish = (way: "out" | "in") => (ride.current.by === "portal" && portal ? portal(guy.current!, me.current!, way) : blink(way));

  /** One of his poses at the bottom of the screen, or on the music player: up from the corner before he goes, or as he comes back, and then down into it. */
  const strike = async (until: (...moves: Animation[]) => Promise<unknown>, back: boolean) => {
    const [button, actor] = [guy.current!, me.current!];
    const screen = document.documentElement.clientWidth;
    const dock = document.querySelector<HTMLElement>("[data-dock]")?.offsetTop;
    const { size } = SCENES.teleport;
    const [x, y] = heads.corner[still];
    const box = actor.getBoundingClientRect();
    const m = back ? cornerMetre() : box.width / SCENES.corner.size.width;
    let head = NaN;
    if (!back) {
      head = box.left + x * box.width;
      stance.current = { right: (screen - head) / m, low: (box.top - (dock ?? window.innerHeight)) / m + SCENES.corner.size.above - y + heads.teleport[0][1] };
    }
    const { right, low } = stance.current;
    if (back) head = dock ? 0.7 * m : screen - Math.min(right, 1.2) * m;
    const left = head - (size.width / 2) * m;
    put("teleport", { x: left + window.scrollX, y: (dock ?? window.innerHeight) - size.above * m + window.scrollY, m });
    button.style.setProperty("--cut", `${Math.max(0, left + size.width * m - screen)}px`);
    button.toggleAttribute("data-mirrored", head > screen / 2);
    flushSync(() => setPlace("away"));
    const pose = (lastPose.current = anotherPose(lastPose.current)) * 3;
    const held = perform(actor, "teleport", [...(back ? [] : [pose, pose + 1]), ...Array.from({ length: 6 }, () => pose + 2)]);
    const [up, down] = [{ translate: "0 0" }, { translate: `0 ${low * m}px` }];
    if (!back) button.animate([down, up], { duration: 200, easing: "ease-out" });
    await until(held, ...(back ? [vanish("in")] : []));
    if (back) await until(button.animate([up, down], { duration: 200, easing: "ease-in", fill: "both" }));
  };

  /** From where he is to `to`. All in places on the page, so that he goes along when it scrolls. With `along` he comes from the page before. */
  const travel = async (to: Place, along = false) => {
    const [button, actor, from] = [guy.current!, me.current!, at.current];
    if (prefersReducedMotion()) {
      if (!isSpot(to)) return settle(to);
      at.current = to;
      putAt(to);
      flushSync(() => setPlace("away"));
      return;
    }

    flying.current = true;
    at.current = to;
    let stopped = false;
    const halted = new Promise<void>((done) => { abort.current = () => { stopped = true; done(); }; });
    const until = (...moves: Animation[]) => Promise.race([Promise.all(moves.map((move) => move.finished.catch(() => {}))), halted]);
    const { by } = ride.current;
    const flier = by === "armor" ? by : "fly";
    const fly = () => perform(actor, flier, SCENES[flier].play, { iterations: Infinity });

    const teleport = async () => {
      if (from === "corner" && !along) await strike(until, false);
      if (!stopped && from !== "out") await until(vanish("out"));
      if (stopped) return;
      if (!isSpot(to)) {
        await strike(until, true);
        quiet.current = !stopped;
        return;
      }
      if (!spots.has(to)) return;
      putAt(to);
      flushSync(() => setPlace("away"));
      perform(actor, to, stay(SCENES[to]), { iterations: Infinity });
      await until(vanish("in"));
      return !stopped;
    };

    const arrive = (to: Spot) => {
      button.getAnimations().forEach((move) => move.cancel());
      putAt(to);
      button.animate([{ translate: "0 -1rem" }, { translate: "0 0.25rem", offset: 0.6 }, { translate: "0 0" }], { duration: 300, easing: "ease-in-out" });
      perform(actor, to, stay(SCENES[to]), { iterations: Infinity });
      if (by === "armor" || by === "web") flash();
      return true;
    };

    /** Down a rope or a thread from the top of the screen, until his head is where it is at the section. */
    const slide = async (to: Spot, by: "rope" | "web") => {
      if (from !== "out") await until(perform(actor, from, GO, { duration: (GO.length * FRAME) / 2, fill: "both" }));
      if (stopped || !spots.has(to)) return;
      const rope = line.current!;
      const { size } = SCENES[by];
      const { x: lineX, below } = LINES[by];
      const { left, top, width } = spots.get(to)!.getBoundingClientRect();
      const m = width / SCENES[to].size.width;
      const [[x, y], [ropeX, low]] = [heads[to][SCENES[to].still], heads[by][0]];
      const ropeY = by === "web" ? low + HEAD : low; // upside down, `low` is the other end of his head
      const end = { x: left + window.scrollX + x * width - ropeX * size.width * m, y: top + window.scrollY + (SCENES[to].size.above - y - size.above + ropeY) * m, m };
      /** The rope stays where it is on the page, whatever box he has. */
      const hang = (box: { x: number; y: number }) => Object.assign(rope.style, { left: `${end.x + lineX * size.width * m - box.x}px`, bottom: `calc(100% - ${end.y + (size.above + below) * m - box.y}px)` });
      rope.toggleAttribute("data-web", by === "web");
      put(by, end);
      hang(end);
      const high = end.y - window.scrollY + size.above * m - 2; // from there he is just over the screen
      const [above, there] = [{ translate: `0 ${-high}px` }, { translate: "0 0" }];
      flushSync(() => setPlace("away"));
      perform(actor, by, SCENES[by].play, { iterations: Infinity });
      say(actor, "Wheee!");
      const waits = button.animate([above, above], { fill: "both" });
      await until(rope.animate([{ opacity: 1, translate: `0 ${-below * m}px` }, { opacity: 1, translate: `0 ${high}px` }], { duration: 280, easing: "ease-in", fill: "both" }));
      if (stopped) return;
      waits.cancel();
      const options = { duration: 900, easing: "cubic-bezier(0.4, 0, 0.3, 1)", fill: "both" } as const;
      await until(button.animate([above, there], options), rope.animate([{ opacity: 1, translate: `0 ${high}px` }, { opacity: 1, translate: "0 0" }], options));
      if (by === "web") {
        await until(button.animate([there, there], { duration: 900, fill: "both" })); // so that he is seen
        if (stopped) return;
        button.lastElementChild!.animate([{ opacity: 0 }, { opacity: 0 }], { id: "follow", fill: "both" });
        const transformOrigin = `${ropeX * 100}% ${(1 - (low + HEAD / 2) / size.above) * 100}%`;
        await until(actor.animate([{ transformOrigin, rotate: "0deg" }, { transformOrigin, rotate: "180deg" }], { duration: 260, easing: "ease-in", fill: "both" }));
      }
      if (stopped || !spots.has(to)) return;
      rope.getAnimations().forEach((move) => move.cancel());
      arrive(to);
      const { left: nowLeft, top: nowTop } = spots.get(to)!.getBoundingClientRect();
      hang({ x: nowLeft + window.scrollX, y: nowTop + window.scrollY });
      rope.animate([{ opacity: 1, translate: "0 0" }, { opacity: 1, translate: `0 ${-high - m}px` }], { duration: 400, easing: "ease-in" });
      return true;
    };

    const go = async () => {
      while (button.dataset.moving !== undefined) await wait(50); // on his way to the other side
      if (along || teleports(from, to)) return teleport();
      if (isSpot(to) && (by === "rope" || by === "web")) return slide(to, by);
      let start: Box;
      const m = from === "corner" ? 0 : cornerMetre();
      if (isSpot(from)) {
        start = flyingAt(from);
        put(flier, start);
        fly();
      } else if (from === "corner") {
        const { left, bottom, width } = actor.getBoundingClientRect();
        const m = width / SCENES.corner.size.width;
        start = { x: left + window.scrollX, y: bottom + window.scrollY - FLY.above * m, m };
        put(flier, start);
        flushSync(() => setPlace("away"));
        if (by === "armor") flash();
        await until(perform(actor, flier, LIFT_OFF, { fill: "both" }));
      } else {
        start = { x: window.scrollX + document.documentElement.clientWidth - FLY.width * m, y: window.scrollY + window.innerHeight, m };
        put(flier, start);
        flushSync(() => setPlace("away"));
      }
      if (stopped || (isSpot(to) && !spots.has(to))) return;
      const left = document.querySelector("[data-dock]") ? 0 : document.documentElement.clientWidth - FLY.width * m;
      const end = isSpot(to) ? flyingAt(to) : { x: window.scrollX + left, y: window.scrollY + window.innerHeight + 130, m }; // also under the toolbar of a phone
      put(flier, end);
      fly();
      await until(button.animate(flight(start, end), { duration: Math.min(1300, Math.max(750, 400 + Math.hypot(start.x - end.x, start.y - end.y))) , fill: "both" }));
      if (stopped || !isSpot(to) || !spots.has(to)) return;
      return arrive(to);
    };
    const there = await go();
    ride.current.to = "out";
    abort.current = null;
    if (!guy.current) return;
    if (!there) {
      if (stopped && ["fly", "armor", "teleport", "rope", "web"].includes(button.dataset.at ?? "")) await button.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: "both" }).finished.catch(() => {});
      at.current = "out";
      flying.current = false; // he picks his place in the corner now
      settle(next(false) === "corner" ? "corner" : "out");
    }
    flying.current = false;
    again.current();
  };

  // To Me and Blog he comes along: gone with the page before, and there in one of his poses. The page never waits for him. Before the paint, or he is on his way to the corner already.
  const path = usePathname();
  const pathBefore = useRef(path);
  useLayoutEffect(() => {
    if (path === pathBefore.current) return;
    pathBefore.current = path;
    abort.current?.();
    if (!PAGES.includes(path) || !ready || rising.current || prefersReducedMotion()) return;
    rising.current = true;
    const by = nextPage.current ?? anyWay("teleport");
    nextPage.current = null;
    (async () => {
      const door = by === "portal" && Promise.race([loadPortal().catch(() => {}), wait(1000)]); // without it he is there in a blink
      const pictures = Promise.race([load("teleport").then(() => true, () => false), wait(1000).then(() => false)]);
      do await wait(0); while (flying.current);
      if (guy.current && isSpot(at.current)) settle("out"); // his section went with the page
      await wait(60); // the new footer says by then whether he is there
      const come = await pictures;
      await door;
      rising.current = false;
      if (come && guy.current && pathBefore.current === path && next(false) === "corner") {
        ride.current = { from: at.current, to: "corner", by };
        travel("corner", true);
      } else again.current();
    })();
  });
  useEffect(() => {
    const reach = ({ target }: Event) => {
      const href = (target as Element).closest?.("a")?.getAttribute("href");
      if (!PAGES.includes(href!) || prefersReducedMotion()) return;
      load("teleport").catch(() => {});
      nextPage.current ??= anyWay("teleport");
      if (nextPage.current === "portal") loadPortal().catch(() => {});
    };
    window.addEventListener("pointerover", reach, { passive: true });
    return () => window.removeEventListener("pointerover", reach);
  }, []);

  // Looks where he belongs whenever something can have changed, and brings him there.
  const again = useRef(() => {});
  const look = useRef<(still: boolean) => void>(() => {});
  useEffect(() => {
    can.current = { corner, open };
    if (at.current === "corner" && (open || !corner)) abort.current?.();
    if (closed.current.open !== open) {
      closed.current = { open, at: open ? -Infinity : performance.now() };
      // At a section he goes on, and only says it.
      if (!open && isSpot(at.current) && !flying.current && !prefersReducedMotion()) {
        const actor = me.current!;
        say(actor, REACTIONS.goodbye.line);
        setTimeout(() => { if (actor.parentElement!.lastElementChild!.textContent === REACTIONS.goodbye.line) say(actor); }, 2500);
      }
    }
    look.current = (still) => {
      if (!guy.current || !ready || flying.current || rising.current) return;
      const from = at.current;
      let to = next(still);
      if (still && isSpot(to) && to !== from && !hasPictures(to)) to = next(false);
      if (to === from) return;
      const seen = (place: Place) => {
        const box = spots.get(place as Spot)?.getBoundingClientRect();
        return !!box && box.bottom > 0 && box.top < window.innerHeight;
      };
      if (seen(to)) travel(to);
      else if (to === "corner" && seen(from)) {
        if (hasPictures(to)) travel(to);
      }
      else if (to === "out" && seen(from) && !prefersReducedMotion()) {
        // About me or the footer comes, and he is gone from the section before.
        flying.current = true;
        perform(me.current!, from as Spot, GO, { duration: (GO.length * FRAME) / 2 }).finished.catch(() => {}).then(() => {
          flying.current = false;
          if (!guy.current) return;
          settle("out");
          again.current();
        });
      } else if (guy.current!.dataset.at) settle(to as "corner" | "out");
      else {
        at.current = to;
        setPlace(to as "corner" | "out");
      }
    };
    again.current();
  });

  useEffect(() => {
    let movedAt = 0;
    let finger = false;
    let timer = 0;
    const still = () => !finger && performance.now() - movedAt >= PAUSE;
    /** In the air, and scrolled away from: he or the section he flies to is not on the screen any more. */
    const isLost = () => {
      if (!abort.current) return false;
      if (isSpot(at.current) && !spots.has(at.current)) return true;
      // On a rope he starts over the screen.
      return [["rope", "web"].includes(guy.current!.dataset.at ?? "") ? null : guy.current!, spots.get(at.current as Spot)].some((one) => {
        const box = one?.getBoundingClientRect();
        return box && (box.bottom < 0 || box.top > window.innerHeight);
      });
    };
    const soon = () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (isLost()) abort.current?.();
        look.current(still());
      }, PAUSE + 20);
    };
    again.current = () => { window.setTimeout(() => look.current(still())); };
    const moved = () => {
      movedAt = Math.max(movedAt, performance.now()); // later while he wakes up
      soon();
      if (isLost()) abort.current!();
      else if (guy.current!.dataset.at) look.current(false);
    };
    const touched = (event: TouchEvent) => {
      finger = event.touches.length > 0;
      soon();
    };
    const changed = () => {
      if (claimed() || isLost()) abort.current?.();
      again.current();
    };
    // What is above him can get higher or lower.
    const shifted = () => {
      if (!flying.current && spots.has(at.current as Spot)) putAt(at.current as Spot);
      soon();
    };
    let touchedAt = performance.now();
    const wake = (event: Event) => {
      if (event instanceof MouseEvent && event.type === "pointermove" && !event.movementX && !event.movementY) return; // the page moved, not the mouse
      touchedAt = performance.now();
      if (!tired.current) return;
      tired.current = false;
      movedAt = touchedAt + 900; // first he wakes up, and then he goes back to the section
      window.setTimeout(() => again.current(), 1200);
    };
    const bored = setInterval(() => {
      if (music.current || document.hidden) touchedAt = performance.now();
      if (tired.current || performance.now() - touchedAt < QUIET || at.current === "out" || flying.current || rising.current || can.current.open || prefersReducedMotion()) return;
      tired.current = true;
      again.current();
    }, 1000);
    const listening = new AbortController();
    const options = { passive: true, signal: listening.signal };
    for (const type of ["pointermove", "pointerdown", "touchstart", "wheel", "scroll", "keydown"]) window.addEventListener(type, wake, options);
    window.addEventListener("scroll", moved, options);
    for (const type of ["touchstart", "touchend", "touchcancel"] as const) window.addEventListener(type, touched, options);
    window.addEventListener("resize", shifted, options);
    const size = new ResizeObserver(shifted);
    size.observe(document.body);
    const stopListening = subscribe(changed);
    return () => {
      clearTimeout(timer);
      clearInterval(bored);
      listening.abort();
      size.disconnect();
      stopListening();
      setGuyHere(false);
      delete document.documentElement.dataset.up;
    };
  }, []);

  // The page scrolls and the others of him move, so he looks again and again. He stays where he is while nothing is under him.
  // Before the paint: the place he had last time is never seen, nor does the small music player jump across for it.
  useLayoutEffect(() => {
    if (!up) return;
    const [button, actor] = [guy.current!, me.current!];
    let moving: Animation | null = null;
    let freeSince = 0;
    const makeWay = (first?: boolean) => {
      if (moving || flying.current) return;
      const at = Math.max(0, PLACES.indexOf(button.dataset.place ?? ""));
      // Free in the best place, nothing below can move him, so the other places are not measured.
      if (at === 0 && !covered(button, [PLACES[0]])[0]) {
        freeSince = 0;
        return;
      }
      const areas = covered(button);
      // A long line can be what is in the way. The short ones are hardly wider than usual.
      if (areas[at] && button.lastElementChild!.textContent!.length > REACTIONS.goodbye.line.length) {
        actor.getAnimations().forEach((one) => one.cancel());
        show(actor, "corner", still);
        say(actor);
        return;
      }
      const free = areas.indexOf(0);
      const least = areas.indexOf(Math.min(...areas));
      let next = at;
      if (first) next = free < 0 ? least : free;
      else if (areas[at]) {
        // The same side first, so that he does not go to and fro. Where nothing is free, only a clear gain is worth a move.
        const near = onSideOf(at, areas);
        if (!areas[near]) next = near;
        else if (free >= 0) next = free;
        else if (areas[least] < areas[at] * 0.3) next = least;
        else if (areas[near] < areas[at] * 0.6) next = near;
      } else if (free < at) {
        // A better place has to stay free for a second.
        freeSince ||= Date.now();
        if (Date.now() - freeSince >= 1000) next = free;
      }
      if (areas[at] || free >= at) freeSince = 0;
      if (next === at) return;
      freeSince = 0;
      // To the other side he ducks away and comes up again there.
      if (first || prefersReducedMotion() || onLeft(next) === onLeft(at)) {
        button.dataset.place = PLACES[next];
        keepIn(actor);
        return;
      }
      button.dataset.moving = "";
      moving = perform(actor, "corner", GO, { fill: "both" });
      moving.onfinish = () => {
        // The page can have scrolled while he ducked.
        button.dataset.place = PLACES[onSideOf(next, covered(button))];
        keepIn(actor);
        delete button.dataset.moving;
        moving!.cancel();
        moving = null;
        react(actor, REACTIONS.aside);
      };
    };
    makeWay(true);
    keepIn(actor);
    const every = setInterval(makeWay, 300);
    return () => {
      clearInterval(every);
      moving?.cancel();
      delete button.dataset.moving;
    };
  }, [up]);

  useEffect(() => {
    const [actor, before] = [me.current!, placeBefore.current];
    if (place === before) return;
    placeBefore.current = place;
    if (place !== "out") setGuyHere(true);
    if (place === "away") return;
    if (prefersReducedMotion()) show(actor, "corner", up ? still : 0);
    else if (up && quiet.current) show(actor, "corner", still);
    else if (up && landed.current) react(actor, REACTIONS.landing);
    else if (up && performance.now() - closed.current.at < 1500) {
      greeted = true;
      react(actor, REACTIONS.goodbye);
    } else if (up) perform(actor, "corner", COME);
    else if (before === "corner") {
      // From how far he had come up.
      const { backgroundImage, backgroundPositionX } = getComputedStyle(actor);
      const now = backgroundImage.includes("peek-corner") ? Math.round((parseFloat(backgroundPositionX) / 100) * (all(SCENES.corner) - 1)) : still;
      const way = [...GO.filter((frame) => frame < (SCENES.corner.between[now - SCENES.corner.count]?.[1] ?? now)), 0];
      perform(actor, "corner", way, { duration: (way.length * FRAME) / 2 }).onfinish = () => setGuyHere(false);
      return;
    }
    landed.current = false;
    quiet.current = false;
    if (!up) setGuyHere(false);
  }, [place, up]);

  // The keyboard finds the button also while he is not there: the bubble is on the screen then, alone.
  useEffect(() => {
    if (!focused || place !== "out") return;
    const actor = me.current!;
    actor.parentElement!.lastElementChild!.getAnimations().forEach((move) => { if (move.id === "follow") move.cancel(); });
    label(actor, "corner", still);
    keepIn(actor);
  }, [focused, place]);

  // The other pictures only once he is there and the page has loaded: nobody waits for them.
  useEffect(() => {
    const actor = me.current;
    if (!up || !actor || prefersReducedMotion()) return;
    let stop: (() => void) | undefined;
    let gone = false;
    const cancel = afterLoad(() => {
      Promise.all((["gaze", "antics"] as const).map(load)).then(() => { if (!gone) stop = live(actor, music, tired); }, () => {});
    });
    return () => {
      gone = true;
      cancel();
      stop?.();
    };
  }, [up]);

  /** Back to the top, and he flies along: he takes off from where he stands and leaves over the top of the screen, or lands again where he is still needed. The page waits for him to take off. */
  const goUp = async () => {
    // The button is about to go, and the keyboard goes on from the start of the page.
    const main = document.getElementById("main-content");
    if (main) {
      main.tabIndex = -1;
      main.style.outline = "none";
      main.focus({ preventScroll: true });
    }
    const [button, actor] = [guy.current!, me.current!];
    const touch = actor.nextElementSibling as HTMLElement;
    if (prefersReducedMotion() || rising.current) {
      window.scrollTo({ top: 0 }); // smooth or not: globals.css says
      return;
    }
    rising.current = true;
    abort.current?.(); // on his way to a section
    while (flying.current) await wait(20);
    const from = at.current;
    if (!guy.current || (from === "out" && !claimed())) {
      rising.current = false;
      window.scrollTo({ top: 0 });
      return;
    }
    flying.current = true;
    // From the click on: a visitor who scrolls while he takes off keeps the page.
    let taken = false;
    const takeOver = () => { taken = true; };
    const theirs = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
    theirs.forEach((type) => window.addEventListener(type, takeOver, { passive: true }));
    while (button.dataset.moving !== undefined) await wait(50); // on his way to the other side
    let scene = nextUp.current ?? "fly";
    nextUp.current = null;
    const pictures = Promise.race([load(scene).catch(() => load((scene = "fly"))).then(() => true, () => false), wait(800).then(() => false)]);
    if (from === "corner") perform(actor, "corner", [still], { duration: 900 }); // he waits for the pictures
    if (!(await pictures) || !guy.current) {
      if (guy.current && !taken) window.scrollTo({ top: 0 });
    } else {
      const { play, line } = REACTIONS.fly;
      // Where he takes off: from where he stands, here or in the footer. Where only half of him is on the screen he leaves, and comes from below.
      let start: Box | null = null;
      const lifts = from === "out" && lifter();
      if (from === "corner" || lifts) {
        const { left, bottom, width } = (lifts || actor).getBoundingClientRect(); // of the whole picture: on a wide screen his legs are below the screen
        const m = width / SCENES[lifts ? "lift" : "corner"].size.width;
        start = { x: left + (width - FLY.width * m) / 2, y: bottom - FLY.above * m, m };
      } else if (from !== "out") {
        if (teleports(from, "corner")) await perform(actor, from, GO, { duration: (GO.length * FRAME) / 2 }).finished.catch(() => {});
        else if (spots.has(from)) {
          const { x, y, m } = flyingAt(from);
          start = { x: x - window.scrollX, y: y - window.scrollY, m };
        }
      }
      const side = button.dataset.place?.startsWith("left") ? 1 : -1; // to the middle of the screen
      delete button.dataset.at;
      for (const key of ["--m", "--x", "--y", "--cut"]) button.style.removeProperty(key);
      button.style.setProperty("--width", `${FLY.width}`);
      button.style.setProperty("--height", `${FLY.above}`);
      button.style.setProperty("--below", `${FLY.below}`);
      touch.style.clipPath = outlines[scene];
      button.dataset.flying = "";
      document.documentElement.dataset.up = "";
      flushSync(() => setPlace("away"));
      const box = button.getBoundingClientRect();
      const begin = start
        ? { translate: `${start.x - box.left}px ${start.y - box.top}px`, scale: `${(start.m * FLY.width) / box.width}` }
        : { translate: `0 ${window.innerHeight - box.top}px`, scale: "1" };
      const high = Math.max(0, Math.min(window.innerHeight * 0.44, window.innerHeight - box.height - 136)); // the bubble over his fist stays under the header
      if (from === "corner" || lifts) {
        const ready = button.animate([begin, begin], { fill: "both" });
        if (scene === "armor") flash();
        await perform(actor, scene, LIFT_OFF, { fill: "both" }).finished.catch(() => {});
        ready.cancel();
      }
      perform(actor, scene, play, { iterations: Infinity });
      say(actor, line);
      keepIn(actor);
      const rise = button.animate([
        { ...begin, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
        { translate: `${side * 0.5}rem ${high * -0.85}px`, scale: "1", offset: 0.45, easing: "ease-in-out" },
        { translate: `${side}rem ${-high}px`, scale: "1" },
      ], { duration: 2400, fill: "both" });
      await Promise.all([wait(1300), glide(() => taken)]);
      at.current = "out";
      const land = next(false) === "corner";
      const now = getComputedStyle(button).translate;
      const to = land ? "0 115%" : `${side * 1.5}rem calc(-100vh - 100%)`;
      const leave = button.animate([{ translate: now }, { translate: to }], { duration: 600, easing: "cubic-bezier(0.5, 0, 0.9, 0.6)", fill: "both" });
      await leave.finished.catch(() => {});
      rise.cancel();
      if (guy.current) {
        landed.current = land && next(false) === "corner";
        flying.current = false;
        settle(landed.current ? "corner" : "out");
      }
    }
    theirs.forEach((type) => window.removeEventListener(type, takeOver));
    flying.current = false;
    rising.current = false;
    again.current();
  };

  return (
    <>
      {/* His flight is fetched only when the button is reached for. */}
      <ToTop alone={!up} onClick={goUp} onIntent={() => { if (!prefersReducedMotion()) load((nextUp.current ??= anyWay("leave"))).catch(() => {}); }} />
      <Ears music={music} />
      <div className={styles.layer}>
        <button
          ref={(button) => {
            guy.current = button;
            ref.current = button;
          }}
          type="button"
          onClick={onClick}
          onFocus={(event) => setFocused(event.currentTarget.matches(":focus-visible"))}
          onBlur={() => setFocused(false)}
          data-ask
          aria-haspopup="dialog"
          aria-label="Ask me: open the AI assistant"
          className={cn(styles.guy, up && styles.up, ready && ((place !== "out" && !open) || focused) && styles.asks, "print:hidden")}
          style={{ "--width": size.width, "--height": size.above, "--below": size.below } as CSSProperties}
        >
          <span ref={line} className={styles.rope} />
          <span ref={me} className={styles.me} style={{ backgroundSize: `${all(SCENES.corner) * 100}% 100%`, backgroundPositionX: 0 }} />
          <span className={styles.touch} style={{ clipPath: outlines.corner }} />
          <span className={styles.bubble}>{ASK}</span>
        </button>
      </div>
    </>
  );
}
