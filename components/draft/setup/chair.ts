import {
  CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry, MathUtils, Mesh, MeshStandardMaterial,
  RepeatWrapping, Shape, Vector2, Vector3, type Curve, type Material, type Object3D,
} from "three";
import { ParametricGeometry } from "three/addons/geometries/ParametricGeometry.js";
import { at, block, join, paint, picture, type Item } from "./kit";

type Point = [number, number];
type Surface = (x: number, y: number) => number;

/** The surfaces ask a curve for the same places thousands of times, so each is worked out once. Never change a point it returns. */
function remember(curve: CatmullRomCurve3) {
  const [seen, work] = [new Map<number, Vector3>(), curve.getPoint.bind(curve)];
  curve.getPoint = (t: number, target?: Vector3) => {
    let spot = seen.get(t);
    if (!spot) seen.set(t, (spot = work(t)));
    return target ? target.copy(spot) : spot;
  };
  return curve;
}

/** A curved surface from a formula, always turned the right way out. */
function solid(shape: (u: number, v: number, target: Vector3) => void, across: number, along: number, material: Material) {
  const build = (flip: boolean) => new ParametricGeometry((u, v, target) => shape(flip ? 1 - u : u, v, target), across, along);
  const made = build(true); // nearly every surface here needs the flip, so that one is tried first
  const [spots, order] = [made.attributes.position, made.index!];
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  let volume = 0;
  for (let i = 0; i < order.count; i += 3) {
    a.fromBufferAttribute(spots, order.getX(i));
    b.fromBufferAttribute(spots, order.getX(i + 1));
    c.fromBufferAttribute(spots, order.getX(i + 2));
    volume += a.dot(b.cross(c));
  }
  return new Mesh(volume < 0 ? build(false) : made, material);
}

/** A smooth closed outline from its right half, listed from top to bottom. The first and last points lie on the middle line. */
function outline(half: Point[]) {
  const left = half.slice(1, -1).reverse().map(([x, y]): Point => [-x, y]);
  return remember(new CatmullRomCurve3([...half, ...left].map(([x, y]) => new Vector3(x, y)), true, "catmullrom", 0.5));
}

/** Going round a rounded box: power 2 is an ellipse, higher is squarer. */
const round = (angle: number, power: number): Point => {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return [Math.sign(c) * Math.abs(c) ** (2 / power), Math.sign(s) * Math.abs(s) ** (2 / power)];
};

/** A moulded frame between two outlines, laid on a surface. `bend` can curl it afterwards. */
function frame(outer: Curve<Vector3>, inner: Curve<Vector3>, depth: Surface, surface: Surface, material: Material, bend?: (spot: Vector3) => void) {
  return solid((u, v, target) => {
    const [out, into] = [outer.getPoint(u), inner.getPoint(u)];
    const [side, deep] = round(v * Math.PI * 2, 2.7);
    target.lerpVectors(into, out, 0.5 + side / 2);
    target.z = surface(target.x, target.y) + deep * depth(target.x, target.y);
    bend?.(target);
  }, 72, 12, material);
}

/** A bar with rounded ends that follows a path. `size` gives half its width and half its thickness; `face` is the way its flat side looks. */
function bar(path: Curve<Vector3>, size: (t: number) => Point, face: Vector3, material: Material, power = 3, steps = 14, sides = 12) {
  const length = path.getLength();
  return solid((u, v, target) => {
    // the first and last two steps make the round ends
    const ends = 2 / steps;
    const end = Math.min(u, 1 - u) / ends;
    const turn = Math.min(1, end) * Math.PI / 2;
    const cap = Math.min(...size(u < 0.5 ? 0 : 1)) / length;
    const near = end < 1 ? cap * (1 - Math.cos(turn)) : cap + (1 - 2 * cap) * (Math.min(u, 1 - u) - ends) / (1 - 2 * ends);
    const t = u < 0.5 ? near : 1 - near;
    const [width, thick] = size(t);
    const full = Math.max(0.02, Math.sin(turn));
    const shrink = Math.min(width, thick) * (1 - full);
    const along = path.getTangent(t);
    const side = new Vector3().crossVectors(face, along).normalize();
    const up = new Vector3().crossVectors(along, side);
    const [a, b] = round(v * Math.PI * 2, power);
    target.copy(path.getPoint(t)).addScaledVector(side, a * (width - shrink)).addScaledVector(up, b * (thick - shrink));
  }, steps, sides, material);
}

/** A cushion: fat in the middle, rounded at its outline. `place` puts (x, y, height) in the room. */
function cushion(edge: Curve<Vector3>, place: (x: number, y: number, height: number, target: Vector3) => void, material: Material, power: number, rings = 14, sides = 32) {
  return solid((u, v, target) => {
    const out = 0.002 + 0.998 * Math.sin(u * Math.PI);
    const height = Math.sign(0.5 - u) * Math.max(0, 1 - Math.min(1, out) ** power) ** (1 / power);
    const spot = edge.getPoint(v);
    place(spot.x * out, spot.y * out, height, target);
  }, rings, sides, material);
}

/** Lays cloth over a part, so that the threads keep their true size. On the seat it also runs down the sides. */
function cloth(part: Mesh, up: "y" | "z") {
  const { position, uv } = part.geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    if (up === "y") uv.setXY(i, x / WEAVE, y / WEAVE);
    else uv.setXY(i, (x - (y - 0.476) * MathUtils.clamp(x / 0.2, -1, 1)) / WEAVE, z / WEAVE);
  }
  return part;
}

const path = (...points: [number, number, number][]) => remember(new CatmullRomCurve3(points.map((point) => new Vector3(...point))));
const lathe = (points: Point[], material: Material, segments = 32) =>
  new Mesh(new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), segments), material);

/** Size of one tile of cloth. The upright slits are 4 mm apart, as on the real chair. */
const WEAVE = 0.032;

/** Woven cloth: thick upright cords with thin threads across. With `open`, light comes through the slits. */
function weave(open: boolean) {
  const texture = picture(256, 256, (pen, width, height) => {
    if (!open) {
      pen.fillStyle = "#4a4c50";
      pen.fillRect(0, 0, width, height);
    }
    for (let y = 0; y < height; y += 16) {
      pen.fillStyle = "#85888e";
      pen.fillRect(0, y + 5, width, 4);
    }
    for (let x = 0; x < width; x += 32) {
      const cord = pen.createLinearGradient(x + 6, 0, x + 25, 0);
      cord.addColorStop(0, "#6d7076");
      cord.addColorStop(0.5, "#ffffff");
      cord.addColorStop(1, "#6d7076");
      pen.fillStyle = cord;
      pen.fillRect(x + 6, 0, 19, height);
      // the yarn is twisted, which gives the cords their small notches
      pen.fillStyle = "rgba(0,0,0,.3)";
      for (let y = 0; y < height; y += 8) pen.fillRect(x + 6, y, 19, 2);
    }
  });
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}

/* The backrest leans back and hugs the sitter: the lower back is furthest forward, and so are both sides. */
const backAt: Surface = (x, y) => 0.205 + 0.55 * (y - 0.58) ** 2 - 0.9 * x * x;
/** The bracket behind it follows its shape and stands off further below, where it goes under the seat. */
const spineAt: Surface = (x, y) => backAt(x, y) + 0.045 + 0.03 * MathUtils.smoothstep(0.6 - y, 0, 0.12);
/** How far the edge of a cloth is folded back over its frame: 1 is flat, 0 is on the side. `out` runs from the middle to the edge. */
const fold = (out: number, from: number) => Math.sqrt(1 - Math.min(1, Math.max(0, (out - from) / (1 - from))) ** 2);

function backrest(plastic: Material, rubber: Material, chrome: Material, tag: Material, mesh: Material): Object3D[] {
  const outer = outline([
    [0, 0.962], [0.1, 0.967], [0.19, 0.985], [0.234, 0.968], [0.248, 0.92], [0.236, 0.85], [0.214, 0.735], [0.204, 0.67], [0.202, 0.616],
    [0.207, 0.555], [0.221, 0.49], [0.224, 0.445], [0.2, 0.417], [0.1, 0.4], [0, 0.395],
  ]);
  const inner = outline([
    [0, 0.917], [0.09, 0.922], [0.165, 0.938], [0.2, 0.93], [0.206, 0.9], [0.196, 0.84], [0.175, 0.735], [0.166, 0.67], [0.165, 0.616],
    [0.171, 0.555], [0.184, 0.495], [0.185, 0.468], [0.165, 0.453], [0.09, 0.44], [0, 0.436],
  ]);
  const thread = new Vector3(); // the outline the cloth reaches
  const at3 = (x: number, y: number, back: number): [number, number, number] => [x, y, backAt(x, y) + back];
  return [
    frame(outer, inner, () => 0.0225, (x, y) => backAt(x, y) + 0.0085, plastic),
    // the cloth covers the front of the frame and is tucked in just before its edge
    cloth(solid((u, v, target) => {
      thread.lerpVectors(inner.getPoint(v), outer.getPoint(v), 0.95);
      const out = 1 - 0.9995 * (1 - u) ** 2; // rings sit closer together at the fold
      target.set(thread.x * out, 0.7 + (thread.y - 0.7) * out, 0);
      target.z = backAt(target.x, target.y) + 0.002 - 0.0195 * fold(out, 0.91);
    }, 16, 72, mesh), "y"),
    // the small woven tag in its side seam
    at(block(0.003, 0.034, 0.018, tag, 0.001), 0.2045, 0.64, backAt(0.205, 0.64) - 0.004),

    // the bracket: a drop-shaped opening above, one broad shield below
    frame(
      outline([[0, 0.94], [0.03, 0.935], [0.055, 0.9], [0.1, 0.815], [0.15, 0.725], [0.18, 0.665], [0.187, 0.62], [0.172, 0.57], [0.135, 0.512], [0.102, 0.46], [0.08, 0.405], [0.05, 0.382], [0, 0.378]]),
      outline([[0, 0.9], [0.008, 0.895], [0.02, 0.872], [0.066, 0.795], [0.112, 0.71], [0.139, 0.655], [0.142, 0.62], [0.13, 0.585], [0.102, 0.557], [0.07, 0.536], [0.042, 0.521], [0.02, 0.514], [0, 0.512]]),
      () => 0.0135, spineAt, plastic),
    // it bends under the seat to the tilt mechanism
    bar(path([0, 0.45, spineAt(0, 0.45) - 0.012], [0, 0.4, spineAt(0, 0.4) - 0.002], [0, 0.35, 0.266], [0, 0.336, 0.2], [0, 0.344, 0.12], [0, 0.36, 0.05]),
      (t) => [0.076 - 0.022 * MathUtils.smoothstep(t, 0.15, 0.6), 0.0135], new Vector3(0, -0.5, 1), plastic, 4, 26, 14),
    bar(path([0, 0.49, spineAt(0, 0.49) + 0.0115], [0, 0.445, spineAt(0, 0.445) + 0.0135], [0, 0.4, spineAt(0, 0.4) + 0.012]), (t) => [0.0072 - 0.0035 * t, 0.0025], new Vector3(0, 0, 1), chrome),

    // lumbar pad right behind the cloth, on a stem with the big round knob that moves it
    cushion(outline([[0, 0.054], [0.06, 0.053], [0.106, 0.046], [0.127, 0.022], [0.119, -0.01], [0.09, -0.04], [0.05, -0.056], [0, -0.06]]),
      (x, y, height, target) => target.set(x, y + 0.595, backAt(x, y + 0.595) - 0.002 + height * 0.013), rubber, 4),
    bar(path(at3(0, 0.5, 0.05), at3(0, 0.545, 0.034), at3(0, 0.605, 0.012)), (t) => [0.03 - 0.013 * t, 0.012], new Vector3(0, 0, 1), plastic),
    at(lathe([[0.0005, 0], [0.019, 0], [0.019, 0.016], [0.0235, 0.018], [0.0235, 0.036], [0.022, 0.04], [0.0205, 0.04]], plastic), 0, 0.573, backAt(0, 0.573) + 0.03, Math.PI / 2),
    at(lathe([[0.021, 0.038], [0.0205, 0.0415], [0.017, 0.043], [0.0005, 0.044]], chrome), 0, 0.573, backAt(0, 0.573) + 0.03, Math.PI / 2),
  ];
}

/** The headrest is made flat, with its middle at 0, and then curled round a bar behind it: it bulges to the neck and its top flares back. */
const CURL = 0.09;
const curl = (spot: Vector3) => {
  const [turn, reach] = [spot.y / CURL, CURL - spot.z];
  spot.y = 1.16 + reach * Math.sin(turn);
  spot.z = 0.225 + CURL - reach * Math.cos(turn);
};

function headrest(plastic: Material, rubber: Material, chrome: Material, mesh: Material): Object3D[] {
  const outer = outline([[0, 0.111], [0.07, 0.112], [0.122, 0.112], [0.14, 0.101], [0.142, 0.075], [0.133, 0], [0.123, -0.058], [0.106, -0.082], [0.06, -0.09], [0, -0.092]]);
  const inner = outline([[0, 0.071], [0.06, 0.072], [0.1, 0.073], [0.113, 0.065], [0.114, 0.047], [0.106, 0], [0.098, -0.034], [0.085, -0.047], [0.05, -0.053], [0, -0.055]]);
  const hug: Surface = (x) => -0.5 * x * x;
  const thread = new Vector3();
  const rear = backAt(0, 0.92) + 0.056;
  return [
    frame(outer, inner, () => 0.0115, hug, plastic, curl),
    // the cloth covers the front and is tucked in at the edge
    cloth(solid((u, v, target) => {
      thread.lerpVectors(inner.getPoint(v), outer.getPoint(v), 0.95);
      const out = 1 - 0.9995 * (1 - u) ** 2;
      target.set(thread.x * out, thread.y * out, 0);
      target.z = hug(target.x, 0) - 0.0135 * fold(out, 0.86);
      curl(target);
    }, 14, 72, mesh), "y"),
    // the stem slides in its bracket: a flat tongue below, a bend and a hinge under the headrest above
    bar(path([0, 0.8, 0.335], [0, 0.9, 0.335], [0, 1, 0.335], [0, 1.05, 0.332], [0, 1.078, 0.312], [0, 1.092, 0.262]),
      (t) => [0.0265 + 0.017 * MathUtils.smoothstep(t, 0.78, 1), 0.0055 + 0.003 * MathUtils.smoothstep(t, 0.5, 0.7)], new Vector3(0, 0.5, 1), plastic, 4, 30, 12),
    at(new Mesh(new CylinderGeometry(0.0105, 0.0105, 0.082, 20), plastic), 0, 1.082, 0.292, 0, 0, Math.PI / 2),
    ...[-1, 1].map((s) => at(lathe([[0.0065, 0], [0.0065, 0.0015], [0.005, 0.003], [0.0005, 0.003]], rubber, 16), s * 0.041, 1.082, 0.292, 0, 0, -s * Math.PI / 2)),
    // the bracket on top of the back, with an ear and a screw on both sides
    at(block(0.066, 0.064, 0.046, plastic, 0.008, 3), 0, 0.922, rear, 0.12),
    at(block(0.106, 0.026, 0.026, plastic, 0.011, 3), 0, 0.941, rear - 0.006, 0.3),
    ...[-1, 1].map((s) => at(lathe([[0.0065, 0], [0.0065, 0.002], [0.005, 0.003], [0.0005, 0.002]], rubber, 16), s * 0.042, 0.944, rear + 0.0065, Math.PI / 2 + 0.3)),
    at(block(0.042, 0.0095, 0.002, chrome, 0.001), 0, 0.934, rear + 0.0222, 0.12),
  ];
}

function seat(plastic: Material, fabric: Material): Object3D[] {
  // listed from the front edge to the back
  const edge = outline([[0, -0.28], [0.13, -0.277], [0.212, -0.255], [0.246, -0.2], [0.25, -0.08], [0.245, 0.06], [0.222, 0.15], [0.15, 0.182], [0, 0.186]]);
  const top = (x: number, z: number) => 0.7 * x * x * MathUtils.smoothstep(z, -0.28, -0.05) - 1.6 * Math.max(0, -0.14 - z) ** 2 + 0.7 * Math.max(0, z) ** 2;
  return [
    cloth(cushion(edge, (x, z, height, target) => target.set(x, 0.439 + top(x, z) + height * (height > 0 ? 0.037 : 0.01), z), fabric, 3.4, 20, 52), "z"),
    // the rim that holds the cloth, and the shallow pan inside it
    solid((u, v, target) => {
      const { x, y: z } = edge.getPoint(u);
      const [out, up] = round(v * Math.PI * 2, 3);
      const size = 0.98 + out * 0.032;
      target.set(x * size, 0.428 + top(x, z) + up * 0.0165, z * size);
    }, 64, 10, plastic),
    cushion(edge, (x, z, height, target) => target.set(x * 0.95, 0.413 + top(x, z) + height * 0.01, z * 0.95), plastic, 4, 6, 36),
    // a lower rail on both sides leaves a long opening in front and closes the side at the back
    ...[-1, 1].map((s) => bar(path([s * 0.15, 0.4, -0.262], [s * 0.2, 0.388, -0.235], [s * 0.233, 0.372, -0.175], [s * 0.242, 0.367, -0.09], [s * 0.24, 0.376, -0.02], [s * 0.234, 0.398, 0.05], [s * 0.216, 0.408, 0.12], [s * 0.155, 0.412, 0.165]),
      (t) => [0.0115 + 0.0205 * MathUtils.smoothstep(t, 0.48, 0.72), 0.0095], new Vector3(s, 0, 0), plastic, 3, 28, 10)),
  ];
}

function arm(s: number, plastic: Material, rubber: Material, chrome: Material): Object3D[] {
  const x = s * 0.293;
  const out = new Vector3(s, 0, 0);
  const pad = outline([[0, 0.128], [0.03, 0.125], [0.042, 0.105], [0.045, 0.02], [0.044, -0.08], [0.034, -0.121], [0, -0.13]]);
  return [
    // flat steel arm under the seat, with the socket for the post
    bar(path([s * 0.08, 0.367, 0.045], [s * 0.2, 0.367, 0.045], [s * 0.265, 0.371, 0.047], [x, 0.39, 0.049]), () => [0.026, 0.006], new Vector3(0, 1, 0.001), plastic, 4),
    bar(path([x, 0.37, 0.053], [x, 0.436, 0.041]), () => [0.0275, 0.0175], out, plastic, 3),
    bar(path([x, 0.41, 0.046], [x, 0.51, 0.027]), () => [0.0225, 0.0125], out, chrome, 3),
    // the post leans forward and spreads out under the pad
    bar(path([x, 0.462, 0.036], [x, 0.56, 0.014], [x, 0.65, -0.007]), (t) => [0.026 + 0.004 * t, 0.0165 + 0.002 * t], out, plastic, 2.8),
    bar(path([x, 0.59, 0.007], [x, 0.632, -0.003], [x, 0.678, -0.018]), (t) => [0.03 + 0.034 * t * t, 0.0185 + 0.013 * t * t], out, plastic, 2.8, 20),
    // trigger that lets the post slide
    bar(path([x + s * 0.016, 0.626, -0.004], [x + s * 0.027, 0.631, -0.004], [x + s * 0.031, 0.622, -0.003]), () => [0.009, 0.0035], new Vector3(0, 1, 0.001), rubber),
    cushion(pad, (px, py, height, target) => target.set(x + px, 0.689 + height * (height > 0 ? 0.0145 : 0.022) - 1.2 * px * px - 0.5 * Math.max(0, -0.05 - py) ** 2, py - 0.02), rubber, 6),
  ];
}

function mechanism(plastic: Material, rubber: Material, chrome: Material): Object3D[] {
  const knob = new Group().add(
    lathe([[0.0005, -0.088], [0.027, -0.088], [0.0305, -0.084], [0.0305, -0.036], [0.028, -0.032], [0.02, -0.031], [0.02, 0.01]], rubber),
    ...Array.from({ length: 8 }, (_, i) => at(new Group().add(at(block(0.004, 0.046, 0.007, rubber, 0.0015, 1), 0, -0.06, 0.0295)), 0, 0, 0, 0, i * Math.PI / 4)),
  );
  return [
    at(block(0.15, 0.036, 0.25, plastic, 0.01, 3), 0, 0.374, 0.005),
    at(block(0.27, 0.008, 0.18, plastic, 0.003), 0, 0.394, 0.005),
    // the tension knob hangs under the front and points a little forward
    at(knob, 0, 0.37, -0.085, 0.2),
    // the lever for the tilt lock at his right hand, behind the paddle for the height
    bar(path([0.06, 0.366, 0.085], [0.105, 0.362, 0.088], [0.13, 0.347, 0.09], [0.165, 0.346, 0.09]), () => [0.0045, 0.0045], new Vector3(0, 0, 1), rubber, 2),
    bar(path([0.145, 0.346, 0.09], [0.27, 0.349, 0.09]), () => [0.0115, 0.008], new Vector3(0, 1, 0), rubber, 4),
    bar(path([0.06, 0.37, -0.04], [0.15, 0.363, -0.052]), () => [0.005, 0.005], new Vector3(0, 1, 0), rubber, 2),
    bar(path([0.135, 0.364, -0.05], [0.19, 0.358, -0.057], [0.24, 0.345, -0.064]), (t) => [0.014 + 0.007 * t, 0.0045], new Vector3(0, 1, 0), rubber),
    // gas lift: a chrome sleeve with a black ring, and the thin rod in it
    at(new Mesh(new CylinderGeometry(0.014, 0.014, 0.1, 28), chrome), 0, 0.32, 0),
    lathe([[0.0225, 0.15], [0.0225, 0.284], [0.021, 0.285]], chrome),
    lathe([[0.0225, 0.282], [0.0242, 0.283], [0.0242, 0.291], [0.0225, 0.293], [0.0138, 0.293]], plastic),
  ];
}

function base(plastic: Material, chrome: Material): Object3D[] {
  const parts: Object3D[] = [
    lathe([[0.0005, 0.092], [0.032, 0.092], [0.041, 0.1], [0.043, 0.12], [0.039, 0.142], [0.032, 0.154], [0.0275, 0.166], [0.0225, 0.167]], chrome, 40),
  ];
  const wheel: Point[] = [[0.0005, -0.0085], [0.0275, -0.0085], [0.029, -0.005], [0.029, 0.005], [0.0275, 0.008], [0.024, 0.0095], [0.019, 0.0095], [0.012, 0.007], [0.0005, 0.007]];
  const hood = new Shape();
  hood.absarc(0, 0, 0.0325, -0.35, Math.PI + 0.1, false);

  for (let i = 0; i < 5; i++) {
    const turn = MathUtils.degToRad(-25 + 72 * i);
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const along = ([[0.02, 0.127], [0.09, 0.131], [0.18, 0.121], [0.265, 0.101], [0.322, 0.081]] as Point[]).map(([r, y]): [number, number, number] => [c * r, y, s * r]);
    parts.push(bar(path(...along), (t) => [0.025 - 0.0085 * t, 0.019 - 0.008 * t], new Vector3(0, 1, 0), chrome, 2.7, 22, 14));
    parts.push(at(lathe([[0.0005, 0.064], [0.0125, 0.064], [0.014, 0.068], [0.014, 0.082], [0.0005, 0.085]], chrome, 24), c * 0.31, 0, s * 0.31));

    // twin wheels with a chrome fender between them, each caster left standing its own way
    const caster = new Group();
    for (const side of [-1, 1]) caster.add(at(lathe(wheel, plastic, 20), 0, 0.029, side * 0.0165, side * Math.PI / 2));
    const cover = new ExtrudeGeometry(hood, { depth: 0.013, bevelSize: 0.0008, bevelThickness: 0.001, bevelSegments: 1, curveSegments: 14 }).translate(0, 0.029, -0.0065);
    caster.add(new Mesh(cover, chrome));
    caster.add(at(new Mesh(new CylinderGeometry(0.0055, 0.0055, 0.02, 14), chrome), 0, 0.066, 0));
    parts.push(at(caster, c * 0.31, 0, s * 0.31, 0, [0.4, 2.1, -0.9, 1.3, 2.9][i]));
  }
  return parts;
}

/**
 * The black Sihoo M57 mesh office chair, about 1.25 m high.
 * It faces the desk: the seat front points to -z and the BACK of the chair faces +z, towards the camera.
 */
export function createChair(): Item {
  const plastic = paint("#1b1c1e", 0.5, 0);
  const rubber = paint("#17181a", 0.78);
  const tag = paint("#a3262b", 0.8);
  const chrome = paint("#c9cbce", 0.15, 1);
  const threads = weave(false);
  const fabric = paint("#2a2c2f", 0.92, 0, { map: threads, bumpMap: threads, bumpScale: 1.2 });
  const mesh = new MeshStandardMaterial({ color: "#232528", roughness: 0.85, map: weave(true), transparent: true, depthWrite: false, side: 2 });

  return join([
    ...headrest(plastic, rubber, chrome, mesh), ...backrest(plastic, rubber, chrome, tag, mesh), ...seat(plastic, fabric),
    ...arm(-1, plastic, rubber, chrome), ...arm(1, plastic, rubber, chrome), ...mechanism(plastic, rubber, chrome), ...base(plastic, chrome),
  ]) as Item;
}
