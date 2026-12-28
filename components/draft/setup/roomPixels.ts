/* The pixels of the big textures of the room. Plain numbers only, no three.js and no page, so a worker can make them too. */

const lerp = (x: number, y: number, t: number) => (1 - t) * x + t * y; // as three.js has it

/* The same "random" numbers on every visit, so the room always looks the same. */
export function dice(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const roll = dice(7);
const lattice = Float32Array.from({ length: 65536 }, roll);
/** Smooth noise between 0 and 1. It repeats every 256 units. */
export function noise(x: number, y: number) {
  const left = Math.floor(x), top = Math.floor(y);
  const fx = x - left, fy = y - top;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const spot = (i: number, j: number) => lattice[((i & 255) << 8) | (j & 255)];
  return lerp(lerp(spot(left, top), spot(left + 1, top), sx), lerp(spot(left, top + 1), spot(left + 1, top + 1), sx), sy);
}

/** A mix of two colours, pixel by pixel. */
export function mixed(width: number, height: number, dark: string, light: string, amount: (x: number, y: number) => number) {
  const data = new Uint8ClampedArray(width * height * 4);
  const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const from = channels(dark), to = channels(light);
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i += 4) {
    const mix = amount(x, y);
    for (let c = 0; c < 3; c++) data[i + c] = lerp(from[c], to[c], mix);
    data[i + 3] = 255;
  }
  return data;
}

/** How light wood is at a point, in metres along and across the grain. */
function grain(along: number, across: number, board: number, contrast: number) {
  const shift = board * 17.3;
  const rings = noise(along * 1.3 + shift, across * 13 + shift) * 5 + noise(along * 5 + shift, across * 45) * 0.5;
  const figure = 0.5 + 0.5 * Math.sin(rings * Math.PI * 2);
  const fibre = noise(along * 9, across * 700 + shift);
  const pore = noise(along * 45 + shift, across * 900) > 0.86 ? 0.22 : 0;
  return 0.5 + (figure - 0.5) * contrast + (fibre - 0.5) * 0.3 + (noise(shift, 3.5) - 0.5) * 0.3 + (noise(along * 2, across * 8 + shift) - 0.5) * 0.3 - pore;
}

/** The length of a floor board, and the size of the desk top. */
export const TILE = 1.24;
export const TOP = { wide: 1.75, deep: 0.78 };
const BOARDS = 7;
const SEAMS = [0, 0.17, 0.36, 0.585, TOP.deep];

type Recipe = [width: number, height: number, dark: string, light: string, amount: (x: number, y: number) => number];
export const RECIPES = {
  plaster: [1024, 1024, "#d5c8b4", "#ece2d2", (x, y) => noise(x / 260, y / 300) * 0.55 + noise(x / 60, y / 90) * 0.3 + noise(x / 7, y / 7) * 0.15],
  bumps: [512, 512, "#000000", "#ffffff", (x, y) => noise(x / 4, y / 4) * 0.35 + noise(x / 16, y / 16) * 0.4 + noise(x / 64, y / 64) * 0.25],
  laminate: [512, 1024, "#8f5233", "#d69a6b", (x, y) => {
    const row = Math.floor((y / 1024) * BOARDS), inRow = (y / 1024) * BOARDS - row;
    const joint = (x / 512 + ((row * 0.37) % 1)) % 1;
    // Boards butt together with a thin dark line.
    if (inRow < 0.012 || joint < 0.003) return -0.35;
    return grain(joint * TILE, (y / 1024) * TILE, row + 3, 0.24) + 0.08;
  }],
  deskTop: [1024, 1024, "#260e09", "#703424", (x, y) => {
    const across = (y / 1024) * TOP.deep, board = SEAMS.findIndex((seam) => across < seam);
    if (SEAMS.some((seam) => Math.abs(across - seam) < 0.0008)) return 0.02;
    return grain((x / 1024) * TOP.wide * 0.8, across, board + 8, 0.13) * 0.9;
  }],
  mat: [1024, 512, "#0d0d0f", "#1d1d20", (x, y) => noise(x / 1.3, y / 1.3) * 0.5 + noise(x / 90, y / 70) * 0.5],
} satisfies Record<string, Recipe>;

export type Painting = keyof typeof RECIPES;
export const pixels = (name: Painting) => mixed(...(RECIPES[name] as Recipe));
