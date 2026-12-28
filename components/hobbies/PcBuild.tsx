"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

const PARTS = [
  { id: "cpu", label: "Processor" },
  { id: "cooler", label: "Cooler" },
  { id: "ram", label: "Memory" },
  { id: "gpu", label: "Graphics card" },
  { id: "ssd", label: "SSD" },
  { id: "psu", label: "Power supply" },
] as const;

type PartId = (typeof PARTS)[number]["id"];

function Fan({ cx, cy, r, on }: { cx: number; cy: number; r: number; on: boolean }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#0d141c" stroke={on ? "#ffd600" : "#4a5d70"} strokeWidth="3" />
      <g className={cn(on && "spin")}>
        <circle cx={cx} cy={cy} r={r - 3} fill="transparent" />
        {Array.from({ length: 7 }, (_, i) => (
          <path
            key={i}
            d={`M${cx} ${cy}q${r * 0.55} ${-r * 0.5} ${r * 0.18} ${-r * 0.84}q${-r * 0.42} ${r * 0.18} ${-r * 0.18} ${r * 0.84}`}
            fill={on ? "#7ccbf8" : "#5c7186"}
            transform={`rotate(${(360 / 7) * i} ${cx} ${cy})`}
          />
        ))}
        <circle cx={cx} cy={cy} r={r * 0.24} fill={on ? "#ffd600" : "#7c91a5"} />
      </g>
    </g>
  );
}

export function PcBuild() {
  const [installed, setInstalled] = useState<Set<PartId>>(new Set());
  const [on, setOn] = useState(false);
  const [note, setNote] = useState("The case is empty. Add the parts in any order that works.");
  const has = (id: PartId) => installed.has(id);
  const complete = installed.size === PARTS.length;

  const toggle = (id: PartId, label: string) => {
    if (on) {
      setNote("Switch it off before you pull parts out.");
      return;
    }
    const next = new Set(installed);
    if (next.has(id)) {
      if (id === "cpu" && next.has("cooler")) {
        setNote("Take the cooler off first. The processor is under it.");
        return;
      }
      next.delete(id);
      setNote(`${label} removed.`);
    } else {
      if (id === "cooler" && !next.has("cpu")) {
        setNote("The cooler sits on the processor, so add that first.");
        return;
      }
      next.add(id);
      const left = PARTS.length - next.size;
      setNote(left ? `${label} installed. ${left} to go.` : "That’s everything. Switch it on.");
    }
    setInstalled(next);
  };

  const power = () => {
    setOn(!on);
    setNote(on ? "Off. You can swap parts again." : "It boots. Nothing left over in the box, either.");
  };

  return (
    <div className="flex h-full flex-col rounded-3xl bg-night p-6 text-white sm:p-8">
      <h3 className="text-2xl">Build a PC</h3>
      <svg viewBox="0 0 520 372" className="mt-6 w-full" role="img" aria-label={`PC case with ${installed.size} of ${PARTS.length} parts installed${on ? ", running" : ""}`}>
        <rect x="6" y="6" width="508" height="352" rx="16" fill="#1f2c3a" stroke="#4a5d70" strokeWidth="3" />
        <rect x="40" y="358" width="60" height="10" rx="4" fill="#4a5d70" />
        <rect x="420" y="358" width="60" height="10" rx="4" fill="#4a5d70" />
        <rect x="30" y="28" width="336" height="236" rx="6" fill="#16202b" stroke="#33475a" strokeWidth="2" />
        <path d="M46 150V46H112M300 60H352V92M46 250H200" fill="none" stroke="#33475a" strokeWidth="3" />
        <rect x="20" y="276" width="356" height="70" rx="6" fill="#16202b" stroke="#33475a" strokeWidth="2" />
        <g fill="none" stroke="#5c7186" strokeWidth="2" strokeDasharray="5 5">
          {has("cpu") ? null : <rect x="124" y="72" width="64" height="64" rx="4" />}
          {has("ram") ? null : (
            <>
              <rect x="236" y="46" width="14" height="112" rx="3" />
              <rect x="262" y="46" width="14" height="112" rx="3" />
            </>
          )}
          {has("gpu") ? null : <rect x="56" y="180" width="292" height="50" rx="6" />}
          {has("ssd") ? null : <rect x="296" y="112" width="58" height="20" rx="3" />}
          {has("psu") ? null : <rect x="34" y="286" width="112" height="50" rx="5" />}
        </g>

        <g className="part" data-in={has("cpu")}>
          <rect x="124" y="72" width="64" height="64" rx="4" fill="#3f7d58" />
          <rect x="133" y="81" width="46" height="46" rx="5" fill="#cdd6de" />
        </g>
        <g className="part" data-in={has("ram")}>
          {[236, 262].map((x) => (
            <g key={x}>
              <rect x={x} y="46" width="14" height="112" rx="3" fill="#0993e5" />
              <rect x={x + 4} y="54" width="6" height="96" rx="3" fill={on ? "#ffd600" : "#9bd7fa"} />
            </g>
          ))}
        </g>
        <g className="part" data-in={has("ssd")}>
          <rect x="296" y="112" width="58" height="20" rx="3" fill="#0b5c38" />
          <rect x="302" y="116" width="16" height="12" rx="1.5" fill="#0d141c" />
          <rect x="322" y="116" width="16" height="12" rx="1.5" fill="#0d141c" />
        </g>
        <g className="part" data-in={has("cooler")}>
          <rect x="110" y="58" width="92" height="92" rx="10" fill="#2c3d4e" />
          <Fan cx={156} cy={104} r={40} on={on} />
        </g>
        <g className="part" data-in={has("gpu")}>
          <rect x="50" y="172" width="304" height="66" rx="9" fill="#dfe6ec" />
          <rect x="50" y="228" width="304" height="10" rx="5" fill={on ? "#ffd600" : "#9fb0bf"} />
          <Fan cx={112} cy={200} r={25} on={on} />
          <Fan cx={202} cy={200} r={25} on={on} />
          <Fan cx={292} cy={200} r={25} on={on} />
        </g>
        <g className="part" data-in={has("psu")}>
          <rect x="34" y="286" width="112" height="50" rx="5" fill="#40566b" />
          <path d="M46 298H100M46 311H100M46 324H100" stroke="#1f2c3a" strokeWidth="5" strokeLinecap="round" />
          <circle cx="126" cy="311" r="8" fill={on ? "#ffd600" : "#1f2c3a"} />
        </g>

        {[72, 182, 292].map((cy) => <Fan key={cy} cx={444} cy={cy} r={46} on={on} />)}
      </svg>

      <p className="mt-5 min-h-[3.25rem] text-white/85 sm:min-h-[1.75rem]" aria-live="polite">{note}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {PARTS.map((part) => (
          <button
            key={part.id}
            type="button"
            aria-pressed={has(part.id)}
            onClick={() => toggle(part.id, part.label)}
            className={cn(
              "min-h-11 rounded-xl border px-3.5 font-medium transition-colors",
              has(part.id) ? "border-white bg-white text-night" : "border-white/40 hover:border-white",
            )}
          >
            {part.label}
          </button>
        ))}
        <button
          type="button"
          onClick={power}
          disabled={!complete}
          className="min-h-11 rounded-xl bg-spark px-4 font-bold text-night disabled:cursor-not-allowed disabled:bg-white/15 disabled:text-white/60"
        >
          {on ? "Switch off" : "Switch on"}
        </button>
      </div>
    </div>
  );
}
