"use client";

import { useId } from "react";
import { pictureUrl } from "@/lib/pictureUrl";

/* The glass awards as modelled on the desk (components/draft/setup/shelf.ts): same outlines and engraving, seen from the front, in millimetres. */
type Point = [x: number, up: number];
type Line = [text: string, size: number, fromTop: number, weight?: number];

const at = ([x, up]: Point) => `${x} ${-up}`;
const straight = (points: Point[]) => points.map(at).join("L");
/** The curve three.js' SplineCurve draws through the points, as Bézier pieces. */
const smooth = (points: Point[]) =>
  at(points[0]) + points.slice(1).map((to, i) => {
    const before = points[i - 1] ?? points[i], from = points[i], after = points[i + 2] ?? to;
    return `C${at([from[0] + (to[0] - before[0]) / 6, from[1] + (to[1] - before[1]) / 6])} ${at([to[0] - (after[0] - from[0]) / 6, to[1] - (after[1] - from[1]) / 6])} ${at(to)}`;
  }).join("");

type Design = {
  face: string;
  /** How high the engraved glass stands on its base. */
  lift: number;
  /** The bounds of the engraving inside the bevel: its top, and the middle moved sideways. */
  top: number;
  middle: number;
  logo: { wide: number; fromTop: number };
  lines: Line[];
  base: { wide: number; tall: number; up: number; fill: string }[];
};

const clear = "#c4dad0", blue = "#1d47b8";

const PLAQUES: Record<"innovation" | "service" | "excellence", Design> = {
  innovation: {
    face: `M${smooth([[42, 0], [64, 42], [76, 90], [69, 146]])}L${smooth([[-58, 182], [-76, 130], [-76, 80], [-58, 35], [-34, 0]])}Z`,
    lift: 15, top: 177, middle: 4,
    logo: { wide: 68, fromTop: 41 },
    lines: [["Tech-Driven", 13, 78, 700], ["Innovation Award", 13, 94, 700], ["20 December 2024", 8, 117, 500]],
    base: [{ wide: 150, tall: 15, up: 0, fill: clear }],
  },
  service: {
    face: `M${straight([[-40, 0], [36, 0], [63, 46], [63, 79], [21, 158], [-12, 158], [-48, 137], [-65, 76]])}Z`,
    lift: 30, top: 151.5, middle: -1,
    logo: { wide: 54, fromTop: 27 },
    lines: [["In Appreciation of", 9, 52, 700], ["5 Years of Dedicated", 9, 63.5, 700], ["Service", 9, 75, 700], ["Christian Lugod", 10, 95, 800], ["28 February 2026", 6.5, 112, 500]],
    base: [{ wide: 135, tall: 14, up: 0, fill: clear }, { wide: 80, tall: 9, up: 14, fill: "#0b0b0c" }, { wide: 106, tall: 7, up: 23, fill: clear }],
  },
  excellence: {
    face: `M${straight([[-36, 0], [36, 0]])}L${smooth([[70, 138], [40, 161], [0, 170], [-40, 161], [-70, 138]])}Z`,
    lift: 22, top: 164.5, middle: 0,
    logo: { wide: 62, fromTop: 26 },
    lines: [["Technology &", 10.5, 56, 700], ["Automation", 10.5, 69.5, 700], ["Excellence Award", 10.5, 83, 700], ["17 January 2026", 7, 104, 500]],
    base: [{ wide: 125, tall: 12, up: 0, fill: blue }, { wide: 100, tall: 10, up: 12, fill: blue }],
  },
};

export type PlaqueName = keyof typeof PLAQUES;

/** What is engraved, for reading aloud and on small screens. */
export const plaqueWords = (name: PlaqueName) => `WebDev200. ${PLAQUES[name].lines.map(([text]) => text).join(" ")}.`;

/** The teal wave in front of the innovation award. */
const WAVE = `M${smooth([[-87, 130], [-86, 76], [-66, 30], [-36, 0]])}L${straight([[44, 0], [48, 21]])}L${smooth([[20, 20.5], [-12, 25], [-42, 50], [-61, 88], [-66, 124]])}Z`;

export function Glass({ name, className }: { name: PlaqueName; className?: string }) {
  const { face, lift, top, middle, logo, lines, base } = PLAQUES[name];
  const sea = useId();
  const edge = { fill: "none", stroke: "#fff", strokeLinejoin: "round" } as const;

  return (
    <svg viewBox="-95 -222 190 236" aria-hidden="true" className={className} textAnchor="middle" fill="#23221f" style={{ fontFamily: 'Montserrat, "Segoe UI", Arial, sans-serif' }}>
      {/* A dark display stand, in both themes, so the glass shows. */}
      <rect x="-95" y="-222" width="190" height="236" fill="#1b232d" />
      <ellipse cy="2" rx="86" ry="7" fill="#000" opacity="0.45" />
      {base.map(({ wide, tall, up, fill }) => (
        <g key={up}>
          <rect x={-wide / 2} y={-up - tall} width={wide} height={tall} rx="1" fill={fill} opacity={fill === clear ? 0.45 : 0.95} />
          <path d={`M${-wide / 2} ${-up - tall + 1.5}h${wide}`} stroke="#fff" strokeWidth="1" opacity="0.6" />
        </g>
      ))}

      <g transform={`translate(0 ${-lift})`}>
        <path d={face} fill="#b6b1a8" />
        <path d={face} {...edge} strokeWidth="5" opacity="0.55" />
        <path d={face} {...edge} strokeWidth="5" opacity="0.3" strokeDasharray="3 11 8 6" />
        <path d={face} {...edge} strokeWidth="0.8" />
      </g>
      <g transform={`translate(${middle} ${-top - lift})`}>
        <image href={pictureUrl("/desk/webdev200.png")} x={-logo.wide / 2} y={logo.fromTop} width={logo.wide} height={(logo.wide * 50) / 254} />
        {lines.map(([text, size, fromTop, weight]) => (
          <text key={text} y={fromTop} fontSize={size} fontWeight={weight}>{text}</text>
        ))}
      </g>

      {name === "innovation" ? (
        <g transform={`translate(0 ${-lift})`}>
          <linearGradient id={sea} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3f9d87" />
            <stop offset="0.55" stopColor="#14594f" />
            <stop offset="1" stopColor="#0d3a63" />
          </linearGradient>
          <path d={WAVE} fill={`url(#${sea})`} opacity="0.92" />
          <path d={WAVE} {...edge} stroke="#8fd8c8" strokeWidth="2" opacity="0.8" />
        </g>
      ) : null}
    </svg>
  );
}
