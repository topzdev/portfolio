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

/** Two pages at a time, or one on a phone. They are in a row that scrolls, so a finger can swipe. The browser's Back closes it too. */
function Book({ onPlace, onClose }: { onPlace: (place: string) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const [{ at, wide }, setView] = useState({ at: 0, wide: false });
  const step = wide ? 2 : 1;
  const last = at + step >= pages.length;

  const go = (way: number) => {
    const box = row.current!;
    const to = Math.round(box.scrollLeft / box.clientWidth) + way;
    box.scrollTo({ left: to * box.clientWidth, behavior: prefersReducedMotion() ? "instant" : "smooth" });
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
        <div data-book className={styles.book}>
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
