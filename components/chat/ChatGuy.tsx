"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import outlines from "@/components/fx/outlines.json";
import { COME, FRAME, GAZE, gazeAt, GO, LIFT_OFF, pictureAt, playScene, REACTIONS, SCENES, type Reaction } from "@/components/fx/scenes";
import { Icon } from "@/components/icons/Icons";
import { cn, prefersReducedMotion } from "@/lib/utils";
import styles from "./ChatGuy.module.css";

type Sheet = keyof typeof SCENES;
const { size, still } = SCENES.corner;
const ASK = "Ask me";

/** Where he can be, the best first. The "low" ones have the bubble beside his head, to fit between two rows. */
const PLACES = ["", "small", "left", "left small", "low", "left low"];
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
    guy.dataset.place = place;
    const box = guy.getBoundingClientRect();
    const bubble = guy.lastElementChild as HTMLElement;
    // The small music player floats at the bottom, on the left or from side to side. Its top is his floor: he stands on it, on the left.
    const dock = document.querySelector<HTMLElement>("[data-dock]");
    const floor = dock?.offsetTop ?? window.innerHeight; // not moved by the card's way in
    const [x, y] = [box.left + bubble.offsetLeft, box.top + bubble.offsetTop];
    // His own shape in the picture, and the bubble. Offsets leave out its pop.
    const mine = [[box.left + box.width * 0.05, box.top + box.height * 0.08, box.left + box.width * 0.8, floor], [x, y, x + bubble.offsetWidth, y + bubble.offsetHeight]];
    let area = 0;
    for (const [left, top, right, bottom] of mine) {
      for (const other of others) area += Math.max(0, Math.min(right, other.right) - Math.max(left, other.left)) * Math.max(0, Math.min(bottom, other.bottom, floor) - Math.max(top, other.top));
    }
    return (dock && !place.startsWith("left")) || (phone && /small|low/.test(place)) ? Infinity : area;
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

const sheetOf = (name: Sheet) => `/desk/peek-${name}.webp`;
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const between = (from: number, to: number) => from + Math.random() * (to - from);
const load = (name: Sheet) => {
  const picture = new Image();
  picture.src = sheetOf(name);
  return picture.decode();
};

/** Puts one picture of a sheet on him. */
function show(actor: HTMLElement, name: Sheet, frame: number) {
  Object.assign(actor.style, { backgroundImage: `url(${sheetOf(name)})`, backgroundSize: `${SCENES[name].count * 100}% 100%`, backgroundPositionX: pictureAt(SCENES[name], frame) });
}

/** Changes what the bubble says. The name of the button stays the same, so a screen reader does not hear of it. */
function say(actor: HTMLElement, line = ASK) {
  const button = actor.parentElement!;
  const bubble = button.lastElementChild!;
  if (bubble.textContent === line) return;
  bubble.textContent = line;
  button.toggleAttribute("data-says", line !== ASK);
  bubble.getAnimations().forEach((one) => { if (!(one instanceof CSSTransition)) one.cancel(); });
  bubble.animate([{ transform: "scale(0.8)" }, { transform: "scale(1.06)", offset: 0.6 }, { transform: "none" }], { duration: 260, easing: "ease-out" });
}

/** Everything he does goes through here: whatever he was at stops, and with it the line he said. */
function perform(actor: HTMLElement, name: Sheet, frames: number[], options?: KeyframeAnimationOptions) {
  actor.getAnimations().forEach((one) => one.cancel());
  say(actor);
  show(actor, name, frames[frames.length - 1]);
  return playScene(actor, SCENES[name], frames, { fill: "none", ...options });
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
  button.toggleAttribute("data-says", true);
  const free = !covered(button)[Math.max(0, PLACES.indexOf(button.dataset.place ?? ""))];
  bubble.textContent = ASK;
  button.removeAttribute("data-says");
  return free;
}

/** The place in a row of GAZE that is closest to `to`. */
const closest = (row: number[], to: number) => row.reduce((best, one, i) => (Math.abs(one - to) < Math.abs(row[best] - to) ? i : best), 0);
const AHEAD = { x: GAZE.x.length >> 1, y: GAZE.y.length - 1 };

let greeted = false; // he waves once for each visit

/** While he stands in the corner: his head and eyes follow the mouse or the last touch, he blinks and glances around, and now and then he does one of REACTIONS. Returns how to stop that. */
function live(actor: HTMLElement) {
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

  const follow = (event: PointerEvent) => Object.assign(pointer, { x: event.clientX, y: event.clientY, at: performance.now(), touch: event.pointerType !== "mouse" });
  const scrolled = () => { scrolledAt = performance.now(); };
  const tick = () => {
    if (document.hidden || actor.getAnimations().length || button.dataset.moving !== undefined || button.dataset.flying !== undefined) {
      shown = -1;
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
function ToTop({ onClick, onIntent }: { onClick: () => void; onIntent: () => void }) {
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
    <button type="button" onClick={onClick} onPointerEnter={onIntent} onFocus={onIntent} aria-label="Back to top" title="Back to top" data-hidden={shown ? undefined : ""} className={cn(styles.top, "print:hidden")}>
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

/** Christian at the bottom of the screen, as the button that opens the chat. Without `here` he ducks away, and only the bubble comes back when the keyboard gets there. */
export function ChatGuy({ here, onClick, ref }: { here: boolean; onClick: () => void; ref: RefObject<HTMLButtonElement | null> }) {
  const me = useRef<HTMLSpanElement>(null);
  const guy = useRef<HTMLButtonElement>(null);
  const [ready, setReady] = useState(false);
  const [focused, setFocused] = useState(false);
  const wasUp = useRef(false);
  const upNow = useRef(false);
  const flying = useRef(false);
  const up = ready && here;

  useEffect(() => {
    let gone = false;
    // Also when it fails: the bubble alone works as the button.
    load("corner").catch(() => {}).then(() => { if (!gone) setReady(true); });
    return () => { gone = true; };
  }, []);

  // The page scrolls and the others of him move, so he looks again and again. He stays where he is while nothing is under him.
  // Before the paint: the place he had last time is never seen, nor does the small music player jump across for it.
  useLayoutEffect(() => {
    if (!up) return;
    const [button, actor] = [guy.current!, me.current!];
    let moving: Animation | null = null;
    let freeSince = 0;
    const look = (first?: boolean) => {
      if (moving || flying.current) return;
      const at = Math.max(0, PLACES.indexOf(button.dataset.place ?? ""));
      // Free in the best place, nothing below can move him, so the other places are not measured.
      if (at === 0 && !covered(button, [PLACES[0]])[0]) {
        freeSince = 0;
        return;
      }
      const areas = covered(button);
      // A longer line than usual can be what is in the way.
      if (areas[at] && button.dataset.says !== undefined) {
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
        return;
      }
      button.dataset.moving = "";
      moving = perform(actor, "corner", GO, { fill: "both" });
      moving.onfinish = () => {
        // The page can have scrolled while he ducked.
        button.dataset.place = PLACES[onSideOf(next, covered(button))];
        delete button.dataset.moving;
        moving!.cancel();
        moving = null;
        react(actor, REACTIONS.aside);
      };
    };
    look(true);
    const again = setInterval(look, 300);
    return () => {
      clearInterval(again);
      moving?.cancel();
      delete button.dataset.moving;
    };
  }, [up]);

  useEffect(() => {
    const actor = me.current;
    upNow.current = up;
    if (!actor || up === wasUp.current || flying.current) return; // his flight looks where he has to be when it ends
    wasUp.current = up;
    if (prefersReducedMotion()) show(actor, "corner", up ? still : 0);
    else perform(actor, "corner", up ? COME : GO);
  }, [up]);

  // The other pictures only once he is there: nobody waits for them.
  useEffect(() => {
    const actor = me.current;
    if (!up || !actor || prefersReducedMotion()) return;
    let stop: (() => void) | undefined;
    let gone = false;
    Promise.all((["gaze", "antics"] as const).map(load)).then(() => { if (!gone) stop = live(actor); }, () => {});
    return () => {
      gone = true;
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
    if (prefersReducedMotion() || !up || flying.current) {
      window.scrollTo({ top: 0 }); // smooth or not: globals.css says
      return;
    }
    flying.current = true;
    // From the click on: a visitor who scrolls while he takes off keeps the page.
    let taken = false;
    const takeOver = () => { taken = true; };
    const theirs = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
    theirs.forEach((type) => window.addEventListener(type, takeOver, { passive: true }));
    while (button.dataset.moving !== undefined) await wait(50); // on his way to the other side
    const pictures = Promise.race([load("fly").then(() => true, () => false), wait(800).then(() => false)]);
    const { bottom: floor } = actor.getBoundingClientRect(); // of the whole picture: on a wide screen his legs are below the screen
    perform(actor, "corner", [still], { duration: 900 }); // he waits for the pictures
    if (await pictures) {
      const { scene, play, line } = REACTIONS.fly;
      const side = button.dataset.place?.startsWith("left") ? 1 : -1; // to the middle of the screen
      const { width, above, below } = SCENES.fly.size;
      button.style.setProperty("--width", `${width}`);
      button.style.setProperty("--height", `${above}`);
      button.style.setProperty("--below", `${below}`);
      touch.style.clipPath = outlines.fly;
      button.dataset.flying = "";
      const box = button.getBoundingClientRect();
      const from = `0 ${floor - box.bottom}px`;
      const high = Math.max(0, Math.min(window.innerHeight * 0.44, window.innerHeight - box.height - 96)); // his fist stays under the header
      const ready = button.animate([{ translate: from }, { translate: from }], { fill: "both" });
      await perform(actor, scene, LIFT_OFF, { fill: "both" }).finished.catch(() => {});
      perform(actor, scene, play, { iterations: Infinity });
      say(actor, line);
      const rise = button.animate([
        { translate: from, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
        { translate: `${side * 0.5}rem ${high * -0.85}px`, offset: 0.45, easing: "ease-in-out" },
        { translate: `${side}rem ${-high}px` },
      ], { duration: 2400, fill: "both" });
      ready.cancel();
      await Promise.all([wait(1300), glide(() => taken)]);
      const now = getComputedStyle(button).translate;
      const to = upNow.current ? "0 115%" : `${side * 1.5}rem calc(-100vh - 100%)`;
      const leave = button.animate([{ translate: now }, { translate: to }], { duration: 600, easing: "cubic-bezier(0.5, 0, 0.9, 0.6)", fill: "both" });
      await leave.finished.catch(() => {});
      rise.cancel();
      leave.cancel();
      button.style.setProperty("--width", `${size.width}`);
      button.style.setProperty("--height", `${size.above}`);
      button.style.setProperty("--below", `${size.below}`);
      touch.style.clipPath = outlines.corner;
      delete button.dataset.flying;
    } else if (!taken) window.scrollTo({ top: 0 });
    theirs.forEach((type) => window.removeEventListener(type, takeOver));
    flying.current = false;
    wasUp.current = upNow.current;
    if (upNow.current) react(actor, REACTIONS.landing);
    else {
      actor.getAnimations().forEach((one) => one.cancel());
      say(actor);
      show(actor, "corner", 0);
    }
  };

  return (
    <>
      {/* His flight is fetched only when the button is reached for. */}
      <ToTop onClick={goUp} onIntent={() => { if (!prefersReducedMotion()) load("fly").catch(() => {}); }} />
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
          aria-haspopup="dialog"
          aria-label="Ask me: open the AI assistant"
          className={cn(styles.guy, up && styles.up, ready && (here || focused) && styles.asks, "print:hidden")}
          style={{ "--width": size.width, "--height": size.above, "--below": size.below } as CSSProperties}
        >
          <span ref={me} className={styles.me} style={{ backgroundSize: `${SCENES.corner.count * 100}% 100%`, backgroundPositionX: 0 }} />
          <span className={styles.touch} style={{ clipPath: outlines.corner }} />
          <span className={styles.bubble}>{ASK}</span>
        </button>
      </div>
    </>
  );
}
