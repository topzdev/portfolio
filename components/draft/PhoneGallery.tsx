"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icons";
import styles from "@/components/draft/PhoneGallery.module.css";
import { LazyPhoto } from "@/components/photos/LazyPhoto";
import { PhotoViewer } from "@/components/photos/PhotoViewer";
import { albums, photos as all } from "@/lib/data/photos";

let kept = 0; // how far down the photos were when minimized

/** My travel photos by place, as on a phone. `on`: the glass of the 3D phone, or without 3D the card. `onLeave`: to the phone's home screen; minimizing keeps the place, closing does not. */
export function PhoneGallery({ on, onLeave }: { on: "phone" | "card"; onLeave: () => void }) {
  const [open, setOpen] = useState<number | null>(null);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => { list.current!.scrollTop = kept; }, []);
  const leave = (keep: boolean) => {
    kept = keep ? list.current!.scrollTop : 0;
    onLeave();
  };
  return (
    <>
      <div className={styles.top}>
        <strong className={styles.title}>Photos</strong>
        <button type="button" onClick={() => leave(true)} aria-label="Minimize Photos" title="Minimize"><svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M6 12h12" /></svg></button>
        <button type="button" onClick={() => leave(false)} aria-label="Close Photos" title="Close"><Icon name="close" /></button>
      </div>
      <div ref={list} role="region" aria-label="My photos" aria-live="off" className={styles.gallery} data-on={on}>
        {albums.map(({ place, photos }) => (
          <section key={place}>
            <h3>{place}</h3>
            <div className={styles.grid}>
              {photos.map(({ file, alt }) => (
                <button key={file} type="button" aria-haspopup="dialog" onClick={() => setOpen(all.findIndex((photo) => photo.file === file))}>
                  <LazyPhoto file={file} alt={alt} />
                </button>
              ))}
            </div>
          </section>
        ))}
        {open !== null && <PhotoViewer photos={all} first={open} onClose={() => setOpen(null)} />}
      </div>
      {on === "phone" && <button type="button" onClick={() => leave(true)} aria-label="Go to the phone’s home screen" title="Home screen" className={styles.home} />}
    </>
  );
}
