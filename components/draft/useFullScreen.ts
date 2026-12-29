import { useEffect, useRef, useState, type RefObject } from "react";
import type { Controls } from "@/components/draft/HowTo";
import type { Home } from "@/components/draft/setup/home";

const SEEN = "desk-how-to";
/** True the first time only. Where nothing can be stored, that is every time. */
function firstTime() {
  try {
    if (localStorage.getItem(SEEN)) return false;
    localStorage.setItem(SEEN, "1");
  } catch { /* private window */ }
  return true;
}

/**
 * The desk over the whole screen, where the visitor moves the camera. CSS lays it over the page, so it also works on an iPhone,
 * which has no full screen for pages. It closes with its button, Escape and the browser's Back, which gets a step of its own.
 */
export function useFullScreen(wall: RefObject<HTMLElement | null>, home: RefObject<Home | null>, live: boolean) {
  const [full, setFull] = useState(false);
  const [howTo, setHowTo] = useState<Controls | null>(null); // the card that explains the controls
  const next = useRef<(() => void) | undefined>(undefined); // what to do once it has closed

  const leaving = useRef(false);
  const explained = useRef(-Infinity); // when that card was closed

  const explain = (byKeyboard: boolean) => setHowTo(byKeyboard ? "keyboard" : matchMedia("(pointer: coarse)").matches ? "touch" : "mouse");
  const understood = () => {
    explained.current = performance.now();
    setHowTo(null);
  };

  const enter = (byKeyboard: boolean) => {
    leaving.current = false;
    // All of the page, so nothing in it moves. Refused, the desk still covers the page.
    const covering = document.documentElement.requestFullscreen?.() ?? Promise.resolve();
    covering.then(() => { if (leaving.current) return document.exitFullscreen(); }).catch(() => {})
      .then(() => { if (!leaving.current && firstTime()) explain(byKeyboard); }); // only now, or the page would come to lie over the card
    history.pushState({ deskFull: true }, "");
    setFull(true);
  };
  const leave = (then?: () => void) => {
    if (!full) return then?.();
    if (leaving.current) return; // Escape can arrive twice, and a second Back would leave the site
    leaving.current = true;
    next.current = then;
    if (history.state?.deskFull) history.back(); // `popstate` closes it
    else setFull(false);
  };
  const close = useRef(leave);
  useEffect(() => { close.current = leave; });

  useEffect(() => {
    if (!full || !wall.current) return;
    if (!live) { // the 3D is gone, and nothing listens for Back any more
      close.current();
      return setFull(false);
    }
    const { documentElement } = document;
    const stop = new AbortController();
    const { signal } = stop;
    const room = home.current;
    room?.free(true).catch((error) => console.warn("The desk can't be turned here.", error));
    // What it covers can't be reached with the keyboard or scrolled.
    documentElement.style.overflow = "hidden";
    const covered: HTMLElement[] = [];
    for (let part: HTMLElement = wall.current; part !== document.body; part = part.parentElement!)
      for (const other of part.parentElement!.children) if (other !== part && other instanceof HTMLElement && !other.inert) covered.push(other);
    for (const other of covered) other.inert = true;

    // Back from a photo on my phone comes here too, and leaves the desk open.
    window.addEventListener("popstate", () => { if (!history.state?.deskFull) setFull(false); }, { signal });
    // One Escape can arrive as a key and as the end of the browser's full screen. The one that closed the card does not close the desk too.
    const spent = () => performance.now() - explained.current < 1000;
    // Escape may only end the browser's full screen, without a key press for the page. With a pop-up open it closes that, and the desk still covers the page.
    document.addEventListener("fullscreenchange", () => {
      if (document.fullscreenElement) return;
      const popup = document.querySelector<HTMLDialogElement>("dialog[open]");
      if (popup) popup.close();
      else if (!spent()) close.current();
    }, { signal });
    window.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !event.defaultPrevented && !spent() && !document.querySelector("dialog[open]")) close.current();
    }, { signal });
    return () => {
      stop.abort();
      room?.free(false);
      documentElement.style.overflow = "";
      for (const other of covered) other.inert = false;
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      leaving.current = true; // also when Back closed it
      setHowTo(null);
      const then = next.current;
      next.current = undefined;
      if (then) setTimeout(then); // once the page can scroll again
    };
  }, [full, live, wall, home]);

  return { full, howTo, explain, understood, enter, leave };
}
