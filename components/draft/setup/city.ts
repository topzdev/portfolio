import { MathUtils } from "three";
import { dice, noise } from "./room";
import { HORIZON, TALL, WIDE, ZOOM } from "./window";

const { clamp, lerp, smoothstep } = MathUtils;

/* What is outside my window: small roofs in every colour, trees, a river with a bridge, and towers, under a cloudy sky. The town is made up: it must not show where I live.
   It is one picture drawn in code, laid out in metres (x to the right, d away from the window) and seen from high up. This file is only downloaded when the glass comes into the picture. */
const UP = 110;

type Pen = CanvasRenderingContext2D;
type Point = [number, number];
const across = (x: number, d: number) => WIDE / 2 + (x * ZOOM) / d;
const down = (d: number, high = 0) => HORIZON + ((UP - high) * ZOOM) / d;

/** What stands in its own place, in pixels of the picture: its left and right side, its top and its foot, and its colour. */
type Placed = [left: number, right: number, top: number, foot: number, wall: string];
const PLACED: Placed[] = [
  // two on their own at the left
  [148, 196, 668, 790, "#b9a58c"], [342, 372, 690, 764, "#7c8ea0"],
  // the middle of the town
  [628, 662, 640, 752, "#8fa3b5"], [672, 728, 676, 786, "#e0ddd4"], [716, 744, 612, 748, "#56677c"], [752, 800, 648, 770, "#a7adb3"], [806, 830, 628, 744, "#74879b"], [822, 878, 694, 800, "#c9b79d"], [884, 912, 664, 752, "#66788c"], [930, 972, 704, 778, "#dfe2e2"],
  [560, 600, 712, 782, "#8a7f78"], [770, 812, 752, 822, "#dcd8cc"],
  // this side of the water
  [1172, 1204, 700, 790, "#cfd3d6"], [1318, 1366, 716, 836, "#9aa6ae"],
  // across the water
  [1396, 1420, 662, 730, "#6f8194"], [1428, 1462, 684, 738, "#d5cdbd"], [1716, 1750, 650, 764, "#7e90a3"], [1758, 1806, 690, 782, "#e3e1da"], [1822, 1846, 672, 770, "#5f7186"], [1930, 1972, 706, 812, "#bfa98e"],
];
/** The two banks of the river, from where it comes into sight in the middle to the right edge. */
const FAR_BANK: Point[] = [[1128, 704], [1180, 715], [1290, 731], [1420, 744], [1560, 764], [1680, 793], [1800, 836], [1920, 872], [2060, 896]];
const NEAR_BANK: Point[] = [[1128, 709], [1190, 731], [1290, 757], [1400, 779], [1520, 808], [1620, 848], [1730, 908], [1860, 962], [2060, 1004]];
const along = (bank: Point[], x: number) => {
  const next = Math.max(1, bank.findIndex(([end]) => end > x)), [from, to] = [bank[next - 1], bank[next]];
  return lerp(from[1], to[1], (x - from[0]) / (to[0] - from[0]));
};
/** How many pixels a spot is from the water, up or down; less than nothing is in it. */
const shore = (x: number, y: number) => x < 1128 ? Infinity : Math.max(along(FAR_BANK, Math.min(x, 2059)) - y, y - along(NEAR_BANK, Math.min(x, 2059)));
/** How far away a spot of the ground is that lies this low in the picture. */
const away = (y: number) => (UP * ZOOM) / (y - HORIZON);

/** Draws the town. It stops at every `yield`, so that the page can go on in between. */
export function* drawCity(pen: Pen, night: boolean): Generator<void> {
  const luck = dice(41), spark = dice(17); // lights have their own dice, so day and night show the same town
  const pick = <T,>(list: T[], roll = luck) => list[Math.floor(roll() * list.length)];
  const fill = (color: string, points: Point[]) => {
    pen.fillStyle = color;
    pen.beginPath();
    for (const [x, y] of points) pen.lineTo(x, y);
    pen.fill();
  };
  const fade = (top: number, bottom: number, colors: string[]) => {
    const wash = pen.createLinearGradient(0, top, 0, bottom);
    colors.forEach((color, i) => wash.addColorStop(i / (colors.length - 1), color));
    pen.fillStyle = wash;
    pen.fillRect(0, top, WIDE, bottom - top);
  };
  /** The same colour, lighter or darker. */
  const tint = (hex: string, light: number) => `rgb(${[1, 3, 5].map((i) => Math.min(255, parseInt(hex.slice(i, i + 2), 16) * light) | 0).join()})`;

  const WHITE = "226,238,232", WARM = "255,196,112";
  // One soft spot of each colour, stamped wherever a light shines.
  const spots = Object.fromEntries((night ? [WHITE, WARM] : []).map((color) => {
    const spot = document.createElement("canvas");
    spot.width = spot.height = 64;
    const brush = spot.getContext("2d")!, shine = brush.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [stop, strength] of [[0, 1], [0.22, 0.36], [1, 0]]) shine.addColorStop(stop, `rgba(${color},${strength})`);
    brush.fillStyle = shine;
    brush.fillRect(0, 0, 64, 64);
    return [color, spot];
  }));
  const glow = (x: number, y: number, size: number, color: string, strength: number) => {
    if (!night) return;
    pen.globalCompositeOperation = "lighter";
    pen.globalAlpha = strength;
    pen.drawImage(spots[color], x - size, y - size, size * 2, size * 2);
    pen.globalAlpha = 1;
    pen.globalCompositeOperation = "source-over";
  };

  /* The sky: heavy cloud with thinner patches, and a pale strip over the horizon. */
  const clouds = document.createElement("canvas");
  Object.assign(clouds, { width: WIDE / 4, height: HORIZON / 4 });
  const cloudPen = clouds.getContext("2d")!, image = cloudPen.createImageData(clouds.width, clouds.height);
  const [thick, thin, low] = night ? [[17, 21, 31], [44, 50, 64], [84, 76, 72]] : [[137, 148, 169], [206, 214, 226], [241, 233, 212]];
  for (let y = 0, i = 0; y < clouds.height; y++) {
    const fall = y / clouds.height, near = 1 / (1.22 - fall);
    for (let x = 0; x < clouds.width; x++, i += 4) {
      const u = (x / clouds.width - 0.5) * 7 * near ** 0.4 + 90, v = near * 3 + x * 0.003;
      const bend = noise(u * 0.9 + 5, v * 1.2) * 1.8;
      let mass = 0;
      for (let size = 1, weight = 0.5; weight > 0.05; size *= 2.1, weight /= 2) mass += noise(u * size + bend, v * size * 1.6 + size * 9) * weight;
      const light = clamp(smoothstep(mass, 0.24, 0.72) * 0.8 + fall * 0.3 + (noise(u * 5, v * 7) - 0.5) * 0.14, 0, 1);
      const pale = smoothstep(fall, 0.76, 1) * (0.45 + noise(u * 0.7, 3.5) * 0.55);
      for (let c = 0; c < 3; c++) image.data[i + c] = lerp(lerp(thick[c], thin[c], light), low[c], pale);
      image.data[i + 3] = 255;
    }
    if (y % 24 === 0) yield;
  }
  cloudPen.putImageData(image, 0, 0);
  pen.imageSmoothingQuality = "high";
  pen.drawImage(clouds, 0, 0, WIDE, HORIZON + 4);

  /* The land, and low rows of far towers that get darker as they come nearer. */
  fade(HORIZON, TALL, night ? ["#23293a", "#121720", "#0b0e13", "#090b0e"] : ["#aeb9c2", "#8f9a98", "#6f7a72", "#5c665e"]);
  const rows: [string, number, number][] = night ? [["#2a3040", 300, 15], ["#1f2533", 170, 26], ["#181d29", 70, 40]] : [["#adb7c4", 300, 15], ["#97a4b3", 170, 26], ["#7f8d9d", 70, 40]];
  for (const [tone, count, tallest] of rows) for (let i = 0; i < count; i++) {
    const x = luck() * WIDE, wide = 3 + luck() * tallest * 0.4;
    // They stand in groups, like the middle of a town.
    const high = 2 + tallest * smoothstep(noise(x / 120 + 40, tallest), 0.42, 0.95) * (0.4 + luck() * 0.8), foot = HORIZON + 2 + (tallest - 15) * 0.35;
    pen.fillStyle = tone;
    pen.fillRect(x, foot - high, wide, high + 4);
    if (night) for (let k = 0; k < (high * wide) / 30; k++) {
      pen.fillStyle = `rgba(${pick([WHITE, WARM, WARM], spark)},${0.2 + spark() * 0.6})`;
      pen.fillRect(x + spark() * wide, foot - spark() * high, 1.4, 1.4);
    }
  }
  yield;

  const FAR = 4200, NEAR = 122;
  const wash = pen.createLinearGradient(0, 704, 0, 1004);
  (night ? ["#323a4a", "#1a202b"] : ["#d3d7d6", "#93988c"]).forEach((color, i) => wash.addColorStop(i, color));
  pen.fillStyle = wash;
  pen.beginPath();
  for (const [x, y] of [...FAR_BANK, ...NEAR_BANK.toReversed()]) pen.lineTo(x, y);
  pen.fill();

  const roofs = night ? ["#1b1c21", "#201d1f", "#171b1d", "#1d2024", "#141619"]
    : ["#9c4f48", "#87443f", "#ad6f5c", "#5a8c7d", "#789f92", "#4b7469", "#8b9296", "#aab0b1", "#77706b", "#c9c6bd", "#66737e", "#4c74a8"];
  const walls = night ? ["#101216", "#14151a", "#121519"] : ["#d8d2c4", "#c3c4bf", "#cdb9a2", "#b7c3bd", "#e2ded4", "#a9a49b"];
  const trees = night ? ["#0a0f0d", "#0d1311", "#080c0b"] : ["#3f5a3e", "#4b6847", "#34503a", "#587350"];
  const shade = (hex: string) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.22 + 8).toString(16).padStart(2, "0")).join("")}`; // a wall at night
  const lit = () => `rgba(${spark() < 0.75 ? "255,206,130" : WHITE},${0.4 + spark() * 0.6})`;

  const tree = (x: number, d: number, size: number) => {
    const [middle, foot, wide] = [across(x, d), down(d), (size * ZOOM) / d];
    const tone = pick(trees);
    for (const [part, light] of [[1, 0.78], [0.72, 1.06]]) {
      pen.fillStyle = tint(tone, light);
      pen.beginPath();
      for (let k = 0; k < 4; k++) pen.ellipse(middle + (luck() - 0.5) * wide * 0.8, foot - wide * (0.3 + luck() * 0.4) - (1 - part) * wide * 0.3, wide * 0.36 * part, wide * 0.3 * part, 0, 0, 7);
      pen.fill();
    }
  };

  /** A house or a tower: a box that stands a little turned, with the walls that face the window, its windows, and a flat or a pointed roof. */
  const house = (x: number, d: number, wide: number, deep: number, high: number, turn: number, roof: string, wall: string, share: number, storey = 3.2, pointed = high <= 24 && spark() >= 0.3) => {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const spot = (along: number, back: number, up: number): Point => {
      const far = d + (along * s + back * c) * 0.9;
      return [across(x + along * c - back * s, far), down(far, up)];
    };
    const [w, b] = [wide / 2, deep / 2], size = ZOOM / d;
    // Its left or its right wall is in sight, by where it stands and how it is turned.
    const side = Math.sign(-(x * c + d * s)) || 1;
    const faces: [Point, Point, Point, Point, number, number][] = [
      [spot(side * w, b, high), spot(side * w, -b, high), spot(side * w, -b, 0), spot(side * w, b, 0), 0.72, deep],
      [spot(-w, -b, high), spot(w, -b, high), spot(w, -b, 0), spot(-w, -b, 0), 1, wide],
    ];
    for (const [a, e, f, g, light, long] of faces) {
      fill(tint(wall, light), [a, e, f, g]);
      if (storey * size < 4) continue;
      const floors = Math.floor(high / storey), bays = Math.max(1, Math.round(long / 3.4));
      for (let i = 0; i < floors; i++) for (let k = 0; k < bays; k++) {
        const on = night && spark() < share;
        if (night && !on) continue;
        pen.fillStyle = on ? lit() : "rgba(52,62,70,0.62)";
        const [u, v] = [(k + 0.24) / bays, (i + 0.25) / floors], [du, dv] = [0.52 / bays, 0.5 / floors];
        const [left, right] = [lerp(a[0], e[0], u), lerp(a[0], e[0], u + du)];
        const top = lerp(a[1], e[1], u), foot = lerp(g[1], f[1], u);
        pen.fillRect(Math.min(left, right), lerp(top, foot, v), Math.abs(right - left), (foot - top) * dv);
      }
    }
    if (!pointed) { // flat, with an edge and what stands on it
      fill(roof, [spot(-w, -b, high), spot(w, -b, high), spot(w, b, high), spot(-w, b, high)]);
      if (high > 24) fill(tint(wall, 0.86), [spot(-w * 0.4, 0, high + 4), spot(w * 0.3, 0, high + 4), spot(w * 0.3, 0, high), spot(-w * 0.4, 0, high)]);
      return;
    }
    const rise = high + Math.min(deep, wide) * 0.24;
    fill(tint(roof, 0.8), [spot(-w * 1.05, b, high), spot(w * 1.05, b, high), spot(w * 1.05, 0, rise), spot(-w * 1.05, 0, rise)]);
    fill(tint(roof, 1.04), [spot(-w * 1.05, -b * 1.1, high), spot(w * 1.05, -b * 1.1, high), spot(w * 1.05, 0, rise), spot(-w * 1.05, 0, rise)]);
  };

  const dim = (color: string) => night ? shade(color) : color;
  const bridge = () => {
    const [from, to]: Point[] = [[1668, 774], [1494, 812]];
    const deck = (share: number): Point => [lerp(from[0], to[0], share), lerp(from[1], to[1], share) - Math.sin(share * Math.PI) * 9];
    const shares = Array.from({ length: 13 }, (_, i) => i / 12), strip = (top: number, foot: number) => [...shares.map((s): Point => [deck(s)[0], deck(s)[1] + top]), ...shares.toReversed().map((s): Point => [deck(s)[0], deck(s)[1] + foot])];
    for (const share of [0.3, 0.52, 0.74]) fill(dim("#85888a"), [[deck(share)[0] - 3, deck(share)[1]], [deck(share)[0] + 3, deck(share)[1]], [deck(share)[0] + 3, deck(share)[1] + 17], [deck(share)[0] - 3, deck(share)[1] + 17]]);
    fill(dim("#d2d4d1"), strip(0, 6));
    fill(dim("#5c6063"), strip(6, 9));
    for (let share = 0.04; share < 1; share += 0.13) glow(deck(share)[0], deck(share)[1], 9, WARM, 0.95);
  };
  const towers = ([[away(822), bridge], ...PLACED.map(([left, right, top, foot, wall]): [number, () => void] => {
    const d = away(foot), size = ZOOM / d, wide = (right - left) / size;
    // Seen from this far, one row of windows stands for a few.
    return [d, () => {
      house(((left + right) / 2 - WIDE / 2) / size, d, wide * 0.9, wide * 0.42, UP - (top - HORIZON) / size, 0.2, dim("#a3a6a6"), dim(wall), 0.3, Math.max(3.2, 5 / size), false);
      if (night && top < 672) glow((left + right) / 2, top - 2, 8, WHITE, 0.7);
    }];
  })] as [number, () => void][]).sort((a, b) => b[0] - a[0]);

  for (let d = FAR, row = 0; d > NEAR; row++) {
    const deep = Math.max(9, d * 0.036), next = d - deep;
    while (towers.length && towers[0][0] > d) towers.shift()![1]();
    const reach = (d * WIDE) / 2 / ZOOM + 20;
    // Whole blocks are turned the same way, with an alley between some of them.
    for (let x = -reach + luck() * 8; x < reach;) {
      const wide = Math.max(7, d * 0.0115) * (0.75 + luck() * 0.8), here = x + wide / 2, far = d - luck() * deep * 0.6, size = ZOOM / far;
      const block = noise(here / 60 + 100, d / 60 + 50), green = noise(here / 55 + 30, d / 70 + 9), bank = shore(across(here, far), down(far)) / size;
      x += wide + (luck() < 0.12 ? wide * 0.7 : luck() * 1.5);
      if (bank < 1.5) continue;
      if (bank < 7 ? luck() < 0.6 : luck() < 0.05 + 0.75 * smoothstep(green, 0.62, 0.8)) {
        tree(here, far, wide * (0.9 + luck() * 0.5));
        continue;
      }
      const high = 4 + luck() * 6 + (luck() < 0.035 && d > 260 ? 8 + luck() * 8 : 0);
      if (d > 1300) { // too far off to see more than a wall and a roof
        const [left, top, foot] = [across(here - wide / 2, far), down(far, high), down(far)], width = wide * size;
        pen.fillStyle = pick(walls);
        pen.fillRect(left, top, width, foot - top);
        pen.fillStyle = pick(roofs);
        pen.fillRect(left, top - 1.2, width, 1.8);
      } else house(here, far, wide, Math.min(deep * 1.1, wide * (0.8 + luck() * 0.5)), high, (block - 0.5) * 1.5, pick(roofs), pick(walls), 0.24);
      if (!night) continue;
      const [lampX, lampY] = [across(here + wide / 2, far), down(far, 3)];
      if (spark() < 0.42) glow(lampX, lampY, clamp(9000 / d, 5, 54), pick([WARM, WARM, WHITE], spark), 0.5 + spark() * 0.5);
      if (spark() < 0.6) {
        pen.fillStyle = lit();
        pen.fillRect(lampX, lampY, clamp(420 / d, 1.1, 3), clamp(420 / d, 1.1, 3));
      }
    }
    // Haze lies over what is far. Not at every row: colours have whole numbers, and very thin layers would round to a false blue.
    if (d > 380 && row % 7 === 0) {
      const [mist, strength] = night ? ["50,54,64", 0.08] : ["180,190,200", 0.1], veil = pen.createLinearGradient(0, HORIZON - 70, 0, HORIZON + 30);
      veil.addColorStop(0, `rgba(${mist},0)`); // no hard edge across the towers
      veil.addColorStop(1, `rgba(${mist},${strength})`);
      pen.fillStyle = veil;
      pen.fillRect(0, HORIZON - 70, WIDE, down(d) - HORIZON + 70);
    }
    d = next;
    if (d < 1300 || row % 6 === 0) yield;
  }
  // Glass and cloud take some colour out of it.
  fade(HORIZON, TALL, night ? ["rgba(16,20,32,0.04)", "rgba(10,14,22,0.12)"] : ["rgba(150,164,180,0.1)", "rgba(60,76,84,0.14)"]);
}
