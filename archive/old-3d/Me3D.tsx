"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import type { Me, Mood } from "@/components/draft/createMe";
import { prefersReducedMotion } from "@/lib/utils";

export type Act = (mood: Mood, seconds: number) => void;

/** The 3D memoji. A still picture of it shows while it loads, and stays if the browser cannot draw 3D. */
export function Me3D({ listening, act }: { listening: boolean; act: RefObject<Act | null> }) {
  const box = useRef<HTMLDivElement>(null);
  const me = useRef<Me | null>(null);
  const music = useRef(listening);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const holder = box.current;
    if (!holder) return;
    const still = prefersReducedMotion();
    const canvas = document.createElement("canvas");
    canvas.className = "absolute inset-0 h-full w-full";
    const stop = new AbortController();
    const { signal } = stop;
    let frame = 0;
    let onScreen = true;
    let resized: ResizeObserver | undefined;
    let seen: IntersectionObserver | undefined;

    const tick = (time: number) => {
      me.current?.render(time / 1000);
      frame = still ? 0 : requestAnimationFrame(tick);
    };
    const update = () => {
      cancelAnimationFrame(frame);
      frame = onScreen && !document.hidden ? requestAnimationFrame(tick) : 0;
    };

    const start = async () => {
      const { createMe } = await import("@/components/draft/createMe");
      if (signal.aborted) return;
      holder.append(canvas);
      const made = await createMe(canvas, still);
      if (signal.aborted) return made.dispose();
      me.current = made;
      made.listen(music.current);
      made.render(0);
      setReady(true);
      resized = new ResizeObserver(() => {
        made.resize();
        made.render(performance.now() / 1000);
      });
      resized.observe(holder);
      seen = new IntersectionObserver(([entry]) => {
        onScreen = entry.isIntersecting;
        update();
      });
      seen.observe(holder);
      document.addEventListener("visibilitychange", update, { signal });
      canvas.addEventListener("webglcontextlost", () => setReady(false), { signal });
      canvas.addEventListener("webglcontextrestored", () => setReady(true), { signal });
      if (still) return;
      act.current = (mood, seconds) => made.act(mood, seconds, performance.now() / 1000);
      canvas.addEventListener("pointerdown", () => made.tap(performance.now() / 1000), { signal });
      window.addEventListener(
        "pointermove",
        (event) => {
          const face = holder.getBoundingClientRect();
          const reach = (distance: number, size: number) => Math.max(-1, Math.min(1, distance / (size / 2)));
          made.look(
            reach(event.clientX - (face.left + face.width / 2), window.innerWidth),
            reach(event.clientY - (face.top + face.height * 0.4), window.innerHeight),
          );
        },
        { signal, passive: true },
      );
    };
    start().catch(() => canvas.remove());

    return () => {
      stop.abort();
      act.current = null;
      cancelAnimationFrame(frame);
      resized?.disconnect();
      seen?.disconnect();
      me.current?.dispose();
      me.current = null;
      canvas.remove();
    };
  }, [act]);

  useEffect(() => {
    music.current = listening;
    me.current?.listen(listening);
    me.current?.render(performance.now() / 1000);
  }, [listening]);

  return (
    <div ref={box} role="img" aria-label="Christian as a 3D memoji, working on a laptop" className="relative h-full w-full">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/memoji/me.webp" alt="" className={`h-full w-full ${ready ? "invisible" : ""}`} />
    </div>
  );
}
