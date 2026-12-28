import {
  AdditiveBlending, BoxGeometry, BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, PlaneGeometry, RepeatWrapping, Vector3, type Material, type Object3D, type Texture,
} from "three";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { at, block, join, paint, picture, type Item } from "./kit";
import { createG60 } from "./armG60";
import { createH100 } from "./armH100";
import { cable, tube } from "./metal";
import { strip } from "./rgb";

/* An ASUS TUF Gaming VG34VQL3A (808 x 364 x 111 mm) with a Logitech C270 on top, and a Samsung LS24F32xG (540.7 x 320.4 x 36.2 mm) on its side.
   Each screen hangs on its own arm, see armG60.ts and armH100.ts.
   Both models have the same origin, so put them at the same spot; turning the tall one swings it around the origin. */

type Screen = Item & { userData: { screen: Mesh; panel: Object3D; arm: Object3D } };

const CURVE = 1.5;
const PLATE = 0.064; // from the origin to the back of either monitor

/** Skins a row of closed outlines. Edges between the bands stay crisp, unless they are to be `smooth`. */
function loft(outlines: Vector3[][], material: Material, smooth = false) {
  const bands = outlines.slice(1).map((outer, i) => {
    const inner = outlines[i], count = inner.length, faces: number[] = [];
    for (let a = 0; a < count; a++) {
      const b = (a + 1) % count;
      faces.push(a, a + count, b + count, a, b + count, b);
    }
    const points = [...inner, ...outer];
    const band = new BufferGeometry().setFromPoints(points).setIndex(faces);
    band.setAttribute("uv", new Float32BufferAttribute(new Float32Array(points.length * 2), 2));
    band.computeVertexNormals();
    return band;
  });
  const skin = mergeGeometries(bands);
  return new Mesh(smooth ? toCreasedNormals(skin, 0.7) : skin, material);
}

/** A surface through the points that `spot` gives for u and v from 0 to 1. Its material has to be double-sided. */
function sheet(columns: number, rows: number, material: Material, spot: (u: number, v: number) => number[]) {
  const surface = new PlaneGeometry(1, 1, columns, rows), { position, uv } = surface.attributes;
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = spot(uv.getX(i), uv.getY(i));
    position.setXYZ(i, x, y, z);
    uv.setXY(i, x, y); // in metres, for the ribs
  }
  surface.computeVertexNormals();
  return new Mesh(surface, material);
}

/** A closed curve between an ellipse (`square` = 2) and a rectangle. */
const oval = (count: number, wide: number, high: number, square: number) => Array.from({ length: count }, (_, i) => {
  const angle = (i / count) * Math.PI * 2, c = Math.cos(angle), s = Math.sin(angle);
  return [wide * Math.sign(c) * Math.abs(c) ** (2 / square), high * Math.sign(s) * Math.abs(s) ** (2 / square)];
});

const mix = (from: number, to: number, t: number) => from + (to - from) * t;

/** A rounded rectangle around the origin, with enough points along the width to be curved later. */
function outline(left: number, right: number, bottom: number, top: number, radius: number, z: number) {
  const points: Vector3[] = [];
  const corners = [[right, bottom, -1, 1], [right, top, -1, -1], [left, top, 1, -1], [left, bottom, 1, 1]];
  corners.forEach(([x, y, inX, inY], corner) => {
    for (let i = 0; i <= 4; i++) {
      const angle = ((corner - 1 + i / 4) * Math.PI) / 2;
      points.push(new Vector3(x + inX * radius + Math.cos(angle) * radius, y + inY * radius + Math.sin(angle) * radius, z));
    }
    if (corner % 2 === 0) return;
    const from = points[points.length - 1].x, to = corner === 1 ? left + radius : right - radius;
    for (let i = 1; i < 48; i++) points.push(new Vector3(from + ((to - from) * i) / 48, y, z));
  });
  return points;
}

/** Curves flat parts around a standing axis in front of them, so the ends come towards the viewer. */
function bend(parts: Object3D) {
  parts.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    const { position, normal } = part.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const angle = position.getX(i) / CURVE, reach = CURVE - position.getZ(i);
      const sin = Math.sin(angle), cos = Math.cos(angle), x = normal.getX(i), z = normal.getZ(i);
      position.setXYZ(i, reach * sin, position.getY(i), CURVE - reach * cos);
      normal.setXYZ(i, x * cos - z * sin, normal.getY(i), x * sin + z * cos);
    }
    part.geometry.computeBoundingSphere();
  });
}

/** Print on a see-through plane, `height` metres high and four times as wide. The pen starts in the middle of 512 x 128. */
function print(height: number, color: string, draw: (pen: CanvasRenderingContext2D) => void) {
  const image = picture(512, 128, (pen) => {
    pen.fillStyle = pen.strokeStyle = color;
    pen.translate(256, 64);
    draw(pen);
  });
  const ink = paint("#ffffff", 0.5, 0.2, { map: image, transparent: true, depthWrite: false });
  return new Mesh(new PlaneGeometry(height * 4, height, 8, 1), ink);
}

const lettering = (text: string, height: number, color: string, font: string) => print(height, color, (pen) => {
  pen.font = font;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillText(text, 0, 0);
});

/** The slanted ASUS word. */
const asus = (height: number, color: string) => print(height, color, (pen) => {
  pen.lineWidth = 19;
  pen.transform(1, 0, -0.3, 1, 0, 0);
  const letterS = [[104, -46], [14, -46], [14, -4], [92, -4], [92, 46], [0, 46]];
  const lines = [[[-216, 56], [-150, -46], [-126, -46], [-126, 56]], [[-172, 24], [-126, 24]], letterS.map(([x, y]) => [x - 104, y]), [[24, -56], [24, 46], [104, 46], [104, -56]], letterS.map(([x, y]) => [x + 130, y])];
  for (const line of lines) {
    pen.beginPath();
    for (const [x, y] of line) pen.lineTo(x, y);
    pen.stroke();
  }
});

type Frame = { width: number; height: number; left: number; right: number; bottom: number; top: number; rim: number };

/** The bezel and the sides around a picture that is centred on the origin. They end `rim` + 3 mm behind it. */
function housing(frame: Frame, front: Material, back: Material) {
  const { width, height, rim } = frame;
  const left = -width / 2 - frame.left, right = width / 2 + frame.right, bottom = -height / 2 - frame.bottom, top = height / 2 + frame.top;
  const edge = (inset: number, z: number) => outline(left + inset, right - inset, bottom + inset, top - inset, Math.max(0.0004, 0.004 - inset), z);
  const opening = (z: number) => outline(-width / 2, width / 2, -height / 2, height / 2, 0.0004, z);
  return [
    loft([opening(-0.002), opening(0.0012), edge(0.001, 0.0012), edge(0, 0.0002), edge(0, -0.004)], front),
    loft([edge(0, -0.004), edge(0.0006, -0.0046), edge(0, -0.0052), edge(0, -rim), edge(0.003, -rim - 0.003), edge(0.009, -rim - 0.0026)], back),
  ];
}

/** A socket that opens downwards. */
const socket = (x: number, y: number, z: number, width: number, depth: number, metal: Material, hole: Material) => [
  at(new Mesh(new BoxGeometry(width, 0.002, depth), metal), x, y, z), at(new Mesh(new BoxGeometry(width - 0.002, 0.001, depth - 0.002), hole), x, y - 0.0008, z),
];

/** A row of vent slots. */
const slots = (from: number, to: number, y: number, z: number, height: number, depth: number, hole: Material) =>
  Array.from({ length: Math.floor((to - from) / 0.0065) }, (_, i) => at(new Mesh(new BoxGeometry(0.0028, height, depth), hole), from + (i + 0.5) * 0.0065, y, z));

function screenOf(width: number, height: number, segments: number, image?: Texture) {
  const map = image ?? picture(64, 64, (pen, w, h) => {
    const blue = pen.createLinearGradient(0, 0, w, h);
    blue.addColorStop(0, "#16294d");
    blue.addColorStop(1, "#070d1c");
    pen.fillStyle = blue;
    pen.fillRect(0, 0, w, h);
  });
  const light = new MeshBasicMaterial({ map, toneMapped: false });
  const screen = new Mesh(new PlaneGeometry(width, height, segments, 1), light);
  // Adds only reflections, so the picture keeps its colours and a dark screen still looks like glass.
  const sheen = paint("#000000", 0.38, 0, { transparent: true, opacity: 0.45, blending: AdditiveBlending, depthWrite: false });
  const glass = new Mesh(new PlaneGeometry(width, height, segments, 1).translate(0, 0, 0.0006), sheen);
  glass.raycast = () => {}; // clicks belong to the picture
  const standby = new MeshBasicMaterial();
  const power = (on: boolean) => {
    light.color.set(on ? "#ffffff" : "#000000");
    standby.color.set(on ? "#dfeaff" : "#ff8a1f");
  };
  power(true);
  return { screen, glass, standby, power };
}

/** The webcam, with the top edge of the monitor at y=0 and the front of the bezel at z=0. */
function webcam() {
  const body = paint("#1c1d1f", 0.5), shine = paint("#1d1e20", 0.3), face = paint("#0a0a0c", 0.35), dark = paint("#030304", 0.1, 0.3);
  const ring = (wide: number, high: number, z: number, square = 3) => oval(48, wide, high, square).map(([x, y]) => new Vector3(x, y, z));
  const lens = (radius: number, z: number, material: Material) => at(tube(radius, 0.001, material), -0.0168, 0, z, Math.PI / 2);
  const camera = join([
    // a softly domed front plate, a seam, and a bowl behind it
    loft([ring(0.0001, 0.0001, 0.0208), ring(0.02, 0.009, 0.0205), ring(0.0325, 0.0135, 0.0196), ring(0.0355, 0.0152, 0.0185), ring(0.03645, 0.016, 0.0168)], shine, true),
    loft([ring(0.0362, 0.0158, 0.0168), ring(0.0362, 0.0158, 0.0162), ring(0.036, 0.0157, 0.013), ring(0.0345, 0.0147, 0.0075), ring(0.031, 0.0122, 0.003), ring(0.027, 0.0095, 0.0014), ring(0.0001, 0.0001, 0.0014)], body, true),
    at(loft([ring(0.0001, 0.0001, 0.0212, 4), ring(0.0172, 0.0074, 0.0212, 2.6), ring(0.018, 0.0082, 0.0192, 2.6)], face), -0.0122, -0.0004, 0),
    lens(0.0056, 0.0213, body), lens(0.0043, 0.0216, dark), lens(0.0021, 0.0219, shine),
    at(block(0.0015, 0.0066, 0.001, paint("#23261c", 0.4), 0.0006), -0.0266, 0, 0.0211),
    ...[-1, 0, 1].flatMap((x) => [-1, 0, 1].map((y) => at(new Mesh(new BoxGeometry(0.0008, 0.0008, 0.0004), dark), -0.001 + x * 0.0022, y * 0.0022, 0.0213))),
    at(lettering("logi", 0.0088, "#dcdcde", "600 92px Arial, sans-serif"), 0.0208, 0, 0.0207),
  ]);
  const clip = [
    // over the top edge, a hinge, then down along the sloping back
    at(block(0.034, 0.0036, 0.032, body, 0.0014), 0, 0.0022, -0.012), at(tube(0.0032, 0.032, body), 0, 0.0014, -0.0275, 0, 0, Math.PI / 2),
    at(block(0.034, 0.042, 0.0036, body, 0.0014), 0, -0.0185, -0.0325, 0.31), at(block(0.032, 0.008, 0.004, face, 0.0015), 0, -0.0345, -0.0353, 0.31),
    cable([[0, 0.006, 0.003], [0.004, 0.0095, -0.01], [0.02, 0.008, -0.028], [0.036, -0.012, -0.04], [0.06, -0.06, -0.056], [0.12, -0.16, -0.06], [0.165, -0.25, -0.054], [0.18, -0.305, -0.044], [0.192, -0.305, -0.032], [0.194, -0.28, -0.029]], 0.0014, body),
    at(block(0.013, 0.018, 0.0055, body, 0.001), 0.194, -0.274, -0.029),
  ];
  return new Group().add(at(camera, 0, 0.004, 0), ...clip);
}

/** The TUF back in flat measures: a swollen middle, a wing at each side, and a tray for the plugs cut into the bottom. */
function tufBack(frame: Frame, back: Material, trim: Material, hole: Material) {
  const side = frame.width / 2 + frame.left - 0.003, top = frame.height / 2 + frame.top - 0.003, bottom = -frame.height / 2 - frame.bottom + 0.003;
  const tray = bottom + 0.095, floor = 0.0195, base = frame.rim + 0.003;
  // where the middle ends and the wing begins
  const ridge = (y: number) => (y > tray ? mix(side - 0.002, 0.275, (top - y) / (top - tray)) : mix(0.275, 0.3, (tray - y) / (tray - bottom)));
  const middle = (u: number, y: number) => base + (DEEP - base) * (1 - 0.3 * u * u) * Math.sin(Math.min(1, (top - y) / 0.17) * Math.PI / 2);
  const depth = (x: number, y: number) => {
    const end = ridge(y), out = Math.abs(x);
    if (out <= end) return middle(out / end, y);
    return mix(y > tray ? middle(1, y) : mix(middle(1, tray), 0.034, (tray - y) / (tray - bottom)), base, (out - end) / (side - end));
  };
  // half a millimetre of overlap at the ridge, so no light shows through the seam
  const wing = (hand: number, u: number, y: number) => {
    const x = mix(ridge(y) + 1e-6, side, u);
    return [hand * (u ? x : x - 0.0005), y, -depth(x, y)];
  };
  const wingEdge = (y: number) => depth(ridge(y) + 1e-6, y);

  /** A line drawn over the back, `width` wide from side to side. */
  const line = (points: number[][], width: number, material: Material) => points.slice(1).map(([x, y], i) => sheet(1, 6, material, (u, v) => {
    const [fromX, fromY] = points[i], long = Math.hypot(x - fromX, y - fromY), off = (u - 0.5) * width;
    const px = mix(fromX, x, v) + ((y - fromY) / long) * off, py = mix(fromY, y, v) - ((x - fromX) / long) * off;
    return [px, py, -depth(px, py) - 0.0005];
  }));

  const parts: Object3D[] = [
    sheet(28, 14, back, (u, v) => {
      const y = mix(tray, top, v), x = mix(-1, 1, u) * ridge(y);
      return [x, y, -depth(x, y)];
    }),
    sheet(28, 1, back, (u, v) => [mix(-0.275, 0.275, u), tray + 0.0004, -mix(floor, middle(mix(-1, 1, u), tray), v)]),
    sheet(12, 1, back, (u, v) => [mix(-0.302, 0.302, u), mix(bottom, tray + 0.001, v), -floor]),
  ];
  for (const hand of [-1, 1]) {
    parts.push(
      sheet(5, 14, back, (u, v) => wing(hand, u, mix(tray, top, v))),
      sheet(5, 4, back, (u, v) => wing(hand, u, mix(bottom, tray, v))),
      sheet(1, 4, back, (u, v) => { const y = mix(bottom, tray, v); return [hand * ridge(y), y, -mix(floor, wingEdge(y), u)]; }),
      sheet(5, 1, back, (u, v) => { const x = mix(0.3 + 1e-6, side, u); return [hand * x, bottom, -mix(base - 0.001, depth(x, bottom), v)]; }),
      ...line([[0.375, 0.155], [0.318, 0.08], [0.29, 0.05]].map(([x, y]) => [hand * x, y]), 0.0014, hole),
      ...line([[0.32, 0.082], [0.282, 0.035]].map(([x, y]) => [hand * x, y]), 0.008, hole),
      ...line([[0.284, 0.038], [0.243, -0.045], [0.264, -0.085]].map(([x, y]) => [hand * x, y]), 0.004, trim),
      ...line([[0.392, 0.13], [0.354, -0.008], [0.386, -0.03], [0.386, -0.053], [0.366, -0.068], [0.386, -0.087], [0.386, -0.106], [0.366, -0.121], [0.386, -0.14], [0.386, -0.159], [0.364, -0.176]]
        .map(([x, y]) => [hand * x, y]), 0.0016, trim),
    );
  }
  // vents along the top edge, in four groups
  for (const [from, to] of [[-0.36, -0.2], [-0.18, -0.01], [0.01, 0.18], [0.2, 0.36]]) parts.push(...slots(from, to, top - 0.005, -depth(0, top - 0.005), 0.007, 0.0014, hole));

  // sockets under the ceiling of the tray, from the USB hub to the picture inputs
  const z = -0.036, blue = paint("#2463a8", 0.5), metal = paint("#a5a7aa", 0.4, 0.8), y = tray - 0.0006;
  parts.push(
    ...socket(0.212, y, z, 0.012, 0.011, blue, hole), ...socket(0.194, y, z - 0.004, 0.0145, 0.006, metal, blue), ...socket(0.194, y, z + 0.004, 0.0145, 0.006, metal, blue),
    ...socket(0.1, y, z, 0.029, 0.021, trim, hole), at(block(0.108, 0.0016, 0.019, metal, 0.0006), -0.112, y, z),
    ...[[-0.07, 0.0155], [-0.092, 0.0155], [-0.115, 0.0175], [-0.14, 0.0175], [-0.158, 0.006]].flatMap(([x, width]) => socket(x, y - 0.0008, z, width, 0.006, trim, hole)),
    ...slots(0.115, 0.18, tray, z, 0.0012, 0.018, hole), ...slots(0.225, 0.262, tray, z, 0.0012, 0.014, hole), ...slots(-0.262, -0.175, tray, z, 0.0012, 0.016, hole),
    at(block(0.085, 0.036, 0.0008, trim, 0.0003), -0.12, bottom + 0.032, -floor),
    at(new Mesh(new BoxGeometry(0.008, 0.0035, 0.001), hole), -0.352, -0.11, -depth(0.352, -0.11)), // the lock slot
  );
  // the light strip: once around, a little inside the edge
  const [across, low, high] = [side - 0.025, bottom + 0.014, top - 0.03];
  const lies = (x: number, y: number) => (y < tray && Math.abs(x) < ridge(y) ? floor : depth(x, y)) + 0.001;
  const turns = [[-across, low], [across, low], [across, high], [-across, high], [-across, low]];
  for (const [i, [toX, toY]] of turns.slice(1).entries()) {
    const [fromX, fromY] = turns[i], pieces = Math.round(Math.hypot(toX - fromX, toY - fromY) * 30);
    const spot = (t: number) => { const x = mix(fromX, toX, t), y = mix(fromY, toY, t); return new Vector3(x, y, -lies(x, y)); };
    parts.push(...strip(Array.from({ length: pieces }, (_, k) => [spot(k / pieces), spot((k + 1) / pieces), new Vector3(0, 0, -1)])));
  }
  return parts;
}

const DEEP = 0.0555; // the thickest part of the ultrawide

export function createUltrawide(image?: Texture): Screen {
  const frame: Frame = { width: 0.7972, height: 0.3337, left: 0.0066, right: 0.0066, bottom: 0.0218, top: 0.0085, rim: 0.016 };
  const black = paint("#121214", 0.5), back = paint("#1b1b1d", 0.62, 0, { side: DoubleSide }), trim = paint("#303034", 0.4, 0.3, { side: DoubleSide });
  const hole = paint("#030303", 0.95, 0, { side: DoubleSide });
  const { screen, glass, standby, power } = screenOf(frame.width, frame.height, 32, image);
  const middle = new Vector3(0.33, 0.145 + frame.bottom + frame.height / 2, PLATE + DEEP);
  const chin = -(frame.height + frame.bottom) / 2, under = -frame.height / 2 - frame.bottom;
  const mount = (frame.top - frame.bottom) / 2; // the plate sits in the middle of the housing, not of the picture

  const shell = join([
    ...housing(frame, black, back), ...tufBack(frame, back, trim, hole), at(block(0.13, 0.13, 0.012, trim, 0.0006), 0, mount, -DEEP + 0.0055),
    at(asus(0.0072, "#a9abb0"), 0, chin, 0.0015), at(asus(0.034, "#77787d"), 0, 0.112, -0.0394, 0.28, Math.PI),
    // the joystick with two keys at each side, under the middle
    at(tube(0.0045, 0.006, trim), 0, under - 0.002, -0.011), ...[-0.03, -0.017, 0.017, 0.03].map((x) => at(block(0.007, 0.003, 0.005, trim, 0.001), x, under - 0.0006, -0.011)),
    at(new Mesh(new BoxGeometry(0.004, 0.001, 0.002), standby), 0.045, under - 0.0003, -0.004),
  ]);
  const monitor = new Group();
  monitor.add(shell, screen, glass);
  bend(monitor);
  monitor.position.copy(middle);

  // The two HDMI and power plugs sit in the tray for the plugs, on the back.
  const stand = createG60(new Vector3(middle.x, middle.y + mount, PLATE), [new Vector3(0.238, 0.226, 0.0865), new Vector3(0.43, 0.226, 0.0865)]);

  const item = new Group() as Screen;
  const eye = join([at(webcam(), middle.x, middle.y + frame.height / 2 + frame.top, middle.z + 0.0012)]); // apart, so that it can be clicked
  item.add(stand, monitor, eye);
  Object.assign(item.userData, { screen, power, webcam: eye, panel: monitor, arm: stand, tape: stand.userData.tape });
  return item;
}

export function createTallMonitor(image?: Texture): Screen {
  // The housing is built lying down and then turned upright, so its chin becomes the right edge.
  const frame: Frame = { width: 0.52704, height: 0.29646, left: 0.00683, right: 0.00683, bottom: 0.01704, top: 0.0069, rim: 0.004 };
  const black = paint("#111113", 0.5), trim = paint("#28282b", 0.5, 0.2), hole = paint("#030303", 0.95);
  const ribs = picture(4, 32, (pen, width, height) => {
    const wave = pen.createLinearGradient(0, 0, 0, height);
    for (const [stop, shade] of [[0, "#3a3a3a"], [0.2, "#d0d0d0"], [0.45, "#ffffff"], [0.75, "#b0b0b0"], [1, "#3a3a3a"]] as const) wave.addColorStop(stop, shade);
    pen.fillStyle = wave;
    pen.fillRect(0, 0, width, height);
  });
  ribs.wrapS = ribs.wrapT = RepeatWrapping;
  ribs.anisotropy = 8;
  ribs.repeat.set(1, 1 / 0.0032); // one rib every 3.2 mm
  const back = paint("#232326", 0.6, 0, { side: DoubleSide, map: ribs });
  const { screen, glass, standby, power } = screenOf(frame.height, frame.width, 1, image);

  const right = frame.width / 2 + frame.right, top = frame.height / 2 + frame.top, bottom = -frame.height / 2 - frame.bottom, chin = -(frame.height + frame.bottom) / 2;
  const deep = 0.035, box = { width: 0.39, top: top - 0.125, bottom: top - 0.269 }, hub = (box.top + box.bottom) / 2;
  const slope = (y: number) => mix(0.007, 0.0145, (top - y) / (top - bottom)); // the panel is thin at the top and thicker at the chin
  const side = right - 0.0012, under = bottom + 0.0012, ports = box.bottom - 0.0004;
  const wall = (x: number) => sheet(1, 1, trim, (u, v) => { const y = mix(under, top - 0.0012, v); return [x, y, -mix(0.004, slope(y), u)]; });
  const laid = new Group().add(
    ...housing(frame, black, trim), at(block(right * 2 - 0.003, frame.bottom - 0.001, 0.0024, black, 0.0009), 0, chin, 0.0011),
    sheet(1, 1, back, (u, v) => { const y = mix(under, top - 0.0012, v); return [mix(-side, side, u), y, -slope(y)]; }),
    wall(-side), wall(side), sheet(1, 1, trim, (u, v) => [mix(-side, side, u), under, -mix(0.004, slope(under), v)]),
    at(new Mesh(new BoxGeometry(side * 2, 0.0008, 0.0006), hole), 0, bottom + 0.062, -slope(bottom + 0.062)),
    // the electronics box: slats stacked behind each other, with a ribbed lid
    ...Array.from({ length: 6 }, (_, i) => at(new Mesh(new BoxGeometry(box.width, box.top - box.bottom, 0.0022), trim), 0, hub, -0.0125 - i * 0.0042)),
    at(new Mesh(new BoxGeometry(box.width - 0.006, box.top - box.bottom - 0.002, deep - 0.012), hole), 0, hub, -(deep + 0.009) / 2),
    sheet(1, 1, back, (u, v) => [mix(-0.5, 0.5, u) * box.width, mix(box.bottom, box.top, v), -deep + 0.0003]),
    // the slot for its own stand, the labels, the joystick and the lock slot
    at(block(0.086, 0.044, 0.012, hole, 0.001), 0, box.bottom - 0.023, -0.017), at(block(0.074, 0.03, 0.013, trim, 0.001), 0, box.bottom - 0.019, -0.0175),
    ...[-0.1, -0.152].flatMap((x) => [0.0135, 0.031].map((y) => at(new Mesh(new BoxGeometry(0.0505, 0.016, 0.0006), black), x, bottom + y, -slope(bottom + y)))),
    at(new Mesh(new BoxGeometry(0.024, 0.024, 0.001), hole), 0.166, box.bottom + 0.0125, -deep), at(tube(0.0065, 0.004, trim), 0.166, box.bottom + 0.012, -deep - 0.0002, Math.PI / 2),
    at(new Mesh(new BoxGeometry(0.008, 0.0035, 0.001), hole), -0.15, box.bottom + 0.012, -deep),
    ...socket(0.119, ports, -0.025, 0.009, 0.009, trim, hole), ...socket(0.099, ports, -0.025, 0.0155, 0.006, trim, hole), ...socket(0.074, ports, -0.025, 0.0155, 0.006, trim, hole),
    at(lettering("SAMSUNG", 0.0068, "#9a9ca1", "700 88px Arial, sans-serif"), 0, chin, 0.0025),
    at(lettering("SAMSUNG", 0.0125, "#6a6a70", "700 88px Arial, sans-serif"), 0.135, hub - 0.012, -deep - 0.0004, 0, Math.PI),
    at(new Mesh(new BoxGeometry(0.004, 0.001, 0.002), standby), -0.235, bottom - 0.0002, -0.002),
  );
  laid.rotation.z = Math.PI / 2;
  const monitor = new Group();
  monitor.add(join([laid]), screen, glass);
  const middle = new Vector3(-0.317, 0.465, PLATE + deep);
  monitor.position.copy(middle);

  const hang = middle.x - hub, plug = middle.x - box.bottom + 0.014, z = middle.z - 0.025;
  const arm = createH100(new Vector3(hang, middle.y, PLATE), [new Vector3(plug, middle.y + 0.099, z), new Vector3(plug, middle.y + 0.119, z)]);

  const item = new Group() as Screen;
  item.add(arm, monitor);
  Object.assign(item.userData, { screen, power, panel: monitor, arm });
  return item;
}
