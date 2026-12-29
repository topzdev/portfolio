import { useEffect, useRef, useState, type RefObject } from "react";

/**
 * The map over the whole screen. It is a popover then, so it lies over everything without being made again, also on an iPhone,
 * which has no full screen for pages. It closes with its button, Escape and the browser's Back, which gets a step of its own.
 * While my trips play (`busy`), Escape only stops those.
 */
export function useFullMap(sheet: RefObject<HTMLElement | null>, busy: boolean) {
  const [full, setFull] = useState(false);
  const playing = useRef(busy);
  useEffect(() => { playing.current = busy; });

  const leave = () => {
    if (history.state?.mapFull) history.back(); // `popstate` closes it
    else setFull(false);
  };
  const enter = () => {
    history.pushState({ mapFull: true }, "");
    setFull(true);
  };

  useEffect(() => {
    if (!full) return;
    const map = sheet.current!;
    const page = document.documentElement;
    const stop = new AbortController();
    const { signal } = stop;
    const focused = document.activeElement as HTMLElement | null;
    const raise = () => {
      if (!map.showPopover) return; // an old browser: it still covers the page
      map.popover = "manual";
      if (map.matches(":popover-open")) map.hidePopover();
      map.showPopover();
      focused?.focus({ preventScroll: true });
    };
    raise();
    // The page itself, so the photos of a place can open over it. It comes to lie over the map, which has to go up again.
    page.requestFullscreen?.().then(() => (signal.aborted ? document.exitFullscreen() : raise())).catch(() => {});

    // What it covers can't be reached with the keyboard or scrolled.
    page.style.overflow = "hidden";
    const covered: HTMLElement[] = [];
    for (let part: HTMLElement = map; part !== document.body; part = part.parentElement!)
      for (const other of part.parentElement!.children) if (other !== part && other instanceof HTMLElement && !other.inert) covered.push(other);
    for (const other of covered) other.inert = true;

    // Back from the photos of a place comes here too, and leaves the map open.
    window.addEventListener("popstate", () => { if (!history.state?.mapFull) setFull(false); }, { signal });
    window.addEventListener("keydown", ({ key }) => { if (key === "Escape" && !playing.current && !document.querySelector("dialog[open]")) leave(); }, { signal, capture: true });
    // Escape may only end the browser's full screen, without a key press for the page. With photos open it closes those.
    document.addEventListener("fullscreenchange", () => {
      if (document.fullscreenElement) return;
      const open = [...document.querySelectorAll<HTMLDialogElement>("dialog[open]")].at(-1);
      if (open) open.close();
      else if (!playing.current && history.state?.mapFull) leave();
    }, { signal });
    return () => {
      stop.abort();
      page.style.overflow = "";
      for (const other of covered) other.inert = false;
      if (map.popover) {
        map.hidePopover();
        map.popover = null;
      }
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      focused?.focus({ preventScroll: true });
    };
  }, [full, sheet]);

  return { full, toggle: full ? leave : enter };
}
