import styles from "@/components/draft/draft.module.css";

/* Drawn desk props. The light comes from the left, so shadow sides are on the right. */

export function Lamp() {
  return (
    <svg viewBox="0 0 150 230" aria-hidden className={styles.lamp}>
      <path className={styles.beam} d="M84 74L150 230H10L42 92Z" fill="#ffe873" />
      <path d="M36 222L30 128L84 62" fill="none" stroke="#0b2239" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="30" cy="128" r="8" fill="#ffd600" />
      <path d="M8 230C8 216 20 212 36 212S66 216 66 230Z" fill="#0b2239" />
      <ellipse className={styles.bulb} cx="66" cy="80" rx="15" ry="9" transform="rotate(-24 66 80)" fill="#fff6c2" />
      <path d="M36 96C34 62 52 38 78 34C90 32 97 40 95 52C94 60 94 66 98 70Z" fill="#ffd600" />
      <path d="M78 34C90 32 97 40 95 52C94 60 94 66 98 70L78 78C82 62 84 48 78 34Z" fill="#e0a800" />
    </svg>
  );
}

function Fan({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#07351f" stroke="#2ff08c" strokeWidth="4" />
      <g className={styles.fan}>
        <circle cx={cx} cy={cy} r={r - 4} fill="none" />
        {[0, 72, 144, 216, 288].map((turn) => (
          <path key={turn} d="M0 0c-2 -8 2 -16 10 -18c4 8 0 15 -10 18z" fill="#2ff08c" opacity="0.8" transform={`translate(${cx} ${cy}) rotate(${turn}) scale(${r / 25})`} />
        ))}
      </g>
      <circle cx={cx} cy={cy} r={r / 5} fill="#c4ffe0" />
    </g>
  );
}

/** Christian's PC, with the headphones, plant and figures that stand on it. */
export function Tower() {
  return (
    <svg viewBox="0 0 190 330" aria-hidden className={styles.tower}>
      <path d="M122 24h20v84h-20zM108 100h48v8h-48z" fill="#7a3b26" />
      <path d="M136 24h6v84h-6z" fill="#542414" />
      <path d="M103 62C98 -8 168 -8 161 62" fill="none" stroke="#20272f" strokeWidth="10" strokeLinecap="round" />
      <path d="M106 26c10-22 42-22 52 0" fill="none" stroke="#5b6875" strokeWidth="3" strokeLinecap="round" />
      <rect x="93" y="48" width="21" height="38" rx="10" fill="#20272f" /><rect x="150" y="48" width="21" height="38" rx="10" fill="#20272f" />
      <path d="M109 54v26M155 54v26" stroke="#5b6875" strokeWidth="5" strokeLinecap="round" />
      <path d="M66 86C64 70 60 62 52 54M66 86C68 70 74 64 82 58M66 86V48" fill="none" stroke="#1c7a4c" strokeWidth="3" />
      <path d="M54 58C40 62 32 56 30 46c14-4 24 0 24 12zM78 62c0-14 8-20 20-18c0 12-8 20-20 18zM66 52c-10-8-10-20-1-28c10 8 11 20 1 28z" fill="#22a564" />
      <path d="M52 56L36 49M80 60l13-13M66 48l-1-18" stroke="#c4f3d6" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M52 82h28l-4 26H56z" fill="#fff" /><path d="M70 82h10l-4 26h-8z" fill="#cfd8df" />
      <path d="M22 108V94l-6-8M22 94l8-10M34 108V96l8-6" stroke="#e5342d" strokeWidth="5" strokeLinecap="round" />
      <circle cx="22" cy="84" r="5" fill="#ffd600" /><circle cx="34" cy="90" r="5" fill="#2ff08c" />
      <path d="M22 322h24v8H22zM140 322h24v8h-24z" fill="#0a0e12" />
      <rect x="8" y="108" width="174" height="216" rx="8" fill="#28313a" />
      <path d="M142 108h32a8 8 0 018 8v200a8 8 0 01-8 8h-32z" fill="#171d23" />
      <path d="M16 112h158" stroke="#5b6875" strokeWidth="3" strokeLinecap="round" />
      <rect x="18" y="122" width="116" height="192" rx="4" fill="#06170f" />
      <path d="M28 176h50v44H28z" fill="#0d3a24" /><path d="M28 232h64v18H28z" fill="#14281e" />
      <path d="M36 188h26M36 200h16M36 241h34" stroke="#2ff08c" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
      <Fan cx={44} cy={148} r={18} /><Fan cx={110} cy={156} r={18} /><Fan cx={110} cy={206} r={18} />
      <Fan cx={48} cy={284} r={22} /><Fan cx={102} cy={284} r={22} />
      <path d="M18 126a4 4 0 014-4h44L18 226z" fill="#fff" opacity="0.08" />
      <circle cx="162" cy="126" r="4" fill="#2ff08c" />
    </svg>
  );
}

export function Gamepad() {
  return (
    <svg viewBox="0 0 200 130" aria-hidden className={styles.gamepad}>
      <path d="M50 22c14-8 26-2 50-2s36-6 50 2c26 12 48 72 38 96c-7 16-26 12-38-6c-9-13-18-16-50-16s-41 3-50 16c-12 18-31 22-38 6C2 94 24 34 50 22z" fill="#333d47" />
      <path d="M150 22c26 12 48 72 38 96c-7 16-26 12-38-6c-5-7-10-11-18-13c26-8 34-46 18-77z" fill="#1c232a" />
      <path d="M20 66C28 44 38 30 52 25c14-6 26 0 48 0s34-6 48 0" fill="none" stroke="#83929f" strokeWidth="4" strokeLinecap="round" />
      <circle cx="52" cy="54" r="15" fill="#12171c" /><circle cx="50" cy="52" r="8" fill="#6a7885" />
      <path d="M78 66v24M66 78h24" stroke="#12171c" strokeWidth="10" strokeLinecap="round" />
      <circle cx="122" cy="78" r="13" fill="#12171c" /><circle cx="120" cy="76" r="7" fill="#6a7885" />
      <path d="M150 38h.1M150 66h.1M136 52h.1M164 52h.1" stroke="#dbe4eb" strokeWidth="12" strokeLinecap="round" />
      <circle cx="100" cy="44" r="6" fill="#dbe4eb" />
    </svg>
  );
}

export function Backpack() {
  return (
    <svg viewBox="0 0 160 200" aria-hidden className={styles.backpack}>
      <path d="M60 30C60 6 100 6 100 30" fill="none" stroke="#7d2413" strokeWidth="9" />
      <rect x="28" y="4" width="104" height="24" rx="12" fill="#ffd600" /><path d="M112 4h8a12 12 0 010 24h-8z" fill="#e0a800" />
      <path d="M18 82C18 44 42 26 80 26s62 18 62 56v96a22 22 0 01-22 22H40a22 22 0 01-22-22z" fill="#ff6b4a" />
      <path d="M104 29c26 7 38 25 38 53v96a22 22 0 01-22 22h-18c14-40 16-120 2-171z" fill="#d94a2b" />
      <path d="M18 92c36 14 88 14 124 0" fill="none" stroke="#7d2413" strokeWidth="5" />
      <rect x="38" y="122" width="84" height="60" rx="14" fill="#ff8f75" />
      <path d="M46 142h68" stroke="#7d2413" strokeWidth="5" strokeLinecap="round" />
      <path d="M58 78v36M102 78v36" stroke="#0b2239" strokeWidth="9" />
      <rect x="51" y="100" width="14" height="12" rx="3" fill="#ffd600" /><rect x="95" y="100" width="14" height="12" rx="3" fill="#ffd600" />
    </svg>
  );
}

export function PhotoFrame() {
  return (
    <svg viewBox="0 0 120 140" aria-hidden className={styles.photoFrame}>
      <path d="M78 96l26 44H92L68 100z" fill="#7d2413" />
      <rect x="4" y="4" width="112" height="130" rx="7" fill="#ffd600" />
      <path d="M104 4h5a7 7 0 017 7v116a7 7 0 01-7 7h-5z" fill="#e0a800" />
      <rect x="17" y="17" width="86" height="104" rx="2" fill="#fff" />
      <rect x="25" y="25" width="70" height="88" fill="#a9e2ff" />
      <circle cx="76" cy="46" r="9" fill="#ff6b4a" />
      <path d="M25 92l22-32 18 24 10-12 20 24v17H25z" fill="#12a37f" />
      <path d="M25 102c20-8 44-6 70 2v9H25z" fill="#0b7a66" />
    </svg>
  );
}

export function IcedCoffee() {
  return (
    <svg viewBox="0 0 120 150" aria-hidden>
      <path d="M70 60L82 4" stroke="#12a37f" strokeWidth="8" strokeLinecap="round" />
      <path d="M22 44h76l-10 98a8 8 0 01-8 8H40a8 8 0 01-8-8z" fill="#eaf5fb" />
      <path d="M26 74h68l-7 66a6 6 0 01-6 6H39a6 6 0 01-6-6z" fill="#a8683c" />
      <path d="M76 74h18l-7 66a6 6 0 01-6 6h-12c6-20 9-46 7-72z" fill="#7d4526" />
      <path d="M38 80l16-4 4 15-16 4zM60 96l15-3 3 15-15 3z" fill="#e2bd98" />
      <path d="M22 44c0-22 76-22 76 0z" fill="#fff" /><rect x="14" y="40" width="92" height="11" rx="5.5" fill="#c9dcea" />
    </svg>
  );
}

/** The ceiling painting on both of Christian's screens, reduced to shapes. */
function Wallpaper({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const tall = h > w;
  const long = tall ? h : w;
  const short = tall ? w : h;
  return (
    <g transform={tall ? `translate(${x + w} ${y}) rotate(90)` : `translate(${x} ${y})`}>
      <rect width={long} height={short} fill="#e6b93c" />
      <rect x={long * 0.3} y={short * 0.22} width={long * 0.4} height={short * 0.56} rx="2" fill="#a9d4f5" stroke="#fff0b0" strokeWidth="2" />
      <ellipse cx={long * 0.15} cy={short / 2} rx={long * 0.09} ry={short * 0.27} fill="#8fc0ec" stroke="#fff0b0" strokeWidth="2" />
      <ellipse cx={long * 0.85} cy={short / 2} rx={long * 0.09} ry={short * 0.27} fill="#8fc0ec" stroke="#fff0b0" strokeWidth="2" />
      <path d={`M0 ${short * 0.09}H${long}M0 ${short * 0.91}H${long}`} stroke="#a87614" strokeWidth="2" strokeDasharray="6 4" />
      <circle cx={long * 0.41} cy={short * 0.52} r={short * 0.1} fill="#e2603d" />
      <circle cx={long * 0.5} cy={short * 0.44} r={short * 0.1} fill="#2f5fc4" />
      <circle cx={long * 0.59} cy={short * 0.54} r={short * 0.1} fill="#b8483a" />
    </g>
  );
}

/** Drawn from photos of Christian's own desk. */
export function Setup() {
  return (
    <svg viewBox="0 0 400 300" role="img" aria-label="Drawing of my desk: an upright screen, a wide curved screen, a silver laptop on a wooden stand and a black PC with green fans" className={styles.setup}>
      <defs>
        <radialGradient id="desk-glow" cx="0.5" cy="0.62" r="0.62">
          <stop offset="0" stopColor="#ffd9a0" /><stop offset="0.55" stopColor="#d99a63" /><stop offset="1" stopColor="#8a5a3c" />
        </radialGradient>
        <clipPath id="desk-wide"><path d="M126 86Q206 96 286 86V162Q206 174 126 162Z" /></clipPath>
      </defs>
      <rect width="400" height="300" fill="url(#desk-glow)" />
      <path d="M0 0h30c-4 80 2 160-6 240H0z" fill="#1a2230" /><path d="M14 0c-2 80 2 160-2 240" stroke="#2d394c" strokeWidth="4" fill="none" />
      <path d="M72 168h12v34H72z" fill="#59636c" />
      <rect x="42" y="34" width="70" height="136" rx="3" fill="#14191f" /><Wallpaper x={46} y={38} w={62} h={128} />
      <path d="M196 164h20v34h-20zM176 196h60v6h-60z" fill="#8d979f" />
      <path d="M121 80Q206 91 291 80V168Q206 180 121 168Z" fill="#14191f" />
      <g clipPath="url(#desk-wide)"><Wallpaper x={126} y={86} w={160} h={88} /></g>
      <rect x="194" y="76" width="24" height="9" rx="4" fill="#14191f" />
      <path d="M0 202h400v34H0z" fill="#7a3b26" /><path d="M0 236h400v14H0z" fill="#4c2114" />
      <path d="M52 250h22v50H52zM326 250h22v50h-22z" fill="#8d979f" />
      <path d="M44 218l8-22h74l8 22h-8l-5-14H57l-5 14z" fill="#c98f5a" />
      <path d="M50 138h78a4 4 0 014 4v46H46v-46a4 4 0 014-4z" fill="#c9d1d8" /><path d="M50 143h78v41H50z" fill="#7db8ef" />
      <circle cx="89" cy="164" r="13" fill="none" stroke="#c98242" strokeWidth="10" />
      <path d="M46 188h86l8 13H38z" fill="#dfe5ea" /><path d="M54 191h70l3 5H51z" fill="#3a444d" />
      <path d="M130 212h128l8 20H122z" fill="#171c21" />
      <path d="M152 215h62l3 12h-68z" fill="#2a333c" /><path d="M156 219h55M154 223h59" stroke="#4d7dff" strokeWidth="2" strokeDasharray="4 2" />
      <path d="M152 215h6l-1 3h-6z" fill="#e5342d" />
      <ellipse cx="238" cy="221" rx="8" ry="5" fill="#46525d" />
      <circle cx="160" cy="196" r="9" fill="#4a4f55" />
      <svg x="236" y="184" width="32" height="21" viewBox="0 0 200 130"><Gamepad /></svg>
      <rect x="274" y="162" width="24" height="42" rx="2" fill="#20262c" /><circle cx="286" cy="173" r="4" fill="#59636c" /><circle cx="286" cy="189" r="8" fill="#59636c" /><circle cx="286" cy="189" r="4" fill="#a5452e" />
      <svg x="272" y="196" width="26" height="34" viewBox="0 0 120 150"><IcedCoffee /></svg>
      <svg x="294" y="58" width="96" height="166" viewBox="0 0 190 330"><Tower /></svg>
    </svg>
  );
}

export function Bug() {
  return (
    <svg viewBox="0 0 120 120" aria-hidden>
      <path d="M30 50L8 36M26 72H4M32 92L12 108M90 50l22-14M94 72h22M88 92l20 16M48 24L38 8M72 24L82 8" stroke="#0b2239" strokeWidth="7" strokeLinecap="round" />
      <circle cx="60" cy="32" r="19" fill="#0b2239" />
      <path d="M60 42c26 0 36 16 36 34s-16 36-36 36-36-18-36-36 10-34 36-34z" fill="#e5342d" />
      <path d="M60 42v70" stroke="#0b2239" strokeWidth="6" />
      <circle cx="42" cy="68" r="7" fill="#0b2239" /><circle cx="78" cy="68" r="7" fill="#0b2239" /><circle cx="46" cy="91" r="6" fill="#0b2239" /><circle cx="74" cy="91" r="6" fill="#0b2239" />
      <circle cx="53" cy="28" r="4" fill="#fff" /><circle cx="67" cy="28" r="4" fill="#fff" />
    </svg>
  );
}
