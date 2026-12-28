import { useEffect, useRef, useState, type RefObject } from "react";
import type { Home } from "@/components/draft/setup/home";

const SEEN = "desk-full-screen";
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
  const [hint, setHint] = useState("");
  const next = useRef<(() => void) | undefined>(undefined); // what to do once it has closed

  const leaving = useRef(false);

  const enter = (byKeyboard: boolean) => {
    leaving.current = false;
    // All of the page, so nothing in it moves. Refused, the desk still covers the page.
    document.documentElement.requestFullscreen?.().then(() => { if (leaving.current) return document.exitFullscreen(); }).catch(() => {});
    history.pushState({ deskFull: true }, "");
    setFull(true);
    if (firstTime()) setHint(byKeyboard ? "Arrow keys turn, + and − zoom, Shift with the arrows slides. Tab for my things."
      : matchMedia("(pointer: coarse)").matches ? "Drag to look around, pinch to zoom, two fingers to slide. Tap a thing to fly to it."
      : "Drag to look around, scroll to zoom, right-drag to slide. Click a thing to fly to it.");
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

    window.addEventListener("popstate", () => setFull(false), { signal });
    // Escape may only end the browser's full screen, without a key press for the page.
    document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) close.current(); }, { signal });
    window.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !event.defaultPrevented && !document.querySelector("dialog[open]")) close.current();
    }, { signal });
    return () => {
      stop.abort();
      room?.free(false);
      documentElement.style.overflow = "";
      for (const other of covered) other.inert = false;
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      setHint("");
      const then = next.current;
      next.current = undefined;
      if (then) setTimeout(then); // once the page can scroll again
    };
  }, [full, live, wall, home]);

  useEffect(() => {
    if (!hint) return;
    const gone = setTimeout(() => setHint(""), 12_000);
    return () => clearTimeout(gone);
  }, [hint]);

  return { full, hint, setHint, enter, leave };
}
