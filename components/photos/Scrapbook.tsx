"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/icons/Icons";
import styles from "@/components/photos/Scrapbook.module.css";

/** A finger rests this long on a paper to pick it up. A swipe before that scrolls the page. */
const HOLD_MS = 320;

/** The table everything lies on. Whatever has `data-loose` can be dragged over all of it, but not by a part with `data-fixed`. */
export function Scrapbook({ children }: { children: ReactNode }) {
  const table = useRef<HTMLDivElement>(null);
  const [messy, setMessy] = useState(false);
  const [said, setSaid] = useState("");

  useEffect(() => {
    const book = table.current!;
    let touched: { item: HTMLElement; id: number; x: number; y: number; mouse: boolean; at: number } | null = null;
    /** `dx` and `dy`: from the finger to the middle of the paper, which stays the middle however it is turned. */
    let held: { item: HTMLElement; id: number; x: number; y: number; dx: number; dy: number; at: number } | null = null;
    let timer = 0;
    let frame = 0;
    let top = 10;
    let swallow = false;

    const place = () => {
      if (!held) return;
      const { item, x, y, dx, dy } = held;
      const [on, now] = [book.getBoundingClientRect(), item.getBoundingClientRect()];
      const want = { x: Math.min(on.right - 24, Math.max(on.left + 24, x + dx)), y: Math.min(on.bottom - 24, Math.max(on.top + 24, y + dy)) };
      const [left = 0, down = 0] = item.style.translate.split(" ").map((part) => parseFloat(part) || 0);
      const by = Number(item.closest<HTMLElement>("[data-scale]")?.dataset.scale ?? 1); // what lies on the map is as large as that is zoomed
      item.style.translate = `${left + (want.x - (now.left + now.width / 2)) / by}px ${down + (want.y - (now.top + now.height / 2)) / by}px`;
    };
    // At the top and bottom of the screen the page moves on, as the finger that holds a paper can't scroll it.
    const follow = () => {
      if (!held) return;
      const edge = Math.min(120, window.innerHeight / 5);
      const past = held.y < edge ? held.y - edge : Math.max(0, held.y - window.innerHeight + edge);
      if (past && document.documentElement.style.overflow !== "hidden") window.scrollBy({ top: past / 6, behavior: "instant" });
      place();
      frame = requestAnimationFrame(follow);
    };
    const pick = () => {
      if (!touched) return;
      const { item, id, x, y, at } = touched;
      clearTimeout(timer);
      touched = null;
      if (!item.isConnected) return;
      book.dataset.live = ""; // from now on a paper is not cut off at the edge of its own page
      delete book.dataset.tidy;
      const { left, top: high, width, height } = item.getBoundingClientRect();
      held = { item, id, x, y, at, dx: left + width / 2 - x, dy: high + height / 2 - y };
      item.style.zIndex = `${++top}`;
      item.dataset.held = "";
      book.setPointerCapture(id);
      frame = requestAnimationFrame(follow);
    };
    const letGo = (tapped = false) => {
      clearTimeout(timer);
      touched = null;
      if (!held) return;
      const { item } = held;
      place();
      cancelAnimationFrame(frame);
      held = null;
      delete item.dataset.held;
      swallow = !tapped;
      setSaid("");
      if (item.style.translate) setMessy(true);
    };

    const onDown = ({ target, pointerId, pointerType, button, isPrimary, clientX, clientY, timeStamp }: PointerEvent) => {
      swallow = false;
      if (!isPrimary) return letGo(); // two fingers zoom
      if (button) return;
      const item = (target as Element).closest<HTMLElement>("[data-loose], [data-fixed]");
      if (item?.dataset.loose === undefined) return;
      const mouse = pointerType === "mouse";
      touched = { item, id: pointerId, x: clientX, y: clientY, mouse, at: timeStamp };
      if (!mouse) timer = window.setTimeout(pick, HOLD_MS);
    };
    const onMove = ({ pointerId, clientX, clientY }: PointerEvent) => {
      if (held?.id === pointerId) return void Object.assign(held, { x: clientX, y: clientY });
      if (touched?.id !== pointerId || Math.hypot(clientX - touched.x, clientY - touched.y) < 8) return;
      if (touched.mouse) return pick();
      clearTimeout(timer);
      touched = null;
    };
    // On a busy phone the timer can run before a quick tap has ended.
    const onEnd = ({ pointerId, timeStamp }: PointerEvent) => {
      if ((held ?? touched)?.id === pointerId) letGo(!!held && !held.item.style.translate && timeStamp - held.at < HOLD_MS);
    };
    // Has to be there before the touch starts, and not passive, or the page scrolls away under a held paper.
    const onTouch = (event: TouchEvent) => {
      if (held && event.cancelable) event.preventDefault();
    };
    const onMenu = (event: Event) => {
      if (held || (touched && !touched.mouse)) event.preventDefault();
    };
    // Letting go of a paper is not a click on it.
    const onClick = (event: MouseEvent) => {
      if (!swallow || !event.detail) return;
      swallow = false;
      event.preventDefault();
      event.stopPropagation();
    };

    book.addEventListener("pointerdown", onDown);
    book.addEventListener("pointermove", onMove);
    book.addEventListener("pointerup", onEnd);
    book.addEventListener("pointercancel", onEnd);
    book.addEventListener("touchmove", onTouch, { passive: false });
    book.addEventListener("contextmenu", onMenu);
    book.addEventListener("click", onClick, true);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      held = touched = null;
      book.removeEventListener("pointerdown", onDown);
      book.removeEventListener("pointermove", onMove);
      book.removeEventListener("pointerup", onEnd);
      book.removeEventListener("pointercancel", onEnd);
      book.removeEventListener("touchmove", onTouch);
      book.removeEventListener("contextmenu", onMenu);
      book.removeEventListener("click", onClick, true);
    };
  }, []);

  const tidy = () => {
    const book = table.current!;
    book.dataset.tidy = "";
    for (const item of book.querySelectorAll<HTMLElement>("[data-loose]")) item.style.translate = item.style.zIndex = "";
    setMessy(false);
    setSaid("Everything is back in its place.");
  };

  // The button at the top of the page.
  useEffect(() => {
    window.addEventListener("tidy-up", tidy);
    return () => window.removeEventListener("tidy-up", tidy);
  }, []);

  return (
    <div ref={table} className={styles.book}>
      <div className={styles.tray}>
        <button type="button" className={styles.tool} aria-disabled={!messy} onClick={() => messy && tidy()}><Icon name="reset" /> Tidy up</button>
        <p role="status" className="sr-only">{said}</p>
      </div>
      {children}
    </div>
  );
}
