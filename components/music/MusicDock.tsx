"use client";

import { Icon } from "@/components/icons/Icons";
import { LevelBars } from "@/components/music/LevelBars";
import { useMusic } from "@/components/providers/MusicProvider";

const control =
  "flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-white/15";

/** Small player that follows the visitor around once a song has been started. */
export function MusicDock() {
  const { tracks, index, playing, active, error, toggle, step, close } = useMusic();
  const track = tracks[index];
  if (!active || !track) return null;

  return (
    <div
      role="region"
      aria-label="Music player"
      className="fixed bottom-4 left-4 z-40 flex max-w-[calc(100vw-6.5rem)] items-center gap-1 rounded-full bg-night py-1.5 pl-4 pr-1.5 text-white shadow-lg ring-1 ring-white/15 sm:max-w-sm"
      style={{ marginBottom: "env(safe-area-inset-bottom)" }}
    >
      <LevelBars className="flex h-4 w-5 shrink-0 items-end gap-0.5 text-spark" />
      <p className="min-w-0 flex-1 truncate px-2 text-sm font-medium" aria-live="polite">
        {error ?? track.title}
      </p>
      <button type="button" className={control} onClick={() => toggle()} aria-label={playing ? "Pause" : "Play"}>
        <Icon name={playing ? "pause" : "play"} />
      </button>
      {tracks.length > 1 ? (
        <button type="button" className={`${control} hidden sm:flex`} onClick={() => step(1)} aria-label="Next song">
          <Icon name="next" />
        </button>
      ) : null}
      <button type="button" className={control} onClick={close} aria-label="Close player">
        <Icon name="close" className="h-4 w-4" />
      </button>
    </div>
  );
}
