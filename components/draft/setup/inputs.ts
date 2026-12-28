import {
  BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, Group, LatheGeometry, Matrix4, Mesh, MeshPhysicalMaterial, Path, RepeatWrapping, Shape, ShapeGeometry, Vector2, Vector3,
  MeshLambertMaterial,
  type Material, type MeshStandardMaterial, type Texture,
} from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { at, block, join, paint, picture, type Item } from "./kit";
import { addLedColor, lit } from "./rgb";

/* The things under the owner's hands: keyboard, mouse, phone on its stand and gamepad. */

const MM = 0.001;

// ---------- Shapes shared by the four items ----------

/** A smooth skin through rows of points; it faces (next row) x (next point). `wrap` closes each row into a ring. */
function skin(rows: Vector3[][], wrap: boolean, uv: (point: Vector3) => [number, number]) {
  const across = rows[0].length;
  const index: number[] = [];
  for (let i = 0; i < rows.length - 1; i++) {
    for (let j = 0; j < (wrap ? across : across - 1); j++) {
      const a = i * across + j, b = i * across + ((j + 1) % across);
      index.push(a, a + across, b + across, a, b + across, b);
    }
  }
  const points = rows.flat();
  const shape = new BufferGeometry().setFromPoints(points);
  shape.setAttribute("uv", new Float32BufferAttribute(points.flatMap(uv), 2));
  shape.setIndex(index);
  shape.computeVertexNormals();
  return shape;
}

/** Leaning the projection by height keeps the fine grain from streaking down steep sides. */
const grainUv = (p: Vector3): [number, number] => [(p.x + p.y * 0.7) * 40, (p.z + p.y * 0.7) * 40];

/** Fine speckle for moulded plastic and powder coat. */
const grain = () => {
  const texture = picture(256, 256, (pen, width, height) => {
    const pixels = pen.createImageData(width, height);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const n = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
      pixels.data.fill(110 + n * 90, i, i + 3);
      pixels.data[i + 3] = 255;
    }
    pen.putImageData(pixels, 0, 0);
  });
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
};

/** Traces a rounded rectangle around (x, y). */
function rounded<T extends Path>(path: T, width: number, height: number, radius: number, x = 0, y = 0): T {
  const w = width / 2, h = height / 2;
  path.absarc(x + w - radius, y + h - radius, radius, 0, Math.PI / 2, false);
  path.absarc(x - w + radius, y + h - radius, radius, Math.PI / 2, Math.PI, false);
  path.absarc(x - w + radius, y - h + radius, radius, Math.PI, Math.PI * 1.5, false);
  path.absarc(x + w - radius, y - h + radius, radius, Math.PI * 1.5, Math.PI * 2, false);
  path.closePath();
  return path;
}

/** A sheet cut to `shape`, from z=0 to z=thick, with bevelled edges that stay inside the outline and smooth curves. */
const sheet = (shape: Shape, thick: number, material: Material, bevel = 0.4 * MM) =>
  new Mesh(
    toCreasedNormals(new ExtrudeGeometry(shape, {
      depth: thick - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 8,
    }).translate(0, 0, bevel), 0.35),
    material,
  );

/** A turned part from [radius, height] pairs in mm, bottom to top. */
const turned = (profile: [number, number][], material: Material, segments = 36) =>
  new Mesh(new LatheGeometry(profile.map(([r, y]) => new Vector2(r * MM, y * MM)), segments), material);

// ---------- Keyboard ----------

const UNIT = 19.05 * MM;
const LEGEND = "#dfe3ff", SECOND = "#d8cf52", DIM = "#5d7fb5";

type Tone = "dark" | "light" | "esc";
/** Width in key units, main legend, small legend in the lower half, tone. Names starting with # are icons. */
type Key = [width: number, main: string, small?: string, tone?: Tone];

const plain = (letters: string): Key[] => [...letters].map((letter) => [1, letter]);
const ROWS: Key[][] = [
  [
    [1, "esc", "", "esc"], [1, "1 !", "#sun F1"], [1, "2 @", "#sun F2"], [1, "3 #", "#tasks F3"], [1, "4 $", "#apps F4"],
    [1, "5 %", "#dawn F5", "light"], [1, "6 ^", "#dawn F6", "light"], [1, "7 &", "#back F7", "light"], [1, "8 *", "#play F8", "light"],
    [1, "9 (", "#next F9", "light"], [1, "0 )", "#mute F10"], [1, "- _", "#quiet F11"], [1, "= +", "#loud F12"],
    [2, "#erase", "", "light"], [1, "#bulb", "", "light"],
  ],
  [
    [1.5, "tab", "", "light"], [1, "Q", "#radio"], [1, "W", "#radio"], [1, "E", "#radio"], ...plain("RTYUIO"),
    [1, "P", "insert"], [1, "[ {", "del"], [1, "] }", "end"], [1.5, "\\ |", "", "light"], [1, "home", "", "light"],
  ],
  [[1.75, "caps", "", "light"], ...plain("ASDFGHJKL"), [1, "; :"], [1, "' \""], [2.25, "#enter", "", "light"], [1, "page/up", "", "light"]],
  [
    [2.25, "shift", "", "light"], ...plain("ZXCVBNM"), [1, ", <"], [1, ". >"], [1, "/ ?"], [1.75, "shift", "", "light"], [1, "#up"],
    [1, "page/down", "", "light"],
  ],
  [
    [1.25, "control", "", "light"], [1.25, "#win", "", "light"], [1.25, "alt", "", "light"], [6.25, "#bar"], [1, "ctrl", "", "light"],
    [1, "fn1", "", "light"], [1, "fn2", "", "light"], [1, "#left"], [1, "#down"], [1, "#right"],
  ],
];
/** Cap height and lean per row: like the real caps, the rows curve around the fingers. */
const SCULPT = [[11.2, 7], [9.6, 4], [8.8, 0], [9.2, -4], [9.2, -5]];

/** Icons as strokes in a 16 x 16 box. */
const ICONS: Record<string, string> = {
  sun: "M5 8a3 3 0 1 0 6 0a3 3 0 1 0-6 0M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.5 1.5M11.5 11.5l1.5 1.5M3 13l1.5-1.5M11.5 4.5l1.5-1.5",
  tasks: "M1 3h6v4h-6zM3 10h4v4h-4zM10 5h5v7h-5z",
  apps: "M1 3h3v3h-3zM6.5 3h3v3h-3zM12 3h3v3h-3zM1 10h3v3h-3zM6.5 10h3v3h-3zM12 10h3v3h-3z",
  dawn: "M1 12h14M4 9l-2-2M8 8v-4M12 9l2-2",
  back: "M8 4v8l-6-4zM15 4v8l-6-4z",
  play: "M2 4v8l6-4zM11 4v8M14 4v8",
  next: "M2 4v8l6-4zM9 4v8l6-4z",
  mute: "M4 6h3l4-3v10l-4-3h-3z",
  quiet: "M2 6h3l4-3v10l-4-3h-3zM12 6v4",
  loud: "M1 6h3l4-3v10l-4-3h-3zM11 6v4M14 4v8",
  radio: "M4 5l8 6l-4 4v-14l4 4l-8 6",
  bulb: "M6 11c0-2-2-3-2-5.500a4 4 0 0 1 8 0c0 2.500-2 3.500-2 5.500zM6.500 14h3M8 11v-4",
  erase: "M-3 8h22M1 4l-4 4l4 4",
  enter: "M19 3v5h-22M1 4l-4 4l4 4",
  win: "M2 2h5v5h-5zM9 2h5v5h-5zM2 9h5v5h-5zM9 9h5v5h-5z",
  up: "M3 10l5-5l5 5",
  down: "M3 5l5 5l5-5",
  left: "M10 3l-5 5l5 5",
  right: "M5 3l5 5l-5 5",
  bar: "M-12 8h40",
};

const ATLAS = 1024;
const PX = 6400; // atlas pixels per metre of key top
const RIM = 6; // a cell's outer pixels cover the sides of the cap
/** Flat size of a cap's top, given its width in key units. */
const topOf = (width: number) => [width * UNIT - 6.2 * MM, 14.2 * MM];
type Cell = { key: Key; x: number; y: number; w: number; h: number };

/** One spot in the atlas per key, filled line by line. */
function layCells() {
  let x = 0, y = 0;
  return ROWS.map((row) =>
    row.map((key): Cell => {
      // The space bar only needs room for its little line.
      const [w, h] = topOf(Math.min(key[0], 2.25)).map((size) => Math.round(size * PX) + RIM * 2);
      if (x + w > ATLAS) (x = 0), (y += h);
      x += w;
      return { key, x: x - w, y, w, h };
    }),
  );
}

/** How far up the side of a cap the light from between the keys reaches. */
const HEM = 7 * MM;

/** Lets the foot of every cap catch the RGB under it. `foot` is the height of the caps' lower edge at z=0, falling by `slope` towards the front. */
function hemmed(material: MeshStandardMaterial, foot: number, slope: number) {
  material.onBeforeCompile = (shader) => {
    addLedColor(shader);
    Object.assign(shader.uniforms, { foot: { value: foot }, slope: { value: slope } });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float foot, slope; varying float vUp;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvUp = position.y + position.z * slope - foot;");
    // `emissive` is white times its strength, so this goes out with the legends when the PC is off.
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vUp;")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        totalEmissiveRadiance += ledAt(vPlace) * emissive * 0.35 * pow(clamp(1. - vUp / ${HEM.toFixed(4)}, 0., 1.), 2.);`);
  };
  return material;
}

/** The key tops; `glow` draws only what the backlight shows of them: the legends, in their own colours. */
const drawCaps = (cells: Cell[], glow: boolean) =>
  picture(ATLAS, ATLAS, (pen) => {
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.lineCap = pen.lineJoin = "round";
    for (const { key: [, main, small = "", tone = "dark"], x, y, w, h } of cells) {
      pen.fillStyle = glow ? "#000" : { dark: "#33363b", light: "#53575c", esc: "#ee4a1c" }[tone];
      pen.fillRect(x, y, w, h);
      const mark = (text: string, cx: number, cy: number, size: number, color: string) => {
        pen.fillStyle = pen.strokeStyle = color;
        if (!text.startsWith("#")) {
          pen.font = `400 ${size}px "Segoe UI", "Helvetica Neue", Arial, sans-serif`;
          return pen.fillText(text, cx, cy);
        }
        pen.save();
        pen.translate(cx - size / 2, cy - size / 2);
        pen.scale(size / 16, size / 16);
        pen.lineWidth = 1.5;
        pen.stroke(new Path2D(ICONS[text.slice(1)]));
        pen.restore();
      };
      const middle = x + w / 2;
      if (!glow && (main === "F" || main === "J")) {
        pen.fillStyle = "#4b4f55";
        pen.fillRect(middle - 12, y + h - RIM - 13, 24, 3); // the bar that index fingers feel for
      }
      const light = tone === "esc" ? "#ffc9b0" : LEGEND;
      if (main === "#bar") mark(main, middle, y + h * 0.3, 16, light);
      else main.split("/").forEach((line, i, all) => {
        const pair = all.length > 1 && all[1] !== " ?"; // "/ ?" is a key, not two lines
        if (pair) mark(line, middle, y + 21 + i * 18, 18, light);
        else if (i === 0) mark(main, middle, y + 23, main.length > 3 && !main.startsWith("#") ? 18 : 21, light);
      });
      const [first, second] = small.split(" ");
      if (second) {
        mark(first, x + w * 0.3, y + h * 0.66, 15, SECOND);
        mark(second, x + w * 0.69, y + h * 0.67, 13, DIM);
      } else if (first) mark(first, middle + (first.startsWith("#") ? 14 : 0), y + h * 0.66, first.startsWith("#") ? 15 : 17, SECOND);
    }
  });

/** Points around a rounded rectangle, seen from above and anticlockwise, with extra ones on the long sides for the dish. */
function ring(halfW: number, halfD: number, radius: number): [number, number][] {
  const points: [number, number][] = [];
  const corner = (x: number, z: number, from: number) => {
    for (let i = 0; i < 4; i++) {
      const angle = from + (i / 3) * (Math.PI / 2);
      points.push([x + Math.cos(angle) * radius, z - Math.sin(angle) * radius]);
    }
  };
  const w = halfW - radius, d = halfD - radius;
  corner(w, -d, 0);
  for (const s of [0.6, 0.2, -0.2, -0.6]) points.push([w * s, -halfD]);
  corner(-w, -d, Math.PI / 2);
  points.push([-halfW, 0]);
  corner(-w, d, Math.PI);
  for (const s of [-0.6, -0.2, 0.2, 0.6]) points.push([w * s, halfD]);
  corner(w, d, Math.PI * 1.5);
  points.push([halfW, 0]);
  return points;
}

/** A sculpted cap: straight tapering sides, soft rim, and a top hollowed for the finger. */
function capShape({ key: [width, main], x, y, w, h }: Cell, row: number) {
  const [height, lean] = [SCULPT[row][0] * MM, (SCULPT[row][1] * Math.PI) / 180];
  const [topW, topD] = topOf(width).map((size) => size / 2);
  const baseW = (width * UNIT) / 2 - 0.45 * MM, baseD = UNIT / 2 - 0.45 * MM;
  const space = main === "#bar";
  const layer = (halfW: number, halfD: number, radius: number, level: number, shift: number) =>
    ring(halfW, halfD, radius).map(([px, pz]) => {
      const across = Math.min(1, Math.abs(px) / topW), along = Math.min(1, Math.abs(pz) / topD);
      const hollow = space ? 1.3 * MM * along ** 2 : 0.95 * MM * (1 - across ** 2);
      const rise = level === 0 ? 0 : -pz * Math.tan(-lean) * -1 - hollow;
      return new Vector3(px, level * height + rise, pz + shift);
    });
  const back = -1.3 * MM; // the front face slopes more than the back one
  const inner = (size: number) => layer(topW * size, topD * size, 1.6 * MM * size, 1, back);
  const rows = [
    inner(0.002), inner(0.35), inner(0.7), inner(0.95),
    layer(topW + 0.1 * MM, topD + 0.1 * MM, 1.9 * MM, 0.975, back),
    layer(topW + 0.45 * MM, topD + 0.45 * MM, 2 * MM, 0.9, back),
    layer(baseW, baseD, 1.2 * MM, 0, 0),
  ];
  const cap = skin(rows, true, () => [0, 0]);
  const uv = cap.getAttribute("uv"), position = cap.getAttribute("position");
  for (let i = 0; i < uv.count; i++) {
    const base = i >= uv.count - rows[0].length;
    const spread = (value: number, half: number, size: number) =>
      size / 2 + (base ? Math.sign(value) * (Math.abs(value) / half > 0.85 ? size / 2 - 1 : (Math.abs(value) / half) * (size / 2 - RIM))
        : Math.max(-1, Math.min(1, value / half)) * (size / 2 - RIM));
    const px = x + spread(position.getX(i), base ? baseW : topW, w);
    const py = y + spread(position.getZ(i) - (base ? 0 : back), base ? baseD : topD, h);
    uv.setXY(i, px / ATLAS, 1 - py / ATLAS);
  }
  return cap;
}

/** Keychron K6 with the aluminium frame: 68 keys in 5 rows, RGB light between them, in step with the rest of the room. */
export function createKeyboard(): Item {
  const cells = layCells();
  const width = 317 * MM, depth = 107 * MM, tilt = 0.062;
  const topAt = (z: number) => 26 * MM - z * Math.tan(tilt); // height of the frame's top edge
  const sunk = 3.2 * MM; // the caps start this far under it
  const capPaint = hemmed(paint("#ffffff", 0.52, 0, {
    map: drawCaps(cells.flat(), false), emissiveMap: drawCaps(cells.flat(), true), emissive: "#ffffff",
  }), topAt(0) - sunk, Math.tan(tilt));
  // Grey: only how bright each place is. The colour comes from the room's RGB.
  const lightPaint = lit(paint("#0c0c0e", 0.8, 0, {
    emissive: "#ffffff",
    emissiveMap: picture(512, 160, (pen, width, height) => {
      pen.fillStyle = "#bcbcbc";
      pen.fillRect(0, 0, width, height);
      // Each switch has its lamp at the back of the key.
      ROWS.forEach((row, r) => {
        let x = 0;
        for (const [w] of row) {
          const cx = (x + w / 2) * 32, cy = (r + 0.12) * 32;
          const spot = pen.createRadialGradient(cx, cy, 1, cx, cy, 20);
          spot.addColorStop(0, "#ffffff");
          spot.addColorStop(1, "rgba(255,255,255,0)");
          pen.fillStyle = spot;
          pen.fillRect(cx - 20, cy - 20, 40, 40);
          x += w;
        }
      });
    }),
  }));
  const metal = paint("#34373a", 0.42, 0.55);
  const black = paint("#17181a", 0.62);
  const rubber = paint("#0c0c0d", 0.9);
  const steel = paint("#9a9da0", 0.3, 0.9);

  // The deck is tilted; everything on it is placed flat first.
  const deck = new Group();
  // The frame is four bars with mitred corners, each sloping down a little towards the keys.
  const bar = (long: number, short: number, holeLong: number, holeShort: number, turn: number) => {
    const shape = new Shape(), r = 6 * MM, x = long / 2 - r, y = short / 2 - r;
    shape.moveTo(-holeLong / 2, holeShort / 2);
    shape.lineTo(holeLong / 2, holeShort / 2);
    shape.absarc(x, y, r, Math.PI / 4, Math.PI / 2, false);
    shape.absarc(-x, y, r, Math.PI / 2, Math.PI * 0.75, false);
    shape.closePath();
    const part = sheet(shape, 8 * MM, metal, 0.35 * MM);
    part.geometry.applyMatrix4(new Matrix4().set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0.22, 1, -0.22 * short / 2, 0, 0, 0, 1));
    part.geometry.rotateZ(turn);
    deck.add(at(part, 0, -8 * MM, 0, -Math.PI / 2));
  };
  const holeW = 306.4 * MM, holeD = 97 * MM;
  for (const turn of [0, Math.PI]) {
    bar(width, depth, holeW, holeD, turn);
    bar(depth, width, holeD, holeW, turn + Math.PI / 2);
  }
  deck.add(at(block(306.6 * MM, 1 * MM, 97.2 * MM, lightPaint, 0.1 * MM, 1), 0, -5 * MM, 0));
  ROWS.forEach((row, r) => {
    let x = -8;
    row.forEach(([w], i) => {
      deck.add(at(new Mesh(capShape(cells[r][i], r), capPaint), (x + w / 2) * UNIT, -sunk, (r - 2) * UNIT));
      x += w;
    });
  });
  at(deck, 0, topAt(0), 0, tilt);

  // The tray under the frame: flat on the desk, its top cut to the tilt.
  const tray = sheet(rounded(new Shape(), width - 1.6 * MM, depth - 1.6 * MM, 5.2 * MM), 20 * MM, black, 1.4 * MM);
  tray.geometry.rotateX(-Math.PI / 2);
  const spots = tray.geometry.getAttribute("position");
  for (let i = 0; i < spots.count; i++) {
    const up = spots.getY(i) / (20 * MM), z = spots.getZ(i);
    spots.setY(i, 1.2 * MM + up * (topAt(z) - 8.6 * MM));
  }
  tray.geometry.computeVertexNormals();

  const parts: Mesh[] = [];
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) parts.push(at(block(26 * MM, 1.6 * MM, 6 * MM, rubber, 0.6 * MM), x * 130 * MM, 0.8 * MM, z * 44 * MM));
    parts.push(at(block(34 * MM, 1 * MM, 12 * MM, metal, 0.4 * MM), x * 88 * MM, 1.1 * MM, -40 * MM)); // folded-in feet
  }
  // Left side: charging port and the two mode switches.
  const side = -width / 2 + 0.8 * MM;
  parts.push(at(block(0.6 * MM, 4 * MM, 10 * MM, steel, 1.5 * MM, 3), side, 13 * MM, -36 * MM));
  parts.push(at(block(0.8 * MM, 2.6 * MM, 8.4 * MM, rubber, 1.2 * MM, 3), side, 13 * MM, -36 * MM));
  for (const z of [-18, -4]) {
    parts.push(at(block(0.6 * MM, 3.4 * MM, 9 * MM, rubber, 0.8 * MM), side, 12 * MM, z * MM));
    parts.push(at(block(2 * MM, 2.2 * MM, 3 * MM, metal, 0.5 * MM), side, 12 * MM, (z - 2) * MM));
  }

  const item: Item = join([deck, tray, ...parts]);
  item.userData.power = (on) => {
    capPaint.emissiveIntensity = on ? 0.75 : 0;
    lightPaint.emissiveIntensity = on ? 1.6 : 0;
  };
  item.userData.power(true);
  return item;
}

// ---------- Mouse ----------

const MOUSE = { width: 71 * MM, length: 125 * MM, height: 40 * MM };
const smooth = (from: number, to: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
/** Smooth curve through [place, value] pairs. */
const curve = (stops: [number, number][], x: number) => {
  let value = stops[0][1];
  for (let i = 1; i < stops.length; i++) value += (stops[i][1] - stops[i - 1][1]) * smooth(stops[i - 1][0], stops[i][0], x);
  return value;
};

/** The mouse's outer surface: `u` runs from the left foot over the top to the right foot, `v` from nose to tail. */
function mouseAt(u: number, v: number) {
  // Crowd the rows at both ends, where the shell curves most.
  const along = (1 - Math.cos(Math.PI * v)) / 2;
  const nose = Math.max(0, 1 - along / 0.14), tail = Math.max(0, (along - 0.5) / 0.5);
  const round = (1 - nose ** 2.4) ** (1 / 3.4) * (1 - tail ** 3.4) ** (1 / 2.4);
  const angle = Math.PI * (1 - u);
  const c = Math.cos(angle), s = Math.max(0, Math.sin(angle));
  // The thumb side is hollowed a little more than the other.
  const waist = curve([[0, 0.97], [0.42, c < 0 ? 0.935 : 0.95], [0.78, 1], [1, 0.99]], along);
  // The back is highest in the middle and runs almost straight down to a low nose.
  const ridge = 1 - 0.58 * Math.max(0, 1 - along / 0.55) ** 1.6 - 0.2 * smooth(0.6, 1, along);
  const top = ridge * (1 - 0.2 * nose ** 3) * (1 - tail ** 2.9) ** (1 / 2.1);
  const y = s ** (2 / 2.5);
  const tuck = 1 - 0.13 * (1 - y) ** 2;
  return new Vector3(
    (Math.sign(c) * Math.abs(c) ** (2 / 2.7) * waist * round * tuck * MOUSE.width) / 2,
    1.4 * MM + y * Math.max(0.05, top) * (MOUSE.height - 1.4 * MM),
    (along - 0.5) * MOUSE.length,
  );
}
function mouseNormal(u: number, v: number) {
  // Stay clear of the rims, where the slope cannot be measured.
  const e = 0.003, inside = (x: number) => Math.max(0.005, Math.min(0.995, x));
  const [a, b] = [inside(u), inside(v)];
  const du = mouseAt(a + e, b).sub(mouseAt(a - e, b));
  const dv = mouseAt(a, b + e).sub(mouseAt(a, b - e));
  return dv.cross(du).normalize();
}

type Edges = { u0?: boolean; u1?: boolean; v0?: boolean; v1?: boolean };
/** One panel of the shell. Edges named in `edges` roll inwards, which leaves a real gap to the next panel. */
function panel(place: (a: number, b: number) => [number, number], across: number, along: number, edges: Edges, lift = 0) {
  const steps = (count: number, start?: boolean, end?: boolean) => {
    const list = Array.from({ length: count + 1 }, (_, i) => ({ t: i / count, sink: 0 }));
    const roll = [{ t: 0, sink: 1.5 * MM + lift }, { t: 0.003, sink: 0.35 * MM }, { t: 0.008, sink: 0.08 * MM }, { t: 0.02, sink: 0 }];
    if (start) list.splice(0, 1, ...roll);
    if (end) list.splice(-1, 1, ...roll.map(({ t, sink }) => ({ t: 1 - t, sink })).reverse());
    return list;
  };
  const columns = steps(across, edges.u0, edges.u1), lines = steps(along, edges.v0, edges.v1);
  const normals: (Vector3 | null)[] = [];
  const rows = lines.map((line) =>
    columns.map((column) => {
      const [u, v] = place(column.t, line.t);
      const normal = mouseNormal(u, v), sink = Math.max(line.sink, column.sink);
      normals.push(sink === 0 ? normal : null);
      return mouseAt(u, v).addScaledVector(normal, lift - sink);
    }),
  );
  const shape = skin(rows, false, grainUv);
  // Flat areas take the exact normal of the shell, so neighbouring panels meet without a visible line.
  normals.forEach((n, i) => n && shape.getAttribute("normal").setXYZ(i, n.x, n.y, n.z));
  return shape;
}

/** Logitech G Pro X Superlight in black, nose towards -z. */
export function createMouse(): Item {
  const shell = paint("#1d1d1f", 0.5, 0, { bumpMap: grain(), bumpScale: 0.12 });
  const dark = paint("#050506", 0.85);
  const white = paint("#d9d9d6", 0.4);
  const rubber = paint("#26272a", 0.8);

  const L = 0.255, R = 1 - L; // where the main buttons end at the sides
  const backSeam = (u: number) => 0.47 - 0.35 * (u - 0.5) ** 2; // bows back a little in the middle
  // Half the gap between the buttons: a hairline that opens into a rounded slot around the wheel.
  const gap = (v: number) => 0.0012 + 0.026 * Math.sqrt(Math.max(0, 1 - ((v - 0.295) / 0.085) ** 4));
  const front = (u: number, b: number) => b * backSeam(u);
  const rear = (u: number, b: number) => backSeam(u) + b * (1 - backSeam(u));
  const mix = (from: number, to: number, t: number) => from + (to - from) * t;
  const button = (flip: boolean) => (a: number, b: number): [number, number] => {
    const inner = gap(b * backSeam(0.5));
    const u = flip ? mix(0.5 + inner, R, a) : mix(L, 0.5 - inner, a);
    return [u, front(u, b)];
  };
  const strip = (from: number, to: number, place: typeof front) => (a: number, b: number): [number, number] => {
    const u = mix(from, to, a);
    return [u, place(u, b)];
  };
  // A side button: a slim bar that narrows at its ends.
  const thumb = (from: number, to: number, wide: number) => (a: number, b: number): [number, number] => {
    const half = wide * (1 - Math.abs(b * 2 - 1) ** 6) ** 0.5 + 0.003;
    return [0.2 + (a * 2 - 1) * half - (b - 0.5) * 0.006, mix(from, to, b)];
  };

  const panels = [
    panel(button(false), 14, 64, { u0: true, u1: true, v1: true }),
    panel(button(true), 14, 64, { u0: true, u1: true, v1: true }),
    panel(strip(0, L, front), 12, 28, { u1: true }),
    panel(strip(R, 1, front), 12, 28, { u0: true }),
    panel(strip(0, L, rear), 12, 32, {}),
    panel(strip(L, R, rear), 28, 32, { v0: true }),
    panel(strip(R, 1, rear), 12, 32, {}),
  ].map((shape) => new Mesh(shape, shell));
  const all = { u0: true, u1: true, v0: true, v1: true };
  for (const [from, to] of [[0.38, 0.474], [0.486, 0.585]]) {
    panels.push(new Mesh(panel(thumb(from, to, 0.015), 6, 16, all, 1.1 * MM), shell));
    panels.push(new Mesh(panel(thumb(from - 0.006, to + 0.006, 0.02), 6, 16, {}, 0.12 * MM), dark)); // the groove around it
  }

  // Black lining that closes the gaps from inside, and the flat underside.
  const lining = skin(
    Array.from({ length: 33 }, (_, i) => Array.from({ length: 25 }, (_, j) => {
      const u = 0.02 + (j / 24) * 0.96, v = 0.03 + (i / 32) * 0.94;
      return mouseAt(u, v).addScaledVector(mouseNormal(u, v), -1.4 * MM);
    })), false, grainUv);
  const outline = (u: number) => Array.from({ length: 41 }, (_, i) => mouseAt(u, i / 40)).map((p) => new Vector2(p.x, -p.z));
  const sole = new Mesh(new ExtrudeGeometry(new Shape([...outline(0), ...outline(1).reverse()]), { depth: 0.4 * MM, bevelEnabled: false }), dark);
  at(sole, 0, 1.1 * MM, 0, -Math.PI / 2);

  const wheel = new Group();
  wheel.add(turned([[8.6, -3.4], [9.9, -3.4], [10.4, -3], [10.4, -2.4], [9.9, -2]], white, 40), turned([[9.9, 2], [10.4, 2.4], [10.4, 3], [9.9, 3.4], [8.6, 3.4]], white, 40));
  wheel.add(turned([[0, -3.2], [8.7, -3.2]], rubber), turned([[8.7, 3.2], [0, 3.2]], rubber), turned([[9.9, -2.1], [10.1, -1.8], [10.1, 1.8], [9.9, 2.1]], rubber, 40));
  for (let i = 0; i < 28; i++) {
    const angle = (i / 28) * Math.PI * 2;
    wheel.add(at(block(0.7 * MM, 3.4 * MM, 1.1 * MM, rubber, 0.25 * MM, 1), Math.cos(angle) * 10.1 * MM, 0, Math.sin(angle) * 10.1 * MM, 0, -angle));
  }
  const axle = mouseAt(0.5, 0.297);
  at(wheel, 0, axle.y - 7.2 * MM, axle.z, 0, 0, Math.PI / 2);

  const below = [
    at(block(30 * MM, 1.2 * MM, 7 * MM, white, 3 * MM), 0, 0.6 * MM, -50 * MM),
    at(block(36 * MM, 1.2 * MM, 9 * MM, white, 4 * MM), 0, 0.6 * MM, 47 * MM),
    at(block(11 * MM, 1 * MM, 9 * MM, rubber, 2 * MM), 0, 0.9 * MM, -2 * MM),
  ];
  const port = at(block(9 * MM, 3.2 * MM, 1.6 * MM, dark, 1.4 * MM, 3), 0, 6.5 * MM, mouseAt(0.5, 0.004).z);
  return join([...panels, new Mesh(lining, dark), sole, wheel, port, ...below]);
}

// ---------- Phone ----------

const PHONE = { width: 76.7 * MM, height: 159.9 * MM, thick: 8.25 * MM, radius: 12.5 * MM };

/** iPhone 15 Pro Max in natural titanium, upright on its short edge. `lit` is what its screen shows. */
export function createPhone(lit: Texture): Item {
  const { width, height, thick, radius } = PHONE;
  // Weak reflections, like the coated glass: at this lean a full one would wash the screen out.
  const screen = new MeshPhysicalMaterial({ color: "#050506", roughness: 0.15, specularIntensity: 0.15, emissive: "#ffffff", emissiveMap: lit });
  const titanium = paint("#8d8880", 0.4, 0.75);
  const back = paint("#8a857c", 0.55);
  const glass = paint("#08090c", 0.1, 0.2);
  const dark = paint("#111113", 0.7);
  const middle = height / 2;

  // The band, from the front glass round its soft edge to the back glass.
  const rim = 0.9 * MM;
  const band = [[1, 0.9], [0.95, 0.4], [0.8, 0.06], [0.6, 0], [-0.6, 0], [-0.8, 0.06], [-0.95, 0.4], [-1, 0.9]].map(([z, inset]) =>
    rounded(new Path(), width - inset * 2 * MM, height - inset * 2 * MM, radius - inset * MM, 0, middle).getPoints(5).slice(0, -1)
      .map((p) => new Vector3(p.x, p.y, (z * thick) / 2)));
  const parts: Mesh[] = [new Mesh(skin(band, true, grainUv), titanium)];
  const pane = (material: Material) => {
    const shape = new ShapeGeometry(rounded(new Shape(), width - rim * 2, height - rim * 2, radius - rim, 0, middle), 10);
    const spots = shape.getAttribute("position"), uv = shape.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setXY(i, spots.getX(i) / (width - rim * 2) + 0.5, (spots.getY(i) - rim) / (height - rim * 2));
    return new Mesh(shape, material);
  };
  parts.push(at(pane(screen), 0, 0, thick / 2), at(pane(back), 0, 0, -thick / 2, 0, Math.PI));

  // Action button and volume on the left, side button on the right, given by middle and length.
  for (const [side, y, long] of [[-1, 126, 7.5], [-1, 111, 11.5], [-1, 96.5, 11.5], [1, 106, 18]]) {
    parts.push(at(block(1.2 * MM, long * MM, 3 * MM, titanium, 0.5 * MM), side * (width / 2 - 0.1 * MM), y * MM, 0));
  }
  for (const side of [-1, 1]) {
    for (const y of [17, 143]) parts.push(at(block(0.2 * MM, 1 * MM, 6.2 * MM, back, 0.05 * MM, 1), side * (width / 2 - 0.05 * MM), y * MM, 0)); // antenna lines
    // Speaker holes and a screw on each side of the port.
    for (let i = 0; i < 6; i++) parts.push(at(turned([[0, 0], [0.75, 0], [0.75, 0.2]], dark, 10), side * (11.5 + i * 2.4) * MM, -0.03 * MM, 0));
    parts.push(at(turned([[0, 0], [0.7, 0], [0.7, 0.2]], glass, 10), side * 7 * MM, -0.03 * MM, 0));
  }
  parts.push(at(block(9 * MM, 0.4 * MM, 3.2 * MM, dark, 0.19 * MM), 0, 0.16 * MM, 0));

  // Camera plateau, in the corner that is left when seen from behind.
  const x = 15.2 * MM, y = 136 * MM, face = -thick / 2 - 1.5 * MM;
  parts.push(at(sheet(rounded(new Shape(), 39 * MM, 40 * MM, 11 * MM), 1.6 * MM, back, 0.5 * MM), x, y, -thick / 2 + 0.1 * MM, 0, Math.PI));
  const onBack = (part: Mesh, dx: number, dy: number) => parts.push(at(part, x + dx * MM, y + dy * MM, face, -Math.PI / 2));
  for (const [dx, dy] of [[8.8, 9.2], [8.8, -9.2], [-8.6, 0]]) {
    onBack(turned([[8.2, -0.1], [8.2, 1.5], [7.8, 1.9], [7.2, 1.9], [7, 1.5]], titanium, 40), dx, dy);
    onBack(turned([[7.1, 1.6], [4.6, 1.5], [4.2, 1], [2.6, 0.8], [0, 1.1]], glass, 40), dx, dy);
  }
  onBack(turned([[3, -0.1], [3, 0.15], [0, 0.2]], paint("#e4dcc6", 0.35), 24), -10, 13.5); // flash
  onBack(turned([[3, -0.1], [3, 0.15], [0, 0.2]], glass, 24), -10, -13.5); // depth sensor

  const item: Item = join(parts);
  item.userData.power = (on) => { screen.emissiveIntensity = on ? 0.9 : 0; };
  item.userData.power(true);
  return item;
}

// ---------- Phone stand ----------

/** The folding metal phone stand with the phone in it (`userData.phone`). The foot is turned a little under the plate, as it is on the desk. */
export function createPhoneStand(lit: Texture): Item {
  // No shine: the lamp right behind it would turn any gloss into gold.
  const coat = new MeshLambertMaterial({ color: "#0f1011" });
  const gloss = new MeshLambertMaterial({ color: "#0a0a0b" });
  const steel = paint("#4c4e51", 0.55, 0.1);
  const pad = paint("#666c6d", 0.85);
  const rubber = paint("#0b0b0c", 0.95);

  const base = new Group();
  base.add(at(sheet(rounded(new Shape(), 78 * MM, 92 * MM, 7 * MM), 2.6 * MM, coat, 0.6 * MM), 0, 1 * MM, 0, -Math.PI / 2));
  base.add(at(sheet(rounded(new Shape(), 73 * MM, 87 * MM, 5 * MM), 1.2 * MM, rubber, 0.2 * MM), 0, 0, 0, -Math.PI / 2));
  at(base, 0, 0, 0, 0, -0.3);

  // The turntable: two stepped discs with a pin.
  const turntable = at(turned([
    [23, 0], [23, 3], [22.4, 3.6], [20.6, 3.8], [20.6, 4.6], [22, 4.9], [22, 9], [21.3, 9.8], [15, 10], [14.6, 9.6], [8.4, 9.6], [8, 10], [0, 10],
  ], gloss, 56), 0, 3.4 * MM, 0);
  const pin = at(turned([[6.5, 0], [6.5, 1], [6, 1.5], [0, 1.6]], steel, 32), 0, 13.2 * MM, 0);

  /** A hinge: a barrel between two lugs, with a screw at each end. */
  const hinge = (width: number) => {
    const group = new Group();
    const end = width / 2;
    group.add(turned([[0, -end + 4.4], [4.6, -end + 4.4], [4.6, end - 4.4], [0, end - 4.4]], gloss, 24));
    for (const way of [-1, 1]) {
      const lug = turned([[0, 0], [5.4, 0], [5.8, 0.4], [5.8, 3.4], [5.4, 3.8], [3.4, 3.8], [3.2, 4.8], [1.6, 5], [1.2, 4.2], [0, 4.2]], coat, 24);
      group.add(at(lug, 0, way * (end - 4) * MM, 0, way > 0 ? 0 : Math.PI));
    }
    group.rotation.z = Math.PI / 2;
    return group;
  };

  const lean = -0.3;
  const low = new Vector3(0, 17 * MM, -25 * MM), high = new Vector3(0, 57 * MM, -14.5 * MM);
  const arm = block(22 * MM, low.distanceTo(high), 2.6 * MM, coat, 0.8 * MM);
  at(arm, 0, (low.y + high.y) / 2, (low.z + high.z) / 2, Math.atan2(high.z - low.z, high.y - low.y));
  const lugs = [-1, 1].map((x) => at(block(4 * MM, 10 * MM, 13 * MM, coat, 1.2 * MM), x * 14 * MM, 13.5 * MM, -21 * MM));

  // The plate, in its own leaning frame with y=0 at its lower edge.
  const plate = new Group();
  const cut = rounded(new Shape(), 62 * MM, 106 * MM, 8 * MM, 0, 53 * MM);
  for (let i = 0; i < 4; i++) cut.holes.push(rounded(new Path(), 34 * MM, 5.4 * MM, 2.69 * MM, 0, (52 + i * 11.6) * MM));
  plate.add(sheet(cut, 2 * MM, coat, 0.5 * MM));
  plate.add(at(sheet(rounded(new Shape(), 49 * MM, 25 * MM, 6 * MM), 1 * MM, pad, 0.3 * MM), 0, 25 * MM, 1.9 * MM));
  plate.add(at(block(30 * MM, 14 * MM, 1.6 * MM, coat, 0.6 * MM), 0, 38 * MM, -0.75 * MM));
  // Two hooks hold the phone: forward from the lower edge, then up at the tip.
  const hook = new Shape();
  hook.moveTo(0, 0);
  hook.lineTo(17 * MM, 0);
  hook.quadraticCurveTo(20 * MM, 0, 21 * MM, 3 * MM);
  hook.lineTo(22 * MM, 7 * MM);
  hook.lineTo(20.2 * MM, 7.6 * MM);
  hook.lineTo(19 * MM, 3.4 * MM);
  hook.quadraticCurveTo(18.5 * MM, 2 * MM, 17 * MM, 2 * MM);
  hook.lineTo(0, 2 * MM);
  for (const x of [-1, 1]) {
    const bent = sheet(hook, 14 * MM, coat, 0.4 * MM);
    bent.geometry.translate(0, 0, -7 * MM).rotateY(-Math.PI / 2);
    plate.add(at(bent, x * 21 * MM, 0, 0));
    plate.add(at(block(11 * MM, 0.8 * MM, 13 * MM, pad, 0.3 * MM), x * 21 * MM, 2.3 * MM, 9.5 * MM));
  }
  at(plate, 0, 21 * MM, 2 * MM, lean);

  const item: Item = join([base, turntable, pin, ...lugs, at(hinge(36), low.x, low.y, low.z, 0, 0, Math.PI / 2), arm, at(hinge(34), high.x, high.y, high.z, 0, 0, Math.PI / 2), plate]);
  // The phone rests on the hooks' pads and leans on the plate's pad.
  const phone = at(createPhone(lit), 0, 2.8 * MM, 3 * MM + PHONE.thick / 2);
  item.add(at(new Group().add(phone), 0, 21 * MM, 2 * MM, lean));
  item.userData.phone = phone;
  item.userData.power = phone.userData.power;
  return item;
}

// ---------- Gamepad ----------

/** Right half of the pad's outline in mm, from the top middle to the arch between the grips. */
const PAD: [number, number][] = [
  [0, 45], [24, 45.5], [47, 45], [60, 39], [67, 26], [71, 8], [73, -12], [74, -36], [73, -53], [64, -64], [55, -65], [45, -54], [32, -37], [0, -32],
];
/** Distance from the middle to the outline in every direction, smoothed so the corners flow. */
const REACH = (() => {
  const all = [...PAD, ...PAD.slice(1, -1).reverse().map(([x, y]): [number, number] => [-x, y])];
  const raw = Array.from({ length: 360 }, (_, i) => {
    const dx = Math.cos((i * Math.PI) / 180), dy = Math.sin((i * Math.PI) / 180);
    let far = 0;
    all.forEach(([ax, ay], k) => {
      const [bx, by] = all[(k + 1) % all.length];
      const ex = bx - ax, ey = by - ay, cross = dx * ey - dy * ex;
      const t = (ax * ey - ay * ex) / cross, s = (ax * dy - ay * dx) / cross;
      if (t > 0 && s >= -1e-6 && s <= 1 + 1e-6) far = Math.max(far, t);
    });
    return far;
  });
  const weights = Array.from({ length: 21 }, (_, i) => Math.exp(-(((i - 10) / 5.5) ** 2)));
  const total = weights.reduce((a, b) => a + b);
  return raw.map((_, i) => weights.reduce((sum, w, k) => sum + raw[(i + k - 10 + 360) % 360] * w, 0) / total);
})();
const reach = (angle: number) => {
  const degrees = (((angle * 180) / Math.PI) % 360 + 360) % 360, low = Math.floor(degrees);
  return REACH[low % 360] + (REACH[(low + 1) % 360] - REACH[low % 360]) * (degrees - low);
};
/** Height of the pad's face over its middle plane, in mm. */
const faceAt = (x: number, y: number) => {
  const out = Math.min(1, Math.hypot(x, y) / reach(Math.atan2(y, x)));
  return 15 * (1 - out ** 5) ** 0.5 - 2.5 * Math.max(0, -y / 56) ** 2;
};
const backAt = (x: number, y: number) => {
  const out = Math.min(1, Math.hypot(x, y) / reach(Math.atan2(y, x)));
  const grip = Math.exp(-(((Math.abs(x) - 56) / 21) ** 2) - ((y + 26) / 34) ** 2);
  return -(15 + 19 * grip) * (1 - out ** 3.6) ** 0.5;
};

/** 8BitDo Ultimate 2 in black, leaning on its charging dock. */
export function createGamepad(): Item {
  const shell = paint("#1f1f21", 0.55, 0, { bumpMap: grain(), bumpScale: 0.12 });
  const dockPaint = paint("#1a1a1c", 0.6, 0, { bumpMap: shell.bumpMap, bumpScale: 0.12 });
  const black = paint("#0c0c0e", 0.6);
  const rubber = paint("#18181a", 0.85);
  const button = paint("#232326", 0.55);
  const seam = paint("#070708", 0.9);
  const halo = paint("#6a6d75", 0.45); // the light rings around the sticks, switched off
  const steel = paint("#9a9da0", 0.3, 0.9);
  const letters = paint("#ffffff", 0.18, 0, {
    map: picture(256, 256, (pen) => {
      pen.fillStyle = "#101012";
      pen.fillRect(0, 0, 256, 256);
      pen.textAlign = "center";
      pen.textBaseline = "middle";
      pen.font = '700 74px "Segoe UI", Arial, sans-serif';
      [["Y", "#e0a24a"], ["X", "#5fa3d8"], ["B", "#e0605c"], ["A", "#6fc08c"]].forEach(([letter, color], i) => {
        pen.fillStyle = color;
        pen.fillText(letter, 64 + (i % 2) * 128, 68 + Math.floor(i / 2) * 128);
      });
    }),
  });

  const pad = new Group();
  const around = 160, rings = 19;
  const half = (height: typeof faceAt) =>
    Array.from({ length: rings + 1 }, (_, i) => {
      const out = Math.max(0.001, 1 - (1 - i / rings) ** 2.2); // more rings near the rim, where it rolls over
      return Array.from({ length: around }, (_, j) => {
        const even = (j / around) * Math.PI * 2, angle = even + 0.13 * Math.sin(even * 4); // more points at the corners
        const r = out * reach(angle);
        const x = Math.cos(angle) * r, y = Math.sin(angle) * r;
        return new Vector3(x * MM, y * MM, height(x, y) * MM);
      });
    });
  // One closed skin, from the middle of the face over the rim to the middle of the back.
  pad.add(new Mesh(skin([...half(faceAt), ...half(backAt).reverse().slice(1)], true, (p) => [(p.x + p.z * 0.7) * 40, (p.y + p.z * 0.7) * 40]), shell));

  /** Puts a turned part on the face, following its slope. */
  const onFace = (part: Mesh, x: number, y: number) => {
    const out = new Vector3(faceAt(x - 1, y) - faceAt(x + 1, y), faceAt(x, y - 1) - faceAt(x, y + 1), 2).normalize();
    pad.add(at(part, x * MM, y * MM, faceAt(x, y) * MM));
    part.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), out);
  };

  for (const [x, y] of [[-44, 24], [21, -4]]) {
    const stick = new Group();
    stick.add(turned([[15.6, -9], [15.4, 0], [15.1, 0.7], [14, 1.5], [13.6, 1.5]], shell, 48), turned([[13.6, 1.5], [12, 1.4], [11.6, 0.8]], halo, 48), turned([[11.6, 0.8], [11, -0.6]], black, 48));
    stick.add(turned([[11.4, 0.2], [7, 1], [4.2, 1.6]], black, 32), turned([[4, 1.2], [4, 8]], steel, 24));
    // Cap with a ribbed rim around a hollow top.
    stick.add(turned([[4, 7.4], [8.6, 7.8], [9.6, 8.6], [9.6, 10.2], [9, 11], [7.8, 11.2], [6.8, 10.7], [0, 10.2]], rubber, 48));
    for (let i = 0; i < 32; i++) {
      const angle = (i / 32) * Math.PI * 2;
      stick.add(at(block(0.5 * MM, 1.7 * MM, 0.7 * MM, rubber, 0.15 * MM, 1), Math.cos(angle) * 9.6 * MM, 9.4 * MM, Math.sin(angle) * 9.6 * MM, 0, -angle));
    }
    // The stick stands upright, a little proud because the face slopes away under it.
    pad.add(at(stick, x * MM, y * MM, (faceAt(x, y) + 1) * MM, Math.PI / 2));
  }

  // D-pad: a cross with a hollow middle in a round dish.
  onFace(turned([[14.8, -3], [14.6, 0.8], [14.1, 1.2], [13.6, 0.9], [12, 0.6], [0, 0.6]], button, 48), -22, -4);
  const cross = new Shape();
  const arms: [number, number][] = [[4, 12.4], [4, 4], [12.4, 4], [12.4, -4], [4, -4], [4, -12.4], [-4, -12.4], [-4, -4], [-12.4, -4], [-12.4, 4], [-4, 4], [-4, 12.4]];
  cross.setFromPoints(arms.map(([x, y]) => new Vector2(x * MM, y * MM)));
  pad.add(at(sheet(cross, 3.4 * MM, black, 0.9 * MM), -22 * MM, -4 * MM, (faceAt(-22, -4) + 0.3) * MM));
  pad.add(at(turned([[4, 0], [3.4, 0.5], [2.4, 0.2], [0, 0]], black, 24), -22 * MM, -4 * MM, (faceAt(-22, -4) + 3.65) * MM, Math.PI / 2));

  [[0, 10.7], [-10.7, 0], [10.7, 0], [0, -10.7]].forEach(([dx, dy], i) => {
    const [x, y] = [43.5 + dx, 21 + dy];
    onFace(turned([[6.7, -5], [6.5, 0.2], [6, 0.3], [5.7, 0]], seam, 32), x, y);
    const cap = turned([[5.5, -4], [5.5, 1.8], [5, 2.6], [3.6, 3.1], [1.8, 3.35], [0, 3.4]], letters, 32);
    const spots = cap.geometry.getAttribute("position"), uv = cap.geometry.getAttribute("uv");
    for (let k = 0; k < uv.count; k++) {
      uv.setXY(k, 0.25 + (i % 2) * 0.5 + (spots.getX(k) / (5.6 * MM)) * 0.24, 0.75 - Math.floor(i / 2) * 0.5 - (spots.getZ(k) / (5.6 * MM)) * 0.24);
    }
    onFace(cap, x, y);
  });

  /** A small round button in its own groove. */
  const small = (x: number, y: number, r: number) => {
    onFace(turned([[r + 0.5, -3], [r + 0.5, 0.2], [r, 0.2]], seam, 28), x, y);
    onFace(turned([[r, -3], [r, 0.8], [r - 0.4, 1.2], [0, 1.3]], button, 28), x, y);
  };
  small(-20, 36, 3);
  small(20, 36, 3);
  small(-10.5, 25, 3);
  small(10.5, 25, 3);
  small(0, 37, 4.6);
  onFace(turned([[4.4, 1.2], [4.3, 1.5], [3.5, 1.5], [3.4, 1.2]], halo, 32), 0, 37);
  pad.add(at(block(6 * MM, 3.2 * MM, 2 * MM, button, 1 * MM), 0, 13 * MM, (faceAt(0, 13) + 0.2) * MM));
  for (let i = 0; i < 4; i++) pad.add(at(block(1 * MM, 1 * MM, 0.6 * MM, steel, 0.3 * MM, 1), 0, (4 - i * 3) * MM, (faceAt(0, 0) + 0.05) * MM));

  // Bumpers follow the top corners; triggers hug the shell behind them.
  for (const way of [-1, 1]) {
    const edge = (grow: number) => Array.from({ length: 21 }, (_, i) => {
      const angle = ((32 + i * 1.95) * Math.PI) / 180, r = reach(angle) + grow * (1 - Math.abs(i / 10 - 1) ** 6); // flush at both ends
      return new Vector2(way * Math.cos(angle) * r * MM, Math.sin(angle) * r * MM);
    });
    pad.add(at(sheet(new Shape([...edge(2.6), ...edge(-9).slice(1, -1).reverse()]), 12 * MM, button, 1.6 * MM), 0, 0, -9 * MM));
    const trigger = new Shape();
    trigger.moveTo(-4 * MM, -26 * MM);
    trigger.lineTo(-4 * MM, 0);
    trigger.quadraticCurveTo(9 * MM, 2 * MM, 14 * MM, -5 * MM);
    trigger.quadraticCurveTo(17 * MM, -11 * MM, 17 * MM, -19 * MM);
    trigger.quadraticCurveTo(10 * MM, -20 * MM, 4 * MM, -26 * MM);
    const pull = sheet(trigger, 20 * MM, black, 2 * MM);
    pull.geometry.translate(0, 0, -10 * MM).rotateY(Math.PI / 2);
    pad.add(at(pull, way * 45 * MM, 41 * MM, -10 * MM, 0, 0, way * -0.2));
    pad.add(at(block(9 * MM, 9 * MM, 8 * MM, button, 1.6 * MM), way * 31 * MM, 41 * MM, -13 * MM)); // the extra L4 and R4 keys
  }

  // Dock: a flap with round shoulders in front of the pad, then a saddle that rises again behind it.
  const lean = -0.4;
  const flap = new Shape();
  flap.moveTo(-56 * MM, -74 * MM);
  flap.lineTo(56 * MM, -74 * MM);
  flap.lineTo(40 * MM, -39 * MM);
  flap.quadraticCurveTo(35 * MM, -25 * MM, 25 * MM, -25 * MM);
  flap.lineTo(-25 * MM, -25 * MM);
  flap.quadraticCurveTo(-35 * MM, -25 * MM, -40 * MM, -39 * MM);
  flap.closePath();
  const front = at(sheet(flap, 8 * MM, dockPaint, 1.6 * MM), 0, 0, 9 * MM);
  // A thin dark edge behind it is the shadow gap between dock and pad.
  const rim = at(sheet(flap, 3 * MM, seam, 0.3 * MM), 0, 0.7 * MM, 8 * MM);
  rim.scale.x = 1.014;
  const high = 58 * MM, set = -6 * MM; // `set` centres the dock on the origin
  for (const part of [front, rim]) {
    // Cut the lower edge level with the desk.
    const spots = part.geometry.getAttribute("position");
    for (let i = 0; i < spots.count; i++) {
      const desk = (0.8 * MM - high + (spots.getZ(i) + part.position.z) * Math.sin(lean)) / Math.cos(lean) - part.position.y;
      spots.setY(i, Math.max(spots.getY(i), desk));
    }
  }
  pad.add(front, rim);
  at(pad, 0, high, set, lean);

  // Rows from front to back, each an arch down to the desk: [distance, crest height] in mm.
  const crest = [[30, 6], [26, 28], [20, 33], [12, 30], [4, 25], [-3, 24], [-9, 28], [-14, 38], [-17, 47], [-19, 49], [-21, 48], [-24, 38], [-27, 22], [-29, 8], [-29.5, 0]];
  const saddle = new Mesh(skin(crest.map(([z, top]) => Array.from({ length: 29 }, (_, i) => {
    const x = -1 + i / 14;
    return new Vector3(x * (54 - 0.1 * Math.max(0, -z)) * MM, (0.8 + top * (1 - Math.abs(x) ** 3.2) ** 0.8) * MM, z * MM + set);
  })).reverse(), false, grainUv), dockPaint);
  const feet = [-1, 1].flatMap((x) => [-24, 24].map((z) => at(block(14 * MM, 1.2 * MM, 5 * MM, rubber, 0.5 * MM), x * 34 * MM, 0.6 * MM, z * MM + set)));
  const port = [
    at(block(10 * MM, 4 * MM, 1.4 * MM, steel, 1.8 * MM, 3), 0, 9 * MM, -28.6 * MM + set),
    at(block(8.4 * MM, 2.6 * MM, 1.8 * MM, seam, 1.2 * MM, 3), 0, 9 * MM, -28.6 * MM + set),
  ];
  return join([pad, saddle, ...feet, ...port]);
}
