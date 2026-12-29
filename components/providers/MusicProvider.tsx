"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { tracks, type Track } from "@/lib/data/tracks";

type MusicContextValue = {
  tracks: Track[];
  index: number;
  playing: boolean;
  /** True once the visitor has pressed play, until they close the player. */
  active: boolean;
  time: number;
  duration: number;
  error: string | null;
  /** Plays a track, or pauses it if it is already playing. */
  toggle: (index?: number) => void;
  step: (by: number) => void;
  seek: (seconds: number) => void;
  /** Stops all music and puts the player away. */
  close: () => void;
  /** Only the site's own songs, to make way for another player. */
  closeLocal: () => void;
  /** My favourites were asked for, and not stopped since. Here, so that they play on from page to page. */
  musicOn: boolean;
  setMusicOn: (on: boolean) => void;
  /** On the speakers, not in his ears. */
  loud: boolean;
  setLoud: (loud: boolean) => void;
  /** Fills the array with current frequency levels, 0 to 255. */
  readLevels: (into: Uint8Array<ArrayBuffer>) => void;
  /** Another player, such as YouTube's, takes over with its own songs and buttons until it gives null. */
  borrow: (source: MusicSource | null) => void;
  borrowed: boolean;
};
export type MusicSource = Pick<MusicContextValue, "tracks" | "index" | "playing" | "time" | "duration" | "error" | "toggle" | "step" | "seek">;

const MusicContext = createContext<MusicContextValue | null>(null);

export function MusicProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const graphRef = useRef<{ context: AudioContext; analyser: AnalyserNode } | null>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [active, setActive] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [musicOn, setMusicOn] = useState(false);
  const [loud, setLoud] = useState(false);
  const [source, borrow] = useState<MusicSource | null>(null);

  const play = useCallback(async (next: number) => {
    const audio = audioRef.current;
    if (!audio || !tracks[next]) return;

    // Browsers only allow audio after a click, so the graph is built here.
    if (!graphRef.current) {
      try {
        const context = new AudioContext();
        const analyser = context.createAnalyser();
        analyser.fftSize = 64;
        context.createMediaElementSource(audio).connect(analyser).connect(context.destination);
        graphRef.current = { context, analyser };
      } catch {
        // Playback still works without the level bars.
      }
    }
    void graphRef.current?.context.resume();

    if (audio.dataset.src !== tracks[next].src) {
      audio.src = tracks[next].src;
      audio.dataset.src = tracks[next].src;
      setTime(0);
      setDuration(0);
    }
    setIndex(next);
    setActive(true);
    setError(null);
    try {
      await audio.play();
    } catch (reason) {
      // Skipping quickly aborts the previous play() call. That isn't a failure.
      if (reason instanceof DOMException && reason.name === "AbortError") return;
      setError(`${tracks[next].title} won’t play. Try another song.`);
    }
  }, []);

  const toggle = useCallback(
    (next = index) => {
      const audio = audioRef.current;
      if (audio && next === index && !audio.paused) audio.pause();
      else void play(next);
    },
    [index, play],
  );

  const step = useCallback(
    (by: number) => void play((index + by + tracks.length) % tracks.length),
    [index, play],
  );

  const seek = useCallback((seconds: number) => {
    if (audioRef.current) audioRef.current.currentTime = seconds;
    setTime(seconds);
  }, []);

  const closeLocal = useCallback(() => {
    audioRef.current?.pause();
    setActive(false);
  }, []);
  const close = useCallback(() => {
    closeLocal();
    setMusicOn(false);
    setLoud(false);
  }, [closeLocal]);

  const readLevels = useCallback((into: Uint8Array<ArrayBuffer>) => {
    graphRef.current?.analyser.getByteFrequencyData(into);
  }, []);

  useEffect(() => () => void graphRef.current?.context.close(), []);

  const value = useMemo(
    () => ({ tracks, index, playing, active, time, duration, error, toggle, step, seek, close, closeLocal, musicOn, setMusicOn, loud, setLoud, readLevels, borrow, borrowed: source !== null, ...source }),
    [index, playing, active, time, duration, error, toggle, step, seek, close, closeLocal, musicOn, loud, readLevels, source],
  );

  return (
    <MusicContext.Provider value={value}>
      {children}
      <audio
        ref={audioRef}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={(event) => event.currentTarget.pause()}
        onEnded={() => step(1)}
        onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
      />
    </MusicContext.Provider>
  );
}

export function useMusic(): MusicContextValue {
  const context = useContext(MusicContext);
  if (!context) throw new Error("useMusic must be used within MusicProvider");
  return context;
}
