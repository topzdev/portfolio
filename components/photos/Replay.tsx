"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icons";
import styles from "@/components/photos/Replay.module.css";
import { albums } from "@/lib/data/photos";
import { pinsOf, tripView, type Frame, type View } from "@/lib/photoMap";
import { photoUrl } from "@/lib/photoUrl";
import { stops } from "@/lib/trips";
import { prefersReducedMotion } from "@/lib/utils";

const STAY_MS = 750;
const spots = new Map(pinsOf(albums).map((pin) => [pin.place, pin]));
const spotOf = (at: number) => spots.get(stops[at].place)!;
/** The way to a stop. None to the first one. */
const legTo = (at: number) => (at ? { from: spotOf(at - 1), to: spotOf(at) } : null);
/** Longer for a longer way, and no time at all to the place I was already at. */
function travelMs(at: number) {
  const leg = legTo(at);
  if (!leg) return 1500;
  const way = Math.hypot(leg.to.x - leg.from.x, leg.to.y - leg.from.y);
  return way && Math.min(2200, 1000 + way * 7);
}

/** In `step` the visitor goes from stop to stop: no movement, for who asked for less of it. */
type Phase = "idle" | "play" | "step" | "done" | "stopped";
/** `part`: how much of the way to stop `at` is behind me. */
type At = { phase: Phase; at: number; part: number };

const SAID: Record<Phase, string> = {
  idle: "",
  play: "Playing my trips. Press Escape to stop.",
  step: "Showing my trips one stop at a time. Use the next stop and previous stop buttons.",
  done: "That was the last trip.",
  stopped: "Stopped.",
};

export function useReplay() {
  const [{ phase, at, part }, setReplay] = useState<At>({ phase: "idle", at: 0, part: 0 });
  const playing = phase === "play" || phase === "step";
  const stop = useCallback(() => setReplay((now) => (now.phase === "play" || now.phase === "step" ? { ...now, phase: "stopped" } : now)), []);

  useEffect(() => {
    if (!playing) return;
    const next = stops[at + 1];
    if (next) new Image().src = photoUrl(next.cover, "square");
    if (phase === "step") return;
    const start = performance.now();
    const travel = travelMs(at);
    let timer = 0;
    let frame = 0;
    const move = (time: number) => {
      const t = travel ? Math.min(1, Math.max(0, time - start) / travel) : 1;
      setReplay((now) => (now.phase === "play" ? { ...now, part: t * t * (3 - 2 * t) } : now));
      if (t < 1) frame = requestAnimationFrame(move);
      else timer = window.setTimeout(() => setReplay(next ? { phase, at: at + 1, part: 0 } : { phase: "done", at, part: 1 }), STAY_MS);
    };
    frame = requestAnimationFrame(move);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [playing, phase, at]);

  return {
    phase,
    at,
    part,
    playing,
    start: () => setReplay(prefersReducedMotion() ? { phase: "step", at: 0, part: 1 } : { phase: "play", at: 0, part: 0 }),
    stop,
    step: (by: number) => setReplay((now) => ({ ...now, at: Math.min(stops.length - 1, Math.max(0, now.at + by)) })),
  };
}
type Replay = ReturnType<typeof useReplay>;

/** What the map shows during the trips. `opened`: what it showed when they started. */
export const replayView = ({ at, part }: Replay, opened: View, frame: Frame) => tripView(legTo(at)?.from ?? opened, spotOf(at), part, frame);

/** The last three stops I got to, each with its point on the map. */
export const lastStops = ({ at, part }: Replay) => stops.slice(0, part < 1 ? at : at + 1).map((stop, i) => ({ ...stop, i, spot: spotOf(i) })).slice(-3);

/** Where I am between two stops. */
function whereabouts({ at, part }: Replay) {
  const leg = legTo(at);
  return leg && { x: leg.from.x + (leg.to.x - leg.from.x) * part, y: leg.from.y + (leg.to.y - leg.from.y) * part };
}

/** The way from stop to stop, inside the svg of the map. The newest line ends where I am. */
export function TripLine(replay: Replay) {
  const { phase, at } = replay;
  if (phase === "idle" || phase === "stopped") return null;
  const drawn = phase === "play";
  return (
    <g className={styles.line}>
      {stops.map(({ place }, i) => {
        if (!i || place === stops[i - 1].place || (drawn && i > at)) return null;
        const [from, to] = [spotOf(i - 1), (drawn && i === at && whereabouts(replay)) || spotOf(i)];
        return <line key={i} x1={from.x} y1={from.y} x2={to.x} y2={to.y} vectorEffect="non-scaling-stroke" data-now={(phase !== "done" && i === at) || undefined} />;
      })}
    </g>
  );
}

/** My motorcycle on the same island, a plane over the sea. `where` puts a point of the map in the frame. */
export function Vehicle({ replay, where }: { replay: Replay; where: (point: { x: number; y: number }) => { left: string; top: string } | null }) {
  const leg = legTo(replay.at);
  const here = whereabouts(replay);
  const at = here && where(here);
  if (!leg || !at) return null;
  const [dx, dy] = [leg.to.x - leg.from.x, leg.to.y - leg.from.y];
  const drives = leg.from.island === leg.to.island;
  const back = dx < 0;
  // Both are drawn to the right. The plane has a picture for each way, or its name would be mirrored.
  const turn = drives ? 0 : Math.max(-40, Math.min(40, (Math.atan2(dy, Math.abs(dx)) * 180) / Math.PI)) * (back ? -1 : 1);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/scrapbook/${drives ? "motorcycle" : back ? "trip-plane-left" : "trip-plane"}.webp`} alt="" draggable={false} className={styles.vehicle} data-drives={drives || undefined} style={{ ...at, transform: drives && back ? "scaleX(-1)" : `rotate(${turn}deg)` }} />
  );
}

export function StopPhoto({ cover, i, at }: { cover: string; i: number; at: { left: string; top: string } }) {
  return (
    <div className={styles.photo} style={{ ...at, rotate: `${((i * 7) % 13) - 6}deg` }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photoUrl(cover, "square")} alt="" width={240} height={240} draggable={false} />
    </div>
  );
}

/** The buttons, and where the trip is now. */
export function ReplayBar({ replay, onPlay }: { replay: Replay; onPlay: () => void }) {
  const { phase, at, playing, stop, step } = replay;
  const button = useRef<HTMLButtonElement>(null);
  const { place, when } = stops[at];

  useEffect(() => {
    if (!playing) return;
    const onKey = ({ key }: KeyboardEvent) => {
      if (key !== "Escape") return;
      // "Next stop" and "Previous stop" go away, so the focus moves on from them.
      if (button.current!.parentElement!.contains(document.activeElement)) button.current!.focus();
      stop();
    };
    const onHide = () => document.hidden && stop();
    document.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [playing, stop]);

  return (
    <div className={styles.bar}>
      <div className={styles.buttons}>
        <button ref={button} type="button" className={styles.tool} onClick={playing ? stop : onPlay}>
          <Icon name={playing ? "close" : "play"} /> {playing ? "Stop" : "Play my trips"}
        </button>
        {phase === "step" && (
          <>
            <button type="button" className={styles.tool} aria-disabled={at === 0} onClick={() => step(-1)}>Previous stop</button>
            <button type="button" className={styles.tool} aria-disabled={at === stops.length - 1} onClick={() => step(1)}>Next stop</button>
          </>
        )}
      </div>
      {(playing || phase === "done") && (
        <p className={styles.caption} aria-live={phase === "step" ? "polite" : "off"}>
          {playing ? <><b>{place}, {when}</b> <span>{at + 1} of {stops.length}</span></> : `That’s all ${stops.length} stops!`}
        </p>
      )}
      <p role="status" className="sr-only">{SAID[phase]}</p>
    </div>
  );
}
