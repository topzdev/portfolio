"use client";

import { useEffect, useRef, useState } from "react";
import type { createSetup, View } from "./scene";
import styles from "./setup.module.css";

const PLACES: [View, string][] = [["all", "Everything"], ["desk", "Desk"], ["pc", "PC"], ["chair", "Chair"], ["shelf", "Awards"]];

export function SetupView() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const setup = useRef<Awaited<ReturnType<typeof createSetup>> | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [night, setNight] = useState(true);
  const [power, setPower] = useState(true);

  useEffect(() => {
    let gone = false;
    let stop = () => {};
    import("./scene").then(async ({ createSetup }) => {
      const element = canvas.current;
      if (gone || !element) return;
      // Asked on a spare canvas, so three.js neither logs nor throws where there is no WebGL.
      if (!document.createElement("canvas").getContext("webgl2")) return setState("failed");
      const made = await createSetup(element);
      if (gone) return made.dispose();
      setup.current = made;
      const fit = () => made.resize(element.clientWidth, element.clientHeight);
      const watch = new ResizeObserver(fit);
      watch.observe(element);
      fit();
      made.night(true);
      made.look("all");
      made.renderer.setAnimationLoop((time) => made.render(time / 1000));
      stop = () => {
        watch.disconnect();
        made.renderer.setAnimationLoop(null);
        made.dispose();
        setup.current = null;
      };
      setState("ready");
    }).catch((error) => {
      console.error(error);
      if (!gone) setState("failed");
    });
    return () => { gone = true; stop(); };
  }, []);

  return (
    <div className={styles.view}>
      <canvas ref={canvas} className={styles.canvas} aria-label="3D model of my desk. Drag to look around, scroll or pinch to zoom." aria-hidden={state === "failed"} />
      {state !== "ready" && (
        <p className={styles.note} role="status">{state === "loading" ? "Building the desk…" : "This browser can’t show the 3D desk."}</p>
      )}
      {state !== "failed" && (
        <div className={styles.bar}>
          {PLACES.map(([view, label]) => <button key={view} type="button" disabled={state !== "ready"} onClick={() => setup.current?.look(view)}>{label}</button>)}
          <button type="button" disabled={state !== "ready"} onClick={() => { setNight(!night); setup.current?.night(!night); }}>{night ? "Turn the lights on" : "Turn the lights off"}</button>
          <button type="button" disabled={state !== "ready"} onClick={() => { setPower(!power); setup.current?.power(!power); }}>{power ? "PC off" : "PC on"}</button>
        </div>
      )}
    </div>
  );
}
