import { useCallback, useEffect, useRef, useState } from "react";

export const PAD_SECONDS = 15;
const BEST_KEY = "pad-game-best";
/** Laid out like a number pad, so the 1 to 9 keys line up with the squares. */
export const PADS = [7, 8, 9, 4, 5, 6, 1, 2, 3];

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

/** One game of Fast hands, without its looks. */
export function usePads() {
  const [phase, setPhase] = useState<"idle" | "playing" | "done">("idle");
  const [lit, setLit] = useState(0);
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(PAD_SECONDS);
  const [best, setBest] = useState(0);
  const scoreRef = useRef(0);

  useEffect(() => setBest(readBest()), []);

  const start = () => {
    scoreRef.current = 0;
    setScore(0);
    setLeft(PAD_SECONDS);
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
    const end = performance.now() + PAD_SECONDS * 1000;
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

  return { phase, lit, score, left, best, start, hit };
}
