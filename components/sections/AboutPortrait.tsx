"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Portrait3D } from "@/components/draft/Portrait3D";
import { AskMe } from "@/components/fx/AskMe";
import { claim, isGuyHere, subscribe } from "@/components/fx/onStage";
import outlines from "@/components/fx/outlines.json";
import { useChat } from "@/components/providers/ChatProvider";
import { fit, hasRoom, SHEET, sheetFrame, stepsFor, walkAt, wanted, type Pose } from "@/components/draft/walk";
import { prefersReducedMotion } from "@/lib/utils";
import styles from "./AboutPortrait.module.css";

/** Christian walks in from the right, side on, and turns to stand from the waist up behind the line under About. Scrolled back up, he walks out again. On touch screens he is just there. The 3D portrait is a 3.5 MB download, so they and Save-Data keep the still pictures. */
export function AboutPortrait() {
  const [use3D, setUse3D] = useState(false);
  const place = useRef<HTMLDivElement>(null);
  const me = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const pose = useRef<Pose>({ stride: 0, turn: 0 });
  const greet = useRef<(() => void) | null>(null);
  const { openChat } = useChat();
  const live = useRef<() => void>(undefined);
  const onLive = useCallback(() => live.current?.(), []);

  useEffect(() => {
    const [spot, walker, pictures] = [place.current, me.current, sheet.current];
    if (!spot || !walker || !pictures) return;
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    const touch = window.matchMedia("(pointer: coarse)").matches;
    const in3D = !connection?.saveData && !touch;
    setUse3D(in3D);
    const shown = new IntersectionObserver((entries) => claim(spot, "about", entries.at(-1)!.isIntersecting));
    const justHere = () => {
      walker.dataset.state = "here";
      shown.observe(spot);
    };
    const leave = () => {
      shown.disconnect();
      claim(spot, "about", false);
    };
    if (touch || prefersReducedMotion()) {
      justHere();
      return leave;
    }

    let frame = 0;
    let late = 0;
    let isLive = false;
    let isNear = false;
    let isLate = false;
    let isIn = false;
    let done = 0;
    let heading = 1; // 1 is to the left, -1 the way back
    let stride = 0;
    let steps = 4;
    let way = 0;
    let size = 1;
    const ready = new Image();

    const show = () => {
      const { left, turn } = walkAt(done, steps);
      pose.current = { stride, turn: turn * heading };
      const walking = done > 0 && done < 1;
      walker.style.translate = walking ? `${left * way}px` : "";
      walker.style.scale = walking ? `${1 - (1 - size) * turn}` : "";
      pictures.style.backgroundPositionX = `${(sheetFrame({ stride, turn }) / (SHEET.length - 1)) * 100}%`;
      pictures.style.scale = heading < 0 ? "-1 1" : "";
      walker.dataset.state = walking ? "walking" : done ? "here" : "away";
    };

    const walk = () => {
      let last = performance.now();
      const step = (time: number) => {
        const passed = Math.min(50, Math.max(0, time - last)); // a hiccup pauses him, and doesn't skip his walk
        last = time;
        const before = walkAt(done, steps).stride;
        done = Math.min(1, Math.max(0, done + ((isIn ? 1 : -1) * passed) / Math.max(2000, (way / spot.clientHeight) * 1500)));
        stride += Math.abs(walkAt(done, steps).stride - before); // his legs never go backwards
        heading = Math.min(1, Math.max(-1, heading + ((isIn ? 1 : -1) * passed) / 250)); // he turns round, and doesn't flip
        show();
        frame = done === (isIn ? 1 : 0) ? 0 : requestAnimationFrame(step);
        if (frame) return;
        spot.style.removeProperty("--edge"); // at rest, nothing under the line shows
        if (!done) claim(spot, "about", false);
      };
      step(last);
    };

    const tryWalk = () => {
      const { top, left, width, height } = spot.getBoundingClientRect();
      const { right } = spot.parentElement!.getBoundingClientRect(); // where the line under him ends
      const screen = document.documentElement.clientWidth;
      const wide = hasRoom(screen - right, width);
      const seen = top + height > 0 && top < window.innerHeight;
      if (done) claim(spot, "about", seen);
      const most = (window.innerHeight - top) / height >= 0.4 && top + height > 0;
      if (!most) {
        clearTimeout(late);
        late = 0;
        isLate = false;
      } else if (!late) {
        late = window.setTimeout(() => {
          isLate = true;
          tryWalk();
        }, 1500); // a slow download doesn't keep him away
      }
      const next = wanted(isIn, top, height, window.innerHeight, isLate, wide);
      if (!next && !done) claim(spot, "about", false);
      if (next === isIn) return;
      if (next && !done) {
        if (!isNear || !(isLate || (in3D ? isLive : ready.complete))) return;
        claim(spot, "about", true);
        if (isGuyHere()) return; // he leaves the corner first, and this is called again
      }
      if (next && !isLive && !ready.naturalWidth) {
        justHere(); // nothing to walk with
        stop();
        return;
      }
      isIn = next;
      if (frame) return; // on his way, he turns round
      size = fit(window.innerHeight - top, height, wide);
      way = screen - left - ((1 - size) * width) / 2; // from just off the screen
      // Right of where the line ends he shows all of himself. Without the room, nothing under it does.
      if (wide) spot.style.setProperty("--edge", `${right - left}px`);
      else spot.style.removeProperty("--edge");
      steps = stepsFor(way / height / size);
      heading = next ? 1 : -1;
      stride = walkAt(done, steps).stride;
      walk();
    };
    live.current = () => {
      isLive = true;
      tryWalk();
    };
    ready.onload = ready.onerror = tryWalk;
    const stopListening = subscribe(tryWalk);
    const listening = new AbortController();
    window.addEventListener("scroll", tryWalk, { passive: true, signal: listening.signal });
    window.addEventListener("resize", tryWalk, { passive: true, signal: listening.signal });

    const near = new IntersectionObserver((entries) => {
      if (!isNear && entries.at(-1)!.isIntersecting) {
        isNear = true;
        ready.src = "/desk/walk.webp";
      }
      tryWalk();
    }, { threshold: [0, 0.4] });
    near.observe(spot);

    const stop = () => {
      stopListening();
      listening.abort();
      near.disconnect();
      clearTimeout(late);
      cancelAnimationFrame(frame);
      ready.onload = ready.onerror = null; // a picture that comes late doesn't start him over
      live.current = undefined;
    };
    return () => {
      stop();
      leave();
    };
  }, []);

  return (
    <div ref={place} className={`${styles.place} relative mx-auto aspect-[9/10] w-full max-w-[27rem]`}>
      <div ref={me} data-state="away" className={`${styles.me} h-full w-full`}>
        {use3D ? <Portrait3D pose={pose} greet={greet} onLive={onLive} /> : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/desk/portrait.webp" alt="Christian as a 3D character, in a black shirt" width={900} height={1000} loading="lazy" className="h-full w-full" />
        )}
        <div ref={sheet} aria-hidden className={styles.sheet} />
        <button
          type="button"
          aria-label="Ask Christian: open the AI assistant"
          onClick={() => {
            greet.current?.();
            openChat();
          }}
          className={styles.touch}
          style={{ "--outline": outlines.portrait } as CSSProperties}
        />
        <AskMe className={styles.ask} />
      </div>
    </div>
  );
}
