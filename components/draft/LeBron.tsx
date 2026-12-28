"use client";

import { useEffect, useRef } from "react";
import styles from "@/components/draft/draft.module.css";
import { Icon } from "@/components/icons/Icons";

/** "Lebron James You Are My Sunshine full song" on YouTube, the owner's pick. Swap the id to change the song. */
const SONG = "lIsTm0lGzY4";

/** The easter egg behind the NBA2K27 icon. Closing takes the iframe off the page, which stops the song.
   The native dialog closes on Escape and gives focus back. Its player is out of sight, like the one with my songs; being
   `inert`, it can't take the keyboard, so Escape always reaches the dialog. */
export function LeBron({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  return (
    <dialog ref={dialog} className={styles.lebron} aria-label="LeBron: You Are My Sunshine" onClose={onClose}
      onClick={(event) => { if (event.target === event.currentTarget && event.detail < 2) event.currentTarget.close(); }}> {/* 2: the end of a double click on the icon */}
      <button type="button" onClick={() => dialog.current?.close()} aria-label="Close"><Icon name="close" /></button>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/desk/lebron.webp" alt="LeBron James smiling in a glow of white light" width={447} height={446} />
      {/* A video of one song only loops when it is also its own playlist. */}
      <iframe inert title="You Are My Sunshine, on YouTube" allow="autoplay; encrypted-media; fullscreen" referrerPolicy="strict-origin-when-cross-origin"
        src={`https://www.youtube-nocookie.com/embed/${SONG}?autoplay=1&playsinline=1&rel=0&loop=1&playlist=${SONG}`} />
    </dialog>
  );
}
