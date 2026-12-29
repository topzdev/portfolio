import { whenIdle, whenLoaded } from "@/components/draft/breathe";
import { graphics } from "@/lib/graphics";
import { how3D, readSigns } from "@/lib/slow";

/** A phone, held either way. Building the desk freezes one for seconds, so there it waits to be asked. */
const PHONE = "(pointer: coarse) and (max-width: 48rem), (pointer: coarse) and (max-height: 32rem)";
// Once is enough: coming back from another page does not wait again.
let touched = false;
let pressed = false;

/** What it waits for: any touch, or with `press` that button (Invite.tsx). `slow` adds the warning, and `failed` says that it did not work out. */
export type Waiting = { press?: () => void; slow?: boolean; failed?: boolean };
type Steps = {
  /** Null once it no longer waits. */
  onWait: (waiting: Waiting | null) => void;
  /** The 3D is on its way. */
  onAsked: () => void;
  /** This browser can't draw it at all. */
  onNever: () => void;
  go: () => void;
};

/** Builds the 3D after the words and buttons, when the page has finished and the browser has time. On a phone only after a touch or scroll, and on a slow device only after a press on a button. */
export function whenAsked(signal: AbortSignal, { onWait, onAsked, onNever, go }: Steps) {
  const signs = readSigns();
  const asked = new AbortController(); // no longer listens for a touch
  signal.addEventListener("abort", () => asked.abort());
  let done = false;
  const start = () => {
    if (done || signal.aborted) return;
    done = true;
    go();
  };
  const soon = (then: () => void) => whenLoaded(() => requestAnimationFrame(() => setTimeout(then)), signal); // the bar is drawn first, so the touch is seen to count
  const later = (then: () => void) => whenLoaded(() => whenIdle(then), signal);
  const press = () => {
    pressed = true;
    onWait(null);
    onAsked();
    soon(start);
  };
  const decide = async () => {
    const how = how3D({ ...signs, graphics: await graphics() });
    if (done || pressed || signal.aborted) return;
    if (how === "auto") return waits() ? onWait({}) : start();
    asked.abort();
    if (how === "never") onNever();
    else onWait({ press, slow: how === "warn" });
  };
  const phone = window.matchMedia(PHONE).matches;
  const waits = () => phone && !touched;

  if (pressed) {
    onAsked();
    return later(start);
  }
  if (how3D(signs) !== "auto") return later(decide);
  if (!waits()) {
    onAsked();
    return touched ? soon(decide) : later(decide);
  }
  const ask = ({ type, target }: Event) => {
    // A tap on a link that leaves the page is not for the desk. A swipe that starts on one still scrolls.
    if (type === "pointerdown" && (target as Element).closest("a[href]:not([href^='#'])")) return;
    asked.abort();
    onWait(null);
    touched = true;
    onAsked();
    soon(decide);
  };
  later(decide); // no label where the touch would bring no 3D. Finding out would slow the first load, so it waits
  for (const type of ["pointerdown", "touchmove", "scroll", "keydown"]) window.addEventListener(type, ask, { signal: asked.signal, capture: true, passive: true });
}
