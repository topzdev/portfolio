"use client";

import Image from "next/image";
import { useState } from "react";

/** Nothing is asked of YouTube until the press: before it there is only the cover picture. */
export function TourVideo({ wide, tall, poster, alt, title }: { wide: string; tall: string; poster: string; alt: string; title: string }) {
  const [playing, setPlaying] = useState<{ id: string; portrait: boolean }>();

  if (playing)
    return (
      <iframe
        ref={(frame) => {
          frame?.focus({ preventScroll: true });
          frame?.scrollIntoView({ block: "center" });
        }}
        src={`https://www.youtube-nocookie.com/embed/${playing.id}?autoplay=1&playsinline=1&rel=0`}
        title={title}
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        className={`mx-auto mt-8 w-full rounded-3xl border-0 ${playing.portrait ? "aspect-[9/16] max-w-[min(22rem,45svh)]" : "aspect-video"}`}
      />
    );

  function play() {
    const portrait = matchMedia("(orientation: portrait)").matches;
    setPlaying({ id: portrait ? tall : wide, portrait });
  }

  // shortcut: an empty ID means not uploaded yet, so there is no button; fill both in lib/blog.ts before publishing.
  const ready = wide && tall;
  return (
    <div className="relative mt-8">
      <Image src={poster} alt={alt} width={1200} height={630} priority fetchPriority="high" sizes="(width >= 64rem) 60rem, 100vw" className="h-auto w-full rounded-3xl" />
      {ready ? (
        <button type="button" onClick={play} className="group absolute inset-0 flex cursor-pointer items-end justify-center rounded-3xl pb-2 sm:items-center sm:pb-0">
          <span className="btn btn-primary shadow-lg group-hover:scale-105">▶ Play the 1:00 video</span>
        </button>
      ) : (
        <p className="absolute bottom-3 right-3 rounded-full bg-black/80 px-4 py-2 text-sm font-semibold text-white">Video coming soon</p>
      )}
    </div>
  );
}
