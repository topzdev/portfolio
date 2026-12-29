"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import type { Portrait } from "@/components/draft/createPortrait";
import type { Pose } from "@/components/draft/walk";
import { loadsAlone } from "@/lib/slow";
import { cn, prefersReducedMotion } from "@/lib/utils";

/** Christian in 3D, from the waist up, with a canvas that goes on below the box for his legs (the parent clips it). A still picture of the same scene shows until he is ready, and stays if the device is slow, the browser cannot draw him or the visitor wants less motion. `pose` is how he walks right now, and `greet` makes him nod and think. */
export function Portrait3D({ className, pose, greet, onLive }: { className?: string; pose: RefObject<Pose>; greet: RefObject<(() => void) | null>; onLive: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const holder = box.current;
    if (!holder || prefersReducedMotion()) return;
    const canvas = document.createElement("canvas");
    canvas.className = "pointer-events-none absolute left-0 top-0 w-full";
    canvas.setAttribute("aria-hidden", "true");
    const stop = new AbortController();
    const { signal } = stop;
    let frame = 0;
    let rest = 0;
    let onScreen = false;
    let lost = false;
    let made: Portrait | undefined;
    let resized: ResizeObserver | undefined;
    let seen: IntersectionObserver | undefined;

    const start = async () => {
      if (!(await loadsAlone()) || signal.aborted) return;
      const { createPortrait, FULL } = await import("@/components/draft/createPortrait");
      if (signal.aborted) return;
      const portrait = await createPortrait(canvas);
      // A context lost while he loaded can't be drawn on: the picture stays.
      if (signal.aborted || canvas.getContext("webgl2")?.isContextLost()) return portrait.dispose();
      made = portrait;
      const fit = () => {
        portrait.resize(holder.clientWidth, holder.clientHeight, FULL);
        canvas.style.height = `${FULL * 100}%`;
        portrait.walk(pose.current);
        portrait.render(performance.now() / 1000);
      };
      const tick = (time: number) => {
        portrait.walk(pose.current);
        portrait.render(time / 1000);
        frame = requestAnimationFrame(tick);
      };
      const run = () => {
        cancelAnimationFrame(frame);
        if (onScreen && !lost && !document.hidden) frame = requestAnimationFrame(tick);
      };
      fit();
      holder.append(canvas);
      setLive(true);
      onLive();
      resized = new ResizeObserver(fit);
      resized.observe(holder);
      seen = new IntersectionObserver((entries) => {
        onScreen = entries.at(-1)!.isIntersecting;
        run();
      });
      seen.observe(holder);
      document.addEventListener("visibilitychange", run, { signal });
      canvas.addEventListener("webglcontextlost", () => {
        lost = true;
        run();
        canvas.remove();
        setLive(false);
      }, { signal });
      greet.current = () => {
        portrait.tap(performance.now() / 1000);
        portrait.act("think");
        clearTimeout(rest);
        rest = window.setTimeout(() => portrait.act("rest"), 2500);
      };
      if (!window.matchMedia("(pointer: fine)").matches) return;
      window.addEventListener("pointermove", (event) => {
        const { left, top, width, height } = holder.getBoundingClientRect();
        const reach = (distance: number, size: number) => Math.max(-1, Math.min(1, distance / (size / 2)));
        portrait.look(reach(event.clientX - left - width / 2, window.innerWidth), reach(event.clientY - top - height / 4, window.innerHeight));
      }, { signal, passive: true });
    };
    // His models are heavy: they only load once the visitor comes near.
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      start().catch(() => {});
    }, { rootMargin: "1200px 0px" });
    near.observe(holder);

    return () => {
      stop.abort();
      greet.current = null;
      cancelAnimationFrame(frame);
      clearTimeout(rest);
      near.disconnect();
      resized?.disconnect();
      seen?.disconnect();
      made?.dispose();
      canvas.remove();
    };
  }, [pose, greet, onLive]);

  return (
    <div ref={box} data-live={live || undefined} className={cn("relative aspect-[9/10] w-full max-w-[27rem]", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/desk/portrait.webp" alt="Christian as a 3D character, in a black shirt" width={900} height={1000} loading="lazy" className={cn("h-full w-full", live && "opacity-0")} />
    </div>
  );
}
