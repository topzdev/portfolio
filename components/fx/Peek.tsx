"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { useChat } from "@/components/providers/ChatProvider";
import { cn, prefersReducedMotion } from "@/lib/utils";
import { isOnStage, setOnStage, subscribe, useOnStage } from "./onStage";
import outlines from "./outlines.json";
import styles from "./Peek.module.css";
import { FRAME, GO, pictureAt, playScene, SCENES, type Scene } from "./scenes";

/** Christian does something at the edge of a section when it is scrolled to, and leaves again. Goes right before the section, and takes no room. A click on him opens the chat. With less motion he just stays there. */
export function Peek({ at }: { at: Exclude<keyof typeof SCENES, "corner" | "lift" | "gaze" | "antics" | "fly"> }) {
  const scene: Scene = SCENES[at];
  const place = useRef<HTMLDivElement>(null);
  const me = useRef<HTMLDivElement>(null);
  const [due, setDue] = useState(false);
  const showing = useRef<Animation | null>(null);
  // Only About me asks for him while he is here. Then he finishes soon, and walks in there.
  const crowded = useOnStage(place) && due;
  const { openChat } = useChat();

  useEffect(() => {
    const spot = place.current;
    if (!spot) return;
    let gone = false;
    let close = false;
    let played = false; // once for each time he is scrolled to
    const start = () => {
      if (gone || played || !close || isOnStage(spot)) return;
      const { top, bottom } = spot.getBoundingClientRect();
      if (bottom < 64 || top > window.innerHeight) return; // `close` can be a moment old after a jump
      played = true;
      setDue(true);
    };
    // Whoever is still on the page finishes first.
    const stopListening = subscribe(start);
    const seen = new IntersectionObserver((entries) => {
      if (entries.at(-1)!.isIntersecting) return;
      played = false;
      setDue(false);
    }, { rootMargin: "-64px 0px 0px 0px" });
    // Clear of the header, and far enough up to be noticed.
    const near = new IntersectionObserver((entries) => {
      close = entries.at(-1)!.intersectionRatio >= 0.75;
      if (!close) return;
      const picture = new Image();
      picture.src = `/desk/peek-${at}.webp`;
      picture.decode().then(start, () => {});
    }, { threshold: 0.75, rootMargin: "-64px 0px -12% 0px" });
    seen.observe(spot);
    near.observe(spot);
    return () => {
      gone = true;
      stopListening();
      seen.disconnect();
      near.disconnect();
    };
  }, [at]);

  useLayoutEffect(() => {
    const spot = place.current;
    setOnStage(spot, due);
    return () => setOnStage(spot, false);
  }, [due]);

  // Before he is painted, or he would show in full for a moment.
  useLayoutEffect(() => {
    const actor = me.current;
    if (!due || !actor || prefersReducedMotion()) return;
    const delay = 450; // the one in the corner leaves first
    const show = playScene(actor, scene, scene.play, { delay });
    show.onfinish = () => setDue(false);
    showing.current = show;
    return () => {
      showing.current = null;
      show.cancel();
    };
  }, [due, scene]);

  useEffect(() => {
    if (!crowded) return;
    const show = showing.current;
    if (!show) {
      setDue(false);
      return;
    }
    const { endTime, delay } = show.effect!.getComputedTiming() as { endTime: number; delay: number };
    const now = Number(show.currentTime);
    const last = endTime - GO.length * FRAME;
    // Not in the middle of a pull-up (pictures 14 and up): he comes down first.
    const soon = Math.floor((Math.max(3000, now) - delay) / FRAME);
    const free = scene.play.findIndex((picture, i) => i >= soon && picture < 14);
    const leave = () => { show.currentTime = Math.max(Number(show.currentTime), last); };
    const wait = window.setTimeout(leave, Math.max(0, delay + Math.max(free, 0) * FRAME - now));
    return () => clearTimeout(wait);
  }, [crowded, scene]);

  const { width, above, below } = scene.size;
  return (
    <div aria-hidden className="relative z-10 print:hidden">
      <div ref={place} className={cn(styles.place, styles[at])} style={{ "--width": width, "--above": above, "--below": below } as CSSProperties}>
        {due && (
          <div ref={me} className={styles.me} style={{ backgroundImage: `url(/desk/peek-${at}.webp)`, backgroundSize: `${scene.count * 100}% 100%`, backgroundPositionX: pictureAt(scene, scene.still) }}>
            {/* Only for pointers: the character in the corner is the button for everyone else. Not focused, as it goes away. */}
            <button type="button" tabIndex={-1} onMouseDown={(event) => event.preventDefault()} onClick={openChat} className={styles.touch} style={{ clipPath: outlines[at] }} />
          </div>
        )}
      </div>
    </div>
  );
}
