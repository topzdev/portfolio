import { Color, DoubleSide, Group, MathUtils, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PlaneGeometry, type Material } from "three";
import { at, block, join, paint, picture } from "./kit";
import { dice, noise, rod, sheet } from "./room";

const { clamp, lerp, smoothstep } = MathUtils;

/* The bed. The headboard is at +z and the foot at -z. */

/** The flat part of the mattress under the duvet: half its width, where it ends at the foot, and how round its edge is. */
const HALF = 0.69, FOOT = -0.94, ROUND = 0.075;
const TOP = 0.55, MATTRESS = 0.52;
/** How far the duvet reaches past the flat part, measured over the cloth. */
const HANG = 0.43;
const BOARD = 0.05;

/** Long thin creases, as cloth gets where it was pulled. */
function crease(x: number, z: number, turn: number, seed: number) {
  const along = x * Math.cos(turn) + z * Math.sin(turn), across = z * Math.cos(turn) - x * Math.sin(turn);
  const bend = noise(along * 2 + seed, across * 2) * 1.1;
  const ridge = 1 - Math.abs(noise(along * 1.6 + seed, across * 5 + bend * 1.6 + seed) * 2 - 1);
  return ridge ** 3 * smoothstep(noise(x * 2.3 + seed, z * 2.3 + 60), 0.3, 0.7);
}

/** Where a spot of the duvet ends up: s and t are metres over the cloth laid out flat, `lift` is how far it floats above it. */
function drape(s: number, t: number, lift = 0): [number, number, number] {
  const x = clamp(s, -HALF, HALF), z = Math.max(t, FOOT);
  const side = Math.sign(s) || 1, dx = Math.abs(s - x), dz = z - t;
  const over = Math.max(dx, dz), turn = Math.atan2(dx, dz); // 0 hangs at the foot, a quarter turn at the side
  const corner = over ? Math.sin(turn * 2) : 0;

  const puff = noise(s * 2.6 + 11, t * 2.6 + 7) * 0.028 + noise(s * 6 + 3, t * 6) * 0.01;
  const pulled = crease(s, t, 0.5, 5) * 0.024 + crease(s, t, -0.7, 31) * 0.022 + crease(s, t, 1.35, 77) * 0.018;
  const loose = lift + puff + pulled - 0.022;

  // Folds of uneven width run down from the edge and get deeper towards the hem.
  const round = side * (dx && dz ? HALF + turn * 0.24 : dx ? HALF + 0.377 + z - FOOT : Math.abs(x));
  const phase = round * 3.4 + noise(round * 2.4 + 9, 4.5) * 2.6 + noise(round * 4, over * 3 + 20) * 0.5;
  const wave = 0.5 + 0.5 * Math.sin(phase * Math.PI * 2);
  const deep = smoothstep(over, 0.03, HANG) * (0.018 + noise(round * 2.6 + 50, 8.5) ** 1.5 * 0.065 + corner * 0.012);

  const bow = Math.min(over / ROUND, Math.PI / 2);
  const down = Math.max(0, over - ROUND * Math.PI / 2) * (1 + (noise(round * 2.5, 70.5) - 0.5) * 0.14);
  const tuck = smoothstep(over, HANG - 0.025, HANG) * 0.02; // the hem turns in, so the cloth has thickness
  const out = (ROUND + loose) * Math.sin(bow) + wave ** 0.8 * deep + corner * over * 0.24 - tuck;
  return [x + side * Math.sin(turn) * out, TOP - ROUND + (ROUND + loose) * Math.cos(bow) - down, z - Math.cos(turn) * out];
}

/** Where the duvet is folded back, and where the edge of the folded part lies. Neither is quite straight. */
const foldAt = (s: number) => 0.5 + s * 0.012 + (noise(s * 3 + 40, 2.5) - 0.5) * 0.03;
const edgeAt = (s: number) => 0.1 - s * 0.045 + (noise(s * 2.5 + 80, 6.5) - 0.5) * 0.05;

function bedding(cloth: Material, inside: Material) {
  const reach = HALF + HANG;
  const duvet = sheet(92, 72, cloth, (u, v) => {
    const s = lerp(-reach, reach, u);
    return drape(s, lerp(foldAt(s), FOOT - HANG, v));
  });
  // Across the folded part: how far along it is, how many metres past that, and how high. Both edges are rolled.
  const roll = [[1, -0.012, -0.045], [1, 0.012, -0.012], [1, 0.012, 0.016], [1, -0.004, 0.034], [0.88, 0, 0.042], [0.72, 0, 0.038], [0.56, 0, 0.034], [0.42, 0, 0.032],
    [0.28, 0, 0.032], [0.15, 0, 0.032], [0, 0.012, 0.031], [0, -0.002, 0.024], [0, -0.007, 0.012], [0, 0, -0.008]];
  const band = sheet(84, roll.length - 1, inside, (u, v) => {
    const s = lerp(-reach + 0.012, reach - 0.012, u), [share, past, high] = roll[Math.round(v * (roll.length - 1))];
    const t = lerp(edgeAt(s), foldAt(s), share) + past;
    return drape(s, t, high * smoothstep(reach - Math.abs(s), 0, 0.03) + crease(s, t, 0.15, 120) * 0.01 * share);
  });
  return [duvet, band];
}

/** A plump pillow lying flat, sewn along its edge, with thin corners that stick out. */
function pillow(wide: number, deep: number, thick: number, cloth: Material, seed: number) {
  const face = (up: number) => sheet(16, 12, cloth, (u, v) => {
    // More points near the seam, where it curves most.
    const a = Math.sin((u - 0.5) * Math.PI) * up, b = -Math.sin((v - 0.5) * Math.PI);
    const full = ((1 - a * a) * (1 - b * b)) ** 0.55;
    const dent = (noise(a * 1.6 + seed, b * 1.6 + seed) - 0.5) * 0.7 - crease(a * 0.5 + seed, b * 0.35, seed, seed) * 0.4;
    const x = a * (1 - 0.05 * (1 - b * b) - 0.05 * b ** 8), z = b * (1 - 0.07 * (1 - a * a) - 0.07 * a ** 8);
    return [(x * wide) / 2, (up * full * (1 + dent) * thick) / 2 + a * a * b * b * 0.012, (z * deep) / 2];
  });
  return new Group().add(face(1), face(-1));
}

function frame(cream: Material) {
  // The rounded edges of stacked boards make the grooves.
  const stack = (wide: number, x: number, z: number, from: number, count: number, turn = 0) =>
    Array.from({ length: count }, (_, i) => at(block(wide, BOARD, BOARD, cream, 0.004, 1), x, from + (i + 0.5) * BOARD, z, 0, turn));
  return [
    ...stack(1.52, 0, 1, 0.4, 12), at(block(1.52, 0.4, BOARD, cream, 0.004, 1), 0, 0.2, 1),
    ...stack(1.44, 0, -0.96, 0.05, 5), ...[-1, 1].flatMap((side) => stack(1.96, side * 0.695, -0.005, 0.05, 5, Math.PI / 2)),
    ...[-1, 1].map((side) => at(block(0.06, 0.06, 0.06, cream, 0.004, 1), side * 0.66, 0.03, -0.92)),
  ];
}

/** A soft dark patch on the floor. */
function shade(wide: number, deep: number, soft: number) {
  const map = picture(64, 64, (pen, w, h) => {
    const image = pen.createImageData(w, h);
    const fade = (i: number, size: number) => smoothstep(Math.min(i + 0.5, 64 - i - 0.5) / 64 * size, 0, soft);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) image.data[(y * w + x) * 4 + 3] = 165 * fade(x, wide) * fade(y, deep);
    pen.putImageData(image, 0, 0);
  });
  return at(new Mesh(new PlaneGeometry(wide, deep), new MeshBasicMaterial({ color: "#000000", map, transparent: true, depthWrite: false })), 0, 0.002, 0, -Math.PI / 2);
}

export function createBed(): Group {
  // A little sheen keeps the folds visible in cloth this dark.
  const cotton = (color: string, sheen: string) => new MeshPhysicalMaterial({ color, roughness: 0.95, sheen: 0.4, sheenColor: new Color(sheen), sheenRoughness: 0.6 });
  const charcoal = cotton("#202024", "#3c3c44"), grey = paint("#6f6b72", 0.95), black = cotton("#17171a", "#45454c");
  return join([
    ...frame(paint("#e6dfd0", 0.6)), ...bedding(charcoal, grey),
    at(block(1.42, 0.26, 1.9, charcoal, 0.05, 2), 0, MATTRESS - 0.13, 0.015),
    at(pillow(0.68, 0.46, 0.25, black, 3), -0.36, 0.6, 0.745, -0.16, 0.04),
    at(pillow(0.68, 0.46, 0.25, black, 14), 0.36, 0.6, 0.745, -0.16, -0.05),
    at(pillow(0.66, 0.44, 0.25, black, 25), -0.35, 0.765, 0.8, -0.62, -0.05, 0.03),
    at(pillow(0.66, 0.44, 0.25, black, 36), 0.34, 0.82, 0.83, -1.05, 0.14, -0.04),
  ]).add(shade(2, 2.45, 0.34));
}

/** A leaf on its stem, in one piece: it climbs out of the pot, widens halfway and bends over. */
function leaf(green: Material, way: number, long: number, wide: number, lean: number) {
  return sheet(4, 9, green, (u, v) => {
    const blade = clamp((v - 0.35) / 0.65, 0, 1), across = u * 2 - 1;
    const half = Math.max(0.0012, Math.sin(Math.PI * blade ** 0.75) * wide) * (v === 1 ? 0.1 : 1);
    const out = 0.008 + long * lean * v ** 1.6, up = long * (v - lean * 0.55 * v ** 3) + Math.abs(across) * half * 0.35;
    const x = across * half;
    return [Math.cos(way) * out - Math.sin(way) * x, up, Math.sin(way) * out + Math.cos(way) * x];
  });
}

export function createNightstand(): Group {
  const white = paint("#f1efea", 0.45), steel = paint("#c4c7ca", 0.22, 0.95), soil = paint("#2b1d14", 1);
  const green = paint("#41752f", 0.55, 0, { side: DoubleSide });
  const luck = dice(4);
  return join([
    at(block(0.5, 0.03, 0.5, white, 0.004), 0, 0.485, 0),
    ...[-0.215, 0.215].flatMap((x) => [
      at(block(0.03, 0.008, 0.44, steel, 0.002, 1), x, 0.004, 0),
      ...[-0.216, 0.216].map((z) => at(block(0.03, 0.47, 0.008, steel, 0.002, 1), x, 0.235, z)),
    ]),
    at(rod(0.031, 0.075, white, 0.041, 28), 0.05, 0.5375, 0.06),
    at(rod(0.036, 0.002, soil), 0.05, 0.5752, 0.06),
    ...Array.from({ length: 15 }, (_, i) => at(leaf(green, i * 2.4, 0.09 + luck() * 0.045, 0.016 + luck() * 0.006, 0.85 - i * 0.05), 0.05, 0.574, 0.06)),
  ]);
}
