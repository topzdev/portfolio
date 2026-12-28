"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { preload } from "react-dom";
import { breathe } from "@/components/draft/breathe";
import type { Home, Pick, Progress } from "@/components/draft/setup/home";
import type { Song } from "@/components/draft/setup/song";
import styles from "@/components/draft/draft.module.css";
import { STILLS, stillFile, stillSet } from "@/components/draft/stills";
import { drawsFast } from "@/lib/graphics";
import { prefersReducedMotion } from "@/lib/utils";

type Props = {
  home: RefObject<Home | null>;
  night: boolean;
  listening: boolean;
  /** The music comes from the speakers. */
  loud: boolean;
  song: Song | null;
  /** Called with true once the 3D desk is on the page, and with false when there is none. */
  onLive: (live: boolean) => void;
  /** On a phone: true while it waits for the first touch. */
  onWait: (waiting: boolean) => void;
  onPick: (pick: Pick) => void;
  onProgress: Progress;
};

const TALL = STILLS[STILLS.length - 1];

/** A phone, held either way. Building the desk freezes one for seconds, so there it waits to be asked. */
const PHONE = "(pointer: coarse) and (max-width: 48rem), (pointer: coarse) and (max-height: 32rem)";
let touched = false; // once is enough: coming back from another page does not wait again

/** The 3D desk. A still picture of it shows until it is ready (on a phone, built only after a touch or scroll), and stays if the browser cannot draw it, has no graphics card to draw it with, or the visitor wants less motion. */
export function DeskScene({ home, night, listening, loud, song, onLive, onWait, onPick, onProgress }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const latest = useRef({ night, listening, loud, song, onLive, onWait, onPick, onProgress });
  const [hovered, setHovered] = useState<string | null>(null);
  const [covered, setCovered] = useState(false); // the 3D has faded in over the still, so a new theme needs no new still

  useEffect(() => {
    latest.current = { night, listening, loud, song, onLive, onWait, onPick, onProgress };
  });

  useEffect(() => {
    const holder = box.current;
    if (!holder) return;
    if (prefersReducedMotion()) return latest.current.onLive(false);
    const canvas = document.createElement("canvas");
    const stop = new AbortController();
    const { signal } = stop;
    const small = window.matchMedia("(max-width: 48rem), (pointer: coarse)").matches;
    let sharpness = small ? 1.5 : 1.75;
    let frame = 0;
    let pause = 0;
    let onScreen = true;
    let lost = false;
    let made: Home | undefined;
    let resized: ResizeObserver | undefined;
    let seen: IntersectionObserver | undefined;

    const tell: Progress = (...now) => { if (!signal.aborted) latest.current.onProgress(...now); };
    const announce = () => tell("engine", 0, 1, "Getting the 3D tools"); // the loading bar shows from here
    const start = async () => {
      if (!drawsFast()) throw new Error("No graphics card to draw it with.");
      // Asked for beside the 3D code, not after it. Each has to be asked the way three.js asks, or it comes down twice.
      for (const name of ["wide", "tall", "phone-lock", "phone-start"]) preload(`/desk/${name}.webp`, { as: "image", crossOrigin: "anonymous", fetchPriority: "low" });
      for (const name of ["me", "head"]) preload(`/desk/${name}.glb`, { as: "fetch", crossOrigin: "anonymous", fetchPriority: "low" });
      const { createHome } = await import("@/components/draft/setup/home");
      if (signal.aborted) return;
      tell("pictures", 0, 5, "Wallpapers and my memoji");
      const room = await createHome(canvas, { small, onPick: (pick) => { setHovered(null); latest.current.onPick(pick); }, onHover: setHovered, onProgress: tell });
      if (signal.aborted) return room.dispose();
      made = room;
      const fit = () => room.resize(holder.clientWidth, holder.clientHeight, sharpness);
      fit();
      const used = latest.current;
      room.night(used.night); // paints the city
      await breathe();
      if (signal.aborted) return;
      room.listen(used.listening, used.loud);
      room.song(used.song);
      room.update(0, true);
      tell("lights", 0, 1, "Drawing the first picture");
      await breathe();
      if (signal.aborted) return;
      await room.ready();
      if (signal.aborted) return;
      room.render(0);
      /* Full rate while the page is touched, and for long enough after that the camera and the desk get where they are going. */
      let awake = 0;
      const wake = () => { awake = Math.max(awake, performance.now() + 6000); };
      for (const type of ["pointerdown", "pointermove", "pointerup", "click", "touchmove", "wheel", "keydown", "scroll"]) window.addEventListener(type, wake, { signal, capture: true, passive: true });
      // What also happens with no touch: a timer or a spoken order moves the camera, and a game runs.
      const { play, glance, game } = room;
      room.play = (...to) => { wake(); play(...to); };
      room.glance = (thing) => { awake = performance.now() + 8000; glance(thing); }; // it looks for 5 s, then comes back
      room.game = (now) => { if (now?.phase === "playing") wake(); game(now); };
      canvas.addEventListener("animationend", () => { if (!lost) setCovered(true); }, { signal });
      holder.append(canvas);
      home.current = room;
      // What changed while it was getting ready.
      const { night: dark, listening: music, loud: speakers, song: playing } = latest.current;
      if (dark !== used.night) room.night(dark);
      if (music !== used.listening || speakers !== used.loud) room.listen(music, speakers);
      if (playing !== used.song) room.song(playing);
      latest.current.onLive(true);

      /* Draws less sharply when the device can't keep up. */
      let counted = 0;
      let since = 0;
      let before = 0;
      let rest = 0;
      let due = 0;
      let allowed = 0; // how long the pictures counted would take at the cap
      const tick = (time: number) => {
        // At most 60 pictures a second, and 30 when left alone. A screen's frames come a little early or late.
        const step = 1000 / (time < awake ? 60 : 30);
        if (time < due - 4) {
          frame = requestAnimationFrame(tick);
          return;
        }
        due = Math.max(due + step, time);
        // A very slow device gets a rest between pictures, or links would never open.
        rest = time - before - rest > 150 ? 120 : 0;
        before = time;
        if (rest) pause = window.setTimeout(() => { frame = requestAnimationFrame(tick); }, rest);
        else frame = requestAnimationFrame(tick);
        // Measured against the cap, or the 30 alone would look like a slow device.
        allowed += step;
        if (++counted === 60) {
          if (sharpness > 1 && time - since > allowed * 1.68) {
            sharpness = 1;
            fit();
          }
          counted = 0;
          allowed = 0;
          since = time;
        }
        room.update(time / 1000);
        room.render(time / 1000);
      };
      const run = () => {
        cancelAnimationFrame(frame);
        clearTimeout(pause);
        counted = 0;
        rest = 0;
        due = 0;
        allowed = 0;
        wake();
        since = before = performance.now();
        if (onScreen && !lost && !document.hidden) frame = requestAnimationFrame(tick);
      };
      resized = new ResizeObserver(() => {
        fit();
        room.render(performance.now() / 1000);
      });
      resized.observe(holder);
      seen = new IntersectionObserver(([entry]) => {
        onScreen = entry.isIntersecting;
        run();
      });
      seen.observe(holder);
      document.addEventListener("visibilitychange", run, { signal });
      // The still picture stays from here on: a restored context has lost the light of the room and its shadows.
      canvas.addEventListener("webglcontextlost", () => {
        lost = true;
        run();
        resized?.disconnect();
        canvas.remove();
        setHovered(null);
        setCovered(false);
        home.current = null;
        latest.current.onLive(false);
      }, { signal });
      window.addEventListener("pointermove", ({ clientX, clientY, pointerType }) => {
        const area = holder.getBoundingClientRect();
        holder.style.setProperty("--x", `${((clientX - area.left) / area.width) * 100}%`);
        holder.style.setProperty("--y", `${clientY - area.top}px`);
        if (pointerType === "mouse") room.look((clientX / window.innerWidth) * 2 - 1, (clientY / window.innerHeight) * 2 - 1);
      }, { signal, passive: true });
    };

    /* The words and buttons come first: the 3D loads when the page has finished and the browser has time. */
    const go = () => {
      if (!signal.aborted) start().catch((error) => {
        console.warn("The 3D desk can't be shown here.", error);
        canvas.remove();
        if (!signal.aborted) latest.current.onLive(false);
      });
    };
    const whenIdle = (then: () => void) => {
      if ("requestIdleCallback" in window) requestIdleCallback(() => setTimeout(then), { timeout: 2500 }); // out of the idle task, or every breathe() waits as long as idle work
      else setTimeout(then, 400);
    };
    const begin = () => {
      if (touched) requestAnimationFrame(() => setTimeout(go)); // the bar is drawn first, so the touch is seen to count
      else whenIdle(go);
    };
    const whenLoaded = (then: () => void) => {
      if (document.readyState === "complete") then();
      else window.addEventListener("load", then, { signal, once: true });
    };
    if (touched || !window.matchMedia(PHONE).matches) {
      announce();
      whenLoaded(begin);
    } else {
      const asked = new AbortController();
      const ask = ({ type, target }: Event) => {
        // A tap on a link that leaves the page is not for the desk. A swipe that starts on one still scrolls.
        if (type === "pointerdown" && (target as Element).closest("a[href]:not([href^='#'])")) return;
        asked.abort();
        latest.current.onWait(false);
        touched = true;
        announce();
        whenLoaded(begin);
      };
      signal.addEventListener("abort", () => asked.abort());
      // No label where the touch would bring no 3D. Finding out would slow the first load, so it waits.
      whenLoaded(() => whenIdle(() => {
        if (asked.signal.aborted) return;
        if (drawsFast()) return latest.current.onWait(true);
        asked.abort();
        latest.current.onLive(false);
      }));
      for (const type of ["pointerdown", "touchmove", "scroll", "keydown"]) window.addEventListener(type, ask, { signal: asked.signal, capture: true, passive: true });
    }

    return () => {
      stop.abort();
      cancelAnimationFrame(frame);
      clearTimeout(pause);
      resized?.disconnect();
      seen?.disconnect();
      home.current = null;
      made?.dispose();
      canvas.remove();
    };
  }, [home]);

  useEffect(() => home.current?.night(night), [home, night]);
  useEffect(() => home.current?.listen(listening, loud), [home, listening, loud]);
  useEffect(() => home.current?.song(song)); // it draws only what changed

  return (
    <>
      {/* Both themes are in the page, and the CSS shows one. A lazy picture that is not shown is not downloaded. */}
      <div hidden={covered}>
        {(["day", "night"] as const).map((look) => (
          <picture key={look} className={styles[look]}>
            {STILLS.flatMap((still) => (["avif", "webp"] as const).map((type) => (still.media || type === "avif") && <source key={still.name + type} type={`image/${type}`} media={still.media} srcSet={stillSet(look, still, type)} sizes={still.sizes} />))}
            {/* loading goes first: Safari starts the download as soon as it reads the file name */}
            <img loading="lazy" fetchPriority="high" alt="" sizes={TALL.sizes} srcSet={stillSet(look, TALL, "webp")} src={stillFile(look, TALL.name, 816)} className={styles.still} />
          </picture>
        ))}
      </div>
      <div ref={box} role="img" aria-label="Christian as a 3D memoji at his desk, with his PC, screens, phone, coffee and awards" className={styles.scene}>
        {hovered && <p aria-hidden className={styles.hovered}>{hovered}</p>}
      </div>
    </>
  );
}
