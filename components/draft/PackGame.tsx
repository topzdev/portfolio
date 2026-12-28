"use client";

import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { Backpack, Bug, Gamepad, IcedCoffee, Lamp, PhotoFrame } from "@/components/draft/DeskObjects";
import styles from "@/components/draft/draft.module.css";
import { ROUND_SECONDS, type Kind } from "@/components/draft/packRules";
import { usePack } from "@/components/draft/usePack";

export const DRAWINGS: Record<Kind, ReactNode> = {
  gamepad: <Gamepad />,
  frame: <PhotoFrame />,
  coffee: <IcedCoffee />,
  lamp: <Lamp />,
  bug: <Bug />,
};

export function PackGame() {
  const field = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const { phase, game, start: begin, moveTo } = usePack(() => 52 / (field.current?.clientWidth || 1));

  const start = () => {
    begin();
    field.current?.focus({ preventScroll: true });
    // On a phone the bag sits below the screen edge until the field is centred.
    field.current?.scrollIntoView({ block: "center" });
  };

  useEffect(() => {
    if (phase === "done" && document.activeElement === field.current) button.current?.focus({ preventScroll: true });
  }, [phase]);

  const follow = (event: PointerEvent<HTMLDivElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    moveTo((event.clientX - left) / width);
  };

  return (
    <section id="game" className={styles.game}>
      <div className={`wrap ${styles.gameGrid}`}>
        <div>
          <h2 className={styles.title}>Pack my bag</h2>
          <p className="mt-5 max-w-[26rem] text-xl leading-snug">
            Catch my things and leave the bugs behind. You have {ROUND_SECONDS} seconds.
          </p>
          <p className="mt-3 max-w-[26rem]">Slide your finger or mouse, or use the left and right arrow keys.</p>
          <dl className={styles.scores}>
            <div><dt>Packed</dt><dd>{game.score}</dd></div>
            <div><dt>Seconds left</dt><dd>{Math.ceil(game.left)}</dd></div>
          </dl>
          <p className="sr-only" aria-live="polite">{phase === "done" ? `Time’s up. You packed ${game.score}.` : ""}</p>
        </div>
        <div
          ref={field}
          tabIndex={-1}
          role="group"
          aria-label="Pack my bag, playing field"
          data-playing={phase === "playing"}
          onPointerDown={follow}
          onPointerMove={follow}
          className={styles.field}
        >
          {game.items.map((item) => (
            <span key={item.id} aria-hidden className={styles.falling} style={{ left: `${item.x * 100}%`, top: `${item.y * 100}%` }}>
              {DRAWINGS[item.kind]}
            </span>
          ))}
          <span aria-hidden className={styles.bag} style={{ left: `${game.bag * 100}%` }}><Backpack /></span>
          {phase === "playing" ? null : (
            <div className={styles.startPanel}>
              {phase === "done" ? <p className="text-3xl font-extrabold tracking-tight">You packed {game.score}</p> : null}
              <button ref={button} type="button" onClick={start} className={`btn ${styles.sunButton}`}>
                {phase === "done" ? "Play again" : "Start packing"}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
