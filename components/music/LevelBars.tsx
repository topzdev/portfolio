"use client";

import { useEffect, useRef } from "react";
import { useMusic } from "@/components/providers/MusicProvider";
import { prefersReducedMotion } from "@/lib/utils";

/** Bars driven by the sound that is actually playing. */
export function LevelBars({ count = 4, className }: { count?: number; className?: string }) {
  const { playing, readLevels } = useMusic();
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const bars = Array.from(ref.current?.children ?? []) as HTMLElement[];
    const rest = () => bars.forEach((bar) => (bar.style.transform = "scaleY(0.15)"));
    if (!playing || prefersReducedMotion()) {
      rest();
      return;
    }

    const levels = new Uint8Array(32);
    let frame = 0;
    const draw = () => {
      readLevels(levels);
      bars.forEach((bar, i) => {
        // The top third of the spectrum is close to silent in most songs.
        const level = levels[Math.floor((i / bars.length) * 20) + 1] / 255;
        bar.style.transform = `scaleY(${Math.max(0.15, level).toFixed(3)})`;
      });
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [playing, readLevels]);

  return (
    <span ref={ref} className={className} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className="h-full min-w-0 flex-1 origin-bottom rounded-sm bg-current"
          style={{ transform: "scaleY(0.15)" }}
        />
      ))}
    </span>
  );
}
