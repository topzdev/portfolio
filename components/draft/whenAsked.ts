import { whenIdle, whenLoaded } from "@/components/draft/breathe";
import { graphics } from "@/lib/graphics";
import { how3D, readSigns } from "@/lib/slow";

/** A phone, held either way. Building the desk freezes one for seconds, so there it waits to be asked. */
const PHONE = "(pointer: coarse) and (max-width: 48rem), (pointer: coarse) and (max-height: 32rem)";
// Once is enough: coming back from another page does not wait again.
let pressed = false;

/** What it waits for: the button that calls `press` (Invite.tsx). `quiet` is a phone that is not slow, where the page stays as it is around the button. `slow` adds the warning, and `failed` says that it did not work out. */
export type Waiting = { press?: () => void; quiet?: boolean; slow?: boolean; failed?: boolean };
type Steps = {
  /** Null once it no longer waits. */
  onWait: (waiting: Waiting | null) => void;
  /** The 3D is on its way. */
  onAsked: () => void;
  /** This browser can't draw it at all. */
  onNever: () => void;
  go: () => void;
};

/** Builds the 3D after the words and buttons, when the page has finished and the browser has time. On a phone and on a slow device only after a press on its button, or on a phone a tap on the picture: a tap elsewhere or a swipe does nothing. */
export function whenAsked(signal: AbortSignal, { onWait, onAsked, onNever, go }: Steps) {
  const signs = readSigns();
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
    if (how === "auto" && !phone) return start();
    if (how === "never") onNever();
    else onWait({ press, quiet: how === "auto", slow: how === "warn" });
  };
  const phone = window.matchMedia(PHONE).matches;

  if (pressed) {
    onAsked();
    return later(start);
  }
  if (!phone && how3D(signs) === "auto") onAsked();
  later(decide); // on a phone the button waits, or finding out what the browser can draw would slow the first load
}
