"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { preload } from "react-dom";
import { breathe } from "@/components/draft/breathe";
import type { Home, Pick, Progress } from "@/components/draft/setup/home";
import type { Song } from "@/components/draft/setup/song";
import styles from "@/components/draft/draft.module.css";
import { STILLS, stillFile, stillSet } from "@/components/draft/stills";
import { whenAsked, type Waiting } from "@/components/draft/whenAsked";
import { watchStutter } from "@/lib/slow";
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
  /** What it waits for, on a phone or a slow device. Null once it no longer does. */
  onWait: (waiting: Waiting | null) => void;
  onPick: (pick: Pick) => void;
  onProgress: Progress;
};

const TALL = STILLS[STILLS.length - 1];

/** The 3D desk. A still picture of it shows until it is ready (built only after a click, tap or mouse over the picture or a press on its button, on a slow device after the button), and stays if the browser cannot draw it or the visitor wants less motion. */
export function DeskScene({ home, night, listening, loud, song, onLive, onWait, onPick, onProgress }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const latest = useRef({ night, listening, loud, song, onLive, onWait, onPick, onProgress });
  const [hovered, setHovered] = useState<string | null>(null);
  const [covered, setCovered] = useState(false); // the 3D has faded in over the still, so a new theme needs no new still
  const tap = useRef<() => void>(undefined); // the picture does what "Click for 3D" does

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
      const watch = watchStutter();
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
        // Far too slow, and for longer: one more step down.
        if (watch.stutters(time, step)) {
          sharpness = 0.75;
          fit();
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
        watch.reset(before);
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

    whenAsked(signal, {
      onWait: (waiting) => {
        tap.current = waiting?.quiet ? waiting.press : undefined; // a slow device has the warning on its button to read first
        latest.current.onWait(waiting);
      },
      onAsked: announce,
      onNever: () => latest.current.onLive(false),
      go: () => {
        if (!signal.aborted) start().catch((error) => {
          console.warn("The 3D desk can't be shown here.", error);
          canvas.remove();
          if (signal.aborted) return;
          latest.current.onLive(false);
          latest.current.onWait({ failed: true });
        });
      },
    });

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
      <div ref={box} onClick={() => tap.current?.()} onPointerMove={({ pointerType }) => { if (pointerType === "mouse") tap.current?.(); }} role="img" aria-label="Christian as a 3D memoji at his desk, with his PC, screens, phone, coffee and awards" className={styles.scene}>
        {hovered && <p aria-hidden className={styles.hovered}>{hovered}</p>}
      </div>
    </>
  );
}
