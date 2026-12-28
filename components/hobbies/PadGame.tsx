"use client";

import { PAD_SECONDS, PADS, usePads } from "@/components/hobbies/usePads";
import { cn } from "@/lib/utils";

export function PadGame() {
  const { phase, lit, score, left, best, start, hit } = usePads();

  return (
    <div className="grid h-full items-center gap-8 rounded-3xl bg-sky p-6 sm:grid-cols-[1fr_auto] sm:p-8">
      <div>
        <h3 className="text-2xl">Fast hands</h3>
        <p className="mt-3 max-w-[24rem] text-ink-muted">
          Hit the lit square as many times as you can in {PAD_SECONDS} seconds. Click, tap, or use keys 1 to 9.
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
