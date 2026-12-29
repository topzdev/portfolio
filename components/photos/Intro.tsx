"use client";

import { Icon } from "@/components/icons/Icons";
import { Doodle, Sticker } from "@/components/photos/Decor";
import styles from "@/components/photos/Intro.module.css";
import shared from "@/components/photos/Scrapbook.module.css";
import { photoUrl } from "@/lib/photoUrl";
import { cn } from "@/lib/utils";

const DOODLES = ["mountains", "palm"];
const tell = (event: string) => window.dispatchEvent(new Event(event));

export function Intro({ photos }: { photos: { file: string; alt: string; place: string; when: string }[] }) {
  return (
    <section className={styles.intro}>
      <div className={styles.words}>
        <h1 className={styles.title}>
          Life beyond{" "}
          <span className={styles.brush}>
            the keyboard.
            <svg viewBox="0 0 300 24" preserveAspectRatio="none" aria-hidden className={styles.line}><path d="M4 17C80 8 190 4 296 6 220 8 150 12 96 20" /></svg>
          </span>
          <svg viewBox="0 0 40 40" aria-hidden className={styles.ticks}><path d="M6 20 3 5M17 22 24 6M24 31 38 24" /></svg>
        </h1>
        <p className={styles.lead}>I’m Christian, a developer from Manila. <span>Here’s where I go when I close my laptop.</span></p>
        <div className={styles.buttons}>
          <button type="button" className={cn("btn", styles.play)} onClick={() => tell("play-trips")}><Icon name="play" /> Play my trips</button>
          <button type="button" className="btn btn-quiet" onClick={() => tell("tidy-up")}><Icon name="reset" /> Tidy up</button>
        </div>
        <p className={styles.hint}>Drag things around. On a phone, press and hold first.</p>
      </div>
      <div className={styles.gap}>
        <Sticker name="slogan-out" className={styles.out} />
        <Sticker name="compass" className={styles.compass} />
        <Sticker name="jeepney" className={styles.jeepney} />
        <Sticker name="backpack" className={styles.backpack} />
        <Sticker name="plane" className={styles.flight} />
        <Sticker name="laptop" className={styles.laptop} />
      </div>
      <div className={styles.photos}>
        <Doodle name="planepath" className={styles.plane} />
        {photos.map(({ file, alt, place, when }, i) => (
          <figure key={file} data-loose className={cn(shared.polaroid, shared.tape, styles.photo)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img srcSet={`${photoUrl(file, "small")} 320w, ${photoUrl(file, "top")} 480w`} sizes="(width >= 40rem) clamp(11rem, 17vw, 15.25rem), 44vw" src={photoUrl(file, "top")} alt={alt} width={240} height={240} fetchPriority={i ? "auto" : "high"} draggable={false} />
            <figcaption className={shared.caption}>{place}<small>{when}</small></figcaption>
            <Doodle name={DOODLES[i]} className={styles.doodle} />
          </figure>
        ))}
        <Sticker name="camera" className={styles.camera} />
        <svg viewBox="0 0 40 40" aria-hidden className={cn(styles.ticks, styles.glint)}><path d="M6 20 3 5M17 22 24 6M24 31 38 24" /></svg>
      </div>
    </section>
  );
}
