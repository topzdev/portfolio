import { useEffect, useRef } from "react";
import styles from "@/components/draft/draft.module.css";

/** What the visitor moves the camera with. The controls themselves are in setup/free.ts. */
export type Controls = "mouse" | "touch" | "keyboard";

/** A pointing hand in a box of 24 by 24, with its fingertip at 8, 3. */
export function Hand() {
  return <path className={styles.hand} d="M6 15V4a2 2 0 014 0v5.3a2 2 0 014 .5 2 2 0 014 .8 2 2 0 014 1V15a7.5 7.5 0 01-7.5 7.5h-2c-2.6 0-4.3-.8-5.8-2.3l-3.6-3.6a1.9 1.9 0 012.7-2.7z" />;
}

const SIDEWAYS = <path className={styles.way} d="M9 24H1l4-4M1 24l4 4M55 24h8l-4-4M63 24l-4 4" />;
const EVERY_WAY = <path className={styles.way} d="M9 24H1l4-4M1 24l4 4M55 24h8l-4-4M63 24l-4 4M32 6V1l-3 3M32 1l3 3M32 42v5l-3-3M32 47l3-3" />;
const UP_DOWN = <path className={styles.way} d="M53 19V9l-4 4M53 9l4 4M53 29v10l-4-4M53 39l4-4" />;

/** `press` is the part that is used, in color. */
const Mouse = ({ press }: { press: "left" | "right" | "wheel" }) => (
  <>
    <rect x="21" y="9" width="22" height="30" rx="11" />
    <path className={styles.press} d={press === "left" ? "M32 9v13H21v-2a11 11 0 0111-11z" : press === "right" ? "M32 9v13h11v-2A11 11 0 0032 9z" : "M29.5 15a2.5 2.5 0 015 0v4a2.5 2.5 0 01-5 0z"} />
    <path d="M21 22h22" />
    {press !== "wheel" && <path d="M32 13v5" />}
  </>
);
const Key = ({ x, y, sign, wide = 13, held }: { x: number; y: number; sign: string; wide?: number; held?: boolean }) => (
  <g className={held ? undefined : styles.key}>
    <rect className={held ? styles.press : undefined} x={x} y={y} width={wide} height="13" rx="3" />
    <text className={held ? styles.onPress : undefined} x={x + wide / 2} y={y + 9.5}>{sign}</text>
  </g>
);
const arrows = (x: number) => <><Key x={x + 15} y={9} sign="↑" /><Key x={x} y={24} sign="←" /><Key x={x + 15} y={24} sign="↓" /><Key x={x + 30} y={24} sign="→" /></>;
const ring = (x: number, y: number) => <circle className={styles.ring} cx={x} cy={y} r="9" />;

const WAYS: Record<Controls, [does: string, how: string, picture: React.ReactNode][]> = {
  mouse: [
    ["Look around", "Hold the left button and drag", <>{SIDEWAYS}<g className={styles.sway}><Mouse press="left" /></g></>],
    ["Zoom", "Turn the wheel", <>{UP_DOWN}<Mouse press="wheel" /></>],
    ["Slide", "Hold the right button and drag", <>{EVERY_WAY}<g className={styles.sway}><Mouse press="right" /></g></>],
    ["Fly to a thing", "Left-click it", <><Mouse press="left" />{ring(26, 15)}</>],
  ],
  touch: [
    ["Look around", "Drag with one finger", <>{SIDEWAYS}<g className={styles.sway}><g transform="translate(22 14)"><Hand /></g></g></>],
    ["Zoom", "Pinch with two fingers", <><path className={styles.way} d="M9 39l-6 6v-6M3 45h6M55 9l6-6v6M61 3h-6" /><g className={styles.pinchOut}><circle className={styles.press} cx="40" cy="17" r="6" /></g><g className={styles.pinchIn}><circle className={styles.press} cx="24" cy="31" r="6" /></g></>],
    ["Slide", "Drag with two fingers", <>{EVERY_WAY}<g className={styles.sway}><circle className={styles.press} cx="24.5" cy="24" r="6" /><circle className={styles.press} cx="39.5" cy="24" r="6" /></g></>],
    ["Fly to a thing", "Tap it", <>{ring(30, 17)}<g className={styles.tap}><g transform="translate(22 14)"><Hand /></g></g></>],
  ],
  keyboard: [
    ["Look around", "Arrow keys", arrows(10)],
    ["Zoom", "Plus and minus", <><Key x={16} y={17} sign="+" /><Key x={35} y={17} sign="−" /></>],
    ["Slide", "Shift with the arrow keys", <><Key x={0} y={24} sign="⇧" wide={16} held />{arrows(19)}</>],
    ["Fly to a thing", "Tab to it, then Enter", <><Key x={5} y={17} sign="Tab" wide={25} /><Key x={36} y={17} sign="↵" wide={22} /></>],
  ],
};

/** How to move about in the full screen. It stays until it is closed: with its button, Escape or a click beside it. */
export function HowTo({ controls, onClose }: { controls: Controls; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!dialog.current?.open) dialog.current?.showModal(); }, []);
  const close = () => dialog.current?.close();
  return (
    <dialog ref={dialog} className={styles.howTo} aria-labelledby="how-to" onClose={onClose} onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
      <div>
        <h2 id="how-to">How to look around</h2>
        <ul>
          {WAYS[controls].map(([does, how, picture]) => (
            <li key={does}>
              <svg viewBox="0 0 64 48" aria-hidden>{picture}</svg>
              <strong>{does}</strong>
              <span>{how}</span>
            </li>
          ))}
        </ul>
        <button type="button" onClick={close}>Got it</button>
      </div>
    </dialog>
  );
}
