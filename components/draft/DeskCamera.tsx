"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import styles from "@/components/draft/draft.module.css";
import type { Home } from "@/components/draft/setup/home";
import { pictureAt, SCENES } from "@/components/fx/scenes";
import { pictureUrl } from "@/lib/pictureUrl";

/** The visitor's own camera, on the Ace Pro 2 and in the Camera app. The picture never leaves the browser. Without it, those show me. */
export function DeskCamera({ home, live }: { home: RefObject<Home | null>; live: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const [mine, setMine] = useState(false); // nothing is asked of the visitor until they press the button
  const [state, setState] = useState<"asking" | "on" | "no">("asking");

  useEffect(() => {
    if (!mine) return;
    let gone = false;
    let stream: MediaStream | undefined;
    const room = home.current;
    setState("asking");
    (async () => {
      const got = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
      if (gone) return got.getTracks().forEach((track) => track.stop()); // allowed after it was closed
      stream = got;
      video.current!.srcObject = got;
      await video.current!.play();
      if (gone) return;
      room?.webcam(video.current);
      setState("on");
    })().catch(() => { if (!gone) setState("no"); });
    return () => {
      gone = true;
      stream?.getTracks().forEach((track) => track.stop());
      room?.webcam(null);
    };
  }, [mine, home, live]);

  return (
    <>
      <p role="status" className={styles.cameraNote}>
        {!mine ? (live ? "Filming me." : "That is me.") : state === "on" ? "That is you. The picture stays on your device." : state === "no" ? `No camera access, so here is me instead.`
          : "Allow your camera to see yourself here. The picture stays on your device: nothing is saved or sent."}
      </p>
      {/* With the 3D desk the picture is on the camera or the screen there, and this one only feeds it. */}
      <video ref={video} muted playsInline aria-label="Your camera" className={live ? "sr-only" : styles.self} hidden={!mine || state !== "on"} />
      {!live && (!mine || state === "no") && <div role="img" aria-label="My character" className={styles.character} style={{ backgroundImage: `url(${pictureUrl("/desk/peek-corner.webp")})`, backgroundPositionX: pictureAt(SCENES.corner, SCENES.corner.still) }} />}
      <div className={styles.choices}>
        {mine && state !== "no"
          ? <button type="button" onClick={() => setMine(false)}>Show my character</button>
          : <button type="button" onClick={() => { if (mine) { setMine(false); setTimeout(() => setMine(true)); } else setMine(true); }}>Use your camera</button>}
      </div>
    </>
  );
}
