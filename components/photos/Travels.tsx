"use client";

import { useState, type ReactNode } from "react";
import { Sticker } from "@/components/photos/Decor";
import { Passport } from "@/components/photos/Passport";
import { PhotoMap } from "@/components/photos/PhotoMap";
import { Place } from "@/components/photos/Place";
import styles from "@/components/photos/Travels.module.css";

const THINGS = ["wps", "obj-magnifier", "obj-aviators", "obj-pencil", "obj-luggage-tag", "obj-compass", "obj-shells"];

/** The map with a boarding pass, my passport and other things on it. A pin or a stamp opens its place. `children` lie around it. */
export function Travels({ soon, children }: { soon: { place: string; lat: number; lng: number }[]; children?: ReactNode }) {
  const [place, setPlace] = useState<string | null>(null);
  return (
    <section className={styles.spot} aria-label="My travels">
      {children}
      <PhotoMap soon={soon} place={place} onPlace={setPlace} />
      <div className={styles.things}>{THINGS.map((name) => <Sticker key={name} name={name} className={styles[name]} />)}</div>
      <div className={styles.passport}><Passport onPlace={setPlace} /></div>
      {place && <Place place={place} onClose={() => setPlace(null)} />}
    </section>
  );
}
