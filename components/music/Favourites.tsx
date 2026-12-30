"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useMusic } from "@/components/providers/MusicProvider";
import { FAVOURITES_PLAYLIST, type Track } from "@/lib/data/tracks";
import { prefersReducedMotion } from "@/lib/utils";

/** My songs, from the moment the visitor asks for them until they stop them, on whatever page they are. */
export function Favourites() {
  const { musicOn, loud } = useMusic();
  return musicOn && FAVOURITES_PLAYLIST ? <YouTubePlayer asked={loud} /> : null;
}

/** The parts we use of developers.google.com/youtube/iframe_api_reference. */
type Player = {
  playVideo: () => void;
  pauseVideo: () => void;
  nextVideo: () => void;
  previousVideo: () => void;
  playVideoAt: (index: number) => void;
  seekTo: (seconds: number, load: boolean) => void;
  setLoop: (on: boolean) => void;
  setShuffle: (on: boolean) => void;
  getPlaylist: () => string[] | null;
  getPlaylistIndex: () => number;
  getCurrentTime: () => number;
  getDuration: () => number;
  /** Not in the docs, so it may go away one day. */
  getVideoData?: () => { video_id?: string; title?: string; author?: string };
  destroy: () => void;
};
type Handler = (event: { target: Player; data: number }) => void;
type YouTube = { Player: new (frame: HTMLIFrameElement, options: { events: Record<"onReady" | "onStateChange" | "onError", Handler> }) => Player };
declare global {
  interface Window {
    YT?: Partial<YouTube>;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const PLAYING = 1;
const BUFFERING = 3;
/** Error codes about this one song: wrong id, broken, removed, or not allowed on other sites. */
const SONG_ERRORS = [2, 5, 100, 101, 150];
const PATIENCE = 12_000;

let loading: Promise<YouTube> | undefined;
/** Loads YouTube's script the first time it is needed. */
function loadYouTube(): Promise<YouTube> {
  loading ??= new Promise<YouTube>((done, fail) => {
    window.onYouTubeIframeAPIReady = () => done(window.YT as YouTube);
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      script.remove();
      loading = undefined; // so the next visit to the popup tries again
      fail(new Error("YouTube's script didn't load."));
    };
    document.head.append(script);
  });
  return loading;
}

/** The player only knows the ids of its songs. Titles come from YouTube's open oEmbed address, and are kept for the next visit to the popup. */
const names = new Map<string, Pick<Track, "title" | "artist">>();
const remember = (id: string, title: string, author = "") => names.set(id, { title, artist: author.replace(/ - Topic$/, "") });
async function findName(id: string, signal: AbortSignal) {
  const about = new URLSearchParams({ format: "json", url: `https://www.youtube.com/watch?v=${id}` });
  const answer = await fetch(`https://www.youtube.com/oembed?${about}`, { signal });
  if (!answer.ok) return;
  const { title, author_name } = (await answer.json()) as { title?: string; author_name?: string };
  if (title) remember(id, title, author_name);
}

const NOTHING = { ids: [] as string[], index: 0, playing: false, time: 0, duration: 0 };

/** YouTube's own player with my favourites. While it is on the page, the site's music state is about its songs. It sits in the root layout, so it plays on across pages, scrolling and browser tabs. It plays out of sight, by the owner's choice (YouTube's rules forbid a player the visitor can't see), and `inert` keeps the keyboard off it. Moving its iframe to another parent would start it over. `asked`: the visitor asked for music, so it plays even with less motion. */
function YouTubePlayer({ asked }: { asked: boolean }) {
  const wanted = useRef(asked);
  const { closeLocal, borrow } = useMusic();
  const box = useRef<HTMLDivElement>(null);
  const player = useRef<Player | null>(null);
  const started = useRef(false); // has a song of the shuffled order been asked for yet?
  const [now, setNow] = useState(NOTHING);
  const [failed, setFailed] = useState(false);
  const [named, setNamed] = useState(0); // goes up when more titles are known

  useEffect(() => {
    const holder = box.current;
    if (!holder) return;
    closeLocal();
    let gone = false;
    let made: Player | undefined;
    let skipped = 0;

    const read = (playing?: boolean) => {
      const from = player.current;
      if (!from) return;
      const { video_id, title, author } = from.getVideoData?.() ?? {};
      if (video_id && title && author) remember(video_id, title, author); // without one, the oEmbed look-up below still asks
      setNow((old) => ({
        ids: from.getPlaylist() ?? old.ids, index: Math.max(0, from.getPlaylistIndex()), playing: playing ?? old.playing,
        time: from.getCurrentTime() || 0, duration: from.getDuration() || 0,
      }));
    };
    const giveUp = () => {
      if (gone) return;
      setFailed(true);
      setNow(NOTHING);
    };
    const timer = window.setTimeout(giveUp, PATIENCE);
    const clockwork = window.setInterval(() => { if (player.current && !document.hidden) read(); }, 1000);

    loadYouTube().then((youtube) => {
      if (gone) return;
      const frame = document.createElement("iframe");
      frame.title = "YouTube player with my favorite songs";
      frame.allow = "autoplay; encrypted-media; fullscreen";
      frame.className = "absolute inset-0 h-full w-full";
      frame.referrerPolicy = "strict-origin-when-cross-origin"; // YouTube refuses to play without knowing the site
      frame.src = `https://www.youtube-nocookie.com/embed?${new URLSearchParams({
        listType: "playlist", list: FAVOURITES_PLAYLIST, enablejsapi: "1", playsinline: "1", origin: location.origin,
      })}`;
      holder.append(frame);

      made = new youtube.Player(frame, {
        events: {
          onReady: ({ target }) => {
            if (gone) return;
            clearTimeout(timer);
            player.current = target;
            target.setLoop(true);
            target.setShuffle(true);
            setFailed(false);
            read();
            // The click on the headset starts the song.
            if (wanted.current || !prefersReducedMotion()) {
              started.current = true; // even if the phone then holds it back, this is the song Play belongs to
              target.playVideoAt(0); // the first of the new order, not of the playlist
            }
          },
          onStateChange: ({ data }) => {
            if (gone) return;
            read(data === BUFFERING ? undefined : data === PLAYING);
            if (data !== PLAYING) return;
            skipped = 0;
            setFailed(false);
          },
          onError: ({ target, data }) => {
            if (gone) return;
            if (SONG_ERRORS.includes(data) && ++skipped < (target.getPlaylist()?.length ?? 0)) target.nextVideo();
            else giveUp();
          },
        },
      });
    }, giveUp);

    return () => {
      gone = true;
      clearTimeout(timer);
      clearInterval(clockwork);
      player.current = null;
      made?.destroy();
      holder.replaceChildren();
      borrow(null);
    };
  }, [borrow, closeLocal]);

  const list = now.ids.join();
  useEffect(() => {
    if (!list) return;
    const stop = new AbortController();
    const waiting = list.split(",").filter((id) => !names.has(id));
    // Four at a time, from the top. A song without an answer keeps its number as its name.
    const work = async () => {
      for (let id = waiting.shift(); id && !stop.signal.aborted; id = waiting.shift()) {
        await findName(id, stop.signal).catch(() => {});
        setNamed(names.size);
      }
    };
    for (let i = 0; i < 4; i++) void work();
    return () => stop.abort();
  }, [list]);

  const tracks = useMemo(() => (list ? list.split(",") : []).map((id, i): Track => ({
    src: id, title: names.get(id)?.title ?? `Song ${i + 1}`, artist: names.get(id)?.artist ?? "", cover: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
  })), [list, named]); // eslint-disable-line react-hooks/exhaustive-deps -- `named` says that `names` has changed

  useEffect(() => {
    const { index, playing, time, duration } = now;
    borrow({
      tracks, index, playing, time, duration, error: failed ? "My songs can’t play here right now." : null,
      toggle: (picked) => {
        const next = picked ?? index;
        if (next === index && playing) return player.current?.pauseVideo();
        // Before the first song, what is cued is still the playlist's own first one, so Play takes the first of the shuffled order.
        if (picked === undefined && !started.current) player.current?.playVideoAt(0);
        else if (next !== index) player.current?.playVideoAt(next);
        else player.current?.playVideo();
        started.current = true;
      },
      step: (by) => {
        started.current = true;
        if (by < 0) player.current?.previousVideo();
        else player.current?.nextVideo();
      },
      seek: (seconds) => {
        player.current?.seekTo(seconds, true);
        setNow((old) => ({ ...old, time: seconds }));
      },
    });
  }, [borrow, tracks, now, failed]);

  // No `display` class here, or `hidden` stops working.
  return <div ref={box} inert hidden={failed} className="pointer-events-none fixed right-0 top-0 h-[200px] w-[200px] overflow-hidden opacity-0 print:hidden" />;
}
