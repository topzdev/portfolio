import {
  CircleGeometry, CylinderGeometry, ExtrudeGeometry, Group, Matrix3, Mesh, MeshBasicMaterial, PlaneGeometry, RepeatWrapping, RingGeometry, Shape,
  ShapeGeometry, Vector2, type BufferAttribute, type Material, type Path, type Texture,
} from "three";
import { STACK } from "@/components/draft/deskApps";
import { at, block, join, paint, picture, type Item } from "./kit";
import { darkWood } from "./pctop";
import { GLYPHS } from "./glyphs";

const WIDTH = 0.3126;
const DEPTH = 0.2212;
const TOP = 0.0113; // height of the keyboard deck above the underside
const TILT = (15 * Math.PI) / 180;
const OPEN = (110 * Math.PI) / 180;

type Corner = [x: number, y: number, radius?: number];

/** Draws a closed outline whose corners are rounded. */
function outline<T extends Path>(path: T, corners: Corner[], radius: number): T {
  corners.forEach(([x, y, own = radius], i) => {
    const corner = new Vector2(x, y);
    const towards = ([a, b]: Corner) => {
      const way = new Vector2(a, b).sub(corner);
      return way.setLength(Math.min(own, way.length() / 2)).add(corner);
    };
    const from = towards(corners[(i || corners.length) - 1]);
    const to = towards(corners[(i + 1) % corners.length]);
    if (i) path.lineTo(from.x, from.y);
    else path.moveTo(from.x, from.y);
    path.quadraticCurveTo(x, y, to.x, to.y);
  });
  path.closePath();
  return path;
}

const rectangle = (width: number, height: number, x = 0, y = 0): Corner[] => [
  [x - width / 2, y - height / 2], [x + width / 2, y - height / 2], [x + width / 2, y + height / 2], [x - width / 2, y + height / 2],
];

/** An outline of exactly this size with a thickness and bevelled edges, from z=0 forwards. */
function slab(shape: Shape, thickness: number, bevel: number, material: Material, curveSegments = 5, bevelSegments = 2) {
  const solid = new ExtrudeGeometry(shape, {
    depth: thickness - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments, curveSegments,
  });
  return new Mesh(solid.translate(0, 0, bevel), material);
}

/** The same lying flat: up in the drawing points to the back. */
const flat = (mesh: Mesh, x: number, y: number, z: number, turn = 0) => {
  mesh.geometry.rotateX(-Math.PI / 2);
  return at(mesh, x, y, z, 0, turn);
};

/** A flat shape that shows the whole picture of its material. `middle` is the height of its centre. */
function print(shape: Shape, width: number, height: number, material: Material, middle = 0) {
  const face = new ShapeGeometry(shape, 24);
  (face.attributes.uv as BufferAttribute).applyMatrix3(new Matrix3().set(1 / width, 0, 0.5, 0, 1 / height, 0.5 - middle / height, 0, 0, 1));
  return new Mesh(face, material);
}

// Keyboard in millimetres from the deck's back left corner. Widths count in key pitches; every row is 14.5 wide.
const PITCH = 19.05;
const KEYS_LEFT = 18.2;
const KEY_DEPTH = 16.3;
const WELL = { x: 16.5, z: 16.3, width: 279.6, depth: 114.8 };
type Key = [legend: string, width: number];
const each = (legends: string): Key[] => legends.split(" ").map((legend) => [legend, 1]);
const ROWS: { z: number; keys: Key[] }[] = [
  { z: 27.5, keys: [["esc", 1.5], ...each("F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 touch")] },
  { z: 46.1, keys: [...each("~` !1 @2 #3 $4 %5 ^6 &7 *8 (9 )0 _- +="), ["delete", 1.5]] },
  { z: 64.6, keys: [["tab", 1.5], ...each("Q W E R T Y U I O P {[ }] |\\")] },
  { z: 83.1, keys: [["caps", 1.75], ...each("A S D F G H J K L :; \"'"), ["return", 1.75]] },
  { z: 101.6, keys: [["shift", 2.25], ...each("Z X C V B N M <, >. ?/"), ["shift", 2.25]] },
  { z: 120.1, keys: [...each("fn control option"), ["command", 1.25], ["", 5], ["command", 1.25], ...each("option left updown right")] },
];

/** The signs on the keys, in millimetres around their middle. */
const SPEAKER = "M-1.6-.5h.7l1-.8v2.6l-1-.8h-.7z";
const sun = (ray: number) => `M-.6 0a.6.6 0 1 0 1.2 0a.6.6 0 1 0-1.2 0M0-1.1v-${ray}M0 1.1v${ray}M-1.1 0h-${ray}M1.1 0h${ray}M-.8-.8l-${ray * 0.7}-${ray * 0.7}M.8-.8l${ray * 0.7}-${ray * 0.7}M-.8.8l-${ray * 0.7} ${ray * 0.7}M.8.8l${ray * 0.7} ${ray * 0.7}`;
const SIGNS: Record<string, string> = {
  F1: sun(0.15),
  F2: sun(0.5),
  F3: "M-2-1.2h1.7v1h-1.7zM-2 .4h1.7v.8h-1.7zM.3-1.2h1.8v2.4h-1.8z",
  F4: "M-1.3-.3a1 1 0 1 0 2 0a1 1 0 1 0-2 0M.4.5l1 1",
  F5: "M-.5-1.2a.5.5 0 0 1 1 0v1a.5.5 0 0 1-1 0zM-1.1-.2a1.1 1.1 0 0 0 2.2 0M0 .9v.7",
  F6: "M.2-1.4a1.4 1.4 0 1 0 1.3 2a1.4 1.4 0 0 1-1.3-2z",
  F7: "M-.1-.9l-1.6.9 1.6.9zM1.7-.9l-1.6.9 1.6.9z",
  F8: "M-1.7-.9l1.6.9-1.6.9zM.6-.9v1.8M1.4-.9v1.8",
  F9: "M-1.7-.9l1.6.9-1.6.9zM.1-.9l1.6.9-1.6.9z",
  F10: `${SPEAKER}M-1.8-1.4l2.6 2.8`,
  F11: `${SPEAKER}M.8-.6q.5.6 0 1.2`,
  F12: `${SPEAKER}M.8-.6q.5.6 0 1.2M1.4-1.1q1 1.1 0 2.2`,
  delete: "M-2 0l1.2-1.3h2.7v2.6h-2.7zM-.3-.5l1.1 1.1M.8-.5l-1.1 1.1",
  return: "M1.8-1.3v1.6h-3.5M-.7-.7l-1 1 1 1",
  shift: "M0-1.7l1.9 1.9h-1v1.4h-1.8v-1.4h-1z",
  caps: "M0-2.1l1.9 1.9h-1v1.2h-1.8v-1.2h-1zM-.9 1.7h1.8M-1.2-5.2h.1",
  tab: "M-2 0h3.2M.2-1l1 1-1 1M2-1.2v2.4",
  fn: "M-1.9 0a1.9 1.9 0 1 0 3.8 0a1.9 1.9 0 1 0-3.8 0M-1.9 0h3.8M0-1.9v3.8M0-1.9q-1.8 1.9 0 3.8M0-1.9q1.8 1.9 0 3.8",
  control: "M-1.3.6l1.3-1.3 1.3 1.3",
  option: "M-1.9-1.3h1.2l1.5 2.6h1.1M.4-1.3h1.5",
  command: "M-.7-.7h1.4v1.4h-1.4zM-.7-.7v-.6a.6.6 0 1 0-.6.6zM.7-.7h.6a.6.6 0 1 0-.6-.6zM.7.7v.6a.6.6 0 1 0 .6-.6zM-.7.7h-.6a.6.6 0 1 0 .6.6z",
  left: "M-1 0l1.9-1.1v2.2z",
  right: "M1 0l-1.9-1.1v2.2z",
  updown: "M0-5.3l1.1 1.9h-2.2zM0 5.3l1.1-1.9h-2.2z",
};

const FONT = "'Segoe UI', Arial, sans-serif";

/** Draws one key's legend; the pen counts in millimetres. `side` is where a wide key has its sign: -1 left, 1 right. */
function legend(pen: CanvasRenderingContext2D, name: string, x: number, z: number, width: number, side: number) {
  const edge = side * (width / 2 - 6);
  const write = (text: string, size: number, dx = 0, dz = 0) => {
    pen.font = `400 ${size}px ${FONT}`;
    pen.fillText(text, x + dx, z + dz);
  };
  const sign = (dx = 0, dz = 0) => {
    pen.save();
    pen.translate(x + dx, z + dz);
    const path = new Path2D(SIGNS[name]);
    if (/left|right|updown/.test(name)) pen.fill(path);
    else pen.stroke(path);
    pen.restore();
  };
  if (name === "esc") write(name, 3.3, edge + 0.4, 4);
  else if (name === "fn") {
    sign(-3.4, 3.9);
    write(name, 3.3, 4, 3.9);
  } else if (/control|option|command/.test(name)) {
    sign(side * (width / 2 - 6.4), -3.4);
    write(name, 3.3, 0, 3.9);
  } else if (/^F\d/.test(name)) {
    sign(0, -2.2);
    write(name, 2.3, 0, 4.3);
  } else if (/left|right/.test(name)) sign(0, KEY_DEPTH / 4 + 0.2);
  else if (SIGNS[name]) sign(name === "updown" ? 0 : edge, name === "updown" ? 0 : 3.6);
  else if (name.length === 2) {
    write(name[0], 4.6, 0, -3.6);
    write(name[1], 5.2, 0, 3.2);
  } else if (name.length === 1) {
    write(name, 5.9, 0, 0.2);
    if (/[FJ]/.test(name)) pen.fillRect(x - 1.3, z + 4.6, 2.6, 0.3); // the ridge your fingers look for
  }
}

/** One half of the legends: split over two pictures so they stay sharp up close. */
const legends = (half: number) =>
  picture(1024, 840, (pen, width, height) => {
    pen.scale((width * 2) / WELL.width, height / WELL.depth);
    pen.translate(-WELL.x - (half * WELL.width) / 2, -WELL.z);
    pen.fillStyle = pen.strokeStyle = "#e4e7ea";
    pen.textBaseline = "middle";
    pen.textAlign = "center";
    pen.lineWidth = 0.3;
    pen.lineCap = pen.lineJoin = "round";
    for (const row of ROWS) {
      let x = KEYS_LEFT;
      row.keys.forEach(([name, units], i) => {
        legend(pen, name, x + (units * PITCH) / 2, row.z, units * PITCH, i > 4 ? 1 : -1);
        x += units * PITCH;
      });
    }
  });

/** Our own sticker. */
const sticker = () =>
  picture(768, 512, (pen) => {
    pen.textAlign = "center";
    pen.lineCap = pen.lineJoin = "round";
    pen.fillStyle = "#fff8e7";
    pen.fillRect(0, 0, 768, 512);
    const oval = (inset: number, color: string) => {
      pen.fillStyle = color;
      pen.beginPath();
      pen.ellipse(384, 256, 384 - inset, 256 - inset, 0, 0, Math.PI * 2);
      pen.fill();
    };
    oval(20, "#c8443a");
    oval(32, "#f6c445");
    // Cup with a smile and steam
    pen.strokeStyle = "#2b2f4a";
    pen.lineWidth = 11;
    pen.beginPath();
    pen.arc(325, 275, 42, -1.4, 1.5);
    pen.stroke();
    pen.fillStyle = "#fffdf6";
    pen.beginPath();
    pen.moveTo(140, 208);
    pen.lineTo(330, 208);
    pen.bezierCurveTo(330, 330, 300, 376, 235, 376);
    pen.bezierCurveTo(170, 376, 140, 330, 140, 208);
    pen.fill();
    pen.stroke();
    pen.beginPath();
    for (const x of [185, 235, 285]) {
      pen.moveTo(x, 178);
      pen.bezierCurveTo(x - 24, 150, x + 24, 134, x, 104);
    }
    pen.stroke();
    pen.beginPath();
    pen.arc(235, 280, 36, 0.35, Math.PI - 0.35);
    pen.stroke();
    pen.fillStyle = "#2b2f4a";
    for (const x of [195, 275]) {
      pen.beginPath();
      pen.arc(x, 262, 11, 0, Math.PI * 2);
      pen.fill();
    }
    pen.fillStyle = "#c8443a";
    pen.font = `italic 900 118px ${FONT}`;
    pen.fillText("ship", 530, 250);
    pen.fillText("it!", 520, 356);
  });

/** His tools as die-cut stickers, around the mark on the lid. Millimetres from the top left, seen by who looks at the closed laptop. */
const STUCK = [[52, 48, 60, -9], [118, 38, 46, 7], [201, 42, 54, -5], [264, 60, 58, 10], [55, 154, 56, 8], [124, 174, 50, -7], [232, 158, 62, 5]];
const stickers = () =>
  picture(1252, 870, (pen) => {
    pen.scale(4, 4);
    STACK.forEach(({ name }, i) => {
      const [x, y, size, turn] = STUCK[i];
      const [, color, line] = GLYPHS[name];
      pen.save();
      pen.translate(x, y);
      pen.rotate((turn * Math.PI) / 180);
      pen.scale(size / 29, size / 29);
      pen.translate(-12, -12);
      // Only the logo, with no tile. The black one is white here, or the lid would swallow it.
      pen.fillStyle = name === "Next.js" ? "#f5f5f5" : color;
      pen.fill(new Path2D(line), "evenodd");
      pen.restore();
    });
  });

/** The mark in the middle of the lid, with its halo. The path is from simpleicons.org. */
const APPLE = "M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701";
const apple = () =>
  picture(256, 256, (pen) => {
    pen.translate(56, 56);
    pen.scale(6, 6);
    Object.assign(pen, { fillStyle: "#ffffff", shadowColor: "rgba(235,242,255,.9)", shadowBlur: 36 }); // blur is in canvas pixels
    for (let i = 0; i < 2; i++) pen.fill(new Path2D(APPLE));
  });

const lettering = () =>
  picture(512, 80, (pen, width, height) => {
    pen.fillStyle = "#ffffff";
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.font = `600 74px ${FONT}`;
    pen.fillText("MacBook Pro", width / 2, height / 2 + 2, width - 12);
  });

/** One speaker hole, repeated over the grille. */
const hole = (across: number, down: number) => {
  const dot = picture(32, 32, (pen) => {
    pen.fillStyle = "#050506";
    pen.beginPath();
    pen.arc(16, 16, 9, 0, Math.PI * 2);
    pen.fill();
  });
  dot.wrapS = dot.wrapT = RepeatWrapping;
  dot.repeat.set(across, down);
  return dot;
};

const fallback = () =>
  picture(64, 36, (pen, width, height) => {
    const sky = pen.createLinearGradient(0, 0, width, height);
    sky.addColorStop(0, "#8fc2f5");
    sky.addColorStop(1, "#2a62c4");
    pen.fillStyle = sky;
    pen.fillRect(0, 0, width, height);
  });

/** The space black 14-inch laptop of the wish list, on the crossed wooden stand. `userData.lid` closes it, from 0 (open) to 1. `userData.screen` is the picture (302.4 x 196.4 mm) and `userData.laptop` the laptop without its stand. */
export function createLaptop(screen: Texture = fallback()): Item {
  const metal = paint("#3c3c41", 0.42, 0.6);
  const caps = paint("#0d0e10", 0.6);
  const rubber = paint("#08090a", 0.8);
  const glass = paint("#08090a", 0.28);
  const wood = darkWood();
  wood.map?.repeat.set(4, 8); // the outlines are in metres

  // Distances on the deck are in millimetres from its back left corner
  const mm = (x: number, z: number) => [x / 1000 - WIDTH / 2, z / 1000 - DEPTH / 2] as const;
  const [w, d] = [WIDTH / 2, DEPTH / 2];

  const deck = new Shape();
  outline(deck, [
    [-w, -d], [-0.0272, -d, 0.001], [-0.0262, -d + 0.0026, 0.002], [0.0262, -d + 0.0026, 0.002], [0.0272, -d, 0.001], [w, -d],
    [w, d], [0.1035, d, 0.0005], [0.1035, d - 0.0045, 0.0005], [-0.1035, d - 0.0045, 0.0005], [-0.1035, d, 0.0005], [-w, d],
  ], 0.0105);
  const [padX, padZ] = mm(156.3, 174.8);
  const [wellX, wellZ] = mm(WELL.x + WELL.width / 2, WELL.z + WELL.depth / 2);
  deck.holes.push(
    outline(new Shape(), rectangle(WELL.width / 1000, WELL.depth / 1000, wellX, -wellZ).reverse(), 0.0045),
    outline(new Shape(), rectangle(0.1302, 0.0816, padX, -padZ).reverse(), 0.003),
  );
  const base: Mesh[] = [
    flat(slab(deck, 0.0078, 0.0004, metal, 8), 0, TOP - 0.0078, 0),
    // The belly: its round lower edge is the laptop's, its upper one is the scoop for the finger that opens the lid
    flat(slab(outline(new Shape(), rectangle(WIDTH, DEPTH), 0.0105), 0.0077, 0.0038, metal, 8, 4), 0, 0, 0),
    // Floors under the holes
    at(block(0.284, 0.002, 0.119, rubber), wellX, TOP - 0.0025, wellZ),
    at(block(0.134, 0.002, 0.085, rubber), padX, TOP - 0.002, padZ),
    flat(slab(outline(new Shape(), rectangle(0.1296, 0.081), 0.0027), 0.001, 0.0002, metal), padX, TOP - 0.0011, padZ),
  ];

  for (const { z, keys } of ROWS) {
    let left = KEYS_LEFT;
    for (const [name, units] of keys) {
      const width = units * PITCH - 2.5;
      const half = KEY_DEPTH / 2 - 0.25;
      const low = [z + KEY_DEPTH / 4 + 0.125, half];
      const parts = name === "updown" ? [[z - KEY_DEPTH / 4 - 0.125, half], low] : /left|right/.test(name) ? [low] : [[z, KEY_DEPTH]];
      for (const [middle, size] of parts) {
        const [x, back] = mm(left + (units * PITCH) / 2, middle);
        base.push(flat(slab(outline(new Shape(), rectangle(width / 1000, size / 1000), 0.0018), 0.0016, 0.0003, caps, 2, 1), x, TOP - 0.0015, back));
        if (name === "touch") base.push(at(new Mesh(new RingGeometry(0.0047, 0.0051, 32), metal), x, TOP + 0.00016, back, -Math.PI / 2));
      }
      left += units * PITCH;
    }
  }
  for (const half of [0, 1]) {
    const ink = paint("#ffffff", 0.6, 0, { map: legends(half), transparent: true, depthWrite: false });
    const [x] = mm(WELL.x + ((half + 0.5) * WELL.width) / 2, 0);
    base.push(at(new Mesh(new PlaneGeometry(WELL.width / 2000, WELL.depth / 1000), ink), x, TOP + 0.00018, wellZ, -Math.PI / 2));
  }
  const grille = paint("#ffffff", 0.9, 0, { map: hole(11, 84), transparent: true, depthWrite: false });
  for (const side of [-1, 1]) base.push(at(new Mesh(new PlaneGeometry(0.014, 0.1069), grille), side * 0.148, TOP + 0.0001, mm(0, 73.8)[1], -Math.PI / 2));
  const [stickerX, stickerZ] = mm(46.5, 177);
  const oval = new Shape().absellipse(0, 0, 0.037, 0.0247, 0, Math.PI * 2, false);
  base.push(flat(print(oval, 0.074, 0.0494, paint("#c4c4c4", 0.45, 0, { map: sticker() })), stickerX, TOP + 0.0001, stickerZ, 0.14));

  // Ports, by their distance from the back in millimetres. A paler rim keeps them visible in the dark metal.
  const rim = paint("#77797f", 0.4, 0.6);
  const port = (side: number, back: number, long: number, high: number, tongue = 0) => {
    const [, z] = mm(0, back);
    const y = TOP - 0.0039;
    base.push(at(block(0.004, high + 0.0005, long + 0.0005, rim, high / 2), side * (w - 0.00194), y, z));
    base.push(at(block(0.004, high, long, rubber, high / 2), side * (w - 0.00188), y, z));
    if (tongue) base.push(at(block(0.004, 0.0008, tongue, rim, 0.0003), side * (w - 0.00184), y, z));
  };
  port(-1, 28, 0.0173, 0.0034, 0.011); // MagSafe
  port(-1, 46.5, 0.0085, 0.0027, 0.006);
  port(-1, 61.5, 0.0085, 0.0027, 0.006);
  port(-1, 74.4, 0.0037, 0.0037); // headphones
  port(1, 46.4, 0.0085, 0.0027, 0.006);
  port(1, 71, 0.0266, 0.0026); // SD card
  // HDMI is narrower at the bottom
  const hdmi = outline(new Shape(), [[-0.0055, -0.0024], [0.0055, -0.0024], [0.0073, -0.0008], [0.0073, 0.0022], [-0.0073, 0.0022], [-0.0073, -0.0008]], 0.0005);
  const [, hdmiZ] = mm(0, 28);
  const frame = slab(hdmi, 0.001, 0.0001, rim);
  frame.scale.set(1.04, 1.12, 1);
  base.push(
    at(frame, w - 0.00094, TOP - 0.0039, hdmiZ, 0, Math.PI / 2),
    at(slab(hdmi, 0.001, 0.0001, rubber), w - 0.00088, TOP - 0.0039, hdmiZ, 0, Math.PI / 2),
    at(block(0.004, 0.0009, 0.0105, rim, 0.0003), w - 0.00184, TOP - 0.0036, hdmiZ),
  );

  // Underside: round feet, a long air slot along each side, screws and the name, which reads with the hinge at the top
  for (const side of [-1, 1]) {
    for (const z of [-0.088, 0.088]) {
      base.push(at(new Mesh(new CylinderGeometry(0.0102, 0.0092, 0.0012, 32), metal), side * 0.1343, -0.0004, z));
      base.push(at(new Mesh(new CylinderGeometry(0.009, 0.0084, 0.0012, 32), rubber), side * 0.1343, -0.0011, z));
    }
    base.push(at(block(0.003, 0.0012, 0.11, rubber, 0.0005), side * (w - 0.0024), 0.0011, 0.03, 0, 0, side * 0.6));
    for (const x of [0.052, 0.1485]) for (const z of [-0.103, 0.103]) base.push(at(new Mesh(new CylinderGeometry(0.0015, 0.0015, 0.001, 12), rubber), side * x, 0.0004, z));
  }
  const name = paint("#85868c", 0.35, 0.5, { map: lettering(), transparent: true, depthWrite: false });
  base.push(at(new Mesh(new PlaneGeometry(0.052, 0.0081), name), 0, -0.0001, 0, Math.PI / 2, 0, Math.PI));

  // Black hinge in the gap at the back, from the deck up to the foot of the lid
  const hinge = new Shape();
  outline(hinge, [[-0.1062, 0.003], [-0.1062, TOP - 0.0006], [-0.1076, TOP + 0.003], [-0.1122, TOP + 0.003], [-0.1122, 0.0065], [-0.1102, 0.003]], 0.001);
  base.push(at(slab(hinge, 0.2062, 0.0004, rubber), 0.1031, 0, 0, 0, -Math.PI / 2));

  const lid = new Group();
  const [LOW, HIGH] = [0.0015, 0.2175];
  const shell = outline(new Shape(), [[-w, LOW, 0.002], [w, LOW, 0.002], [w, LOW + HIGH], [-w, LOW + HIGH]], 0.0105);
  const bezel = outline(new Shape(), [[-w + 0.0008, LOW + 0.0008, 0.0015], [w - 0.0008, LOW + 0.0008, 0.0015], [w - 0.0008, LOW + HIGH - 0.0008], [-w + 0.0008, LOW + HIGH - 0.0008]], 0.0098);
  const [wide, tall] = [0.3024, 0.1964];
  const top = LOW + HIGH - 0.0046;
  lid.add(
    at(slab(shell, 0.004, 0.0009, metal, 8, 3), 0, 0, -0.004),
    at(slab(bezel, 0.001, 0.0003, glass, 8), 0, 0, -0.0005),
    at(new Mesh(new CircleGeometry(0.0013, 20), paint("#1c2433", 0.15, 0.4)), 0, top - 0.0028, 0.0006), // camera
    // Unlit and not tone mapped, so it glows in a dark room
    at(new Mesh(new PlaneGeometry(0.064, 0.064), new MeshBasicMaterial({ map: apple(), transparent: true, depthWrite: false, toneMapped: false })), 0, LOW + HIGH / 2, -0.00412, 0, Math.PI), // upside down from the seat, upright to others once it is open
    at(new Mesh(new PlaneGeometry(WIDTH, HIGH), paint("#ffffff", 0.35, 0, { map: stickers(), transparent: true, depthWrite: false })), 0, LOW + HIGH / 2, -0.0041, 0, Math.PI, Math.PI),
  );
  // The notch is cut out of the picture, so the glass shows there
  const face = outline(new Shape(), [
    [-wide / 2, top - tall, 0.0002], [wide / 2, top - tall, 0.0002], [wide / 2, top], [0.0185, top, 0.0008], [0.0185, top - 0.0064, 0.002],
    [-0.0185, top - 0.0064, 0.002], [-0.0185, top, 0.0008], [-wide / 2, top],
  ], 0.005);
  const view = print(face, wide, tall, new MeshBasicMaterial({ map: screen, toneMapped: false }), top - tall / 2);
  view.position.z = 0.0007;

  const cover = new Group().add(join([lid]), view);
  const close = (amount: number) => void at(cover, 0, TOP - 0.0005 + amount * 0.0022, -0.1075, Math.PI / 2 - OPEN * (1 - amount)); // the glass rests just above the keys
  close(0);
  const lift = 0.087;

  // Stand, side view: each pair is a long leg (back top to front foot) and beside it a short one (front top to back foot)
  const under = (z: number) => lift - z * Math.tan(TILT);
  const long: Corner[] = [
    [0.15, 0], [0.15, 0.014], [-0.004, under(-0.004), 0.01], [-0.055, under(-0.055), 0.006], [-0.055, 0.055, 0.006], [0.122, 0],
  ];
  const short: Corner[] = [
    [0.105, 0.017], [0.105, under(0.105), 0.007], [0.06, under(0.06), 0.012], [-0.11, 0.016], [-0.11, 0], [-0.08, 0],
  ];
  const THICK = 0.0155;
  const board = (corners: Corner[], x: number, slope: number) => {
    const leg = slab(outline(new Shape(), corners, 0.002), THICK, 0.0008, wood);
    // Grain along the leg on both faces; the narrow edges already have it
    const uv = leg.geometry.attributes.uv;
    const turned = new Vector2();
    for (let i = 0; i < leg.geometry.groups[0].count; i++) {
      turned.fromBufferAttribute(uv as BufferAttribute, i).rotateAround(new Vector2(), slope);
      uv.setXY(i, turned.x, turned.y);
    }
    return at(leg, x + THICK / 2, 0, 0, 0, -Math.PI / 2);
  };
  const stand: Mesh[] = [];
  for (const x of [-0.104, 0.104]) stand.push(board(short, x - 0.0082, -0.29), board(long, x + 0.0082, 0.42));
  // The rod joins both pairs where the legs cross; its square, darker ends show on the outside
  stand.push(at(block(0.238, 0.013, 0.013, wood, 0.001), 0, 0.047, 0.01, 0.38));
  stand.push(at(block(0.218, 0.014, 0.014, wood, 0.001), 0, 0.034, 0.07, 0.38)); // a second rod shows under the front edge
  const cut = paint("#2a1510", 0.8);
  for (const side of [-1, 1]) stand.push(at(block(0.002, 0.013, 0.013, cut, 0.0004), side * 0.1192, 0.047, 0.01, 0.38));

  const item: Item = new Group();
  const machine = at(new Group().add(join(base), cover), 0, lift, 0, TILT);
  item.add(machine, join(stand));
  for (const part of item.children) part.position.z -= 0.02; // the feet reach from -0.11 to 0.15
  item.userData.screen = view;
  item.userData.laptop = machine;
  item.userData.lid = close;
  // Hidden when off, so the dark glass behind it still catches the light
  item.userData.power = (on) => void (view.visible = on);
  return item;
}
