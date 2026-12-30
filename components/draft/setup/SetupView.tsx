"use client";

import { useEffect, useRef, useState } from "react";
import { breathe } from "@/components/draft/breathe";
import desk from "@/components/draft/draft.module.css";
import { Invite } from "@/components/draft/Invite";
import { SETUP_STILLS, stillFile, stillSet } from "@/components/draft/stills";
import { whenAsked, type Waiting } from "@/components/draft/whenAsked";
import { watchStutter } from "@/lib/slow";
import type { createSetup, View } from "./scene";
import styles from "./setup.module.css";

const PLACES: [View, string][] = [["all", "Everything"], ["desk", "Desk"], ["pc", "PC"], ["chair", "Chair"], ["shelf", "Awards"]];
const TALL = SETUP_STILLS[SETUP_STILLS.length - 1];
const NOTES = { still: "", loading: "Building the desk…", failed: "This browser can’t show the 3D desk." };

/** The desk to look around in. A still picture of it shows until the 3D is ready, which comes the way it does on the home page. */
export function SetupView() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const setup = useRef<Awaited<ReturnType<typeof createSetup>> | null>(null);
  const [state, setState] = useState<keyof typeof NOTES | "ready">("still");
  const [waiting, setWaiting] = useState<Waiting | null>(null);
  const status = useRef<HTMLDivElement>(null);
  const [night, setNight] = useState(true);
  const [power, setPower] = useState(true);

  useEffect(() => {
    const left = new AbortController();
    const { signal } = left;
    let stop = () => {};
    const start = async () => {
      const element = canvas.current;
      if (signal.aborted || !element) return;
      const { createSetup } = await import("./scene");
      if (signal.aborted) return;
      const made = await createSetup(element);
      if (signal.aborted) return made.dispose();
      let detail = 1;
      const fit = () => made.resize(element.clientWidth, element.clientHeight, detail);
      fit();
      made.night(true);
      made.look("all");
      await breathe();
      if (!signal.aborted) await made.ready(signal);
      if (signal.aborted) return made.dispose();
      setup.current = made;
      const watch = new ResizeObserver(fit);
      watch.observe(element);
      made.render(performance.now() / 1000); // before it is shown, or the canvas flashes black
      const pace = watchStutter();
      const again = () => pace.reset(performance.now());
      again();
      document.addEventListener("visibilitychange", again, { signal });
      made.renderer.setAnimationLoop((time) => {
        if (pace.stutters(time, 1000 / 60)) {
          detail = 0.6;
          fit();
        }
        made.render(time / 1000);
      });
      stop = () => {
        watch.disconnect();
        made.renderer.setAnimationLoop(null);
        made.dispose();
        setup.current = null;
      };
      setState("ready");
    };
    whenAsked(signal, {
      onWait: (what) => {
        if (!what && status.current?.contains(document.activeElement)) status.current.focus(); // the button with the focus goes
        setWaiting(what);
      },
      onAsked: () => setState("loading"),
      onNever: () => setState("failed"),
      go: () => start().catch((error) => {
        console.error(error);
        if (!signal.aborted) setWaiting({ failed: true });
      }),
    });
    return () => { left.abort(); stop(); };
  }, []);

  return (
    <div className={styles.view}>
      <picture onClick={() => waiting?.quiet && waiting.press?.()}>
        {SETUP_STILLS.flatMap((still) => (["avif", "webp"] as const).map((type) => (still.media || type === "avif") && <source key={still.name + type} type={`image/${type}`} media={still.media} srcSet={stillSet("setup", still, type)} sizes={still.sizes} />))}
        <img fetchPriority="high" alt="My desk at night, with my PC, screens, chair and awards" sizes={TALL.sizes} srcSet={stillSet("setup", TALL, "webp")} src={stillFile("setup", TALL.name, 816)} className={styles.still} />
      </picture>
      <canvas ref={canvas} className={styles.canvas} data-ready={state === "ready" || undefined} aria-label="3D model of my desk. Drag to look around, scroll or pinch to zoom." />
      <div className={styles.bar}>
        <div ref={status} role="status" tabIndex={-1}>
          {!waiting && state !== "ready" && NOTES[state] && <p className={desk.invite}>{NOTES[state]}</p>}
          {waiting && <Invite {...waiting} />}
        </div>
        {state === "ready" && (
          <>
            {PLACES.map(([view, label]) => <button key={view} type="button" onClick={() => setup.current?.look(view)}>{label}</button>)}
            <button type="button" onClick={() => { setNight(!night); setup.current?.night(!night); }}>{night ? "Turn the lights on" : "Turn the lights off"}</button>
            <button type="button" onClick={() => { setPower(!power); setup.current?.power(!power); }}>{power ? "PC off" : "PC on"}</button>
          </>
        )}
      </div>
    </div>
  );
}
