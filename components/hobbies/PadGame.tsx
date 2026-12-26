"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const ROUND_SECONDS = 15;
const BEST_KEY = "pad-game-best";
/** Laid out like a number pad, so the 1 to 9 keys line up with the squares. */
const PADS = [7, 8, 9, 4, 5, 6, 1, 2, 3];

function nextPad(current: number): number {
  const others = PADS.filter((pad) => pad !== current);
  return others[Math.floor(Math.random() * others.length)];
}

function readBest(): number {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

export function PadGame() {
  const [phase, setPhase] = useState<"idle" | "playing" | "done">("idle");
  const [lit, setLit] = useState(0);
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(ROUND_SECONDS);
  const [best, setBest] = useState(0);
  const scoreRef = useRef(0);

  useEffect(() => setBest(readBest()), []);

  const start = () => {
    scoreRef.current = 0;
    setScore(0);
    setLeft(ROUND_SECONDS);
    setLit(nextPad(0));
    setPhase("playing");
  };

  const hit = useCallback(
    (pad: number) => {
      if (phase !== "playing") return;
      // A miss costs a point, so mashing every key doesn't work.
      scoreRef.current = pad === lit ? scoreRef.current + 1 : Math.max(0, scoreRef.current - 1);
      setScore(scoreRef.current);
      if (pad === lit) setLit(nextPad(lit));
    },
    [lit, phase],
  );

  useEffect(() => {
    if (phase !== "playing") return;
    const end = performance.now() + ROUND_SECONDS * 1000;
    const timer = window.setInterval(() => {
      const remaining = Math.ceil((end - performance.now()) / 1000);
      setLeft(Math.max(0, remaining));
      if (remaining > 0) return;
      setPhase("done");
      setLit(0);
      setBest((current) => {
        const next = Math.max(current, scoreRef.current);
        try {
          localStorage.setItem(BEST_KEY, String(next));
        } catch {
          // The best score just won't be remembered.
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== "playing") return;
    const onKey = (event: KeyboardEvent) => {
      const typing = (event.target as HTMLElement).closest("input, textarea");
      if (!typing && !event.repeat && /^[1-9]$/.test(event.key)) hit(Number(event.key));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, hit]);

  return (
    <div className="grid h-full items-center gap-8 rounded-3xl bg-sky p-6 sm:grid-cols-[1fr_auto] sm:p-8">
      <div>
        <h3 className="text-2xl">Fast hands</h3>
        <p className="mt-3 max-w-[24rem] text-ink-muted">
          Hit the lit square as many times as you can in {ROUND_SECONDS} seconds. Click, tap, or use keys 1 to 9.
        </p>
        <dl className="mt-6 flex gap-8 tabular-nums">
          {[
            ["Score", score],
            ["Time", left],
            ["Best", best],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-ink-muted">{label}</dt>
              <dd className="text-3xl font-bold leading-tight">{value}</dd>
            </div>
          ))}
        </dl>
        <button type="button" onClick={start} disabled={phase === "playing"} className="btn btn-primary mt-6">
          {phase === "done" ? "Play again" : "Start"}
        </button>
        <p className="sr-only" aria-live="polite">{phase === "done" ? `Time’s up. You scored ${score}.` : ""}</p>
      </div>
      <div className="grid select-none grid-cols-3 gap-2.5 justify-self-center">
        {PADS.map((pad) => (
          <button
            key={pad}
            type="button"
            onPointerDown={() => hit(pad)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                if (!event.repeat) hit(pad);
              }
            }}
            disabled={phase !== "playing"}
            aria-label={`Square ${pad}${pad === lit ? ", lit" : ""}`}
            className={cn(
              "h-20 w-20 rounded-2xl text-lg font-semibold",
              pad === lit ? "bg-spark text-night ring-4 ring-night/80 dark:ring-white" : "bg-surface text-ink-muted",
            )}
          >
            {pad}
          </button>
        ))}
      </div>
    </div>
  );
}
