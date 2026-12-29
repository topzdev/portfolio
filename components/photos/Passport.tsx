"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icons";
import { LazyImage } from "@/components/photos/LazyPhoto";
import styles from "@/components/photos/Passport.module.css";
import shared from "@/components/photos/Scrapbook.module.css";
import { Stamp } from "@/components/photos/Stamp";
import { albums } from "@/lib/data/photos";
import { cn, prefersReducedMotion } from "@/lib/utils";

const PER_PAGE = 6;
const pages = Array.from({ length: Math.ceil(albums.length / PER_PAGE) }, (_, i) => albums.slice(i * PER_PAGE, (i + 1) * PER_PAGE));

/** My passport on the table. It opens as a book with the stamp of every place. */
export function Passport({ onPlace }: { onPlace: (place: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div data-loose>
        <button type="button" className={styles.closed} aria-label="Open my passport" aria-haspopup="dialog" onClick={({ currentTarget }) => {
          currentTarget.focus(); // Safari doesn't, and the dialogs give the focus back to what had it
          setOpen(true);
        }}>
          <LazyImage src="/scrapbook/passport.webp" alt="" width={460} height={651} />
        </button>
      </div>
      {open && <Book onPlace={onPlace} onClose={() => setOpen(false)} />}
    </>
  );
}

/** Turns the page of the row to the one at `to`, like paper. The row is there at once, and copies of it lie over it until the leaf is down. Returns how to end that early. */
function turn(row: HTMLElement, to: number) {
  const width = row.clientWidth;
  const from = Math.round(row.scrollLeft / width);
  const two = width > row.firstElementChild!.clientWidth * 1.5;
  const ahead = to > from;
  /** A copy of the left or the right half of what the row shows at `at`, or of all of it when that is one page. */
  const copy = (at: number, right: boolean) => {
    const half = document.createElement("div");
    half.className = styles.half;
    if (two) Object.assign(half.style, { width: "50%", left: right ? "50%" : "0" });
    const pages = row.cloneNode(true) as HTMLElement;
    Object.assign(pages.style, { width: `${width}px`, marginLeft: two && right ? "-100%" : "0", overflow: "visible", translate: `${-at * width}px` });
    half.append(pages);
    return half;
  };
  const air = document.createElement("div");
  air.className = styles.air;
  air.inert = true;
  Object.assign(air.style, { width: `${width}px`, height: `${row.clientHeight}px`, left: `${row.offsetLeft}px`, top: `${row.offsetTop}px` });
  const leaf = document.createElement("div");
  leaf.className = styles.leaf;
  const front = copy(Math.min(from, to), true);
  const back = copy(Math.max(from, to), false);
  if (!two) back.firstElementChild!.classList.add(styles.blank); // one page at a time: the back of the paper
  back.classList.add(styles.back);
  // Around the fold, or around the left edge.
  leaf.style.transformOrigin = two ? "50%" : "0";
  back.style.transformOrigin = two ? "100%" : "50%";
  leaf.append(front, back);
  // One page at a time, the page that comes back lands on the one that is there. Two at a time, half of them stays until the leaf covers it.
  if (two) air.append(copy(from, !ahead));
  else if (!ahead) air.append(copy(from, true));
  air.append(leaf);
  row.parentElement!.append(air);
  row.scrollTo({ left: to * width, behavior: "instant" });

  const timing: KeyframeAnimationOptions = { duration: two ? 850 : 650, easing: "cubic-bezier(0.45, 0.05, 0.3, 1)", direction: ahead ? "normal" : "reverse", fill: "both" };
  const move = leaf.animate({ rotate: ["y 0deg", "y -180deg"] }, timing);
  for (const side of [front, back]) side.animate({ filter: ["brightness(1)", "brightness(0.78)", "brightness(1)"] }, timing);
  const end = () => air.remove();
  move.finished.then(end, end);
  return end;
}

/** Two pages at a time, or one on a phone. They are in a row that scrolls to the page that is open. The arrows, the arrow keys and a swipe turn it. The browser's Back closes it too. */
function Book({ onPlace, onClose }: { onPlace: (place: string) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const down = useRef<{ x: number; y: number } | null>(null);
  const settle = useRef<() => void>(undefined);
  const [{ at, wide }, setView] = useState({ at: 0, wide: false });
  const step = wide ? 2 : 1;
  const last = at + step >= pages.length;

  const go = (way: number) => {
    const box = row.current!;
    const to = Math.round(box.scrollLeft / box.clientWidth) + way;
    if (to < 0 || (to + 0.5) * box.clientWidth > box.scrollWidth) return;
    settle.current?.();
    if (prefersReducedMotion()) box.scrollTo({ left: to * box.clientWidth, behavior: "instant" });
    else settle.current = turn(box, to);
  };

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    if (!history.state?.passport) history.pushState({ passport: true }, "");
    const onBack = () => dialog.current?.close();
    const onKey = (event: KeyboardEvent) => {
      const way = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (!way) return;
      event.preventDefault(); // or the row scrolls as well
      go(way);
    };
    window.addEventListener("popstate", onBack);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("popstate", onBack);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    const box = row.current!;
    const look = () => {
      const page = box.firstElementChild!.clientWidth;
      if (page) setView({ at: Math.round(box.scrollLeft / page), wide: box.clientWidth > page * 1.5 });
    };
    const resized = new ResizeObserver(look);
    resized.observe(box);
    box.addEventListener("scroll", look, { passive: true });
    return () => {
      resized.disconnect();
      box.removeEventListener("scroll", look);
    };
  }, []);

  const show = (place: string) => {
    // Place takes over the step this book added, so Back from there goes to the table.
    history.replaceState({ place: true }, "");
    dialog.current?.close();
    onPlace(place);
  };

  return (
    <dialog ref={dialog} data-fixed className={styles.overlay} aria-label="My passport"
      onClick={({ target }) => {
        if (!(target as Element).closest("[data-book], button")) dialog.current?.close();
      }}
      onClose={() => {
        if (history.state?.passport) history.back(); // the step it added when it opened
        onClose();
      }}>
      <button type="button" className={cn(shared.tool, styles.close)} onClick={() => dialog.current?.close()}><Icon name="close" /> Close passport</button>
      <div className={styles.spread}>
        <div data-book className={styles.book}
          onTouchStart={({ touches }) => { down.current = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null; }}
          onTouchMove={({ touches }) => {
            if (!down.current) return;
            const { clientX, clientY } = touches[0];
            const x = clientX - down.current.x;
            if (Math.abs(x) < 30 || Math.abs(x) < Math.abs(clientY - down.current.y)) return;
            down.current = null; // one page for each swipe
            go(x < 0 ? 1 : -1);
          }}>
          <div ref={row} tabIndex={-1} className={styles.row}>
            {pages.map((page, i) => (
              <ul key={i} className={styles.page} aria-label={`Page ${i + 1}`}>
                {page.map(({ place }) => (
                  <li key={place}>
                    <button type="button" aria-label={place} aria-haspopup="dialog" onClick={() => show(place)}><Stamp place={place} /></button>
                  </li>
                ))}
              </ul>
            ))}
            {pages.length % 2 === 1 && <div aria-hidden className={cn(styles.page, styles.empty)} />}
          </div>
        </div>
        {/* aria-disabled and not disabled, so the keyboard keeps its place at either end. */}
        <button type="button" className={cn(styles.arrow, styles.previous)} aria-label="Previous page" aria-disabled={at === 0} onClick={() => go(-1)}><Icon name="left" /></button>
        <p aria-live="polite" className={styles.status}>{wide && at + 1 < pages.length ? `Pages ${at + 1} and ${at + 2}` : `Page ${at + 1}`} of {pages.length}</p>
        <button type="button" className={cn(styles.arrow, styles.next)} aria-label="Next page" aria-disabled={last} onClick={() => go(1)}><Icon name="right" /></button>
      </div>
    </dialog>
  );
}
