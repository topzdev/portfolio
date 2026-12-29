"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import { Icon } from "@/components/icons/Icons";
import { LazyPhoto } from "@/components/photos/LazyPhoto";
import { PhotoViewer } from "@/components/photos/PhotoViewer";
import styles from "@/components/photos/Place.module.css";
import shared from "@/components/photos/Scrapbook.module.css";
import { Stamp } from "@/components/photos/Stamp";
import { albums } from "@/lib/data/photos";
import { photoFolder } from "@/lib/photoUrl";
import { visitsTo, type TripPhoto } from "@/lib/trips";
import { cn } from "@/lib/utils";

/** Everything of one place over the whole screen: its sticker, its stamp, my note and all its photos. The browser's Back closes it too. */
export function Place({ place, onClose }: { place: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<number | null>(null);
  const { photos, when } = visitsTo(place);
  const { island, note, photos: [{ file }] } = albums.find((album) => album.place === place)!;

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    if (!history.state?.place) history.pushState({ place: true }, "");
    // Back from one large photo only closes that photo, and Forward opens nothing new.
    const onBack = () => {
      if (!history.state?.place && !history.state?.photo) dialog.current?.close();
    };
    window.addEventListener("popstate", onBack);
    return () => window.removeEventListener("popstate", onBack);
  }, []);

  return (
    // `data-fixed`: nothing in here is dragged, a finger scrolls it.
    <dialog ref={dialog} data-fixed className={styles.overlay} aria-labelledby="place-title" onClose={({ target, currentTarget }) => {
      if (target !== currentTarget) return; // the large photo
      if (history.state?.place) history.back(); // the step it added when it opened
      onClose();
    }}>
      <button type="button" className={cn(shared.tool, styles.close)} onClick={() => dialog.current?.close()}><Icon name="close" /> Back to the map</button>
      <div className={styles.head}>
        {/* eslint-disable-next-line @next/next/no-img-element -- small and already the right size */}
        <img src={`/stickers/${photoFolder(file)}.webp`} alt="" width={288} height={288} className={styles.sticker} />
        <div className={styles.about}>
          <h2 id="place-title" className={shared.heading}>{place}</h2>
          <p className="mt-2 text-ink-muted">{island !== place && `${island} · `}{when.join(", ")} · {photos.length} {photos.length === 1 ? "photo" : "photos"}</p>
          {note && <p className={cn(shared.sticky, styles.sticky)}>{note}</p>}
        </div>
        <div className={styles.stamp}><Stamp place={place} /></div>
      </div>
      <ul className={styles.photos}>
        {photos.map((photo, i) => <Print key={photo.file} photo={photo} at={i} onOpen={() => setOpen(i)} />)}
      </ul>
      {open !== null && <PhotoViewer photos={photos} first={open} onClose={() => setOpen(null)} />}
    </dialog>
  );
}

/** One photo with its two sides. */
function Print({ photo: { file, alt, note, place, when }, at, onOpen }: { photo: TripPhoto; at: number; onOpen: () => void }) {
  const [turned, setTurned] = useState(false);
  const toBack = useRef<HTMLButtonElement>(null);
  const toFront = useRef<HTMLButtonElement>(null);
  const turn = (over: boolean) => {
    flushSync(() => setTurned(over)); // the other side can't take the focus while it is inert
    (over ? toFront : toBack).current!.focus({ preventScroll: true });
  };

  return (
    <li className={styles.print} style={{ "--delay": `${Math.min(at, 12) * 40}ms` } as CSSProperties}>
      <div className={styles.card} data-turned={turned}>
        <div className={cn(shared.polaroid, shared.tape, styles.front)} inert={turned}>
          <button type="button" className={styles.picture} aria-haspopup="dialog" onClick={({ detail }) => detail < 2 && onOpen()}><LazyPhoto file={file} alt={alt} /></button>
          <p className={shared.caption}>{place}</p>
          <div className={styles.strip}>
            <p>{when}</p>
            <button ref={toBack} type="button" className={styles.turn} aria-label={`Turn over: ${alt}`} onClick={() => turn(true)}><Icon name="reset" /></button>
          </div>
        </div>
        <div className={cn(shared.polaroid, styles.back)} inert={!turned}>
          {/* A long note scrolls, also with the keyboard. */}
          <div className={styles.written} tabIndex={note ? 0 : undefined}>
            <div>
              {note && <p className={styles.note}>{note}</p>}
              <p className={shared.caption}>{place} <small>{when}</small></p>
            </div>
          </div>
          <button ref={toFront} type="button" className={styles.turn} aria-label={`Turn back: ${alt}`} onClick={() => turn(false)}><Icon name="reset" /></button>
        </div>
      </div>
    </li>
  );
}
