const PATHS = {
  play: "M8 5v14l11-7z",
  pause: "M7 5h4v14H7zM13 5h4v14h-4z",
  next: "M6 5l9 7-9 7zM16 5h3v14h-3z",
  previous: "M18 5l-9 7 9 7zM5 5h3v14H5z",
} as const;

const STROKES = {
  close: "M6 6l12 12M18 6L6 18",
  send: "M12 19V5M6 11l6-6 6 6",
  sparkles: "M10 4l1.8 5.2L17 11l-5.2 1.8L10 18l-1.8-5.2L3 11l5.2-1.8zM18 3v5M15.5 5.5h5M18.5 16v4M16.5 18h4",
  heart: "M12 20.5S3.5 15.4 3.5 9.3A4.6 4.6 0 0112 7a4.6 4.6 0 018.5 2.3c0 6.1-8.5 11.2-8.5 11.2z",
  mic: "M12 3a3 3 0 00-3 3v5a3 3 0 006 0V6a3 3 0 00-3-3zM5.5 11a6.5 6.5 0 0013 0M12 17.5V21",
  external: "M8 16L17 7M9 7h8v8",
  sun: "M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4M12 8a4 4 0 100 8 4 4 0 000-8z",
  moon: "M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
  menu: "M4 8h16M4 16h16",
  expand: "M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5",
  shrink: "M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5",
  share: "M12 15V3.5M8 7.5l4-4 4 4M8 10.5H5.5v10h13v-10H16",
  link: "M10 14a4 4 0 005.7 0l3.6-3.6a4 4 0 00-5.7-5.7L12 6.3M14 10a4 4 0 00-5.7 0l-3.6 3.6a4 4 0 005.7 5.7L12 17.7",
  reset: "M4 5v5h5M4.6 10a8 8 0 11-.6 4",
} as const;

export type IconName = keyof typeof PATHS | keyof typeof STROKES;

export function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  const filled = name in PATHS;
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill={filled ? "currentColor" : "none"}
      stroke={filled ? "none" : "currentColor"}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={filled ? PATHS[name as keyof typeof PATHS] : STROKES[name as keyof typeof STROKES]} />
    </svg>
  );
}
