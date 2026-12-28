import { useCallback, useEffect, useRef, useState } from "react";
import { newGame, step } from "@/components/draft/packRules";

const inside = (x: number) => Math.min(0.92, Math.max(0.08, x));

/** One game of Pack my bag, without its looks. `reach` is how far from the middle of the bag a thing still lands in it. `aim` is where the visitor points, if the field can't tell by itself. */
export function usePack(reach: () => number, aim?: () => number | null) {
  const [phase, setPhase] = useState<"idle" | "playing" | "done">("idle");
  const [game, setGame] = useState(newGame);
  const bag = useRef(0.5);
  const latest = useRef({ reach, aim });
  useEffect(() => { latest.current = { reach, aim }; });

  const moveTo = useCallback((x: number) => { bag.current = inside(x); }, []);
  const start = () => {
    bag.current = 0.5;
    setGame(newGame());
    setPhase("playing");
  };

  useEffect(() => {
    if (phase !== "playing") return;
    let current = newGame();
    let last = performance.now();
    let frame = 0;
    let aimed = latest.current.aim?.() ?? null;
    const held = new Set<string>();

    const tick = (now: number) => {
      // Capped, so a hidden tab pauses the round instead of skipping it.
      const seconds = Math.min(0.05, Math.max(0, now - last) / 1000);
      last = now;
      // Only when it moved, or a mouse that rests would hold the bag against the arrow keys.
      const spot = latest.current.aim?.() ?? null;
      if (spot !== null && spot !== aimed) bag.current = inside(spot);
      aimed = spot;
      const push = Number(held.has("ArrowRight")) - Number(held.has("ArrowLeft"));
      bag.current = inside(bag.current + push * seconds * 1.1);
      current = step({ ...current, bag: bag.current }, seconds, latest.current.reach());
      setGame(current);
      if (current.left > 0) frame = requestAnimationFrame(tick);
      else setPhase("done");
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      if (event.type === "keyup") held.delete(event.key);
      else if (!(event.target as HTMLElement).closest("input, textarea")) {
        event.preventDefault();
        held.add(event.key);
      }
    };
    const letGo = () => held.clear();

    frame = requestAnimationFrame(tick);
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    window.addEventListener("blur", letGo);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      window.removeEventListener("blur", letGo);
    };
  }, [phase]);

  return { phase, game, start, moveTo };
}
