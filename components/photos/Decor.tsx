import type { CSSProperties } from "react";
import { LazyImage } from "@/components/photos/LazyPhoto";
import styles from "@/components/photos/Decor.module.css";
import { cn } from "@/lib/utils";

/** A sticker to drag around. Only for show, unless it has an `alt`: put it over an edge or in a gap, never on words, a button or a face. */
export function Sticker({ name, alt = "", className, style }: { name: string; alt?: string; className?: string; style?: CSSProperties }) {
  return (
    <LazyImage data-loose src={`/scrapbook/${name}.webp`} alt={alt} aria-hidden={!alt || undefined} width={160} height={160} className={cn(styles.sticker, className)} style={style} />
  );
}

/** A small ink drawing in the colour of the text around it. */
export function Doodle({ name, className }: { name: string; className?: string }) {
  return <span aria-hidden className={cn(styles.doodle, className)} style={{ maskImage: `url(/scrapbook/doodle-${name}.webp)` }} />;
}
