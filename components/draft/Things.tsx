import type { ReactNode } from "react";
import { Backpack, PhotoFrame, Setup } from "@/components/draft/DeskObjects";
import styles from "@/components/draft/draft.module.css";

/** `photo` and `story` are placeholders until Christian supplies the real ones. Without `photo`, the drawing fills the print. `isDraft` marks a written story he still has to check. */
const THINGS: { id: string; title: string; drawing: ReactNode; photo?: string; story: string; isDraft?: boolean }[] = [
  { id: "pc", title: "My work setup", drawing: <Setup />, story: "I work on a PC with an Intel Core i7-12700K, an RTX 3070 Ti and 32 GB of memory. It runs Windows 11 Pro, with a 1 TB SSD and a 1 TB hard drive for storage.", isDraft: true },
  { id: "photos", title: "The photo I keep here", drawing: <PhotoFrame />, photo: "People, a pet or a good day", story: "Who or what it is, and why it stays on the desk" },
  { id: "trips", title: "The bag I travel with", drawing: <Backpack />, photo: "A trip you’d go on again", story: "Where it was, and one thing that happened" },
];

export function Things() {
  return (
    <section id="hobbies" className={styles.things}>
      <div className="wrap">
        <h2 className={styles.title}>Things on my desk</h2>
        <p className="mt-4 max-w-[38rem] text-lg sm:text-xl">I play games, build PCs and get outdoors when I can.</p>
        <ul className={styles.thingList}>
          {THINGS.map((thing) => (
            <li key={thing.id} id={thing.id}>
              <div className={styles.print}>
                {thing.photo ? (
                  <>
                    <p className={styles.photoSlot}><span><strong>Photo to add</strong>{thing.photo}</span></p>
                    <span aria-hidden className={styles.thingDrawing}>{thing.drawing}</span>
                  </>
                ) : thing.drawing}
              </div>
              <h3 className="mt-8 text-2xl font-extrabold">{thing.title}</h3>
              <p className={styles.storySlot}><strong>{thing.isDraft ? "Draft to check" : "Story to add"}</strong>{thing.story}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
