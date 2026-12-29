"use client";

import { useState } from "react";
import styles from "@/components/draft/PhoneGallery.module.css";
import { PhotoViewer } from "@/components/photos/PhotoViewer";
import { albums, photos as all } from "@/lib/data/photos";

/** My travel photos by place, as on a phone. `on`: the glass of the 3D phone, or without 3D the card. `onHome`: to the phone's start screen. */
export function PhoneGallery({ on, onHome }: { on: "phone" | "card"; onHome?: () => void }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <div role="region" aria-label="My photos" aria-live="off" className={styles.gallery} data-on={on}>
        <strong className={styles.title}>Photos</strong>
        {albums.map(({ place, photos }) => (
          <section key={place}>
            <h3>{place}</h3>
            <div className={styles.grid}>
              {photos.map(({ file, alt }) => (
                <button key={file} type="button" aria-haspopup="dialog" onClick={() => setOpen(all.findIndex((photo) => photo.file === file))}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/photos/${file}-small.webp`} alt={alt} width={240} height={240} loading="lazy" />
                </button>
              ))}
            </div>
          </section>
        ))}
        {open !== null && <PhotoViewer photos={all} first={open} onClose={() => setOpen(null)} />}
      </div>
      {onHome && <button type="button" onClick={onHome} aria-label="Go to the phone’s home screen" title="Home screen" className={styles.home} />}
    </>
  );
}
