"use client";

import { useEffect, useRef, type CSSProperties, type Ref } from "react";
import { BEAT } from "@/components/draft/deskApps";
import styles from "@/components/draft/draft.module.css";
import { Icon } from "@/components/icons/Icons";
import { useMusic } from "@/components/providers/MusicProvider";
import { FAVOURITES_PLAYLIST, type Track } from "@/lib/data/tracks";
import { prefersReducedMotion } from "@/lib/utils";

/** Up to three strong hues of a cover, the most common first. None for a grey one. */
async function huesOf(cover: string): Promise<number[]> {
  const image = new Image();
  image.crossOrigin = "anonymous"; // or the browser won't let us read it
  image.src = cover;
  await image.decode();
  const pen = Object.assign(document.createElement("canvas"), { width: 24, height: 24 }).getContext("2d")!;
  const side = image.height; // the cover is the square in the middle, with bars at its sides
  pen.drawImage(image, (image.width - side) / 2, 0, side, side, 0, 0, 24, 24);
  const { data } = pen.getImageData(0, 0, 24, 24);
  const parts = Array.from({ length: 12 }, (_, i) => ({ hue: i * 30, weight: 0 }));
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const most = Math.max(r, g, b), spread = most - Math.min(r, g, b);
    if (spread < 40) continue;
    const sixth = most === r ? (g - b) / spread : most === g ? 2 + (b - r) / spread : 4 + (r - g) / spread;
    parts[Math.round(sixth * 2 + 12) % 12].weight += spread / 255;
  }
  parts.sort((a, b) => b.weight - a.weight);
  return parts.slice(0, 3).filter(({ weight }) => weight > 6 && weight > parts[0].weight * 0.15).map(({ hue }) => hue);
}

/** Pulses a light in the colours of the cover, a new one on every beat, until the returned function is called. */
export function pulseLight(cover: string, setLight: (color: string) => void) {
  let frame = 0;
  let gone = false;
  huesOf(cover).catch(() => []).then((hues: number[]) => {
    if (gone) return;
    const start = performance.now();
    const tick = (now: number) => {
      const beats = Math.max(0, now - start) / BEAT;
      const bright = 0.4 + 0.6 * (1 - (beats % 1)) ** 2;
      const hue = hues[Math.floor(beats) % hues.length];
      setLight(hue === undefined ? `hsl(36, 25%, ${(95 * bright).toFixed(1)}%)` : `hsl(${hue}, 100%, ${(52 * bright).toFixed(1)}%)`);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  });
  return () => {
    gone = true;
    cancelAnimationFrame(frame);
  };
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/** The list to pick from, for the card. The buttons are in the bar. */
export function SongList() {
  const { tracks, index, toggle } = useMusic();
  const list = useRef<HTMLOListElement>(null);
  const known = tracks.length > 0;
  // Keeps the song that plays in sight. Only this list scrolls, not the card or the page around it. On a 3D screen it has no size until the camera is there.
  useEffect(() => {
    const box = list.current;
    if (!box) return;
    const watch = new ResizeObserver(() => {
      const row = box.children[index] as HTMLElement | undefined;
      if (row) box.scrollTop = row.offsetTop - (box.children[0] as HTMLElement).offsetTop;
    });
    watch.observe(box);
    return () => watch.disconnect();
  }, [index, known]);

  return (
    <div className={styles.song}>
      {tracks.length > 0 && (
        <>
          <h3>My favorites</h3>
          <ol ref={list} aria-label="My favorites" aria-live="off">
            {tracks.map((item, i) => (
              <li key={`${item.src} ${i}`}>
                <button type="button" onClick={() => toggle(i)} aria-current={i === index ? "true" : undefined}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {item.cover && <img src={item.cover} alt="" width={40} height={40} loading="lazy" />}
                  <span>{item.title}{item.artist && <small>{item.artist}</small>}</span>
                </button>
              </li>
            ))}
          </ol>
        </>
      )}
      {FAVOURITES_PLAYLIST ? (
        <a href={`https://music.youtube.com/playlist?list=${FAVOURITES_PLAYLIST}`} target="_blank" rel="noopener">Open in YouTube Music</a>
      ) : process.env.NODE_ENV === "development" && (
        <p className={styles.songNote}>
          <strong>Your favorites go here.</strong> Put the playlist’s id in <code>FAVOURITES_PLAYLIST</code> in <code>lib/data/tracks.ts</code>. This note is only visible in development.
        </p>
      )}
    </div>
  );
}

function Seek() {
  const { time, duration, seek } = useMusic();
  return (
    <div className={styles.seek}>
      <span>{clock(time)}</span>
      <input type="range" min={0} max={Math.floor(duration) || 1} step={1} value={Math.min(Math.floor(time), Math.floor(duration) || 1)} disabled={!duration}
        style={{ "--done": `${duration ? Math.min(100, (time / duration) * 100) : 0}%` } as CSSProperties}
        onChange={(event) => seek(Number(event.target.value))} aria-label="Position in song" aria-valuetext={`${clock(time)} of ${clock(duration)}`} />
      <span>{clock(duration)}</span>
    </div>
  );
}

function Buttons() {
  const { playing, toggle, step } = useMusic();
  return (
    <div className={styles.songButtons}>
      <button type="button" onClick={() => step(-1)} aria-label="Previous song"><Icon name="previous" /></button>
      <button type="button" onClick={() => toggle()} aria-label={playing ? "Pause" : "Play"}><Icon name={playing ? "pause" : "play"} /></button>
      <button type="button" onClick={() => step(1)} aria-label="Next song"><Icon name="next" /></button>
    </div>
  );
}

function NowPlaying() {
  const { tracks, index, playing } = useMusic();
  const track = tracks[index];
  return <p role="status" className="sr-only">{track && playing && `Now playing: ${track.title}${track.artist && `, ${track.artist}`}`}</p>;
}

/** The whole player, in the style of YouTube Music. `on`: where it is. On the glass of a 3D screen, home.ts puts it in place; in the card it is for small windows and for when there is no 3D. */
export function MusicApp({ on, box, live, onMinimize, onStop }: { on: "phone" | "tall" | "card"; box?: Ref<HTMLDivElement>; live?: boolean; onMinimize: () => void; onStop: () => void }) {
  const { tracks, index, error } = useMusic();
  const track = tracks[index];
  return (
    <div ref={box} role="region" aria-label="Music player" aria-live="off" className={styles.app} data-on={on} data-live={live}>
      <NowPlaying />
      <div className={styles.appTop}>
        <svg viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="12" r="11" fill="#f03" /><circle cx="12" cy="12" r="6" fill="none" stroke="#fff" /><path d="M10 9l5 3-5 3z" fill="#fff" /></svg>
        <span>Music</span>
        <button type="button" onClick={onMinimize} aria-label="Minimize the music player" title="Minimize"><svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M6 12h12" /></svg></button>
        <button type="button" onClick={onStop} aria-label="Stop the music" title="Stop the music"><Icon name="close" /></button>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {track?.cover && <img src={track.cover} alt="" className={styles.appCover} />}
      <div className={styles.appTitle}>
        {error ? <p role="alert">{error}</p> : <strong>{track?.title ?? (FAVOURITES_PLAYLIST ? "Loading my favorites…" : "My favorite songs will play here soon.")}</strong>}
        {!error && track?.artist && <small>{track.artist}</small>}
      </div>
      {track && <Seek />}
      {track && <Buttons />}
      <SongList />
    </div>
  );
}

/** What is playing, with its buttons, above the question box. `compact`: the small one that stays on the screen (MusicDock), with no song list to open. */
export function SongBar({ onOpen, onStop, compact }: { onOpen?: () => void; onStop: () => void; compact?: boolean }) {
  const { tracks, index, playing, error } = useMusic();
  const track = tracks[index];
  const Title = onOpen ? "button" : "div";

  return (
    <div role="region" aria-label="Music player" className={styles.player} data-compact={compact}>
      <NowPlaying />
      {/* The title next to it does the same, so the keyboard stops there only. */}
      <button type="button" onClick={onOpen} disabled={!onOpen} tabIndex={-1} aria-hidden className={styles.disc} data-playing={playing}>
        <span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {track?.cover && <img src={track.cover} alt="" />}
        </span>
      </button>
      {error ? <p role="alert" className={styles.playerNote}>{error}</p> : (
        <Title type={onOpen && "button"} onClick={onOpen} className={styles.playerTitle}>
          <strong>{track?.title ?? (FAVOURITES_PLAYLIST ? "Loading my favorites…" : "My favorite songs will play here soon.")}</strong>
          {track?.artist && <small>{track.artist}</small>}
          {onOpen && <span className="sr-only">, open the song list</span>}
        </Title>
      )}
      {track && (
        <>
          <Seek />
          <Buttons />
        </>
      )}
      <button type="button" onClick={onStop} aria-label="Stop the music" className={styles.playerStop}><Icon name="close" className="h-4 w-4" /></button>
    </div>
  );
}
