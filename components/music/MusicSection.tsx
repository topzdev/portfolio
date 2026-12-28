"use client";

import { Icon } from "@/components/icons/Icons";
import { LevelBars } from "@/components/music/LevelBars";
import { useMusic } from "@/components/providers/MusicProvider";
import { cn } from "@/lib/utils";

function clock(seconds: number): string {
  if (!Number.isFinite(seconds)) return "0:00";
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

export function MusicSection() {
  const { tracks, index, playing, time, duration, error, toggle, step, seek, borrowed } = useMusic();
  const track = tracks[index];

  // Borrowed songs play in their own player, which must be in sight: no second set of buttons far from it.
  if (borrowed) return null;

  if (!track) {
    // Visitors never see an empty player. This note only shows on your machine.
    return process.env.NODE_ENV === "development" ? (
      <div className="wrap pb-20">
        <p className="rounded-2xl border-2 border-dashed border-border p-6 text-ink-muted">
          <strong className="text-ink">Your music goes here.</strong> Put audio files in{" "}
          <code>public/music</code>, named “Artist - Title.mp3”, then restart the dev server. This
          note is only visible in development.
        </p>
      </div>
    ) : null;
  }

  return (
    <section id="music" className="bg-night text-white">
      <div className="wrap section grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <div>
          <h2 className="section-title">What I’m listening to</h2>
          <div className="mt-10 flex items-center gap-5">
            {track.cover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={track.cover} alt="" width={96} height={96} className="h-24 w-24 shrink-0 rounded-xl object-cover" />
            ) : null}
            <div className="min-w-0">
              <p className="truncate text-2xl font-bold leading-tight">{track.title}</p>
              {track.artist ? <p className="truncate text-white/70">{track.artist}</p> : null}
            </div>
          </div>

          <LevelBars count={28} className="mt-8 flex h-20 items-end gap-1 text-primary" />

          <input
            type="range"
            min={0}
            max={duration || 1}
            step={1}
            value={Math.min(time, duration || 1)}
            onChange={(event) => seek(Number(event.target.value))}
            disabled={!duration}
            aria-label="Position in song"
            aria-valuetext={`${clock(time)} of ${clock(duration)}`}
            className="mt-4 w-full accent-spark"
          />
          <div className="flex justify-between text-sm tabular-nums text-white/70">
            <span>{clock(time)}</span>
            <span>{clock(duration)}</span>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <button type="button" onClick={() => step(-1)} aria-label="Previous song" className="flex h-12 w-12 items-center justify-center rounded-full hover:bg-white/10">
              <Icon name="previous" className="h-6 w-6" />
            </button>
            <button type="button" onClick={() => toggle()} aria-label={playing ? "Pause" : "Play"} className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-night hover:bg-spark">
              <Icon name={playing ? "pause" : "play"} className="h-7 w-7" />
            </button>
            <button type="button" onClick={() => step(1)} aria-label="Next song" className="flex h-12 w-12 items-center justify-center rounded-full hover:bg-white/10">
              <Icon name="next" className="h-6 w-6" />
            </button>
          </div>
          {error ? <p role="alert" className="mt-4 text-spark">{error}</p> : null}
        </div>

        <ol className="max-h-[28rem] self-start overflow-y-auto lg:mt-4">
          {tracks.map((item, i) => {
            const current = i === index;
            return (
              <li key={item.src} className="border-b border-white/15 last:border-0">
                <button
                  type="button"
                  onClick={() => toggle(i)}
                  aria-current={current ? "true" : undefined}
                  className={cn("flex w-full items-center gap-4 px-2 py-4 text-left hover:bg-white/5", current && "text-spark")}
                >
                  <Icon name={current && playing ? "pause" : "play"} className="h-5 w-5 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{item.title}</span>
                    {item.artist ? <span className="block truncate text-sm text-white/70">{item.artist}</span> : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
