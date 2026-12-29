"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icons/Icons";
import styles from "@/components/photos/PhotoViewer.module.css";
import type { Photo } from "@/lib/data/photos";
import { photoUrl } from "@/lib/photoUrl";

/** One photo over the whole page. The others are beside it in a row that scrolls, so a finger can swipe. The browser's Back closes it too. */
export function PhotoViewer({ photos, first, onClose }: { photos: (Photo & { place: string })[]; first: number; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(first);
  const go = (to: number) => {
    const box = row.current;
    if (box && photos[to]) box.scrollTo({ left: to * box.clientWidth, behavior: "instant" });
  };

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    go(first);
    if (!history.state?.photo) history.pushState({ photo: true }, "");
    const close = () => dialog.current?.close();
    window.addEventListener("popstate", close);
    return () => window.removeEventListener("popstate", close);
  }, [first]); // eslint-disable-line react-hooks/exhaustive-deps -- `go` is new each render
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const way = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (!way) return;
      event.preventDefault(); // or the row scrolls as well
      go(at + way);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [at]); // eslint-disable-line react-hooks/exhaustive-deps -- the same

  const close = () => dialog.current?.close();
  // On the body, so that nothing around the photos can hide or clip it.
  return createPortal(
    <dialog ref={dialog} className={styles.viewer} aria-label="My photos" onClose={() => {
      if (history.state?.photo) history.back(); // the step it added when it opened
      onClose();
    }}>
      <div className={styles.top}>
        <button type="button" onClick={close} aria-label="Close the photo"><Icon name="close" /></button>
        <p aria-live="polite"><strong>{photos[at].place}</strong><small>{at + 1} of {photos.length}</small><span className="sr-only">{photos[at].alt}</span></p>
      </div>
      <div ref={row} tabIndex={-1} className={styles.row} onScroll={({ currentTarget: { scrollLeft, clientWidth } }) => {
        if (clientWidth) setAt(Math.min(photos.length - 1, Math.max(0, Math.round(scrollLeft / clientWidth))));
      }}>
        {photos.map(({ file, alt }, i) => (
          <div key={file}>
            {/* Only this one and its neighbors are fetched. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {Math.abs(i - at) < 2 && <img src={photoUrl(file, "full")} alt={alt} draggable={false} />}
          </div>
        ))}
      </div>
      {/* aria-disabled and not disabled, so the keyboard keeps its place at either end. */}
      <button type="button" className={styles.previous} aria-label="Previous photo" aria-disabled={at === 0} onClick={() => go(at - 1)}><Icon name="left" /></button>
      <button type="button" className={styles.next} aria-label="Next photo" aria-disabled={at === photos.length - 1} onClick={() => go(at + 1)}><Icon name="right" /></button>
    </dialog>,
    document.body,
  );
}
