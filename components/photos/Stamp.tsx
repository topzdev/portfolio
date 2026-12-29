import type { CSSProperties } from "react";
import styles from "@/components/photos/Stamp.module.css";
import { albums } from "@/lib/data/photos";
import { photoFolder } from "@/lib/photoUrl";
import { visitsTo } from "@/lib/trips";
import { cn } from "@/lib/utils";

const ROOMY = [styles.box, styles.octagon, styles.ticket];
const SHAPES = [styles.round, styles.box, styles.oval, styles.octagon, styles.ticket];
const INKS = ["#0a5c93", "#a3262e", "#1d6b45", "#5b3a8c"];

/** The passport stamp of a place, slammed down. It says nothing that is not beside it, so a screen reader skips it. */
export function Stamp({ place }: { place: string }) {
  const i = albums.findIndex((album) => album.place === place);
  const { island, photos } = albums[i];
  const { when } = visitsTo(place);
  // A long name or many or long dates would not fit in a circle.
  const shape = when.length > 1 || place.length > 9 || when[0].length > 16 ? ROOMY[i % 3] : SHAPES[i % 5];
  return (
    <div aria-hidden className={cn(styles.mark, shape)} style={{ color: INKS[(i + Math.floor(i / 4)) % 4], "--art": `url(/stamps/${photoFolder(photos[0].file)}.webp)` } as CSSProperties}>
      <span className={styles.art} />
      <strong>{place}</strong>
      <span>{island === place ? "Island" : island}</span>
      {when.map((visit) => <span key={visit}>{visit}</span>)}
    </div>
  );
}
