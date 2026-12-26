"use client";

import { useRef, useState } from "react";
import { places } from "@/lib/data/hobbies";
import { PH_PATH, PH_VIEWBOX, projectPH } from "@/lib/data/philippinesMap";
import { cn, prefersReducedMotion, prefillContact } from "@/lib/utils";

export function TripPicker() {
  const [index, setIndex] = useState(8);
  const [hopping, setHopping] = useState(false);
  const timer = useRef(0);
  const place = places[index];

  const surprise = () => {
    window.clearTimeout(timer.current);
    let hops = prefersReducedMotion() ? 1 : 9;
    setHopping(true);
    const hop = () => {
      setIndex((current) => (current + 1 + Math.floor(Math.random() * (places.length - 1))) % places.length);
      hops -= 1;
      if (hops > 0) timer.current = window.setTimeout(hop, 60 + (9 - hops) * 26);
      else setHopping(false);
    };
    hop();
  };

  return (
    <div className="flex h-full flex-col rounded-3xl border border-border p-6 sm:p-8">
      <h3 className="text-2xl">Pick my next trip</h3>
      <svg viewBox={`0 0 ${PH_VIEWBOX.width} ${PH_VIEWBOX.height}`} className="mx-auto my-4 max-h-[33rem] w-full flex-1 lg:max-h-none" role="group" aria-label="Map of the Philippines">
        <path d={PH_PATH} className="fill-primary/25 stroke-primary" strokeWidth="1" strokeLinejoin="round" />
        {places.map((item, i) => {
          const { x, y } = projectPH(item.lat, item.lng);
          const active = i === index;
          return (
            <g
              key={item.name}
              role="button"
              tabIndex={0}
              aria-label={`${item.name}, ${item.region}`}
              aria-pressed={active}
              onClick={() => setIndex(i)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  setIndex(i);
                }
              }}
              className="cursor-pointer"
            >
              <circle cx={x} cy={y} r="17" fill="transparent" />
              <circle
                cx={x}
                cy={y}
                r={active ? 10 : 5}
                className={cn("stroke-ink", active ? "fill-spark" : "fill-surface")}
                strokeWidth="2.5"
              />
            </g>
          );
        })}
      </svg>
      <div aria-live={hopping ? "off" : "polite"}>
        <p className="text-2xl font-bold tracking-tight">{place.name}</p>
        <p className="min-h-[3.4rem] text-ink-muted">
          {place.name === place.region ? "" : `${place.region}. `}{place.note}.
        </p>
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={surprise} disabled={hopping} className="btn btn-primary">Surprise me</button>
        <button
          type="button"
          disabled={hopping}
          onClick={() => prefillContact(`You should go to ${place.name} next, because `)}
          className="btn btn-quiet"
        >
          Tell me why
        </button>
      </div>
    </div>
  );
}
