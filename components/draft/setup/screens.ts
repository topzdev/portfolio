import { GLYPHS } from "@/components/draft/setup/glyphs";
import { socialLinks } from "@/lib/data/socials";
import { deskTime, picture } from "./kit";

/* What the screens show. The gold ceiling is carved first as a height map (light grey is high) and lit once,
   so every ornament gets relief from the same lamp; the painted skies lie under the openings. */

type Pen = CanvasRenderingContext2D;
type Point = [number, number];
type Opening = { path: Point[]; kind: "sky" | "panel" | "niche" | "dusk" | "enamel" };

const TAU = Math.PI * 2;
const FONT = '"Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif';
const grey = (value: number) => `rgb(${value},${value},${value})`;
const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const lattice = Float32Array.from({ length: 65536 }, seeded(7));

/** Smooth noise from 0 to 1. */
function noise(x: number, y: number) {
  const left = Math.floor(x), top = Math.floor(y);
  let u = x - left, v = y - top;
  u *= u * (3 - 2 * u);
  v *= v * (3 - 2 * v);
  const row = (top & 255) << 8, below = ((top + 1) & 255) << 8, a = left & 255, b = (left + 1) & 255;
  const upper = lattice[row | a] + (lattice[row | b] - lattice[row | a]) * u;
  return upper + (lattice[below | a] + (lattice[below | b] - lattice[below | a]) * u - upper) * v;
}

const layers = (x: number, y: number) =>
  noise(x, y) * 0.52 + noise(x * 2.1 + 9, y * 2.1) * 0.26 + noise(x * 4.3, y * 4.3 + 5) * 0.14 + noise(x * 9, y * 9) * 0.08;

function sheet(width: number, height: number, settings?: CanvasRenderingContext2DSettings) {
  const canvas = document.createElement("canvas");
  Object.assign(canvas, { width, height });
  return canvas.getContext("2d", settings)!;
}

/** 256 packed colours running through the given [r, g, b] steps, dark to light. */
function ramp(steps: number[][]) {
  return Uint32Array.from({ length: 256 }, (_, i) => {
    const place = (i / 255) * (steps.length - 1), from = Math.min(steps.length - 2, Math.floor(place));
    const [r, g, b] = steps[from].map((value, k) => Math.round(value + (steps[from + 1][k] - value) * (place - from)));
    return (b << 16) | (g << 8) | r;
  });
}

/** A picture made pixel by pixel. `relief` gives the height of a spot; `shade` turns the spot, its height and the height
    `right` and `down` pixels further into the lightness and the cover, both 0 to 1. */
function plate(
  width: number, height: number, colors: Uint32Array, right: number, down: number, relief: (x: number, y: number) => number,
  shade: (x: number, y: number, level: number, nextX: number, nextY: number) => [number, number],
) {
  const pen = sheet(width, height), image = pen.createImageData(width, height), out = new Uint32Array(image.data.buffer);
  const levels = new Float32Array(width * height), spanX = 2 / width, spanY = 2 / height;
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) levels[i] = relief(x * spanX - 1, y * spanY - 1);
  for (let y = 0, i = 0; y < height; y++)
    for (let x = 0; x < width; x++, i++) {
      const nextX = levels[i + (x + right < width ? right : 0)], nextY = levels[i + (y + down < height ? down * width : 0)];
      const [light, cover] = shade(x * spanX - 1, y * spanY - 1, levels[i], nextX, nextY);
      if (cover > 0) out[i] = colors[(clamp(light) * 255) | 0] | (((clamp(cover) * 255) | 0) << 24);
    }
  pen.putImageData(image, 0, 0);
  return pen.canvas;
}

/* ---------- ornaments, as height maps ---------- */

/** Draws an ornament in a square from -1 to 1. */
function stamp(size: number, draw: (pen: Pen) => void) {
  // kept off the graphics card, which is slow at thousands of tiny "lighten" steps
  const pen = sheet(size, size, { willReadFrequently: true });
  pen.setTransform(size / 2, 0, 0, size / 2, size / 2, size / 2);
  pen.globalCompositeOperation = "lighten";
  pen.lineCap = pen.lineJoin = "round";
  draw(pen);
  return pen.canvas;
}

function put(pen: Pen, art: HTMLCanvasElement, x: number, y: number, width: number, height = width, angle = 0) {
  pen.save();
  pen.translate(x, y);
  pen.rotate(angle);
  pen.drawImage(art, -width / 2, -height / 2, width, height);
  pen.restore();
}

function carveStamps() {
  const ball = stamp(96, (pen) => {
    const dome = pen.createRadialGradient(0, 0, 0, 0, 0, 0.97);
    for (let r = 0; r <= 1; r += 0.1) dome.addColorStop(r, grey(60 + 195 * Math.sqrt(1 - r * r)));
    pen.fillStyle = dome;
    pen.beginPath();
    pen.arc(0, 0, 0.97, 0, TAU);
    pen.fill();
  });
  /** A round rod that follows a curve and gets thinner or thicker. */
  const rod = (pen: Pen, steps: number, spot: (t: number) => [number, number, number]) => {
    for (let i = 0; i <= steps; i++) {
      const [x, y, size] = spot(i / steps);
      put(pen, ball, x, y, size);
    }
  };
  const spiral = (pen: Pen, x: number, y: number, size: number, start: number, turns: number, thick: number) =>
    rod(pen, 70, (t) => {
      const angle = start + turns * TAU * t, reach = size * (1 - t * 0.86);
      return [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach, thick * (1 - t * 0.45) * (t > 0.96 ? 1.7 : 1)];
    });
  const leaf = stamp(160, (pen) => {
    for (let i = 0; i < 5; i++)
      for (const side of [-1, 1]) put(pen, ball, side * (0.36 - i * 0.05), 0.6 - i * 0.27, 0.46, 0.86 - i * 0.07, side * (0.8 - i * 0.12));
    rod(pen, 24, (t) => [0, 0.95 - t * 1.6, 0.26 - t * 0.08]);
    put(pen, ball, 0, -0.72, 0.56, 0.44);
  });
  const egg = stamp(128, (pen) => {
    rod(pen, 40, (t) => [Math.cos(Math.PI * t) * 0.68, -0.55 + Math.sin(Math.PI * t) * 1.3, 0.24]);
    put(pen, ball, 0, -0.12, 0.86, 1.35);
    for (const side of [-1, 1]) put(pen, ball, side * 0.96, 0.1, 0.24, 1.6);
  });
  const rosette = stamp(320, (pen) => {
    pen.fillStyle = grey(48);
    pen.beginPath();
    pen.arc(0, 0, 0.94, 0, TAU);
    pen.fill();
    for (let i = 0; i < 44; i++) put(pen, ball, Math.cos((i / 44) * TAU) * 0.79, Math.sin((i / 44) * TAU) * 0.79, 0.1);
    rod(pen, 200, (t) => [Math.cos(t * TAU) * 0.91, Math.sin(t * TAU) * 0.91, 0.13]);
    // each ring of leaves covers the one below it
    pen.globalCompositeOperation = "source-over";
    for (let i = 0; i < 20; i++) {
      const angle = ((i % 10) / 10 + (i < 10 ? 0.05 : 0)) * TAU, reach = i < 10 ? 0.57 : 0.46;
      put(pen, i < 10 ? ball : leaf, Math.sin(angle) * reach, -Math.cos(angle) * reach, i < 10 ? 0.2 : 0.33, i < 10 ? 0.34 : 0.5, angle);
    }
    pen.fillStyle = grey(40);
    pen.beginPath();
    pen.arc(0, 0, 0.28, 0, TAU);
    pen.fill();
    for (let i = 0; i < 9; i++) put(pen, ball, Math.sin((i / 9) * TAU) * 0.2, -Math.cos((i / 9) * TAU) * 0.2, 0.13, 0.22, (i / 9) * TAU);
    put(pen, ball, 0, 0, 0.2);
  });
  const vine = stamp(256, (pen) => {
    for (const side of [-1, 1]) {
      spiral(pen, side * 0.46, -0.36, 0.38, side > 0 ? Math.PI : 0, side * 1.6, 0.14);
      spiral(pen, side * 0.42, 0.5, 0.3, side > 0 ? Math.PI : 0, side * -1.5, 0.12);
      put(pen, leaf, side * 0.74, 0.14, 0.3, 0.44, side * 0.9);
      put(pen, leaf, side * 0.2, 0.05, 0.24, 0.4, side * 0.5);
    }
    put(pen, leaf, 0, -0.55, 0.4, 0.7);
    put(pen, ball, 0, 0.35, 0.22);
    put(pen, leaf, 0, 0.7, 0.32, 0.5, Math.PI);
  });
  const palm = stamp(192, (pen) => {
    for (let i = -4; i <= 4; i++) put(pen, ball, Math.sin(i * 0.33) * 0.5, 0.3 - Math.cos(i * 0.33) * 0.55, 0.19, 0.95 - Math.abs(i) * 0.06, i * 0.33);
    for (const side of [-1, 1]) spiral(pen, side * 0.5, 0.62, 0.3, side > 0 ? Math.PI : 0, side * 1.3, 0.16);
    put(pen, ball, 0, 0.55, 0.34);
  });
  // two scrolls joined by a bow, with a shell on top
  const crest = stamp(384, (pen) => {
    for (const side of [-1, 1]) {
      spiral(pen, side * 0.66, 0.02, 0.27, side > 0 ? 0 : Math.PI, side * 1.7, 0.16);
      rod(pen, 60, (t) => [side * (0.93 - t * 0.93), 0.02 + Math.sin(t * Math.PI * 0.5) * 0.56, 0.16 + Math.sin(t * Math.PI) * 0.05]);
      put(pen, leaf, side * 0.34, -0.1, 0.32, 0.56, side * 0.95);
      put(pen, leaf, side * 0.5, 0.68, 0.24, 0.42, side * 2);
    }
    put(pen, palm, 0, 0.05, 0.8, 0.8);
    put(pen, leaf, 0, 0.74, 0.34, 0.44, Math.PI);
  });
  const shield = stamp(320, (pen) => {
    for (const side of [-1, 1]) {
      spiral(pen, side * 0.5, -0.56, 0.3, side > 0 ? Math.PI * 0.7 : Math.PI * 0.3, side * 1.6, 0.17);
      spiral(pen, side * 0.46, 0.55, 0.26, side > 0 ? -Math.PI * 0.6 : -Math.PI * 0.4, side * -1.6, 0.15);
      put(pen, leaf, side * 0.76, 0.02, 0.36, 0.8, side * 0.25);
    }
    rod(pen, 90, (t) => [Math.cos(t * TAU) * 0.46, Math.sin(t * TAU) * 0.58, 0.17]);
    put(pen, ball, 0, 0, 0.72, 0.98);
    put(pen, palm, 0, -0.72, 0.5);
    put(pen, leaf, 0, 0.8, 0.3, 0.36, Math.PI);
  });
  return { ball, leaf, egg, rosette, vine, palm, crest, shield };
}

/* ---------- paint for the skies ---------- */

function mixPaints() {
  const cloth = (steps: number[][], seed: number) => {
    const bend = noise(seed, 3) * 1.6 - 0.8;
    const folds = (x: number, y: number) => {
      const across = y + bend * (x * x - 0.3), pull = noise(x * 1.7 + seed, across * 1.7) * 1.6;
      return noise(x * 1.8 + pull + seed, across * 6 + pull * 2.4) + noise(x * 4 + pull, across * 14 + pull * 4 + seed) * 0.4;
    };
    return plate(170, 170, ramp(steps), 4, 6, folds, (x, y, level, nextX, nextY) => {
      const across = y + bend * (x * x - 0.3);
      const body = 0.72 - x * x * 0.9 - across * across * 2.6 + (layers(x * 2.6 + seed, y * 2.6) - 0.5) * 1.7;
      return [0.5 + (level * 2 - nextX - nextY) * 0.95 - y * 0.2 - (1 - smooth(0, 0.22, body)) * 0.2, body * 5];
    });
  };
  const cloud = (seed: number, steps: number[][]) =>
    plate(440, 280, ramp(steps), 22, 18, (x, y) => layers(x * 3 + seed, y * 2.4) + 0.13 - (x * x + y * y) * 0.5, (x, y, thick, nextX, nextY) =>
      [0.62 + (thick * 2 - nextX - nextY) * 1.5 - y * 0.12, smooth(0.3, 0.52, thick)]);
  const red = [[70, 20, 20], [164, 56, 44], [208, 106, 80], [246, 198, 168]];
  const blue = [[26, 34, 82], [52, 84, 166], [112, 148, 206], [212, 226, 244]];
  const green = [[30, 50, 40], [72, 114, 84], [132, 168, 124], [222, 232, 198]];
  const ochre = [[56, 30, 12], [158, 100, 42], [218, 168, 92], [255, 238, 196]];
  const cream = [[104, 82, 78], [190, 170, 156], [236, 222, 202], [255, 252, 242]];
  const plum = [[42, 14, 36], [122, 60, 98], [192, 134, 160], [246, 216, 222]];
  return {
    cloths: [red, ochre, blue, cream, green, ochre, plum, cream, red, ochre, blue, cream].map((steps, i) => cloth(steps, i * 17.3 + 4)),
    clouds: [3, 41, 77].map((seed) => cloud(seed, [[104, 128, 160], [186, 200, 214], [246, 238, 222], [255, 253, 246]])),
    smoke: cloud(23, [[70, 42, 20], [150, 104, 52], [214, 170, 104], [252, 228, 176]]),
  };
}

let shared: { art: ReturnType<typeof carveStamps>; paints: ReturnType<typeof mixPaints> } | undefined;
const supplies = () => (shared ??= { art: carveStamps(), paints: mixPaints() });

function trace(pen: Pen, path: Point[], closed = true) {
  pen.beginPath();
  for (const [x, y] of path) pen.lineTo(x, y);
  if (closed) pen.closePath();
}

function fresco(pen: Pen, { path, kind }: Opening, random: () => number) {
  const { cloths, clouds, smoke } = supplies().paints;
  const xs = path.map((point) => point[0]), ys = path.map((point) => point[1]);
  const left = Math.min(...xs), top = Math.min(...ys), width = Math.max(...xs) - left, height = Math.max(...ys) - top;
  const between = (from: number, to: number) => from + random() * (to - from);
  const pick = <T,>(list: T[]) => list[Math.floor(random() * list.length)];
  const dab = (art: HTMLCanvasElement, x: number, y: number, w: number, h: number, angle: number, alpha = 1) => {
    pen.globalAlpha = alpha;
    put(pen, art, left + x * width, top + y * height, random() < 0.5 ? -w : w, h, angle);
    pen.globalAlpha = 1;
  };
  pen.save();
  trace(pen, path);
  pen.clip();

  const ground = pen.createLinearGradient(left, top, left + width * 0.25, top + height);
  const colors = {
    sky: ["#4f93cf", "#86bde0", "#d3e3e4"], panel: ["#5b9ad0", "#9cc8e2", "#e6dfc6"], niche: ["#b98a3c", "#ecd08a", "#a8c4cc"],
    dusk: ["#3b1c22", "#6f7f9e", "#46222a"], enamel: ["#a9c8dc", "#e4eef0", "#9dbfd6"],
  }[kind];
  colors.forEach((color, i) => ground.addColorStop(i / 2, color));
  pen.fillStyle = ground;
  pen.fillRect(left, top, width, height);

  if (kind !== "enamel") {
    const size = Math.min(width, height), long = Math.max(width, height) / size, wide = width > height;
    const along = (t: number, across: number): Point => (wide ? [t, across] : [across, t]);
    for (let i = 0; i < 5 + long * 4; i++) {
      const w = size * between(0.6, 1.3);
      dab(pick(clouds), random(), between(0.05, 1), w, w * between(0.45, 0.65), between(-0.3, 0.3), kind === "dusk" ? 0.5 : kind === "niche" ? 0.4 : 0.9);
    }
    // brown earth and storm cloud around the rim, as on painted ceilings
    const rim = kind === "niche" ? 0 : Math.round(4 + long * 5);
    for (let i = 0; i < rim; i++) {
      const [x, y] = along((i + random()) / rim, i % 2 ? between(0.94, 1.08) : between(-0.08, 0.05));
      dab(smoke, x, y, size * between(0.5, 0.85), size * between(0.22, 0.36), between(-0.3, 0.3) + (wide ? 0 : Math.PI / 2), 0.9);
    }
    // groups of blown drapery, loose shapes on purpose
    const groups = kind === "niche" ? 1 : Math.max(1, Math.round(long * (kind === "sky" ? 1.35 : 1.6)));
    for (let g = 0; g < groups; g++) {
      const [x, y] = along((g + between(0.35, 0.65)) / groups, between(0.42, 0.6));
      const reach = size * (kind === "sky" ? 0.46 : kind === "niche" ? 0.8 : 0.6), first = Math.floor(random() * cloths.length), lean = between(-0.9, 0.9);
      dab(smoke, x, y + (reach * 0.1) / height, reach * 1.9, reach * 1.1, lean * 0.5, 0.75);
      // big pieces first, small bright ones on top
      for (let i = 0; i < 17; i++) {
        const angle = random() * TAU, far = reach * Math.sqrt(random()) * (i < 3 ? 0.25 : 0.62), length = reach * between(0.8, 1.1) * (1 - i * 0.043);
        const dx = Math.cos(angle) * far * 1.15, dy = Math.sin(angle) * far * 0.6;
        dab(cloths[(first + i * 5) % cloths.length], x + (dx - dy * lean * 0.4) / width, y + (dy + dx * lean * 0.5) / height, length, length * between(0.4, 0.75), lean * 0.7 + between(-0.9, 0.9));
      }
      dab(pick(clouds), x + between(-0.05, 0.05), y + (reach * 0.42) / height, reach * 1.3, reach * 0.45, between(-0.2, 0.2), 0.8);
    }
    if (kind === "sky" || kind === "panel") {
      pen.lineCap = "round";
      for (let i = 0; i < long * 5; i++) {
        const x = left + random() * width, y = top + between(0.15, 0.8) * height, span = size * between(0.018, 0.04), tilt = between(-0.4, 0.4);
        pen.strokeStyle = random() < 0.5 ? "rgba(40,44,58,.8)" : "rgba(255,252,240,.95)";
        pen.lineWidth = span * 0.2;
        pen.beginPath();
        pen.moveTo(x - span, y - span * (0.5 + tilt));
        pen.quadraticCurveTo(x - span * 0.4, y - span * 0.6, x, y);
        pen.quadraticCurveTo(x + span * 0.4, y - span * 0.6, x + span, y - span * (0.5 - tilt));
        pen.stroke();
      }
    }
    const glow = pen.createRadialGradient(left + width * 0.5, top + height * 0.4, 0, left + width * 0.5, top + height * 0.4, Math.max(width, height) * 0.6);
    glow.addColorStop(0, "rgba(255,236,190,.22)");
    glow.addColorStop(0.6, "rgba(255,226,170,.05)");
    glow.addColorStop(1, "rgba(70,34,10,.32)");
    pen.fillStyle = glow;
    pen.fillRect(left, top, width, height);
  }
  pen.restore();
}

/* ---------- the ceiling ---------- */

const arc = (x: number, y: number, radius: number, from: number, to: number, tall = radius): Point[] =>
  Array.from({ length: 15 }, (_, i) => {
    const angle = from + ((to - from) * i) / 14;
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * tall];
  });
const ellipse = (x: number, y: number, radius: number, tall = radius) =>
  [0, 1, 2, 3].flatMap((i) => arc(x, y, radius, (i * TAU) / 4, ((i + 1) * TAU) / 4, tall).slice(1));

/** A panel with hollow corners. `bites` are the rosettes that push into its top or bottom edge: [x, y, radius]. */
function panel(x: number, y: number, halfWidth: number, halfHeight: number, corner: number, bites: [number, number, number][] = []): Point[] {
  const left = x - halfWidth, right = x + halfWidth, top = y - halfHeight, bottom = y + halfHeight, q = Math.PI / 2;
  const bite = (edge: number, up: number) =>
    bites.filter((b) => (b[1] - y) * up < 0).flatMap(([bx, by, radius]) => {
      const lean = Math.asin(clamp(Math.abs(by - edge) / radius));
      return up > 0 ? arc(bx, by, radius, Math.PI - lean, lean) : arc(bx, by, radius, -lean, lean - Math.PI);
    });
  return [
    ...arc(left, top, corner, q, 0), ...bite(top, 1), ...arc(right, top, corner, Math.PI, q),
    ...arc(right, bottom, corner, -q, -Math.PI), ...bite(bottom, -1), ...arc(left, bottom, corner, 0, -q),
  ];
}
const box = (halfWidth: number, halfHeight: number, round: number): Point[] => {
  const x = halfWidth - round, y = halfHeight - round, q = Math.PI / 2;
  return [...arc(-x, -y, round, -Math.PI, -q), ...arc(x, -y, round, -q, 0), ...arc(x, y, round, 0, q), ...arc(-x, y, round, q, Math.PI)];
};
const niche = (x: number, y: number, halfWidth: number, halfHeight: number): Point[] => [
  ...arc(x, y - halfHeight + halfWidth, halfWidth, -Math.PI, 0), [x + halfWidth, y + halfHeight], [x - halfWidth, y + halfHeight],
];

/** Moves a clockwise outline outwards. */
const grow = (path: Point[], by: number): Point[] =>
  path.map(([x, y], i) => {
    const before = path[(i + path.length - 1) % path.length], after = path[(i + 1) % path.length];
    const dx = after[0] - before[0], dy = after[1] - before[1], length = Math.hypot(dx, dy) || 1;
    return [x + (dy / length) * by, y - (dx / length) * by];
  });

const GOLD = ramp([
  [24, 10, 4], [64, 34, 10], [108, 66, 20], [154, 104, 32], [198, 146, 50], [228, 182, 76], [246, 212, 114], [255, 236, 162], [255, 249, 214], [255, 254, 242],
]);

type Tools = ReturnType<typeof chisel>;

/** The carving tools for the top right quarter of a height map, with the origin in the middle of the whole ceiling.
    `bow` bends every shape the way a vaulted ceiling looks from below. */
function chisel(pen: Pen, width: number, height: number, bow: (x: number, y: number) => Point) {
  const { art } = supplies();
  const openings: Opening[] = [];
  const bend = (path: Point[], closed = true) =>
    path.flatMap((from, i) => {
      const to = path[(i + 1) % path.length];
      if (!closed && i === path.length - 1) return [bow(...from)];
      const steps = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 24));
      return Array.from({ length: steps }, (_, k) => bow(from[0] + ((to[0] - from[0]) * k) / steps, from[1] + ((to[1] - from[1]) * k) / steps));
    });
  const mould = (path: Point[], thick: number, high = 235, closed = true) => {
    trace(pen, path, closed);
    pen.lineJoin = "round";
    const steps = Math.max(4, Math.min(9, Math.round(thick / 2.2)));
    pen.strokeStyle = grey(22);
    pen.lineWidth = thick * 1.35;
    pen.stroke();
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      pen.strokeStyle = grey(Math.round(70 + (high - 70) * Math.sqrt(1 - (1 - t) ** 2)));
      pen.lineWidth = thick * (1 - t);
      pen.stroke();
    }
  };
  const lay = (name: keyof typeof art, x: number, y: number, w: number, h = w, angle = 0, high = 1) => {
    const [px, py] = bow(x, y), [qx, qy] = bow(x + 1, y);
    pen.globalAlpha = high;
    put(pen, art[name], px, py, w, h, angle + Math.atan2(qy - py, qx - px));
    pen.globalAlpha = 1;
  };
  /** Sets the same ornament along a line at even steps. */
  const row = (path: Point[], name: keyof typeof art, step: number, w: number, h = w, turn = 0, closed = true) => {
    const ends = closed ? [...path, path[0]] : path;
    let total = 0;
    for (let i = 1; i < ends.length; i++) total += Math.hypot(ends[i][0] - ends[i - 1][0], ends[i][1] - ends[i - 1][1]);
    const gap = total / Math.max(1, Math.round(total / step));
    let next = gap / 2, gone = 0;
    for (let i = 1; i < ends.length; i++) {
      const [ax, ay] = ends[i - 1], dx = ends[i][0] - ax, dy = ends[i][1] - ay, length = Math.hypot(dx, dy);
      for (; next <= gone + length && length; next += gap) {
        const t = (next - gone) / length;
        put(pen, art[name], ax + dx * t, ay + dy * t, w, h, Math.atan2(dy, dx) + turn);
      }
      gone += length;
    }
  };
  const open = (path: Point[], kind: Opening["kind"]) => {
    // the other quarters are mirrored, so an opening off the middle has twins there
    for (const flipX of path.some(([x]) => x < 0) ? [1] : [1, -1])
      for (const flipY of path.some(([, y]) => y > 0) ? [1] : [1, -1])
        openings.push({ kind, path: path.map(([x, y]) => [x * flipX + width / 2, y * flipY + height / 2]) });
    pen.globalCompositeOperation = "destination-out";
    trace(pen, path);
    pen.fill();
    pen.globalCompositeOperation = "source-over";
  };
  return {
    openings, bend, mould, lay, row,
    /** An opening for a painting with its carved frame: rounded edge, string of beads, outer moulding. */
    framed(shape: Point[], kind: Opening["kind"], size: number) {
      const path = bend(shape);
      open(path, kind);
      mould(grow(path, 14 * size), 12 * size, 90);
      mould(grow(path, 3 * size), 9 * size, 215);
      row(grow(path, 14 * size), "ball", 12 * size, 11.5 * size);
      mould(grow(path, 25 * size), 10 * size);
    },
    /** A beam between two mouldings, filled with small blue enamel tablets, rosettes and leaves. */
    beam(from: Point, to: Point, half: number, pieces: number) {
      const length = Math.hypot(to[0] - from[0], to[1] - from[1]), ux = (to[0] - from[0]) / length, uy = (to[1] - from[1]) / length;
      const spot = (along: number, across: number): Point => [from[0] + ux * along - uy * across, from[1] + uy * along + ux * across];
      const bed = bend([spot(0, 0), spot(length, 0)], false);
      trace(pen, bed, false);
      pen.strokeStyle = grey(52);
      pen.lineWidth = half * 2;
      pen.stroke();
      const step = length / pieces, turn = Math.atan2(uy, ux);
      for (let i = 0; i < pieces; i++) {
        const middle = (i + 0.5) * step, reach = step * 0.29, tall = half * 0.36;
        const tablet = bend([spot(middle - reach, 0), spot(middle - reach * 0.7, -tall), spot(middle + reach * 0.7, -tall), spot(middle + reach, 0), spot(middle + reach * 0.7, tall), spot(middle - reach * 0.7, tall)]);
        open(tablet, "enamel");
        mould(grow(tablet, half * 0.1), half * 0.2, 225);
        const [x, y] = spot(i * step, 0);
        lay("rosette", x, y, half * 1.25);
        for (const side of [-1, 1]) lay("leaf", x + ux * side * half * 0.85, y + uy * side * half * 0.85, half * 0.55, half * 0.8, turn + (side * Math.PI) / 2);
      }
      for (const side of [-1, 1]) mould(bend([spot(0, side * half), spot(length, side * half)], false), half * 0.42, 240, false);
    },
  };
}

/** Lights the height map from the top left and turns it into gold, in place. */
function gild(pen: Pen, width: number, height: number) {
  // the blurred copy tells how deep a spot lies: small and back up, as canvas blur is missing in Safari
  const small = sheet(width >> 3, height >> 3), soft = sheet(width, height);
  small.drawImage(pen.canvas, 0, 0, width >> 3, height >> 3);
  soft.drawImage(small.canvas, 0, 0, width, height);
  const image = pen.getImageData(0, 0, width, height), high = image.data, around = soft.getImageData(0, 0, width, height).data;
  const out = new Uint32Array(high.buffer), levels = new Uint8Array(width * height);
  for (let i = 0; i < levels.length; i++) levels[i] = high[i * 4];
  for (let y = 0, i = 0; y < height; y++) {
    const up = y ? width : 0, down = y < height - 1 ? width : 0, dy = (y / height - 0.5) * 2;
    for (let x = 0; x < width; x++, i++) {
      const alpha = high[i * 4 + 3];
      if (!alpha) continue;
      const level = levels[i], slopeX = (levels[i + 1] - levels[i - 1]) * 0.022, slopeY = (levels[i + down] - levels[i - up]) * 0.022;
      const facing = (0.62 + slopeX * 0.5 + slopeY * 0.62) / Math.sqrt(1 + slopeX * slopeX + slopeY * slopeY);
      const dx = (x / width - 0.5) * 2, grain = lattice[(i * 7 + y * 131) & 65535] - 0.5;
      const light = facing * 200 + (level - around[i * 4]) * 0.42 + (level - 120) * 0.3 + 22 + grain * 13 - (dx * dx + dy * dy) * 16;
      out[i] = GOLD[light < 0 ? 0 : light > 255 ? 255 : light | 0] | (alpha << 24);
    }
  }
  pen.putImageData(image, 0, 0);
}

function ceiling(pen: Pen, width: number, height: number, bow: (x: number, y: number) => Point, tile: number, layout: (tools: Tools) => void) {
  // carve one quarter and mirror it before the light falls on it, so all four are lit from the same side
  const quarter = sheet(width / 2, height / 2), relief = sheet(width, height);
  quarter.fillStyle = grey(58);
  quarter.fillRect(0, 0, width, height);
  quarter.translate(0, height / 2);
  const tools = chisel(quarter, width, height, bow);
  for (let x = 0; x <= width * 0.62; x += tile) for (let y = 0; y <= height * 0.7; y += tile) tools.lay("vine", x, -y, tile, tile, 0, 0.6);
  layout(tools);
  for (const [flipX, flipY] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    relief.setTransform(flipX, 0, 0, flipY, width / 2, height / 2);
    relief.drawImage(quarter.canvas, 0, -height / 2);
  }
  relief.setTransform(1, 0, 0, 1, 0, 0);
  gild(relief, width, height);

  const random = seeded(2027);
  for (const opening of tools.openings) fresco(pen, opening, random);
  pen.save();
  Object.assign(pen, { shadowColor: "rgba(30,12,2,.85)", shadowBlur: tile * 0.12, shadowOffsetX: tile * 0.05, shadowOffsetY: tile * 0.07 });
  pen.drawImage(relief.canvas, 0, 0);
  pen.restore();
}

/* ---------- desktop ---------- */

export function icon(pen: Pen, name: string, x: number, y: number, size: number) {
  const [back, front, line, filled] = GLYPHS[name];
  pen.save();
  pen.translate(x, y);
  pen.scale(size / 24, size / 24);
  pen.fillStyle = back;
  pen.beginPath();
  pen.roundRect(1, 1, 22, 22, 5);
  pen.fill();
  pen.strokeStyle = pen.fillStyle = front;
  pen.lineWidth = 1.8;
  pen.lineCap = pen.lineJoin = "round";
  if (filled) {
    pen.translate(12 - 12 * filled, 12 - 12 * filled);
    pen.scale(filled, filled);
    pen.fill(new Path2D(line), "evenodd");
  } else pen.stroke(new Path2D(line));
  pen.restore();
}

function desktopIcons(pen: Pen, names: string[], x: number, y: number, size: number, step: number) {
  pen.save();
  pen.textAlign = "center";
  pen.font = `500 ${size * 0.3}px ${FONT}`;
  names.forEach((name, i) => {
    Object.assign(pen, { shadowColor: "rgba(0,0,0,.6)", shadowBlur: size * 0.12, shadowOffsetY: 1 });
    icon(pen, name, x, y + i * step, size);
    pen.fillStyle = "#fff";
    pen.shadowColor = "#000";
    // twice, so the shadow is dense enough to read the name on gold
    for (let k = 0; k < 2; k++) pen.fillText(name, x + size / 2, y + i * step + size * 1.38);
  });
  pen.restore();
}

export function taskbar(pen: Pen, width: number, height: number) {
  const tall = 50, top = height - tall, middle = top + tall / 2;
  pen.save();
  pen.fillStyle = "rgba(46,39,26,.97)";
  pen.fillRect(0, top, width, tall);
  pen.fillStyle = "rgba(255,255,255,.12)";
  pen.fillRect(0, top, width, 1);
  const box = (color: string, x: number, y: number, w: number, h: number, round: number) => {
    pen.fillStyle = color;
    pen.beginPath();
    pen.roundRect(x, y, w, h, round);
    pen.fill();
  };
  const shape = (color: string, path: string) => {
    pen.fillStyle = color;
    pen.fill(new Path2D(path));
  };
  let x = Math.round((width - 493) / 2); // Start to the last app is 493 wide: in the middle, as Windows 11 has it
  for (const [dx, dy] of [[0, 0], [14, 0], [0, 14], [14, 14]]) box("#35b4f5", x + dx, middle - 13 + dy, 12, 12, 1);
  x += 44;
  box("rgba(255,255,255,.12)", x, middle - 16, 190, 32, 16);
  pen.textBaseline = "middle";
  pen.fillStyle = "#d6d3cc";
  pen.font = `400 15px ${FONT}`;
  pen.fillText("Search", x + 40, middle);
  pen.strokeStyle = "#d6d3cc";
  pen.lineWidth = 2;
  pen.beginPath();
  pen.arc(x + 20, middle - 2, 6, 0, TAU);
  pen.moveTo(x + 24, middle + 3);
  pen.lineTo(x + 28, middle + 7);
  pen.stroke();
  x += 204;
  // Each app is drawn in a 30 x 30 square.
  const brave = () => {
    shape("#fb4b14", "M9 2h12l3 4 3 1-1 4 1 2-4 11-8 5-8-5-4-11 1-2-1-4 3-1z");
    shape("#fff", "M8 8l4 1 3-1 3 1 4-1 2 4-2 3 1 3-5 4-3 2-3-2-5-4 1-3-2-3z");
    shape("#fb4b14", "M9.500 13l4 1-1 2zM20.500 13l-4 1 1 2zM13 19.500l2-1 2 1-2 2z");
  };
  const apps = [
    () => {
      box("#d99a0b", 2, 4, 12, 8, 2);
      box("#ffd257", 2, 7, 26, 19, 2);
      box("#1479d8", 7, 19, 16, 7, 3);
    },
    () => icon(pen, "T3 Code", 0, 0, 30),
    brave,
    () => icon(pen, "Grok Bot", 0, 0, 30),
    () => { // Cursor's grey faceted block
      shape("#5d6470", "M15 2l12 7v13l-12 7-12-7V9z");
      shape("#9aa3b0", "M15 2l12 7-12 2-12-2z");
      shape("#2b2f37", "M3 9h24L15 29v-13z");
    },
    brave,
  ];
  apps.forEach((draw, i) => {
    const left = x + i * 43, active = i === 1;
    if (active) box("rgba(255,255,255,.09)", left - 5, middle - 20, 40, 40, 4);
    pen.save();
    pen.translate(left, middle - 16);
    draw();
    pen.restore();
    box(active ? "#e3a6ee" : "#a8a49b", left + (active ? 7 : 11), height - 6, active ? 16 : 8, 3, 1.5);
  });
  pen.textAlign = "right";
  pen.fillStyle = "#f2f3f6";
  pen.font = `400 14px ${FONT}`;
  const now = deskTime();
  pen.fillText(`${now.time} ${now.dayPeriod}`, width - 20, middle - 9);
  pen.fillText(`${now.month}/${now.day}/${now.year}`, width - 20, middle + 10);
  pen.strokeStyle = "#f2f3f6";
  pen.lineWidth = 1.8;
  pen.stroke(new Path2D(`M${width - 200} ${middle + 3}l5-5 5 5M${width - 168} ${middle - 2}q10-9 20 0M${width - 164} ${middle + 3}q6-5 12 0M${width - 159} ${middle + 7}h2M${width - 132} ${middle - 4}h4l5-5v18l-5-5h-4zM${width - 119} ${middle - 4}q4 4 0 8M${width - 115} ${middle - 8}q7 8 0 16`));
  pen.restore();
}

/** The curved ultrawide, with the wallpaper that is really on it. */
export const drawWide = (wallpaper: CanvasImageSource) =>
  picture(2560, 1072, (pen, width, height) => {
    pen.drawImage(wallpaper, 0, 0, width, height);
    desktopIcons(pen, ["Trash", "Files", "Code", "Notes", "Photos", "Web", "Mail"], 24, 24, 46, 92);
    taskbar(pen, width, height);
  });

/** Our own drawing of the wallpaper, for 2560 x 1072. Not in use: it can replace public/desk/wide.webp if the real one may not be published. */
export function paintCeiling(pen: Pen, width: number, height: number) {
  const bow = (x: number, y: number): Point => {
    const out = (x / 1280) ** 2, up = (y / 536) ** 2;
    return [x * (1 - 0.06 * up), y * (1 - 0.2 * out * Math.min(1, up * 1.6))];
  };
  ceiling(pen, width, height, bow, 92, ({ bend, mould, row, lay, framed, beam }) => {
    // cornice: leaves, eggs and beads between mouldings, all the way round
    const ring = (by: number) => bend(box(1118 + by, 452 + by, 60 + by));
    row(ring(262), "shield", 150, 130, 150);
    mould(ring(196), 14);
    row(ring(148), "crest", 128, 124, 96);
    mould(ring(98), 16);
    row(ring(74), "palm", 40, 40, 38);
    mould(ring(50), 12);
    row(ring(31), "egg", 30, 28, 30);
    mould(ring(10), 12);
    row(ring(0), "ball", 11, 10);

    beam([0, -232], [1085, -232], 27, 9);
    beam([489, -205], [489, 0], 24, 2);
    beam([891, -205], [891, 0], 24, 2);
    framed(panel(0, 0, 436, 172, 26, [[0, -232, 88], [0, 232, 88]]), "sky", 0.95);
    framed(ellipse(690, 0, 130), "panel", 1.1);
    framed(panel(1006, 0, 66, 172, 20), "dusk", 0.8);
    framed(panel(0, -358, 142, 70, 20, [[0, -232, 84]]), "panel", 0.8);
    framed(panel(489, -358, 138, 70, 20, [[489, -232, 78]]), "panel", 0.8);
    framed(panel(958, -354, 112, 66, 20, [[891, -232, 78]]), "panel", 0.8);
    framed(niche(244, -358, 44, 72), "niche", 0.75);
    framed(niche(736, -358, 44, 72), "niche", 0.75);
    mould(bend([[690, -174], [862, -174], [862, 0]], false), 10, 225, false);
    mould(bend([[690, -174], [518, -174], [518, 0]], false), 10, 225, false);
    lay("leaf", 830, -140, 50, 76, Math.PI / 4);
    lay("leaf", 550, -140, 50, 76, -Math.PI / 4);
    lay("shield", 1062, -236, 104, 116, 0.5);
    for (const x of [244, 736]) lay("crest", x, -258, 142, 100);
    for (const x of [0, 489, 891]) {
      mould(bend(ellipse(x, -232, x ? 57 : 64)), 14);
      lay("rosette", x, -232, x ? 106 : 120);
    }
  });
}

/** The upright monitor with our own drawing of its wallpaper. Not in use, like paintCeiling: it can replace public/desk/tall.webp. */
export const drawTall = () =>
  picture(1080, 1920, (pen, width, height) => {
    ceiling(pen, width, height, (x, y) => [x, y], 150, ({ bend, mould, row, lay, framed, beam }) => {
      framed(panel(0, 0, 640, 246, 20, [[0, -372, 176], [0, 372, 176]]), "sky", 1.7);
      beam([0, -372], [640, -372], 52, 3);
      framed(panel(0, -651, 316, 154, 44, [[0, -372, 176]]), "panel", 1.7);
      framed(panel(500, -651, 92, 154, 30), "niche", 1.5);
      for (const [y, thick] of [[-880, 20], [-946, 24]]) mould(bend([[0, y], [560, y]], false), thick, 240, false);
      row(bend([[0, -913], [560, -913]], false), "egg", 56, 54, 54, 0, false);
      mould(bend(ellipse(0, -372, 116)), 30);
      lay("rosette", 0, -372, 214);
      lay("crest", 420, -372, 280, 210);
    });
    desktopIcons(pen, ["Trash", "Files", "Notes", "Photos", "Music"], 28, 28, 58, 112);
    desktopIcons(pen, ["Code", "Web", "Maths"], 122, 140, 58, 112);
  });

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** The button on the wish, in pixels of the laptop's picture. */
const SUPPORT = { left: 1536 - 804, top: 236, width: 754, height: 82 };
/** Whether a spot on the laptop's screen is on that button, from 0 to 1 with 0 at the bottom. */
export const onSupport = (u: number, v: number) => {
  const x = u * 1536 - SUPPORT.left, y = (1 - v) * 998 - SUPPORT.top;
  return x > -10 && x < SUPPORT.width + 10 && y > -10 && y < SUPPORT.height + 10;
};
/** The laptop's desktop with the wish, on the middle of its own wallpaper. The model cuts the notch out of the top edge, from 674 to 862 across and 33 down. */
export const drawLaptop = (wallpaper: HTMLImageElement) =>
  picture(1536, 998, (pen, width, height) => {
    const part = (wallpaper.height * width) / height;
    pen.drawImage(wallpaper, (wallpaper.width - part) / 2, 0, part, wallpaper.height, 0, 0, width, height);

    // menu bar, clear of the notch
    pen.fillStyle = "rgba(14,34,72,.42)";
    pen.fillRect(0, 0, width, 37);
    pen.textBaseline = "middle";
    pen.fillStyle = pen.strokeStyle = "#fff";
    pen.lineWidth = 5;
    pen.beginPath();
    pen.arc(36, 19, 7, 0, TAU);
    pen.stroke();
    let x = 64;
    ["Desktop", "File", "Edit", "View", "Go", "Window", "Help"].forEach((word, i) => {
      pen.font = `${i ? 400 : 700} 19px ${FONT}`;
      pen.fillText(word, x, 19);
      x += pen.measureText(word).width + 24;
    });
    pen.textAlign = "right";
    const now = deskTime();
    pen.fillText(`${now.weekday} ${MONTHS[Number(now.month) - 1]} ${Number(now.day)}  ${now.time} ${now.dayPeriod}`, width - 24, 19);
    pen.lineWidth = 2;
    pen.stroke(new Path2D(`M${width - 296} 13h26v12h-26zM${width - 267} 17v4M${width - 344} 16q11-9 22 0M${width - 339} 21q6-5 12 0`));
    pen.fillRect(width - 293, 16, 17, 6);
    pen.beginPath();
    pen.arc(width - 333, 25, 2, 0, TAU);
    pen.fill();

    // dock
    const names = ["Files", "Web", "Code", "Mail", "Music", "Photos", "Notes", "Maths", "Trash"];
    const size = 68, step = 82, dock = names.length * step + 30, from = (width - dock) / 2;
    pen.fillStyle = "rgba(226,238,255,.38)";
    pen.strokeStyle = "rgba(255,255,255,.45)";
    pen.beginPath();
    pen.roundRect(from, height - 104, dock, 92, 26);
    pen.fill();
    pen.stroke();
    names.forEach((name, i) => icon(pen, name, from + 12 + i * step + (name === "Trash" ? 20 : 0), height - 92, size));
    pen.fillStyle = "rgba(255,255,255,.6)";
    pen.fillRect(from + dock - 101, height - 90, 2, 64);

    // the wish: far bigger than a real notification, so it can be read from the chair
    pen.save();
    Object.assign(pen, { shadowColor: "rgba(8,24,60,.45)", shadowBlur: 34, shadowOffsetY: 10 });
    pen.fillStyle = "rgba(250,251,254,.97)";
    pen.beginPath();
    pen.roundRect(width - 830, 58, 806, 286, 38);
    pen.fill();
    pen.restore();
    // a small laptop, for what the wish is about
    pen.fillStyle = "#1d1f26";
    pen.beginPath();
    pen.roundRect(width - 804, 90, 118, 118, 28);
    pen.fill();
    pen.strokeStyle = "#fff";
    pen.lineWidth = 6;
    pen.lineCap = pen.lineJoin = "round";
    pen.stroke(new Path2D(`M${width - 777} 169v-42q0-7 7-7h50q7 0 7 7v42M${width - 788} 176h86`));
    pen.textAlign = "left";
    pen.fillStyle = "#5b6170";
    pen.font = `600 28px ${FONT}`;
    pen.fillText("Wish list", width - 660, 96);
    pen.fillStyle = "#14161c";
    pen.font = `700 44px ${FONT}`;
    pen.fillText("MacBook Pro M5 Pro", width - 660, 143);
    pen.font = `500 32px ${FONT}`;
    pen.fillText("Not mine yet. Chip in, or promote me, lol", width - 660, 194, 616);
    pen.fillStyle = "#00b9fe";
    pen.beginPath();
    pen.roundRect(SUPPORT.left, SUPPORT.top, SUPPORT.width, SUPPORT.height, 24);
    pen.fill();
    pen.textAlign = "center";
    pen.fillStyle = "#fff";
    pen.font = `700 40px ${FONT}`;
    const middle = SUPPORT.left + SUPPORT.width / 2, line = SUPPORT.top + SUPPORT.height / 2;
    pen.fillText("Support me on Ko-fi", middle + 32, line + 2);
    // a cup with a heart
    const cup = middle - pen.measureText("Support me on Ko-fi").width / 2 - 38;
    pen.beginPath();
    pen.roundRect(cup, line - 20, 44, 40, [6, 6, 16, 16]);
    pen.fill();
    pen.strokeStyle = "#fff";
    pen.lineWidth = 6;
    pen.stroke(new Path2D(`M${cup + 44} ${line - 12}h4a11 11 0 0 1 0 22h-6`));
    pen.fillStyle = "#ff5a5f";
    pen.fill(new Path2D(`M${cup + 22} ${line + 11}l-11-11a6.6 6.6 0 0 1 11-7a6.6 6.6 0 0 1 11 7z`));
  });

/** The phone's black glass with a wallpaper, `over` what belongs on top of it, and the camera island. Drawn for 484 x 1024. */
const phoneScreen = (wallpaper: CanvasImageSource, over: (pen: Pen) => void) =>
  picture(726, 1536, (pen) => {
    pen.scale(1.5, 1.5);
    pen.fillStyle = "#000";
    pen.fillRect(0, 0, 484, 1024);
    pen.save();
    pen.beginPath();
    pen.roundRect(10, 10, 464, 1004, 64);
    pen.clip();
    pen.drawImage(wallpaper, 0, 0, 484, 1024);
    over(pen);
    pen.fillStyle = "#fff";
    pen.fillRect(164, 996, 156, 5);
    pen.restore();
    pen.fillStyle = "#000";
    pen.beginPath();
    pen.roundRect(176, 26, 132, 39, 19.5);
    pen.fill();
  });

export const drawLock = (wallpaper: CanvasImageSource) =>
  phoneScreen(wallpaper, (pen) => {
    pen.fillStyle = "#fff";
    pen.textAlign = "center";
    pen.font = `600 118px ${FONT}`;
    pen.fillText(deskTime().time, 242, 200);
    pen.fillStyle = "rgba(244,240,250,0.9)";
    pen.beginPath();
    pen.roundRect(28, 862, 428, 108, 34);
    pen.fill();
    pen.textAlign = "left";
    pen.fillStyle = "#15151c";
    pen.font = `700 32px ${FONT}`;
    pen.fillText("iPhone 15 Pro Max", 56, 908);
    pen.font = `500 30px ${FONT}`;
    pen.fillText("Need to upgrade, lol", 56, 948);
  });

/* The logos are the paths of components/icons/FooterIcons.tsx, 24 units wide. */
const LOGOS: Record<string, [color: string, path: string]> = {
  GithubIcon: ["#181717", "M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.9c.57.1.78-.25.78-.55 0-.27-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.53-1.35-1.3-1.71-1.3-1.71-1.06-.73.08-.72.08-.72 1.17.08 1.79 1.2 1.79 1.2 1.04 1.78 2.73 1.27 3.4.97.11-.76.41-1.27.74-1.56-2.55-.29-5.24-1.28-5.24-5.7 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.47.11-3.06 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 2.88-.39c.98 0 1.97.13 2.88.39 2.19-1.49 3.15-1.18 3.15-1.18.62 1.59.23 2.77.11 3.06.73.81 1.18 1.84 1.18 3.1 0 4.43-2.7 5.41-5.27 5.69.42.36.79 1.07.79 2.16 0 1.56-.01 2.82-.01 3.2 0 .31.21.66.79.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z"],
  LinkedInIcon: ["#0a66c2", "M4.98 3.5a2.25 2.25 0 1 1 0 4.5 2.25 2.25 0 0 1 0-4.5zM3.5 8.75h3v12.25h-3V8.75zm5.25 0h2.87v1.67h.04c.4-.76 1.38-1.56 2.84-1.56 3.04 0 3.6 2 3.6 4.59v7.55h-3v-6.7c0-1.6-.03-3.65-2.23-3.65-2.23 0-2.57 1.74-2.57 3.53v6.82h-3V8.75z"],
  InstagramIcon: ["#d62976", "M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7zm11 1.75a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"],
  FacebookIcon: ["#1877f2", "M13.5 22v-8.5H16l.5-3.5h-3V8.1c0-1 .28-1.7 1.74-1.7H16.5V3.14c-.29-.04-1.28-.12-2.43-.12-2.4 0-4.05 1.47-4.05 4.17V10H8.5v3.5h1.52V22h3.48z"],
};
/** The start screen is four icons across: where column and row `n` begin. The links are the last two rows on the right. */
const col = (n: number) => 42 + n * 108, row = (n: number) => 96 + n * 112;
const ICON = 76, WIDGET = 184;
const LINKS = [[2, 4], [3, 4], [2, 5], [3, 5]];

/** The link under a spot on the start screen, from 0 to 1 with 0 at the bottom. */
export const socialAt = (u: number, v: number) => socialLinks.find((_, i) => {
  const x = u * 484 - col(LINKS[i][0]), y = (1 - v) * 1024 - row(LINKS[i][1]);
  return x > -16 && x < 92 && y > -16 && y < 92;
});

/** Whether a spot on the start screen is on the music app, the last one in the dock. */
export const musicAt = (u: number, v: number) => {
  const x = u * 484 - col(3), y = (1 - v) * 1024 - 888;
  return x > -16 && x < 92 && y > -16 && y < 92;
};

/** Whether a spot on the start screen is on the Photos app. */
export const photosAt = (u: number, v: number) => {
  const x = u * 484 - col(0), y = (1 - v) * 1024 - row(3);
  return x > -16 && x < 92 && y > -16 && y < 92;
};

export const drawStart = (wallpaper: CanvasImageSource) =>
  phoneScreen(wallpaper, (pen) => {
    const box = (x: number, y: number, width: number, height: number, color: string | CanvasGradient, radius = 18) => {
      pen.fillStyle = color;
      pen.beginPath();
      pen.roundRect(x, y, width, height, radius);
      pen.fill();
    };
    const dot = (x: number, y: number, radius: number, color: string) => {
      pen.fillStyle = color;
      pen.beginPath();
      pen.arc(x, y, radius, 0, Math.PI * 2);
      pen.fill();
    };
    const text = (words: string, x: number, y: number, font: string, color = "#fff") => {
      pen.font = `${font} ${FONT}`;
      pen.fillStyle = color;
      pen.fillText(words, x, y);
    };
    const stroke = (path: string, color: string, width: number) => {
      pen.strokeStyle = color;
      pen.lineWidth = width;
      pen.lineCap = pen.lineJoin = "round";
      pen.stroke(new Path2D(path));
    };
    /** A dark icon tile, drawn on by `over` from its own corner. */
    const tile = (column: number, line: number, over: () => void, color = "#1b1c21") => {
      pen.save();
      pen.translate(col(column), row(line));
      box(0, 0, ICON, ICON, color);
      over();
      pen.restore();
    };
    const now = deskTime();

    // status bar: the time, Wi-Fi and the battery
    pen.textAlign = "left";
    text(now.time, 52, 54, "600 25px");
    for (const radius of [17, 11, 5]) stroke(`M${388 - radius * 0.72} ${53 - radius * 0.7}a${radius} ${radius} 0 0 1 ${radius * 1.44} 0`, "#fff", 4);
    box(406, 36, 40, 20, "#fff", 6);
    box(448, 42, 3, 8, "#fff", 1);
    pen.textAlign = "center";
    text("80", 426, 52, "700 15px", "#111");

    // to do
    box(col(0), row(0), WIDGET, WIDGET, "rgba(34,35,42,.92)", 30);
    box(col(0), row(0) + 96, WIDGET, WIDGET - 96, "rgba(68,69,78,.92)", [0, 0, 30, 30] as unknown as number);
    pen.textAlign = "left";
    text("😎", col(0) + 16, row(0) + 106, "400 34px");
    text("Daily Todo", col(0) + 16, row(0) + 140, "700 22px");

    tile(2, 0, () => {
      pen.textAlign = "center";
      text(now.weekday, 38, 23, "600 17px", "#ff5a52");
      text(String(Number(now.day)), 38, 62, "400 42px");
    });
    tile(3, 0, () => {
      dot(38, 38, 28, "#8d929c");
      dot(38, 38, 23, "#0b0d14");
      dot(38, 38, 14, "#1d2b55");
      dot(33, 31, 6, "#cfe0ff");
    });
    tile(2, 1, () => {
      box(0, 0, ICON, 26, "#ffd60a", [18, 18, 0, 0] as unknown as number);
      for (const y of [42, 54, 66]) stroke(`M10 ${y}h56`, "#8b8d95", 2);
    });
    tile(3, 1, () => ["#0a84ff", "#ff453a", "#ff9f0a"].forEach((color, i) => {
      dot(17, 18 + i * 20, 6.5, color);
      stroke(`M31 ${18 + i * 20}h33`, "#8b8d95", 3);
    }));
    tile(0, 2, () => {
      for (let i = 0; i < 12; i++) {
        const turn = (i * Math.PI) / 6;
        stroke(`M${38 + Math.sin(turn) * 30} ${38 - Math.cos(turn) * 30}L${38 + Math.sin(turn) * 33} ${38 - Math.cos(turn) * 33}`, "#fff", 2.5);
      }
      const [hours, minutes] = [Number(now.hour) % 12, Number(now.minute)];
      const hand = (turns: number, long: number, width: number) => stroke(`M38 38L${38 + Math.sin(turns * Math.PI * 2) * long} ${38 - Math.cos(turns * Math.PI * 2) * long}`, "#fff", width);
      hand((hours + minutes / 60) / 12, 18, 5);
      hand(minutes / 60, 27, 3.5);
      dot(38, 38, 4, "#ff9f0a");
    });
    tile(1, 2, () => {
      ["#32ade6", "#ff9f0a", "#30d158"].forEach((color, i) => box(68, 4 + i * 23, 8, 22, color, 3));
      dot(36, 38, 25, "#9a9ca6");
      dot(36, 30, 9, "#fff");
      pen.beginPath();
      pen.ellipse(36, 52, 16, 10, 0, 0, Math.PI * 2);
      pen.fill();
    });
    tile(0, 3, () => {
      for (let i = 0; i < 8; i++) {
        pen.save();
        pen.translate(38, 38);
        pen.rotate((i * Math.PI) / 4);
        pen.globalAlpha = 0.85;
        box(-9, -32, 18, 28, `hsl(${i * 45} 90% 58%)`, 9);
        pen.restore();
      }
    });
    tile(1, 3, () => stroke("M25 19q-7 4-5 12q7 20 26 27q9 2 11-6l-12-7l-6 6q-9-4-13-14l6-5z", "#30d158", 7));

    // a picture of nowhere in particular
    pen.save();
    pen.beginPath();
    pen.roundRect(col(2), row(2), WIDGET, WIDGET, 30);
    pen.clip();
    const sky = pen.createLinearGradient(0, row(2), 0, row(2) + WIDGET);
    sky.addColorStop(0, "#7fb6e8");
    sky.addColorStop(0.55, "#ffd2a1");
    sky.addColorStop(0.56, "#3d6f9c");
    sky.addColorStop(1, "#1d3550");
    box(col(2), row(2), WIDGET, WIDGET, sky, 0);
    dot(col(2) + 124, row(2) + 78, 24, "#fff1c2");
    pen.fillStyle = "#2e5a48";
    pen.fill(new Path2D(`M${col(2)} ${row(2) + 104}q40-44 86 0z`));
    pen.textAlign = "left";
    text("Memories", col(2) + 14, row(2) + 158, "700 20px");
    text("Today", col(2) + 14, row(2) + 176, "600 14px");
    pen.restore();

    // the book I am on
    box(col(0), row(4), WIDGET, WIDGET, "#3f8fe0", 30);
    box(col(0) + 16, row(4) + 16, 52, 76, "#14213d", 4);
    pen.textAlign = "center";
    text("MASTERY", col(0) + 42, row(4) + 52, "700 10px", "#ffd60a");
    text("GREENE", col(0) + 42, row(4) + 82, "600 9px");
    pen.textAlign = "right";
    text("kindle", col(0) + WIDGET - 14, row(4) + 30, "600 18px");
    pen.textAlign = "left";
    text("Mastery", col(0) + 16, row(4) + 130, "700 21px");
    text("Robert Greene", col(0) + 16, row(4) + 156, "500 17px");

    socialLinks.forEach(({ icon: name }, i) => {
      const [color, path] = LOGOS[name];
      tile(...(LINKS[i] as [number, number]), () => {
        pen.translate(ICON * 0.2, ICON * 0.2);
        pen.scale((ICON * 0.6) / 24, (ICON * 0.6) / 24);
        pen.fillStyle = "#fff";
        pen.fill(new Path2D(path));
      }, color);
    });

    box(196, 828, 92, 34, "rgba(255,255,255,.2)", 17);
    stroke("M218 844a6 6 0 1 0 12 0a6 6 0 1 0-12 0M229 849l5 5", "#fff", 2.5);
    pen.textAlign = "left";
    text("Search", 238, 851, "500 17px");
    box(26, 872, 432, 108, "rgba(255,255,255,0.22)", 40);
    pen.save();
    pen.translate(0, 888 - row(0));
    tile(0, 0, () => {
      pen.textAlign = "center";
      text("</>", 38, 50, "800 32px");
    });
    tile(1, 0, () => {
      dot(38, 38, 30, "#2b8ff0");
      pen.fillStyle = "#ff453a";
      pen.fill(new Path2D("M58 18L43 43L33 33z"));
      pen.fillStyle = "#fff";
      pen.fill(new Path2D("M18 58L33 33L43 43z"));
    });
    tile(2, 0, () => {
      pen.fillStyle = "#3bdc62";
      pen.beginPath();
      pen.ellipse(38, 35, 29, 24, 0, 0, Math.PI * 2);
      pen.fill();
      pen.fill(new Path2D("M19 49q0 11-7 16q14 0 21-8z"));
    });
    tile(3, 0, () => {
      dot(38, 38, 29, "#ff2d3f");
      stroke("M38 22a16 16 0 1 0 .1 0", "#fff", 3);
      pen.fillStyle = "#fff";
      pen.fill(new Path2D("M33 29l15 9l-15 9z"));
    });
    pen.restore();
  });
