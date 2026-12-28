"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode, type RefObject } from "react";
import { Backpack } from "@/components/draft/DeskObjects";
import styles from "@/components/draft/draft.module.css";
import { DRAWINGS } from "@/components/draft/PackGame";
import type { Art, GameId, Play } from "@/components/draft/setup/games";
import type { Home } from "@/components/draft/setup/home";
import { lineAt, newTypeGame, TYPE_SECONDS, typeIn, typeScore } from "@/components/draft/typeRules";
import { usePack } from "@/components/draft/usePack";
import { PADS, usePads } from "@/components/hobbies/usePads";

/** What a click on the monitor does in the game that is open there. */
export type GameHands = { start: () => void; pad?: (pad: number) => void };
type Props = {
  home: RefObject<Home | null>;
  /** The 3D desk is there, so the monitor shows the game. */
  live: boolean;
  hands: RefObject<GameHands | null>;
};

/** Shows the game on the monitor, and lets clicks there reach it. */
function useMonitor({ home, live, hands }: Props, play: Play, mine: GameHands) {
  useEffect(() => { hands.current = mine; });
  useEffect(() => () => { hands.current = null; }, [hands]);
  useEffect(() => { if (live) home.current?.game(play); });
  useEffect(() => () => home.current?.game(null), [home]);
  const { phase, app } = play;
  useEffect(() => {
    if (live && phase !== "idle") home.current?.play(phase === "playing" && app !== "Pack my bag" ? "type" : "mouse", "screen");
  }, [home, live, phase, app]);
}

/** The same numbers as on the monitor, for when that is too small or not there. */
function Panel({ stats, phase, result, onStart, children }: { stats: [string, string | number][]; phase: Play["phase"]; result: string; onStart: () => void; children?: ReactNode }) {
  // Start and the pads leave the page when a round starts or ends. Keeps the keyboard here, but not on "Play again", where a late key would press it.
  const box = useRef<HTMLDivElement>(null);
  const focused = useRef(false);
  useEffect(() => {
    if (phase === "idle") return;
    if (focused.current && document.activeElement === document.body) (box.current?.querySelector<HTMLElement>(`.${styles.pads} button`) ?? box.current)?.focus({ preventScroll: true });
    if (phase !== "playing") return;
    // A card is short on a phone: bring what Start put there into sight. Not what is clipped away on a big screen.
    const play = box.current?.querySelector(`.${styles.pads}, .${styles.field}`);
    if (play && getComputedStyle(play).position !== "absolute") play.scrollIntoView({ block: "nearest" });
  }, [phase]);

  return (
    <div ref={box} tabIndex={-1} aria-live="off" onFocus={() => { focused.current = true; }} onBlur={({ currentTarget, relatedTarget }) => { if (relatedTarget && !currentTarget.contains(relatedTarget)) focused.current = false; }}>
      <dl className={styles.gameStats}>{stats.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
      {children}
      {phase !== "playing" && <div className={styles.choices}><button type="button" data-start onClick={onStart}>{phase === "done" ? "Play again" : "Start"}</button></div>}
      <p role="status" className="sr-only">{phase === "done" ? `Time’s up. ${result}` : ""}</p>
    </div>
  );
}

function Pack(props: Props) {
  const { home, live } = props;
  const { phase, game, start, moveTo } = usePack(() => 0.09, () => home.current?.aim() ?? null);
  const drawings = useRef<HTMLDivElement>(null);
  const [art, setArt] = useState<Art | null>(null);

  // The monitor is a canvas, so it needs the drawings as pictures.
  useEffect(() => {
    let gone = false;
    const making = [...drawings.current!.children].map(async (holder) => {
      const drawing = holder.querySelector("svg")!.cloneNode(true) as SVGSVGElement;
      drawing.querySelector(`.${styles.beam}`)?.remove(); // only the page can fade it
      const { width, height } = drawing.viewBox.baseVal;
      drawing.setAttribute("width", String(width));
      drawing.setAttribute("height", String(height));
      const picture = new Image();
      picture.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(drawing))}`;
      await picture.decode();
      return [(holder as HTMLElement).dataset.name, picture];
    });
    Promise.all(making).then((made) => { if (!gone) setArt(Object.fromEntries(made)); }, (error) => console.warn("The drawings of the game can't be shown.", error));
    return () => { gone = true; };
  }, []);

  const follow = (event: PointerEvent<HTMLDivElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    moveTo((event.clientX - left) / width);
  };

  useMonitor(props, { app: "Pack my bag", phase, game, art }, { start });
  return (
    <Panel stats={[["Packed", game.score], ["Seconds left", Math.ceil(game.left)]]} phase={phase} result={`You packed ${game.score}.`} onStart={start}>
      <div ref={drawings} hidden>{Object.entries({ ...DRAWINGS, bag: <Backpack /> }).map(([name, drawing]) => <span key={name} data-name={name}>{drawing}</span>)}</div>
      {!live && phase === "playing" && (
        <div className={styles.field} data-playing onPointerDown={follow} onPointerMove={follow}>
          {game.items.map((item) => <span key={item.id} className={styles.falling} style={{ left: `${item.x * 100}%`, top: `${item.y * 100}%` }}>{DRAWINGS[item.kind]}</span>)}
          <span className={styles.bag} style={{ left: `${game.bag * 100}%` }}><Backpack /></span>
        </div>
      )}
    </Panel>
  );
}

function Typing(props: Props) {
  const [phase, setPhase] = useState<Play["phase"]>("idle");
  const [game, setGame] = useState(newTypeGame);
  const [left, setLeft] = useState(TYPE_SECONDS);
  const input = useRef<HTMLInputElement>(null);
  const score = typeScore(game), line = lineAt(game);

  const start = useCallback(() => {
    setGame(newTypeGame());
    setLeft(TYPE_SECONDS);
    setPhase("playing");
    input.current?.focus(); // in the click itself, or a phone won't open its keyboard
  }, []);

  useEffect(() => {
    if (phase !== "playing") return;
    const end = performance.now() + TYPE_SECONDS * 1000;
    const timer = window.setInterval(() => {
      const remaining = Math.ceil((end - performance.now()) / 1000);
      setLeft(Math.max(0, remaining));
      if (remaining <= 0) setPhase("done");
    }, 100);
    // A click on the monitor takes the cursor out of the box. The next letter brings it back.
    const onKey = () => { if (document.activeElement === document.body) input.current?.focus(); };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [phase]);

  useMonitor(props, { app: "Typing game", phase, game, left }, { start });
  return (
    <Panel stats={[["Words a minute", score.words], ["Seconds left", left]]} phase={phase} result={`${score.words} words a minute, ${score.right}% of the letters right.`} onStart={start}>
      {phase === "playing" && (
        <p aria-hidden className={styles.typeLine}>
          {[...line].map((letter, i) => <span key={i} data-state={i === game.typed.length ? "next" : game.typed[i] === undefined ? undefined : game.typed[i] === letter ? "right" : "wrong"}>{letter}</span>)}
        </p>
      )}
      {/* Stays after a round, so the last letters of a fast typist don't press a button. */}
      <input ref={input} className={styles.typeBox} aria-label={phase === "playing" ? `Type: ${line}` : "Type here"} placeholder={phase === "playing" ? "Type here" : "Press start first"}
        autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} value={phase === "playing" ? game.typed : ""}
        onChange={(event) => { if (phase === "playing") setGame(typeIn(game, event.target.value)); }} />
    </Panel>
  );
}

function Hands(props: Props) {
  const { phase, lit, score, left, best, start, hit } = usePads();
  const pressed = useRef(new Set<number>()); // pads a pointer just hit, so their clicks don't hit again
  useMonitor(props, { app: "Fast hands", phase, lit, score, left, best }, { start, pad: hit });
  return (
    <Panel stats={[["Score", score], ["Seconds left", left], ["Best", best]]} phase={phase} result={`You scored ${score}.`} onStart={start}>
      {phase === "playing" && (
        <div className={styles.pads}>
          {PADS.map((pad) => (
            <button key={pad} type="button" data-lit={pad === lit} aria-label={`Square ${pad}${pad === lit ? ", lit" : ""}`} onPointerDown={() => { pressed.current.add(pad); hit(pad); }} onPointerCancel={() => { pressed.current.delete(pad); }}
              // A screen reader or switch may send only a click.
              onClick={() => { if (!pressed.current.delete(pad)) hit(pad); }} onKeyUp={(event) => event.preventDefault()} onKeyDown={(event) => {
              if (event.key !== "Enter" && event.key !== " ") return;
              event.preventDefault();
              if (!event.repeat) hit(pad);
            }}>{pad}</button>
          ))}
        </div>
      )}
    </Panel>
  );
}

const PLAYS = { "Pack my bag": Pack, "Typing game": Typing, "Fast hands": Hands };

export function DeskGame({ name, ...rest }: Props & { name: GameId }) {
  const Game = PLAYS[name];
  return <Game {...rest} />;
}
