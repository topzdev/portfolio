import type { CSSProperties, ReactNode } from "react";

/** Field, spine and text colour of each project's case. */
export const coverColors: Record<string, CSSProperties> = {
  "health-assistant": { "--case": "#8fe0c6", "--case-side": "#6cc9ab", "--case-ink": "#06302a" },
  "video-job-portal": { "--case": "#17325c", "--case-side": "#0e2345", "--case-ink": "#ffffff" },
  "shirt-ecommerce": { "--case": "#ff7a5a", "--case-side": "#e96243", "--case-ink": "#33100a" },
  "employee-tool": { "--case": "#ffd600", "--case-side": "#e6bd00", "--case-ink": "#2b2400" },
} as Record<string, CSSProperties>;

function Person({ x, y, size = 1, skin, hair, shirt }: { x: number; y: number; size?: number; skin: string; hair: string; shirt: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path d="M-62 96C-62 52-34 38 0 38S62 52 62 96Z" fill={shirt} />
      <path d="M-13 20h26v24c0 14-26 14-26 0z" fill={skin} />
      <path d="M-13 26c8 10 18 10 26 0v8c-8 8-18 8-26 0z" fill="#000" opacity="0.14" />
      <ellipse cx="0" cy="-4" rx="29" ry="34" fill={skin} />
      <path d="M-32 0C-38-34-18-48 4-46C26-46 38-28 31 0C27-12 22-20 12-22C-4-16-20-18-26-16C-29-12-30-6-32 0Z" fill={hair} />
      <path d="M-9 13c6 6 12 6 18 0" fill="none" stroke="#000" strokeOpacity="0.55" strokeWidth="3" strokeLinecap="round" />
      <circle cx="-11" cy="-2" r="3" /><circle cx="11" cy="-2" r="3" />
    </g>
  );
}

function Tee({ x, y, turn, color, shade }: { x: number; y: number; turn: number; color: string; shade: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <path d="M-46-108L-122-74L-104-14L-72-26V112H72V-26L104-14L122-74L46-108C32-84-32-84-46-108Z" fill={color} />
      <path d="M46-108L122-74L104-14L72-26V112H34C50 40 50-50 32-93C38-97 43-102 46-108Z" fill={shade} />
      <path d="M-46-108C-32-84 32-84 46-108" fill="none" stroke={shade} strokeWidth="9" />
    </g>
  );
}

/** Illustrations that stand in until there are screenshots that may be shown. */
const ART: Record<string, ReactNode> = {
  "health-assistant": (
    <>
      <circle cx="240" cy="190" r="158" fill="#b9f0dd" />
      <path d="M118 40v60a52 52 0 00104 0V40" transform="translate(-62 10)" fill="none" stroke="#06302a" strokeWidth="13" strokeLinecap="round" />
      <path d="M108 162v64c0 82 92 98 128 60" fill="none" stroke="#06302a" strokeWidth="13" strokeLinecap="round" />
      <g transform="rotate(7 300 180)">
        <rect x="208" y="26" width="178" height="312" rx="26" fill="#06302a" />
        <rect x="220" y="38" width="154" height="288" rx="16" fill="#fff" />
        <rect x="234" y="60" width="96" height="46" rx="14" fill="#8fe0c6" />
        <path d="M248 76h66M248 90h42" stroke="#06302a" strokeWidth="6" strokeLinecap="round" />
        <rect x="258" y="120" width="102" height="58" rx="14" fill="#0b7a66" />
        <path d="M272 137h74M272 150h74M272 163h40" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
        <path d="M232 246h34l12-32l20 62l16-42l8 12h40" fill="none" stroke="#ff6b4a" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <circle cx="248" cy="282" r="30" fill="#06302a" /><circle cx="248" cy="282" r="19" fill="#ffd600" />
    </>
  ),
  "video-job-portal": (
    <>
      <g transform="rotate(-5 160 170)">
        <clipPath id="video-a"><rect x="40" y="60" width="222" height="196" rx="20" /></clipPath>
        <rect x="40" y="60" width="222" height="196" rx="20" fill="#4cc3ff" />
        <g clipPath="url(#video-a)">
          <rect x="62" y="76" width="54" height="74" rx="4" fill="#a9e2ff" />
          <Person x={156} y={172} size={1.2} skin="#c98d66" hair="#1c1410" shirt="#ffd600" />
        </g>
      </g>
      <g transform="rotate(4 330 210)">
        <clipPath id="video-b"><rect x="230" y="124" width="212" height="188" rx="20" /></clipPath>
        <rect x="222" y="116" width="228" height="204" rx="26" fill="#17325c" />
        <rect x="230" y="124" width="212" height="188" rx="20" fill="#ff7a5a" />
        <g clipPath="url(#video-b)">
          <path d="M404 312V190M404 236c-22 0-28-18-26-34c18 2 26 14 26 34M404 214c0-20 10-30 26-32c0 18-8 30-26 32" stroke="#a83a20" strokeWidth="6" fill="#c84c2e" />
          <Person x={330} y={232} size={1.12} skin="#f0c19d" hair="#6d2f1a" shirt="#ffffff" />
        </g>
      </g>
      <rect x="176" y="296" width="94" height="42" rx="21" fill="#fff" />
      <circle cx="198" cy="317" r="8" fill="#e5342d" />
      <path d="M216 312h38M216 323h26" stroke="#17325c" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  "shirt-ecommerce": (
    <>
      <Tee x={136} y={150} turn={-13} color="#17325c" shade="#0e2345" />
      <Tee x={344} y={156} turn={12} color="#ffd600" shade="#e0a800" />
      <Tee x={242} y={204} turn={-2} color="#ffffff" shade="#dfe5ea" />
    </>
  ),
  "employee-tool": (
    <>
      <path d="M120-10L226 110M388-10L262 110" stroke="#0570b5" strokeWidth="22" />
      <g transform="rotate(9 300 230)"><rect x="196" y="112" width="190" height="236" rx="18" fill="#0993e5" /></g>
      <g transform="rotate(-4 240 230)">
        <rect x="138" y="106" width="204" height="246" rx="18" fill="#fff" />
        <path d="M324 106a18 18 0 0118 18v210a18 18 0 01-18 18h-14V106z" fill="#e9eef2" />
        <rect x="212" y="118" width="56" height="13" rx="6.5" fill="#2b2400" />
        <clipPath id="badge-photo"><rect x="176" y="146" width="128" height="114" rx="12" /></clipPath>
        <rect x="176" y="146" width="128" height="114" rx="12" fill="#8fe0c6" />
        <g clipPath="url(#badge-photo)"><Person x={240} y={206} size={0.86} skin="#d9a37b" hair="#2b1a12" shirt="#17325c" /></g>
        <path d="M184 284h112" stroke="#2b2400" strokeWidth="11" strokeLinecap="round" />
        <path d="M206 308h68" stroke="#9aa6b0" strokeWidth="8" strokeLinecap="round" />
      </g>
      <rect x="222" y="82" width="38" height="46" rx="8" fill="#2b2400" />
    </>
  ),
};

export function Cover({ id, className }: { id: string; className?: string }) {
  return (
    <svg viewBox="0 0 480 360" aria-hidden className={className}>
      {ART[id]}
    </svg>
  );
}
