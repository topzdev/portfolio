"use client";

import type { CSSProperties } from "react";
import { Icon } from "@/components/icons/Icons";
import { LazyImage } from "@/components/photos/LazyPhoto";
import styles from "@/components/photos/Music.module.css";
import { useMusic } from "@/components/providers/MusicProvider";
import { FAVOURITES_PLAYLIST } from "@/lib/data/tracks";

const clock = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/** My Walkman, with my favourites on it. It is another face of the site's one player, so a song plays on when the page changes. Its label also keeps the small player at the bottom away while this one is on the screen (MusicDock). */
export function Walkman() {
  const { tracks, index, playing, time, duration, error, toggle, step, seek, musicOn, setMusicOn, setLoud } = useMusic();
  const track = musicOn ? tracks[index] : undefined;
  const end = Math.floor(duration) || 1;
  const at = Math.min(Math.floor(time), end);
  const play = () => {
    if (musicOn) return toggle();
    setLoud(true); // asked for, so it plays at once
    setMusicOn(true);
  };

  return (
    <div data-loose role="region" aria-label="Music player" className={styles.walkman} data-playing={playing || undefined}>
      <LazyImage src="/scrapbook/walkman.webp" alt="" width={582} height={1011} />
      <div className={styles.screen}>
        <p role="status" className="sr-only">{track && playing && `Now playing: ${track.title}${track.artist && `, ${track.artist}`}`}</p>
        <div aria-hidden className={styles.bar}>
          10:35
          <svg viewBox="0 0 34 16"><path d="M0 4Q10-3 20 4L10 15ZM26 2h2V0h3v2h2v14h-7Z" /></svg>
        </div>
        <LazyImage key={track?.cover} src={track?.cover ?? "/scrapbook/graduation-bear.webp"} alt="" width={320} height={320} className={styles.cover} data-idle={!track?.cover || undefined} />
        <a href={`https://music.youtube.com/playlist?list=${FAVOURITES_PLAYLIST}`} target="_blank" rel="noopener" draggable={false} className={styles.source}>YouTube Music</a>
        {error ? <p role="alert" className={styles.error}>{error}</p> : (
          <>
            <p className={styles.title}>{track?.title ?? (musicOn ? "Loading…" : "My favorites")}</p>
            <p className={styles.artist}>{track ? track.artist : musicOn ? "" : "Press play"}</p>
          </>
        )}
        <div className={styles.times}>
          <span>{clock(track ? time : 0)}</span>
          {track && <span>{index + 1}/{tracks.length}</span>}
          <span>{clock(track ? duration : 0)}</span>
        </div>
        {/* A finger on the line moves the song, not the Walkman. */}
        <div data-fixed className={styles.seek}>
          <input type="range" min={0} max={end} step={1} value={track ? at : 0} disabled={!track || !duration} style={{ "--done": `${track ? (at / end) * 100 : 0}%` } as CSSProperties}
            onChange={(event) => seek(Number(event.target.value))} aria-label="Position in song" aria-valuetext={`${clock(time)} of ${clock(duration)}`} />
        </div>
        <div className={styles.buttons}>
          <button type="button" disabled={!track} onClick={() => step(-1)} aria-label="Previous song"><Icon name="previous" /></button>
          <button type="button" onClick={play} aria-label={playing ? "Pause" : "Play my favorites"}><Icon name={playing ? "pause" : "play"} /></button>
          <button type="button" disabled={!track} onClick={() => step(1)} aria-label="Next song"><Icon name="next" /></button>
        </div>
        <svg viewBox="0 0 120 14" aria-hidden className={styles.keys}><path d="M12 1v12L1 7ZM107 1.5h11v11H107Z" /><circle cx="60" cy="7" r="6" /></svg>
      </div>
    </div>
  );
}
