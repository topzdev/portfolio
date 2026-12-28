import {
  CanvasTexture, CatmullRomCurve3, CircleGeometry, ExtrudeGeometry, Group, LatheGeometry, Mesh, Path, PlaneGeometry,
  RepeatWrapping, Shape, ShapeGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3, type BufferGeometry, type Material, type Object3D,
} from "three";
import { ParametricGeometry } from "three/addons/geometries/ParametricGeometry.js";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { at, block, deskTime, join, paint, picture, type Item } from "./kit";

/* The small things on the desk: speaker, smart speaker, clock, earbuds, wallet, tube and tin. */

const { PI, cos, sin, abs, sign } = Math;
const FACE_FRONT = PI / 2; // turnX that points a lathe's axis at +z

/** A turned part. The profile is [radius, height] and runs up the outside, then in over the top. */
const turned = (profile: number[][], material: Material, segments = 48) =>
  new Mesh(toCreasedNormals(new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), segments), 0.55), material);

/** A bent sheet: `point` gives the place for u and v, both 0 to 1. */
const sheet = (point: (u: number, v: number) => number[], material: Material, across: number, along: number) =>
  new Mesh(new ParametricGeometry((u, v, target) => target.set(...(point(u, v) as [number, number, number])), across, along), material);

const pad = (width: number, height: number, radius: number, shape: Shape | Path = new Shape(), x = 0, y = 0) => {
  const w = width / 2, h = height / 2;
  shape.moveTo(x - w + radius, y - h);
  shape.absarc(x + w - radius, y - h + radius, radius, -PI / 2, 0, false);
  shape.absarc(x + w - radius, y + h - radius, radius, 0, PI / 2, false);
  shape.absarc(x - w + radius, y + h - radius, radius, PI / 2, PI, false);
  shape.absarc(x - w + radius, y - h + radius, radius, PI, PI * 1.5, false);
  return shape as Shape;
};

/** A plate cut from a shape with rounded edges. Its front is at z=0 and it runs back to -depth. */
function plate(shape: Shape, depth: number, bevel: number, material: Material, curveSegments = 10) {
  const geometry = new ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments,
  });
  geometry.translate(0, 0, bevel - depth);
  const smooth = toCreasedNormals(geometry, 0.6);
  // Keep the flat faces truly flat, or the rounded edge would shade across them.
  const { position, normal } = smooth.attributes;
  for (let i = 0; i < position.count; i += 3) {
    const z = [0, 1, 2].map((k) => position.getZ(i + k));
    if (Math.max(...z) - Math.min(...z) < 1e-7) for (let k = i; k < i + 3; k++) normal.setXYZ(k, 0, 0, z[0] > -depth / 2 ? 1 : -1);
  }
  return new Mesh(smooth, material);
}

/** Lays a texture over a part at its true size, `size` metres per repeat, from whichever side each triangle faces. */
function wrap<T extends Mesh>(part: T, size: number): T {
  const shape: BufferGeometry = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry;
  const { position, normal, uv } = shape.attributes;
  for (let i = 0; i < position.count; i += 3) {
    const facing = [0, 1, 2].map((axis) => abs([0, 1, 2].reduce((sum, k) => sum + normal.getComponent(i + k, axis), 0)));
    const axis = facing.indexOf(Math.max(...facing));
    for (let k = i; k < i + 3; k++) uv.setXY(k, position.getComponent(k, axis === 0 ? 2 : 0) / size, position.getComponent(k, axis === 1 ? 2 : 1) / size);
  }
  part.geometry = shape;
  return part;
}

function tiled(texture: CanvasTexture, x = 1, y = x) {
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(x, y);
  return texture;
}

/** Fine grain for vinyl and leather: soft dots that also cross the edges, so it tiles. */
const grain = (dots: number, size: number) =>
  tiled(picture(256, 256, (pen, w, h) => {
    pen.fillStyle = "#808080";
    pen.fillRect(0, 0, w, h);
    for (let i = 0; i < dots; i++) {
      const x = Math.random() * w, y = Math.random() * h, r = size * (0.5 + Math.random());
      pen.fillStyle = Math.random() < 0.5 ? "rgba(255,255,255,.22)" : "rgba(0,0,0,.22)";
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
        pen.beginPath();
        pen.ellipse(x + dx, y + dy, r, r * 0.7, i, 0, 7);
        pen.fill();
      }
    }
  }));

const carbonWeave = () =>
  tiled(picture(64, 64, (pen) => {
    for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) {
      const across = (x + y) % 4 < 2;
      const shade = pen.createLinearGradient(x * 16, y * 16, x * 16 + (across ? 0 : 16), y * 16 + (across ? 16 : 0));
      shade.addColorStop(0, "#1a1a1c");
      shade.addColorStop(0.5, across ? "#4c4c50" : "#333336");
      shade.addColorStop(1, "#1a1a1c");
      pen.fillStyle = shade;
      pen.fillRect(x * 16, y * 16, 16, 16);
    }
  }), 9, 6);

/** Printed lettering or marks on a clear sheet that lies just off the surface. */
function print(width: number, height: number, draw: (pen: CanvasRenderingContext2D, width: number, height: number) => void) {
  const pixels = 512 / Math.max(width, height);
  const map = picture(Math.round(width * pixels), Math.round(height * pixels), draw);
  return new Mesh(new PlaneGeometry(width, height), paint("#ffffff", 0.5, 0, { map, transparent: true, depthWrite: false }));
}

const word = (text: string, width: number, height: number, color: string, font: string) =>
  print(width, height, (pen, w, h) => {
    pen.font = `${font} ${h * 0.85}px Arial, sans-serif`;
    pen.fillStyle = color;
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.fillText(text, w / 2, h * 0.54, w);
  });

/* ---------- speaker ---------- */

/** Turned copper: fine rings plus the bright fans that round brushing makes. */
const turnedCopper = () =>
  picture(512, 64, (pen, w, h) => {
    for (let x = 0; x < w; x++) {
      const turn = (x / w) * 2 * PI;
      const light = 0.62 + 0.3 * Math.pow(abs(cos(turn - 1.1)), 5) + 0.12 * Math.pow(abs(sin(turn * 1.5)), 9);
      pen.fillStyle = `rgb(${228 * light},${164 * light},${116 * light})`;
      pen.fillRect(x, 0, 1, h);
    }
    for (let y = 0; y < h; y += 2) {
      pen.fillStyle = `rgba(30,10,0,${Math.random() * 0.16})`;
      pen.fillRect(0, y, w, 1);
    }
  });

/** The printing on the powered speaker's back panel, 113 by 150 mm. */
function drawPanel(pen: CanvasRenderingContext2D, w: number) {
  pen.scale(w / 113, w / 113);
  pen.fillStyle = pen.strokeStyle = "#a5a5a7";
  pen.lineWidth = 0.4;
  const text = (words: string, x: number, y: number, size: number) => {
    pen.font = `bold ${size}px Arial, sans-serif`;
    pen.fillText(words, x, y);
  };
  text("EDIFIER", 11.6, 8.6, 5.6);
  text("Studio Monitor", 78, 7, 2.6);
  // framed groups on the left, each with a pale label strip
  for (const [label, y, height, width] of [["PAIR", 11, 20.6, 37.6], ["TONE", 33, 42, 37.6], ["TRS", 76.5, 36.5, 37.6], ["RCA", 114.5, 23.5, 43]] as const) {
    pen.strokeRect(5.4, y, width, height);
    pen.fillRect(5.4, y, 9.6, height);
    pen.save();
    pen.translate(11.3, y + height / 2);
    pen.rotate(-PI / 2);
    pen.fillStyle = "#2a2a2b";
    pen.textAlign = "center";
    text(label, 0, 0, 3);
    pen.restore();
  }
  for (const y of [44, 65.7]) for (let i = 0; i < 11; i++) {
    const turn = PI * (0.75 + i * 0.15);
    pen.beginPath();
    pen.moveTo(27 + 7.4 * cos(turn), y + 7.4 * sin(turn));
    pen.lineTo(27 + 9 * cos(turn), y + 9 * sin(turn));
    pen.stroke();
  }
  text("High", 36.5, 45, 2.4);
  text("Low", 36.5, 66.7, 2.4);
  // four small response graphs
  pen.strokeRect(47, 12, 59, 0.01);
  pen.strokeRect(47, 35.5, 59, 0.01);
  for (const [x, y, bend] of [[53, 18, 5], [81, 18, -5], [53, 42, 9], [81, 42, 4]]) {
    pen.strokeRect(x, y, 0.01, 13);
    pen.strokeRect(x, y + 13, 21, 0.01);
    for (let i = -2; i <= 2; i++) {
      pen.beginPath();
      pen.moveTo(x + 2, y + 6.5 + i * (bend > 0 ? 2.2 : 0.3));
      pen.quadraticCurveTo(x + 10, y + 6.5 + i * 1.2 - bend * 0.2, x + 19, y + 6.5 + i * (bend > 0 ? 0.3 : 2.2));
      pen.stroke();
    }
  }
  text("SPEAKER OUT", 68, 79.5, 2.8);
  text("CE", 63, 117.5, 4.5);
  text("AC IN", 92, 131, 2.6);
  for (let line = 0; line < 3; line++) pen.fillRect(9, 141 + line * 1.8, 40 - line * 7, 0.5);
  pen.strokeRect(60.6, 138.5, 35, 7.5);
  text("CAUTION", 70, 143.8, 3.8);
  pen.fillStyle = "#c9a24a";
  pen.fillRect(48.9, 126, 10.4, 11);
  pen.fillStyle = "#e2e2e4";
  pen.fillRect(62.6, 3.4, 13.4, 6);
  pen.fillStyle = "#1a1a1b";
  text("MR3", 64.4, 8.1, 4.6);
}

/** The black Edifier MR3 desk speaker. Only the powered one of the pair has the front `controls` and the full back panel. */
export function createSpeaker(controls = true): Item {
  const WIDTH = 0.1255, FOOT = 0.003, HEIGHT = 0.217, FRONT = 0.088, BOARD = 0.025, ROUND = 0.0055, BACK = 0.085;
  const MIDDLE = FOOT + HEIGHT / 2, WOOFER = 0.0935, TWEETER = 0.18, ROW = 0.0285, PORT = 0.187;
  const vinyl = paint("#2b2a2a", 0.68, 0, { bumpMap: grain(2600, 2.2), bumpScale: 0.9 });
  const satin = paint("#1c1c1d", 0.5);
  const rubber = paint("#121213", 0.42);
  const gloss = paint("#0b0b0c", 0.12);
  const dark = paint("#050505", 0.9);
  const steel = paint("#b9babd", 0.3, 0.9);
  const copper = paint("#ffffff", 0.34, 0.75, { map: turnedCopper() });
  const knobCopper = paint("#d5794f", 0.34, 0.7);
  const led = paint("#101820", 0.4, 0, { emissive: "#a9d4ff", emissiveIntensity: 3 });
  const weave = carbonWeave();
  weave.repeat.set(29, 2);

  const face = pad(WIDTH - 2 * ROUND, HEIGHT, 0.0001, new Shape(), 0, MIDDLE);
  face.holes.push(new Path().absarc(0, WOOFER, 0.051, 0, PI * 2, true), new Path().absarc(0, TWEETER, 0.03, 0, PI * 2, true));
  if (controls) face.holes.push(pad(0.027, 0.012, 0.0059, new Path(), -0.037, ROW));
  // the front board from above, its two front corners round
  const lid = new Shape();
  lid.moveTo(-WIDTH / 2, 0);
  lid.lineTo(WIDTH / 2, 0);
  lid.absarc(WIDTH / 2 - ROUND, ROUND - BOARD, ROUND, 0, -PI / 2, true);
  lid.absarc(ROUND - WIDTH / 2, ROUND - BOARD, ROUND, -PI / 2, -PI, true);
  const shell = pad(WIDTH, HEIGHT, 0.0015, new Shape(), 0, MIDDLE);
  shell.holes.push(new Path().absellipse(0, PORT, 0.036, 0.0195, 0, PI * 2, true));
  const border = pad(WIDTH, HEIGHT, 0.0015, new Shape(), 0, MIDDLE);
  border.holes.push(pad(WIDTH - 0.012, HEIGHT - 0.012, 0.0005, new Path(), 0, MIDDLE));

  const parts: Object3D[] = [
    // the front board, a hairline seam, the vinyl body and the raised border round its back
    at(new Mesh(new ShapeGeometry(face, 36), satin), 0, 0, FRONT),
    at(new Mesh(new ShapeGeometry(lid, 8), satin), 0, FOOT + HEIGHT, FRONT - BOARD, -PI / 2),
    at(new Mesh(new ShapeGeometry(lid, 8), satin), 0, FOOT, FRONT - BOARD, PI / 2, PI),
    at(block(WIDTH - 0.0004, HEIGHT - 0.0004, 0.004, dark, 0.0002), 0, MIDDLE, FRONT - BOARD - 0.0005),
    at(wrap(plate(shell, FRONT + BACK - BOARD - 0.0006, 0.0006, vinyl, 24), 0.03), 0, 0, FRONT - BOARD - 0.0006),
    at(wrap(plate(border, 0.0032, 0.0005, vinyl), 0.03), 0, 0, -0.0848),
    // woofer: shallow dish, rubber roll, woven cone and copper cap
    at(turned([[0.051, 0], [0.0503, -0.0006], [0.0432, -0.0035]], satin, 72), 0, WOOFER, FRONT, FACE_FRONT),
    at(turned([[0.0434, -0.0036], [0.0427, -0.002], [0.041, 0.0004], [0.039, 0.001], [0.0368, -0.0002], [0.0352, -0.0034], [0.0343, -0.0058], [0.0335, -0.0066]], rubber, 72), 0, WOOFER, FRONT, FACE_FRONT),
    // tweeter: dish, trim ring and dome
    at(turned([[0.03, 0], [0.0294, -0.0005], [0.023, -0.003], [0.0144, -0.0058]], satin, 64), 0, TWEETER, FRONT, FACE_FRONT),
    at(turned([[0.0146, -0.006], [0.0144, -0.0042], [0.0135, -0.0036], [0.0112, -0.005], [0.0099, -0.0064]], gloss, 48), 0, TWEETER, FRONT, FACE_FRONT),
    at(turned(Array.from({ length: 9 }, (_, i) => [0.01 * cos((i / 8) * PI / 2), -0.0064 + 0.0072 * sin((i / 8) * PI / 2)]), gloss, 40), 0, TWEETER, FRONT, FACE_FRONT),
    at(word("EDIFIER", 0.021, 0.0054, "#a9a9ab", "bold"), 0, ROW, FRONT + 0.0002),
  ];
  for (const side of [-1, 1]) {
    // round front edge and side of the board
    parts.push(sheet((u, v) => {
      const s = side < 0 ? 1 - u : u, turn = Math.min(s / 0.9, 1) * PI / 2;
      return [side * (WIDTH / 2 - ROUND + ROUND * sin(turn)), FOOT + v * HEIGHT, FRONT - ROUND + ROUND * cos(turn) - Math.max(0, s - 0.9) * 10 * (BOARD - ROUND)];
    }, satin, 10, 1));
  }
  // the small holes round the tweeter, fewer towards the top and in the outer rows
  for (let row = 0; row < 5; row++) {
    const radius = 0.0162 + row * 0.0017, count = 31 - row * 3, spread = 2.75 - row * 0.3;
    for (let i = 0; i < count; i++) {
      const turn = -PI / 2 + spread * ((2 * i) / (count - 1) - 1);
      const hole = new Mesh(new CircleGeometry(0.00045, 8), dark);
      hole.position.set(radius * cos(turn), TWEETER + radius * sin(turn), FRONT - 0.0056 + (radius - 0.0144) * 0.3256);
      hole.lookAt(hole.position.x - cos(turn) * 0.3256, hole.position.y - sin(turn) * 0.3256, hole.position.z + 1);
      parts.push(hole);
    }
  }

  // The back, built facing +z and then turned round. `place` takes millimetres from the top left of its black panel.
  const rear = new Group();
  const place = (part: Object3D, x: number, y: number, z = 0.0012, turnX = 0) => rear.add(at(part, x / 1000 - 0.0565, 0.159 - y / 1000, z, turnX));
  const mouth = turned([[0.043, 0], [0.0426, 0.0014], [0.0405, 0.0024], [0.037, 0.0014], [0.0335, -0.003], [0.0315, -0.022]], gloss, 56);
  const inside = new Mesh(new CircleGeometry(0.033, 32), dark);
  mouth.scale.z = inside.scale.y = 0.545;
  rear.add(at(mouth, 0, PORT, 0, FACE_FRONT), at(inside, 0, PORT, -0.021));
  // spring terminal for the wire between the two speakers
  place(block(0.048, 0.029, 0.0024, rubber, 0.0008), 78.4, 95.5);
  place(block(0.026, 0.017, 0.001, dark, 0.0004), 77.5, 98.5, 0.0024);
  place(block(0.0086, 0.0066, 0.006, paint("#c22a20", 0.4), 0.0008), 84.3, 102.8, 0.0045, 0.3);
  place(block(0.0086, 0.0066, 0.006, gloss, 0.0008), 71, 102.8, 0.0045, 0.3);

  if (controls) {
    const pocket = pad(0.0276, 0.0126, 0.0062);
    pocket.holes.push(pad(0.0246, 0.0096, 0.0047, new Path()));
    parts.push(
      // headphone and line sockets in their oval pocket
      at(plate(pocket, 0.0045, 0.0004, satin), -0.037, ROW, FRONT + 0.0003),
      at(block(0.027, 0.012, 0.001, satin, 0.0004), -0.037, ROW, FRONT - 0.0042),
      at(turned([[0.0011, 0], [0.0011, 0.0004], [0, 0.0006]], led, 12), 0.029, ROW, FRONT, FACE_FRONT),
      // volume knob
      at(turned([[0.0088, -0.001], [0.0088, 0.0003], [0.0075, 0.0004]], dark, 32), 0.0445, ROW, FRONT, FACE_FRONT),
      at(turned([[0.007, 0.0002], [0.0072, 0.0008], [0.0072, 0.0084], [0.0066, 0.009]], knobCopper, 40), 0.0445, ROW, FRONT, FACE_FRONT),
      at(turned([[0.0066, 0.009], [0.0061, 0.0087], [0, 0.0087]], copper, 40), 0.0445, ROW, FRONT, FACE_FRONT),
      at(print(0.108, 0.026, (pen, w) => {
        const mm = w / 108;
        pen.fillStyle = pen.strokeStyle = "#a5a5a7";
        pen.textAlign = "center";
        pen.lineWidth = 0.35 * mm;
        pen.beginPath();
        pen.arc(10.8 * mm, 4.4 * mm, 1.3 * mm, PI, 0);
        pen.stroke();
        for (const x of [9.2, 11.6]) pen.fillRect(x * mm, 4.2 * mm, 0.8 * mm, 1.4 * mm);
        pen.font = `bold ${2.3 * mm}px Arial, sans-serif`;
        for (const [text, x, y] of [["AUX", 23.2, 5.4], ["–", 91, 5], ["+", 106, 5], ["OUT", 83, 20.4]] as const) pen.fillText(text, x * mm, y * mm);
      }), 0, ROW, FRONT + 0.0004),
    );
    for (const x of [-0.0431, -0.0309]) {
      parts.push(
        at(new Mesh(new TorusGeometry(0.0024, 0.0005, 8, 20), steel), x, ROW, FRONT - 0.0036),
        at(new Mesh(new CircleGeometry(0.0021, 16), dark), x, ROW, FRONT - 0.0035),
      );
    }
    place(block(0.113, 0.15, 0.0012, paint("#161617", 0.4, 0.3), 0.0004), 56.5, 75, 0.0006);
    place(print(0.113, 0.15, drawPanel), 56.5, 75, 0.0014);
    // pairing button, two tone knobs, balanced and line inputs
    place(turned([[0.0034, 0], [0.0034, 0.0016], [0.0028, 0.0022], [0, 0.0022]], rubber, 20), 27.4, 23.2, 0.0012, FACE_FRONT);
    for (const y of [44, 65.7]) {
      place(turned([[0.0062, 0], [0.006, 0.0085], [0.0053, 0.0092], [0, 0.0092]], rubber, 28), 27, y, 0.0012, FACE_FRONT);
      place(block(0.0007, 0.0045, 0.0004, steel, 0.0001), 27, y - 3, 0.0105);
    }
    for (const y of [85, 104.6]) place(turned([[0.0062, 0], [0.0062, 0.0014], [0.005, 0.002], [0.0034, 0.002], [0.0032, 0.0004], [0, 0.0004]], steel, 24), 27, y, 0.0012, FACE_FRONT);
    for (const [x, color] of [[25.2, "#b3261e"], [39.6, "#d8d8d8"]] as const) {
      place(turned([[0.0052, 0], [0.0052, 0.0012], [0.0042, 0.0014], [0.004, 0.0085], [0.0032, 0.0085], [0.0032, 0.003]], steel, 24), x, 127.5, 0.0012, FACE_FRONT);
      place(turned([[0.0032, 0.0076], [0.0015, 0.0076], [0.0013, 0.004]], paint(color, 0.5), 20), x, 127.5, 0.0012, FACE_FRONT);
    }
    // two-pin mains inlet
    place(plate(pad(0.02, 0.011, 0.0054), 0.002, 0.0006, rubber), 77.7, 130, 0.003);
    for (const x of [73.7, 81.7]) {
      place(new Mesh(new CircleGeometry(0.0034, 20), dark), x, 130, 0.0032);
      place(turned([[0.0011, 0], [0.0011, 0.0004], [0, 0.0006]], steel, 10), x, 130, 0.0032, FACE_FRONT);
    }
    for (const x of [5.4, 56, 106]) for (const y of [6.5, 74.6, 142.6]) {
      if (x === 56 && y === 74.6) continue;
      place(turned([[0.0022, 0], [0.002, 0.0008], [0, 0.0011]], steel, 14), x, y, 0.0012, FACE_FRONT);
      place(block(0.0026, 0.0005, 0.0003, dark, 0.0001, 1), x, y, 0.0023);
      place(block(0.0005, 0.0026, 0.0003, dark, 0.0001, 1), x, y, 0.0023);
    }
  }
  parts.push(at(rear, 0, 0, -BACK, 0, PI));
  for (const x of [-0.047, 0.047]) for (const z of [-0.07, 0.066]) parts.push(at(turned([[0.0065, 0], [0.007, 0.0035]], rubber, 20), x, 0, z));

  const item: Item = join(parts);
  // The cone and its copper cap, apart from the rest so that they can move with the music.
  const cone = join([
    turned([[0.0337, -0.0066], [0.029, -0.009], [0.0222, -0.0132]], paint("#8c8c8e", 0.55, 0, { map: weave }), 72),
    turned([[0.0225, -0.0134], [0.0225, -0.0118], [0.0218, -0.0112], [0.015, -0.0118], [0.007, -0.0123], [0, -0.0125]], copper, 72),
  ]);
  item.add(at(cone, 0, WOOFER, FRONT, FACE_FRONT));
  /** From 0, at rest, to 1. */
  item.userData.push = (out: number) => { cone.position.z = FRONT + out * 0.006; };
  item.userData.power = (on) => { led.emissiveIntensity = on ? 3 : 0; };
  return item;
}

/* ---------- smart speaker ---------- */

/** Knitted cloth: rows of small slanted threads. As a colour it also carries the lighter flecks. */
const knit = () =>
  tiled(picture(256, 256, (pen, w, h) => {
    pen.fillStyle = "#4a4a4c";
    pen.fillRect(0, 0, w, h);
    pen.lineCap = "round";
    pen.lineWidth = 7;
    for (let row = 0; row < 16; row++) for (let i = 0; i < 16; i++) {
      const x = i * 16 + (row % 2) * 8, y = row * 16, tone = 150 + Math.random() * 60;
      pen.strokeStyle = `rgb(${tone},${tone},${tone * 1.02})`;
      for (const dx of [0, w]) for (const dy of [0, h]) {
        pen.beginPath();
        pen.moveTo(x - dx + 3, y - dy + 13);
        pen.lineTo(x - dx + 12, y - dy + 3);
        pen.stroke();
      }
    }
  }), 7);

/** The dark cloth ball on the desk (Echo Dot, 5th generation). */
export function createEcho(): Item {
  const RADIUS = 0.05, MIDDLE = 0.039, EDGE = 0.0065;
  const weave = knit();
  const cloth = paint("#4b4a4d", 0.96, 0, { map: weave, bumpMap: weave, bumpScale: 1.6 });
  const plastic = paint("#4d4d52", 0.42, 0.3);
  const dark = paint("#070708", 0.7);
  const button = paint("#48484c", 0.35);
  const lamp = paint("#6f7176", 0.3);
  const ring = paint("#20343d", 0.35, 0, { emissive: "#1fa8e8", emissiveIntensity: 0.15 });

  // The cloth ends on a slanted cut, from the middle of the back down to the light ring in front. Plastic covers the rest.
  const low = EDGE + 0.0015 - MIDDLE;
  const cutBack = new Vector3(0, 0.001, -RADIUS), cutFront = new Vector3(0, low, Math.sqrt(RADIUS ** 2 - low ** 2));
  const cutMiddle = cutBack.clone().add(cutFront).divideScalar(2), cutAxis = cutFront.clone().sub(cutMiddle);
  const cutRadius = cutAxis.length(), rimRadius = Math.sqrt(RADIUS ** 2 - (EDGE - MIDDLE) ** 2), LIP = 11 / 12;
  const cover = sheet((u, v) => {
    const turn = u * 2 * PI, up = v < LIP ? v / LIP : 1 + (v - LIP) * 0.05;
    const rim = new Vector3(rimRadius * sin(turn), EDGE - MIDDLE, rimRadius * cos(turn));
    const cut = cutMiddle.clone().addScaledVector(cutAxis, cos(turn)).add(new Vector3(cutRadius * sin(turn), 0, 0));
    // the last row turns in to meet the cloth
    return rim.lerp(cut, up).setLength(RADIUS + 0.0005 - Math.max(0, v - LIP) * 0.011).toArray();
  }, plastic, 48, 12);

  const parts: Object3D[] = [
    turned([[0.0365, 0], [0.0375, 0.0008], [0.0378, 0.0026]], dark, 64),
    turned([[0.0366, 0.0022], [0.0374, 0.003], [0.0379, EDGE - 0.001], [0.0379, EDGE + 0.0004]], ring, 64),
    // lip that hides the cut edge of the cloth
    turned([[0.0378, EDGE - 0.0002], [0.0385, EDGE], [0.0394, EDGE + 0.0012], [0.0385, EDGE + 0.002]], dark, 64),
    at(cover, 0, MIDDLE, 0),
  ];
  // A cube blown up to a ball keeps the cloth even, with no pinch at the top.
  const tangent = (s: number) => Math.tan((s - 0.5) * PI / 2);
  for (const [turnX, turnY] of [[0, 0], [0, PI / 2], [0, PI], [0, -PI / 2], [-PI / 2, 0]]) {
    // The sides reach further down, to tuck in behind the light ring.
    const extra = turnX ? 0 : 0.2;
    const side = sheet((u, v) => {
      const p = new Vector3(tangent(u), tangent(v * (1 + extra) - extra), 1).normalize().multiplyScalar(RADIUS);
      if (extra) p.y = Math.max(p.y, EDGE - 0.0005 - MIDDLE);
      return p.toArray();
    }, cloth, 26, 26);
    tileUv(side, 1, 1 + extra);
    parts.push(at(side, 0, MIDDLE, 0, turnX, turnY));
  }
  // power socket
  const socket = 0.018, tilt = Math.asin((MIDDLE - socket) / RADIUS);
  parts.push(at(turned([[0.0046, -0.001], [0.0043, 0.0004], [0.0037, 0.0004], [0.0033, 0.0001], [0, 0.0001]], dark, 24), 0, socket, -(RADIUS + 0.0005) * cos(tilt), -PI / 2 - tilt));

  // Raised rubber marks round the top: microphone off in front, then volume up, action and volume down.
  const bar = (width: number, depth: number, turn = 0) => at(block(width, 0.0011, depth, button, 0.0004), 0, 0, 0, 0, turn);
  const marks = [
    [at(new Mesh(new TorusGeometry(0.0027, 0.0005, 6, 24), button), 0, 0.0002, 0, PI / 2), bar(0.0016, 0.0032), bar(0.008, 0.0009, 0.8)],
    [bar(0.008, 0.0014), bar(0.0014, 0.008)],
    [turned([[0.0032, -0.0008], [0.0031, 0.0005], [0.0026, 0.0007], [0.0024, 0.0004]], button, 28), turned([[0.0025, 0.0003], [0, 0.0005]], lamp, 28)],
    [bar(0.008, 0.0014)],
  ];
  marks.forEach((mark, i) => {
    const key = new Group().add(...mark), lean = new Group().add(key);
    key.position.y = RADIUS;
    key.rotation.y = -i * PI / 2; // marks face the chair
    lean.position.y = MIDDLE;
    lean.rotation.set(0.38, i * PI / 2, 0, "YXZ");
    parts.push(lean);
  });

  const item: Item = join(parts);
  item.userData.power = (on) => { ring.emissiveIntensity = on ? 4 : 0; };
  return item;
}

/* ---------- clock ---------- */

const INK = "#1d2322", GHOST = "rgba(29,35,34,.055)";
// lit bars of each digit, in the order top, top right, bottom right, bottom, bottom left, top left, middle
const BARS = ["1111110", "0110000", "1101101", "1111001", "0110011", "1011011", "1011111", "1110000", "1111111", "1111011"];

/** Seven-bar digits, slanted as on the real display. Returns where the next one starts. */
function digits(pen: CanvasRenderingContext2D, text: string, x: number, y: number, height: number, weight = 0.11) {
  const w = height * 0.5, t = height * weight, gap = t * 0.16;
  for (const sign of text) {
    pen.save();
    pen.transform(1, 0, -0.06, 1, x + height * 0.06, y);
    const bar = (lit: boolean, x1: number, y1: number, x2: number, y2: number) => {
      const flat = y1 === y2, h = t / 2;
      pen.fillStyle = lit ? INK : GHOST;
      pen.beginPath();
      const points = flat
        ? [[x1 + gap, y1], [x1 + gap + h, y1 - h], [x2 - gap - h, y1 - h], [x2 - gap, y1], [x2 - gap - h, y1 + h], [x1 + gap + h, y1 + h]]
        : [[x1, y1 + gap], [x1 + h, y1 + gap + h], [x1 + h, y2 - gap - h], [x1, y2 - gap], [x1 - h, y2 - gap - h], [x1 - h, y1 + gap + h]];
      for (const [px, py] of points) pen.lineTo(px, py);
      pen.fill();
    };
    pen.fillStyle = INK;
    if (sign === ":" || sign === ".") {
      for (const dot of sign === ":" ? [0.3, 0.68] : [0.94]) pen.fillRect(0, height * dot - t / 2, t, t);
      x += t * 2.1;
    } else if (sign === "/") {
      pen.lineWidth = t * 0.8;
      pen.strokeStyle = INK;
      pen.beginPath();
      pen.moveTo(w * 0.1, height * 0.92);
      pen.lineTo(w * 0.55, height * 0.08);
      pen.stroke();
      x += w * 0.85;
    } else {
      const lit = BARS[+sign] ?? "0000000";
      const m = height / 2, l = t / 2, r = w - t / 2, top = t / 2, end = height - t / 2;
      [[l, top, r, top], [r, top, r, m], [r, m, r, end], [l, end, r, end], [l, m, l, end], [l, top, l, m], [l, m, r, m]]
        .forEach(([x1, y1, x2, y2], i) => bar(lit[i] === "1", x1, y1, x2, y2));
      x += w + t * 0.75;
    }
    pen.restore();
  }
  return x;
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function drawClock(pen: CanvasRenderingContext2D, w: number, h: number) {
  const now = deskTime();
  const glow = pen.createLinearGradient(0, 0, w, h);
  glow.addColorStop(0, "#bcc4be");
  glow.addColorStop(1, "#a8b1ab");
  pen.fillStyle = glow;
  pen.fillRect(0, 0, w, h);
  const small = (text: string, x: number, y: number, size: number) => {
    pen.fillStyle = INK;
    pen.font = `bold ${size}px Arial, sans-serif`;
    pen.fillText(text, x, y);
  };
  digits(pen, "5", digits(pen, ".", digits(pen, "26", 62, 34, 116), 34, 116) - 2, 84, 66, 0.12);
  small("°C", 246, 62, 32);
  digits(pen, "46", 330, 70, 80);
  small("%", 430, 150, 30);
  // thermometer and signal marks
  pen.fillRect(30, 72, 7, 50);
  pen.beginPath();
  pen.arc(33.5, 130, 11, 0, 7);
  pen.fill();
  pen.lineWidth = 6;
  pen.strokeStyle = INK;
  for (const r of [10, 21, 32]) {
    pen.beginPath();
    pen.arc(446, 54, r, -PI * 0.75, -PI * 0.25);
    pen.stroke();
  }
  DAYS.forEach((day, i) => small(day.toUpperCase(), 26 + i * 67, 192, 21));
  pen.lineWidth = 3;
  pen.strokeRect(20 + DAYS.indexOf(now.weekday) * 67, 171, 58, 27);
  // drop beside the humidity
  pen.beginPath();
  pen.moveTo(312, 112);
  pen.quadraticCurveTo(326, 134, 320, 142);
  pen.arc(312, 139, 9, 0.3, PI - 0.3);
  pen.quadraticCurveTo(298, 134, 312, 112);
  pen.stroke();
  small(now.dayPeriod, 22, 240, 28);
  // an unlit digit keeps the hour on the right
  digits(pen, `${now.hour.padStart(2, " ")}:${now.minute}`, 66, 214, 164, 0.095);
  for (const [caption, x] of [["YEAR", 104], ["MONTH", 256], ["DAY", 392]] as const) small(caption, x, 402, 16);
  digits(pen, `${now.year}/${now.month}/${now.day}`, 50, 414, 76, 0.1);
}

/** The small square LASCO infrared remote with its clock display, leaning back on its fold-out stand. */
export function createClock(): Item {
  const SIZE = 0.07, MIDDLE = 0.035, DEPTH = 0.02, HINGE = 0.034, LEAN = 0.36, SWING = 0.568;
  const shell = paint("#222223", 0.58);
  const dark = paint("#0a0a0b", 0.6);
  const display = picture(512, 512, drawClock);
  const lcd = paint("#ffffff", 0.6, 0, { map: display, emissive: "#ffffff", emissiveMap: display, emissiveIntensity: 0.12 });
  const frame = pad(SIZE, SIZE, 0.0115);
  frame.holes.push(pad(0.052, 0.052, 0.002, new Path(), 0, -0.0015));

  const stand = new Group();
  stand.add(
    at(plate(pad(0.062, 0.0325, 0.0085), 0.0018, 0.0004, shell), 0, -0.01625, -0.0018, 0, PI),
    at(print(0.05, 0.024, (pen, w) => {
      pen.scale(w / 50, w / 50);
      pen.fillStyle = "#a9a9ab";
      pen.textAlign = "center";
      ["LASCO", "SMART WIFI IR PRO MAX", "Input: DC 5V/1A", "Connection: Wifi 2.4 GHz network", "Infrared Frequency: 38 KHz"].forEach((line, i) => {
        pen.font = `bold ${i ? 1.9 : 4.4}px Arial, sans-serif`;
        pen.fillText(line, 25, i ? 7.5 + i * 2.6 : 5);
      });
    }), 0, -0.0145, -0.002, 0, PI),
    // finger notch
    at(new Mesh(new CircleGeometry(0.008, 24, 0, PI), dark), 0, -0.0321, -0.0019, 0, PI),
  );
  const body = new Group();
  body.add(
    at(plate(frame, 0.0145, 0.0011, shell), 0, MIDDLE, 0),
    at(plate(pad(SIZE, SIZE, 0.0115), DEPTH - 0.0145, 0.0008, shell), 0, MIDDLE, -0.0145),
    // the window sits a little way into the frame
    at(block(0.054, 0.054, 0.002, paint("#0c0d0e", 0.85), 0.0004, 1), 0, MIDDLE - 0.0015, -0.0026),
    at(new Mesh(new PlaneGeometry(0.043, 0.045), lcd), 0, MIDDLE - 0.0022, -0.0014),
    at(word("LASCO", 0.0195, 0.0046, "#dcdcdc", "bold"), 0, MIDDLE + 0.0295, 0.0002),
    at(block(0.0009, 0.004, 0.0005, paint("#b98f7c", 0.4), 0.0002, 1), -0.0237, MIDDLE + 0.011, -0.0014),
    // back: vent ribs over a dark opening, reset window, and the bed the stand folds into
    at(plate(pad(0.063, 0.0285, 0.009), 0.0006, 0.0001, dark, 3), 0, 0.0515, -DEPTH - 0.0002, 0, PI),
    at(block(0.0085, 0.0034, 0.0014, dark, 0.0006, 1), 0.018, 0.0465, -DEPTH - 0.0004),
    at(plate(pad(0.062, 0.0325, 0.0085), 0.0006, 0.0001, dark, 3), 0, HINGE - 0.0162, -DEPTH - 0.0002, 0, PI),
    at(stand, 0, HINGE, -DEPTH, SWING),
    // charging socket in the lower edge
    at(block(0.0075, 0.0004, 0.0022, dark, 0.0001, 1), 0, 0, -0.01),
  );
  for (let i = 0; i < 13; i++) {
    const y = 0.0385 + i * 0.0021, corner = Math.max(0, y - 0.0568);
    // the top ribs get shorter to follow the round corners
    body.add(at(block(0.045 + 2 * Math.sqrt(0.009 ** 2 - corner ** 2), 0.0011, 0.0009, shell, 0.0002, 1), 0, y, -DEPTH - 0.0003));
  }
  body.rotation.x = -LEAN;
  body.position.set(0, DEPTH * sin(LEAN) - 0.0003, 0.021);

  const item: Item = join([body]);
  let shown = Math.floor(Date.now() / 60000);
  item.userData.update = () => {
    const minute = Math.floor(Date.now() / 60000);
    if (minute === shown) return;
    shown = minute;
    drawClock(display.image.getContext("2d")!, 512, 512);
    display.needsUpdate = true;
  };
  return item;
}

/* ---------- earbuds ---------- */

/** One white bud in the xz plane: the stem runs along z from the origin and the ear tip points to +x. */
function bud(white: Material, silicone: Material, dark: Material, chrome: Material) {
  const spine = new CatmullRomCurve3([
    [0, 0], [0, 0.0045], [0, 0.0095], [0.0002, 0.0145], [0.0014, 0.0186], [0.0044, 0.0219], [0.0082, 0.0235], [0.0118, 0.0241], [0.0134, 0.0243],
  ].map(([x, y]) => new Vector3(x, y, 0)));
  // half width in the plane and half thickness at each point of the spine
  const girth = new CatmullRomCurve3([
    [0.0028, 0.0027], [0.0029, 0.0027], [0.0029, 0.0027], [0.0032, 0.003], [0.006, 0.0054], [0.0075, 0.0068], [0.0072, 0.0068], [0.0052, 0.0052], [0.003, 0.003],
  ].map(([a, b]) => new Vector3(a, b, 0)), false, "catmullrom");
  const skin = (turn: number, v: number, lift = 0) => {
    const p = spine.getPoint(v), way = spine.getTangent(v), size = girth.getPoint(v);
    const side = (size.x + lift) * cos(turn);
    return [p.x - way.y * side, p.y + way.x * side, (size.y + lift) * sin(turn)];
  };
  const oval = (turn: number, v: number, long: number, wide: number, material: Material) =>
    sheet((u, r) => skin(turn + wide * (0.02 + r) * sin(u * 2 * PI), v + long * (0.02 + r) * cos(u * 2 * PI), 0.00008), material, 20, 2);
  const tip = new Group();
  tip.add(
    turned([[0.0032, 0.0012], [0.0056, -0.0004], [0.0063, 0.0002], [0.0066, 0.0012], [0.0064, 0.003], [0.0057, 0.005], [0.0046, 0.0063], [0.0038, 0.0066], [0.0031, 0.0062], [0.0028, 0.0045]], silicone, 32),
    at(turned([[0.0032, 0], [0, 0.0001]], chrome, 20), 0, 0.0046, 0),
  );
  return join([
    sheet((u, v) => skin(u * 2 * PI, v), white, 28, 44),
    at(turned([[0.0025, -0.0009], [0.0028, -0.0006], [0.0029, 0.0004]], chrome, 24), 0, 0, 0),
    at(turned([[0.0024, 0.0001], [0, 0.0001]], white, 24), 0, -0.0009, 0, PI),
    at(block(0.0016, 0.0009, 0.006, dark, 0.0003), 0.0002, 0.0001, 0),
    at(tip, 0.0112, 0.0239, 0, 0, 0, -PI / 2 + 0.1),
    // microphone vents on the head and the flat touch strip on the stem
    oval(PI / 2 - 0.45, 0.6, 0.018, 0.36, dark),
    oval(-PI / 2, 0.62, 0.02, 0.3, dark),
    oval(PI, 0.2, 0.09, 0.28, paint("#e6e6e4", 0.35)),
  ]);
}

/** The two loose buds. */
function budPair() {
  const white = paint("#f3f2ef", 0.2), silicone = paint("#eceae6", 0.5), dark = paint("#050505", 0.6), steel = paint("#a7a8ab", 0.28, 0.9);
  return [bud(white, silicone, dark, steel), bud(white, silicone, dark, steel)];
}

/** The same buds as worn, facing +z, with the origin midway between the ears. `ear` is the opening of the ear on the +x side. */
export function createWornEarbuds(ear: [x: number, y: number, z: number] = [0.068, -0.003, 0.01], size = 1) {
  return join(budPair().map((one, index) => {
    const side = index ? 1 : -1;
    const holder = new Group();
    // The ear tip goes in the opening, and the stem hangs down and a little forward.
    holder.add(at(one, -0.0118, -0.0241, 0));
    holder.rotation.set(-0.3, side > 0 ? PI : 0, 0);
    holder.scale.setScalar(size);
    holder.position.set(side * ear[0], ear[1], ear[2]);
    return holder;
  }));
}

/** The glossy black case on its back with its carabiner, and two loose buds in front of it. */
export function createEarbuds(): Item {
  const shine = paint("#111112", 0.16);
  const matt = paint("#1b1b1d", 0.45);
  const dark = paint("#050505", 0.6);
  const steel = paint("#a7a8ab", 0.28, 0.9);
  const carbon = paint("#5c5c60", 0.38, 0.1, { map: carbonWeave() });

  // The case as slices along z, from the hinge end to the socket end: [z, half width, half height], with the lid gap.
  const slices = [
    [-0.0255, 0.0005, 0.0004], [-0.0254, 0.0225, 0.0085], [-0.0238, 0.0262, 0.0115], [-0.019, 0.0292, 0.014], [-0.0132, 0.0306, 0.0149], [-0.0098, 0.0308, 0.015],
    [-0.0094, 0.0298, 0.014], [-0.0088, 0.0298, 0.014], [-0.0084, 0.031, 0.0152], [-0.003, 0.0318, 0.0155], [0.004, 0.0322, 0.0155], [0.011, 0.0322, 0.015],
    [0.0175, 0.0314, 0.0132], [0.022, 0.0292, 0.0108], [0.0245, 0.0262, 0.0085], [0.0254, 0.0225, 0.0066], [0.0255, 0.0005, 0.0004],
  ].map((slice) => new Vector3(...slice));
  const sliceAt = (v: number) => {
    const s = Math.min(v, 0.99999) * (slices.length - 1), i = Math.floor(s);
    return slices[i].clone().lerp(slices[i + 1], s - i);
  };
  const HALF = 0.0155;
  const bow = (n: number, power: number) => sign(n) * abs(n) ** power;
  const caseAt = (turn: number, slice: Vector3, lift = 0) =>
    [(slice.y + lift) * bow(cos(turn), 0.55), HALF + (slice.z + lift) * bow(sin(turn), 0.72), slice.x];
  const sliceAtZ = (z: number) => {
    const i = Math.max(1, slices.findIndex((slice) => slice.x >= z));
    return slices[i - 1].clone().lerp(slices[i], (z - slices[i - 1].x) / (slices[i].x - slices[i - 1].x));
  };
  /** The top of the case above x and z. */
  const topAt = (x: number, z: number, lift: number) => {
    const slice = sliceAtZ(z);
    return caseAt(Math.acos(bow(x / slice.y, 1 / 0.55)), slice, lift);
  };
  const ARCH = 0.0195, END = 0.0249;
  const archZ = (u: number) => END - 0.0165 * sin(u * PI) ** 0.75;
  const rim = new CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => new Vector3(...topAt(-ARCH * cos((i / 24) * PI), archZ(i / 24), 0.0002))));

  const parts: Object3D[] = [
    new Mesh(toCreasedNormals(sheet((u, v) => caseAt(u * 2 * PI, sliceAt(v)), shine, 56, 32).geometry, 0.7), shine),
    // carbon panels: under the arch and on both sides, each with a raised rim
    sheet((u, v) => topAt(-ARCH * cos(u * PI), END + (archZ(u) - END) * v, 0.0002), carbon, 28, 12),
    new Mesh(new TubeGeometry(rim, 48, 0.0009, 8), shine),
  ];
  for (const side of [0, PI]) {
    const edge = (u: number) => side + 0.42 * sin(u * 2 * PI);
    const along = (u: number) => sliceAtZ(0.005 + 0.0115 * bow(cos(u * 2 * PI), 0.7));
    parts.push(
      sheet((u, v) => caseAt(side + (u - 0.5) * 0.72, sliceAtZ(-0.006 + v * 0.022), 0.0003), carbon, 12, 12),
      new Mesh(new TubeGeometry(new CatmullRomCurve3(Array.from({ length: 28 }, (_, i) => new Vector3(...caseAt(edge(i / 28), along(i / 28), 0.0003))), true), 56, 0.0008, 6, true), shine),
    );
  }
  parts.push(
    // latch across the lid gap, with its slide
    at(plate(pad(0.0215, 0.0062, 0.003), 0.002, 0.0007, matt), 0, 0.0325, -0.0065, -PI / 2),
    at(block(0.006, 0.0024, 0.0078, shine, 0.001), 0.0015, 0.0328, -0.0065),
    // socket in the end
    at(plate(pad(0.0112, 0.0046, 0.0022), 0.0012, 0.0005, steel), 0, 0.0128, 0.0266),
    at(plate(pad(0.0092, 0.0028, 0.0013), 0.0004, 0.0001, dark), 0, 0.0128, 0.0268),
  );

  // carabiner: a five-sided ring with a gate, on a short strap
  const ring = new Shape([[0, -0.0035], [0.0045, -0.0072], [0.021, -0.0102], [0.0255, -0.0062], [0.027, 0.0048], [0.0245, 0.0068], [0.004, 0.0068], [0, 0.0034]].map(([x, y]) => new Vector2(x, y)));
  ring.holes.push(new Path([[0.0042, 0.0012], [0.0066, 0.004], [0.0225, 0.004], [0.0238, 0.0028], [0.0226, -0.0046], [0.0198, -0.0072], [0.0064, -0.0046], [0.0042, -0.0022]].map(([x, y]) => new Vector2(x, y))));
  const hook = new Group();
  hook.add(
    at(plate(ring, 0.0036, 0.0009, shine), 0, 0.0036, 0, -PI / 2),
    at(block(0.0145, 0.0022, 0.0016, matt, 0.0006), 0.0144, 0.0038, -0.0054),
    at(turned([[0.0013, 0], [0.0013, 0.0042], [0.0009, 0.0046], [0, 0.0046]], steel, 16), 0.0068, 0, -0.0054),
    at(turned([[0.0011, 0], [0.0011, 0.004], [0, 0.0042]], steel, 16), 0.0222, 0, -0.0054),
  );
  parts.push(
    at(hook, 0.0365, 0, 0.0035, 0, -0.18),
    at(new Mesh(new TorusGeometry(0.0034, 0.0008, 10, 24), steel), 0.0362, 0.0052, 0.003, 0.3),
    at(block(0.0075, 0.0016, 0.0052, matt, 0.0006), 0.0325, 0.0082, 0.003, 0, 0, -0.5),
  );

  const buds = budPair();
  const near = at(buds[0], -0.034, 0.0069, 0.062, -PI / 2, 0, -0.45);
  const far = at(buds[1], 0.034, 0.0069, 0.061, -PI / 2, 0, 1.15);
  const shell = join(parts);
  // Named so the scene can lay the buds elsewhere on the desk.
  shell.name = "case";
  near.name = "bud-left";
  far.name = "bud-right";
  const item: Item = new Group();
  item.add(shell, near, far);
  for (const part of item.children) {
    part.position.x -= 0.0145;
    part.position.z -= 0.022;
  }
  return item;
}

/* ---------- wallet ---------- */

/** The worn dark leather card wallet with its strap and snap. */
export function createWallet(): Item {
  const WIDTH = 0.068, LENGTH = 0.098, EDGE = 0.006;
  const bump = grain(1500, 4);
  const leather = paint("#272220", 0.62, 0, { bumpMap: bump, bumpScale: 1.2 });
  const worn = paint("#ffffff", 0.64, 0, {
    bumpMap: bump, bumpScale: 1.2,
    // rubbed pale along the edges, as on the real one
    map: picture(512, 736, (pen, w, h) => {
      pen.fillStyle = "#2b2523";
      pen.fillRect(0, 0, w, h);
      for (let i = 0; i < 5000; i++) {
        const turn = Math.random() * 2 * (w + h);
        const inset = 6 + Math.random() ** 2 * 26;
        const [x, y] = turn < w ? [turn, inset] : turn < w + h ? [w - inset, turn - w] : turn < 2 * w + h ? [turn - w - h, h - inset] : [inset, turn - 2 * w - h];
        pen.fillStyle = `rgba(150,132,118,${0.01 + Math.random() * 0.03})`;
        pen.beginPath();
        pen.ellipse(x, y, 2 + Math.random() * 7, 2 + Math.random() * 7, 0, 0, 7);
        pen.fill();
      }
    }),
  });
  const steel = paint("#c8c5be", 0.25, 0.95);
  const thread = paint("#14110f", 0.8);

  // The top pocket has a notch at the near end to push the cards out.
  const pocket = new Shape();
  const w = WIDTH / 2 - 0.001, l = LENGTH / 2 - 0.0015;
  pocket.moveTo(-w + EDGE, -l);
  pocket.lineTo(-0.0085, -l);
  pocket.bezierCurveTo(-0.007, -l + 0.0065, -0.005, -l + 0.008, 0.002, -l + 0.008);
  pocket.bezierCurveTo(0.009, -l + 0.008, 0.011, -l + 0.0065, 0.0125, -l);
  pocket.absarc(w - EDGE, -l + EDGE, EDGE, -PI / 2, 0, false);
  pocket.absarc(w - EDGE, l - EDGE, EDGE, 0, PI / 2, false);
  pocket.absarc(-w + EDGE, l - EDGE, EDGE, PI / 2, PI, false);
  pocket.absarc(-w + EDGE, -l + EDGE, EDGE, PI, PI * 1.5, false);
  const top = plate(pocket, 0.0018, 0.0007, worn);
  const { position, uv } = top.geometry.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i) / WIDTH + 0.5, position.getY(i) / LENGTH + 0.5);

  const filler = wrap(plate(pocket, 0.005, 0.0005, leather), 0.03);
  filler.scale.set(0.975, 0.985, 1);

  const flat = (part: Mesh, y: number, x = 0, z = 0) => at(part, x, y, z, -PI / 2);
  const leaf = (width: number, length: number, thickness: number) => wrap(plate(pad(width, length, EDGE), thickness, 0.0008, leather), 0.03);
  const parts: Object3D[] = [
    flat(leaf(WIDTH, LENGTH, 0.0022), 0.0022),
    flat(leaf(WIDTH - 0.0014, LENGTH - 0.0016, 0.0021), 0.0044, 0.0004),
    flat(leaf(WIDTH - 0.0006, LENGTH - 0.0006, 0.0022), 0.0069),
    flat(filler, 0.0115),
    flat(top, 0.0132),
  ];
  // the cards: a stack with coloured edges that shows in the notch and at the far end
  for (const [i, color] of ["#d9d2c2", "#a5432f", "#e8e6e1", "#2f479c", "#8fa9cf"].entries()) {
    parts.push(flat(plate(pad(0.0545, 0.0856, 0.0032), 0.0008, 0.0002, paint(color, 0.35)), 0.0079 + i * 0.00082, 0.001, 0.0032 - i * 0.0019 - (i === 4 ? 0.006 : 0)));
  }
  // The strap comes up over the far edge, runs along the top and ends in front of the notch.
  const line = new CatmullRomCurve3([[0.004, -0.0494], [0.0095, -0.0502], [0.0137, -0.0484], [0.0145, -0.043], [0.0143, -0.02], [0.0146, 0.008], [0.0151, 0.0185], [0.0146, 0.029], [0.0139, 0.0365]].map(([y, z]) => new Vector3(0, y, z)));
  const strap = (u: number, v: number) => {
    // around a flat cross-section with rounded sides
    const turn = u * 2 * PI, p = line.getPoint(v), way = line.getTangent(v);
    const half = 0.0125 * (1 - 0.1 * Math.max(0, (v - 0.94) / 0.06) ** 2), thick = 0.0009 * bowed(sin(turn));
    return [0.002 + half * bowed(cos(turn)), p.y + way.z * thick, p.z - way.y * thick];
  };
  const bowed = (n: number) => sign(n) * abs(n) ** 0.35;
  const band = sheet(strap, leather, 40, 48);
  tileUv(band, 1.4, 3);
  parts.push(
    band,
    at(block(0.0236, 0.0014, 0.0008, thread, 0.0003), 0.002, 0.0139, 0.0366),
    // snap with its dimple, the slit below it and the metal clip at the far end
    at(turned([[0.0044, 0], [0.0043, 0.0008], [0.0035, 0.0013], [0.0026, 0.0011], [0, 0.0009]], steel, 32), 0.003, 0.0158, 0.0185),
    at(block(0.0011, 0.0003, 0.0085, thread, 0.0001), 0.003, 0.0157, 0.0272, 0.05),
    at(block(0.018, 0.0012, 0.0022, steel, 0.0005), 0.002, 0.0154, -0.0462),
  );
  // stitches along both long sides
  for (const x of [-1, 1]) for (let i = 0; i < 22; i++) parts.push(at(block(0.0005, 0.0004, 0.0026, thread, 0.0001, 1), x * (w - 0.0024), 0.0133, (i - 10.5) * 0.0039));
  return join(parts);
}

/** Repeats a sheet's own u and v, for textures that are shared at a fixed size. */
function tileUv(part: Mesh, across: number, along: number) {
  const { uv } = part.geometry.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * across, uv.getY(i) * along);
}
