import {
  CatmullRomCurve3, CircleGeometry, CylinderGeometry, Group, LatheGeometry, Mesh, PlaneGeometry, SphereGeometry, TubeGeometry, Vector2, Vector3, type Material, type Object3D,
} from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { at, block, join, paint, picture } from "./kit";
import { slab as drawn, tube } from "./metal";

/* An NB North Bayou H100 of the older generation, with the yellow badge. It is built in the frame of the desk:
   y=0 is the top of the desk, z=-0.14 its back edge, and the monitor is turned by TURN in it. */

const TURN = 0.2, EDGE = -0.14, UP = new Vector3(0, 1, 0);
const POST = new Vector3(-0.43, 0.312, -0.085); // at the height of the lower arm, so far left that the elbow shows beside the monitor
const LOWER = 0.152, SPRING = 0.234; // from joint to joint
const ELBOW = { x: 0.023, y: 0.08 }, TIP = { x: 0.04, y: 0.0135 }; // from the lower arm to the spring arm, and from there to the pin of the head
const DROP = { x: 0.0055, y: -0.0295 }; // from the upper to the lower bar of the spring arm
const REACH = 0.063; // from that pin to the back of the monitor

const mix = (from: number, to: number, t: number) => from + (to - from) * t;
const steps = <T>(count: number, make: (t: number) => T) => Array.from({ length: count + 1 }, (_, i) => make(i / count));
const arc = (x: number, y: number, radius: number, from: number, to: number, count = 10) =>
  steps(count, (t) => [x + radius * Math.cos(mix(from, to, t) * Math.PI), y + radius * Math.sin(mix(from, to, t) * Math.PI)]);

/** A round part standing on y, for the small ones. */
const pin = (radius: number, height: number, material: Material, sides = 20, top = radius) => new Mesh(new CylinderGeometry(top, radius, height, sides), material);

const turned = (profile: number[][], material: Material, sides = 32) =>
  new Mesh(toCreasedNormals(new LatheGeometry(profile.map(([x, y]) => new Vector2(x, y)), sides), 0.4), material);

/** A slab whose broad sides are lit as truly flat, so the print on them does not stand out. */
function slab(...given: Parameters<typeof drawn>) {
  const part = drawn(...given), { position, normal } = part.geometry.attributes, half = given[1] / 2 - 1e-6;
  for (let i = 0; i < position.count; i += 3) {
    const z = position.getZ(i);
    if (Math.abs(z) > half && position.getZ(i + 1) === z && position.getZ(i + 2) === z) for (let k = i; k < i + 3; k++) normal.setXYZ(k, 0, 0, Math.sign(z));
  }
  return part;
}

/** Skins rows of points. Seen from outside, every row runs to the right and the next one lies above it. */
function skin(rows: number[][][], material: Material) {
  const surface = new PlaneGeometry(1, 1, rows[0].length - 1, rows.length - 1);
  [...rows].reverse().flat().forEach(([x, y, z], i) => surface.attributes.position.setXYZ(i, x, y, z));
  return new Mesh(toCreasedNormals(surface, 0.6), material);
}

/** A rounded rectangle around x, for a beam along x. */
const section = (x: number, wide: number, low: number, high: number, radius: number) => {
  const z = wide / 2 - radius;
  const ring = [...arc(z, high - radius, radius, 0.5, 0, 3), ...arc(z, low + radius, radius, 0, -0.5, 3), ...arc(-z, low + radius, radius, 1.5, 1, 3), ...arc(-z, high - radius, radius, 1, 0.5, 3)];
  return [...ring, ring[0]].map(([side, y]) => [x, y, side]);
};

/** A strip of sheet metal or plastic that follows the points. `across` is its flat side. */
function band(points: number[][], across: Vector3, width: (t: number) => number, thick: number, material: Material) {
  const line = points.map(([x, y, z]) => new Vector3(x, y, z));
  const rows = line.map((spot, i) => {
    const out = new Vector3().subVectors(line[Math.min(i + 1, line.length - 1)], line[Math.max(i - 1, 0)]).normalize().cross(across);
    return [[1, 1], [-1, 1], [-1, -1], [1, -1], [1, 1]].map(([a, b]) =>
      spot.clone().addScaledVector(across, (a * width(i / (line.length - 1))) / 2).addScaledVector(out, (b * thick) / 2).toArray());
  });
  const cap = (spot: Vector3) => rows[0].map(() => spot.toArray());
  return skin([cap(line[0]), ...rows, cap(line[line.length - 1])], material);
}

/** Puts parts at a joint, with their x along the direction. */
function along(from: Vector3, direction: Vector3, ...parts: Object3D[]) {
  const link = new Group().add(...parts);
  link.position.copy(from);
  link.rotation.y = Math.atan2(-direction.z, direction.x);
  return link;
}

/** Where the elbow lies, seen from above: the two arms have to meet there. */
function elbowOf(from: Vector3, to: Vector3, first: number, second: number) {
  const way = new Vector3(to.x - from.x, 0, to.z - from.z), far = way.length();
  const near = (first ** 2 - second ** 2 + far ** 2) / (2 * far), off = Math.sqrt(first ** 2 - near ** 2);
  way.normalize();
  return new Vector3(from.x + way.x * near - way.z * off, from.y, from.z + way.z * near + way.x * off);
}

export function createH100(plate: Vector3, plugs: Vector3[]): Group {
  const SATIN = "#2c2d30";
  const satin = paint(SATIN, 0.5, 0.15), gloss = paint("#1d1e20", 0.22, 0.1), dark = paint("#08080a", 0.8), silver = paint("#c4c6c9", 0.3, 0.8);
  const parts: Object3D[] = [];
  const slot = (wide: number, high: number) => new Mesh(new CylinderGeometry(wide / 2, wide / 2, 0.0005, 16).scale(1, 1, high / wide), dark);
  const goal = plate.clone().applyAxisAngle(UP, TURN), facing = new Vector3(Math.sin(TURN), 0, Math.cos(TURN));
  const head = goal.clone().addScaledVector(facing, -REACH);
  const rise = goal.y + TIP.y - POST.y - ELBOW.y, tilt = Math.asin(rise / SPRING);
  const elbow = elbowOf(POST, head, LOWER, ELBOW.x + SPRING * Math.cos(tilt) + TIP.x);
  const outward = elbow.clone().sub(POST).normalize(), forward = head.clone().sub(elbow).setY(0).normalize();
  /** A hex socket screw at each side of a joint. */
  const screws = (x: number, y: number, side: number) => [-1, 1].flatMap((hand) => [
    at(pin(0.0062, 0.0006, dark), x, y, hand * side, Math.PI / 2), at(pin(0.0049, 0.003, silver), x, y, hand * side, Math.PI / 2),
    at(pin(0.0027, 0.0032, dark, 6), x, y, hand * side, Math.PI / 2),
  ]);

  // the foot: a D of sheet metal, a stepped housing and a cone
  const back = EDGE - POST.z;
  const foot = (wide: number, y: number) => [[wide, y, back], [-wide, y, back], ...arc(0, -0.002, wide, 1, 0, 28).map(([x, z]) => [x, y, z]), [wide, y, back]];
  const base = new Group().add(
    skin([[0.0685, 0], [0.069, 0.0005], [0.069, 0.002], [0.0685, 0.0025], [0.057, 0.0025], [0.0555, 0.006], [0.0525, 0.0095], [0.0475, 0.0115], [0.0465, 0.013], [0.0455, 0.0185], [0.0445, 0.0195], [0.0001, 0.0195]].map(([wide, y]) => foot(wide, y)), satin),
    turned([[0.0385, 0.019], [0.0375, 0.0205], [0.0285, 0.0305], [0.027, 0.031], [0.0205, 0.031], [0.0195, 0.0285], [0.017, 0.0285]], satin),
    at(tube(0.0175, 0.358, satin), 0, 0.179, 0), at(pin(0.0171, 0.001, dark, 32), 0, 0.3583, 0), at(pin(0.0177, 0.0022, satin, 32), 0, 0.3589, 0),
  );
  // the clamp, screwed against the desk from below
  const clamp = new Group().add(
    at(slab([[-0.041, 0.012], [0.041, 0.012], ...arc(0.027, -0.079, 0.014, 0, -0.5, 6), ...arc(-0.027, -0.079, 0.014, -0.5, -1, 6)], 0.005, 0.0008, satin), 0, 0, EDGE - 0.0075),
    at(block(0.082, 0.003, 0.012, satin, 0.0012), 0, 0.0115, EDGE - 0.004),
    at(block(0.05, 0.047, 0.004, satin, 0.0012), 0, -0.0555, EDGE - 0.0025), at(block(0.05, 0.004, 0.056, satin, 0.0012), 0, -0.077, EDGE + 0.0235),
    ...[-0.024, 0.024].flatMap((x) => [
      ...[-0.018, -0.045, -0.072].map((y) => at(slot(0.0068, 0.017), x, y, EDGE - 0.0101, Math.PI / 2)),
      at(pin(0.0048, 0.008, silver), x, -0.041, EDGE - 0.0138, Math.PI / 2), at(pin(0.0025, 0.0082, dark, 6), x, -0.041, EDGE - 0.0138, Math.PI / 2),
    ]),
    at(turned([[0, 0.0025], [0.0215, 0.0025], [0.0225, 0.0015], [0.0225, -0.0015], [0.02, -0.0025], [0.008, -0.004], [0.008, -0.009], [0, -0.009]].reverse(), gloss), 0, -0.0536, EDGE + 0.036),
    at(turned(steps(30, (t) => [Math.round(t * 30) % 2 ? 0.0041 : 0.0034, -0.1348 + t * 0.076]), silver, 10), 0, 0, EDGE + 0.036),
    at(pin(0.0065, 0.006, silver, 6), 0, -0.1268, EDGE + 0.036),
    at(pin(0.0085, 0.016, gloss, 20), 0, -0.1358, EDGE + 0.036), at(block(0.042, 0.013, 0.007, gloss, 0.002), 0, -0.1353, EDGE + 0.036, 0, 0.5),
  );
  // the hook for cables on the post, open at one side, with four small eyes next to it
  const clip = new Group().add(
    pin(0.0194, 0.037, gloss, 32), band(arc(0, -0.0305, 0.0115, 0.28, -1.12, 22).map(([x, z]) => [x, 0, z]), UP, () => 0.037, 0.0018, gloss),
    ...[-0.35, -0.6, -0.85, -1.1].flatMap((turn) => [at(pin(0.0046, 0.03, gloss), Math.cos(turn) * 0.022, 0, Math.sin(turn + 0.6) * 0.022), at(pin(0.0031, 0.0304, dark, 12), Math.cos(turn) * 0.022, 0, Math.sin(turn + 0.6) * 0.022)]),
  );
  for (const part of [base, clamp]) part.position.set(POST.x, 0, part === base ? POST.z : 0);
  clip.position.set(POST.x, 0.15, POST.z);

  // the lower arm, with a flat cover below
  const beam = (low: number, high: number, inset: number, radius: number) => steps(12, (t) => {
    const middle = mix(-0.001, 0.0038, t), half = mix(0.019, 0.0175, t), waist = (2 * t - 1) ** 2;
    return section(t * LOWER, 0.031 + waist * mix(0.01, 0.005, t) - inset, low + middle - half, high === 0 ? middle + half : middle - half + high, radius);
  });
  const lower = along(POST, outward,
    tube(0.0225, 0.054, satin), at(pin(0.0232, 0.0025, satin, 32), 0, 0.0262, 0), at(pin(0.0205, 0.018, dark, 32), 0, -0.036, 0),
    ...[0, 1, 2, 3].map((i) => at(pin(0.0225, 0.0029, satin, 32), 0, -0.0296 - i * 0.0046, 0)),
    skin(beam(0.0042, 0, 0, 0.005), satin), skin(beam(0.003, 0.006, 0.003, 0.001), dark), skin(beam(0, 0.0036, 0.0004, 0.0012), satin),
    at(tube(0.018, 0.054, satin), LOWER, 0.013, 0), at(pin(0.0172, 0.002, dark, 32), LOWER, 0.0402, 0),
  );
  const boss = new Group().add(at(block(0.012, 0.013, 0.012, satin, 0.003), -0.004, 0, 0), at(pin(0.0066, 0.013, satin), 0.003, 0, 0, Math.PI / 2), at(pin(0.0042, 0.0136, silver), 0.003, 0, 0, Math.PI / 2), at(pin(0.0022, 0.014, dark, 6), 0.003, 0, 0, Math.PI / 2));
  boss.position.set(POST.x + 0.024, POST.y - 0.0365, POST.z + 0.008);

  // the upper half of the elbow, with a sloped top and the ears that the spring arm hangs on
  const barrel = tube(0.018, 0.053, satin), { position } = barrel.geometry.attributes;
  for (let i = 0; i < position.count; i++) if (position.getY(i) > 0) position.setY(i, position.getY(i) + position.getX(i) * 0.14);
  const upper = along(elbow, forward,
    at(barrel, 0, 0.0675, 0),
    at(slab([[0, 0.0412], ...arc(ELBOW.x + DROP.x, ELBOW.y + DROP.y, 0.0092, -0.5, 0.1, 6), ...arc(ELBOW.x, ELBOW.y, 0.0125, 0, 0.5, 6), [0, 0.0925]], 0.032, 0.001, satin), 0, 0, 0),
  );

  // the spring arm: a cover with open ends over a slimmer bar that stays parallel to it
  const top = (x: number) => 0.017 + 0.0145 * (1 - (2 * x / SPRING - 1) ** 2);
  const side = [
    ...arc(0, 0, 0.014, 1.4, 0.62), ...steps(12, (t) => mix(0.004, SPRING - 0.004, t)).map((x) => [x, top(x) - 0.005]),
    ...arc(SPRING, 0, 0.014, 0.42, -0.42), [SPRING - 0.036, -0.0235], [0.05, -0.0205],
  ].reverse();
  const cover = (x: number, inset: number) => [...arc(-0.0155, top(x) - 0.0055, 0.0055 - inset, 1, 0.5, 4), ...arc(0.0155, top(x) - 0.0055, 0.0055 - inset, 0.5, 0, 4)].map(([z, y]) => [x, y, z]);
  const ridge = steps(32, (t) => {
    const x = mix(0.026, SPRING - 0.014, (1 - Math.cos(t * Math.PI)) / 2), end = Math.min(1, (x - 0.026) / 0.018, (SPRING - 0.014 - x) / 0.009), wide = 0.0125 * Math.sqrt(1 - (1 - end) ** 2);
    return [[-wide - 0.0025, -0.0004], [-wide - 0.0012, 0.001], [-wide, 0.0015], [wide, 0.0015], [wide + 0.0012, 0.001], [wide + 0.0025, -0.0004]].map(([z, y]) => [x, top(x) + y, z]);
  });
  const under = { x: DROP.x * Math.cos(tilt) + DROP.y * Math.sin(tilt), y: DROP.y * Math.cos(tilt) - DROP.x * Math.sin(tilt) };
  const hangs = under.y - 0.009; // the underside of the slimmer bar
  // one half of the clip: a strap that hangs under the bar in a U and widens towards its ends
  const strap = (x: number) => band(
    [[x, hangs + 0.011, -0.0178], [x, hangs + 0.004, -0.0178], [x, hangs - 0.003, -0.0178], ...arc(0, hangs - 0.0077, 0.0168, 1, 2, 16).map(([z, y]) => [x, y, z]), [x, hangs - 0.003, 0.0178], [x, hangs + 0.004, 0.0178], [x, hangs + 0.011, 0.0178]],
    new Vector3(1, 0, 0), (t) => 0.009 + 0.0275 * Math.min(1, Math.abs(2 * t - 1) ** 3 * 1.5), 0.0016, gloss,
  );
  const badge = paint("#ffffff", 0.35, 0, { map: picture(280, 200, (pen, width, height) => {
    pen.fillStyle = "#f5a300";
    pen.fillRect(0, 0, width, height);
    pen.textAlign = "center";
    pen.font = "italic 900 104px Arial, sans-serif";
    pen.fillStyle = "#e2331b";
    pen.fillText("N", 104, 120);
    pen.fillStyle = "#17171a";
    pen.fillText("B", 168, 120);
    pen.font = "700 24px Arial, sans-serif";
    pen.fillText("NORTH BAYOU", 138, 152);
  }) });
  const words = paint("#ffffff", 0.5, 0.15, { map: picture(320, 200, (pen, width, height) => {
    pen.fillStyle = SATIN;
    pen.fillRect(0, 0, width, height);
    pen.fillStyle = "#8d8f93";
    pen.font = "800 58px Arial, sans-serif";
    pen.fillText("H100", 84, 62);
    pen.font = "700 26px Arial, sans-serif";
    pen.fillText("\u25b2 WARNING", 10, 100);
    pen.font = "500 13px Arial, sans-serif";
    ["Do not adjust tension without putting on display.", "1. Ensure display is put onto desktop mount.", "2. Read your display packaging or manual.", "3. Ensure display net weight between 2-12 kg."].forEach((line, i) => pen.fillText(line, 12, 124 + i * 18));
  }) });
  const spring = new Group().add(
    ...[-1, 1].map((hand) => at(slab(side, 0.0026, 0.0007, satin), 0, 0, hand * 0.0197)),
    skin([cover(0.007, 0.0016), ...steps(20, (t) => cover(mix(0.006, SPRING - 0.006, t), 0)), cover(SPRING - 0.007, 0.0016)], satin), skin(ridge, satin),
    at(slab([[0.012, -0.011], [0.03, -0.017], [SPRING - 0.026, -0.016], ...steps(10, (t) => mix(SPRING - 0.026, 0.012, t)).map((x) => [x, top(x) - 0.002])], 0.037, 0.0003, dark), 0, 0, 0),
    at(slab([...arc(0, 0, 0.0092, 0.6, 1.5, 8), ...arc(SPRING, 0, 0.0092, -0.5, 0.4, 8), [SPRING - 0.03, 0.012], [0.014, 0.016]], 0.034, 0.001, satin), under.x, under.y, 0),
    ...[0, SPRING].flatMap((x) => [...screws(x, 0, 0.021), ...screws(x + under.x, under.y, 0.017)]),
    strap(SPRING - 0.074), strap(SPRING - 0.1105),
    ...[0, 1].flatMap((far) => [
      at(new Mesh(new CircleGeometry(1, 40), badge), SPRING - 0.05, 0.004, far ? -0.0214 : 0.0214, 0, far * Math.PI),
      at(new Mesh(new PlaneGeometry(0.036, 0.0225), words), SPRING - 0.092, 0.0035, far ? -0.0211 : 0.0211, 0, far * Math.PI),
    ]),
  );
  for (const part of spring.children) if (part instanceof Mesh && part.material === badge) part.scale.set(0.014, 0.01, 1);
  spring.position.set(ELBOW.x, ELBOW.y, 0);
  spring.rotation.z = tilt;
  const arm = along(elbow, forward, spring);

  // the end of the arm: a fork around a silver pin
  const plan = (points: number[][], thick: number, material: Material) => { const flat = slab(points, thick, 0.0012, material); flat.rotation.x = -Math.PI / 2; return flat; };
  const prong = [[0.012, 0.0155], [0.012, -0.0155], [0.024, -0.0135], ...arc(TIP.x, 0, 0.0122, -0.48, 0.48, 12), [0.024, 0.0135]];
  const fork = along(new Vector3(head.x, goal.y + TIP.y, head.z).addScaledVector(forward, -TIP.x), forward,
    slab([...arc(0, 0, 0.0125, 0.4, 1.3), ...arc(DROP.x, DROP.y, 0.0092, 0.9, 1.5, 6), [0.018, -0.0343], [0.026, -0.0345], [0.026, 0.0075], [0.018, 0.008]].reverse(), 0.032, 0.001, satin),
    ...[0.002, -0.029].map((y) => { const flat = plan(prong, 0.011, satin); flat.position.y = y; return flat; }),
    at(pin(0.0072, 0.0004, dark), TIP.x, 0.0076, 0), at(pin(0.0058, 0.0432, silver), TIP.x, -TIP.y, 0),
  );
  // the head: a tongue that swivels on the pin, a knuckle that tilts, a round boss and the plate
  const tongue = plan([...arc(0, 0, 0.0115, 0.5, 1.5, 12), [0.03, -0.0105], [0.03, 0.0105]], 0.0192, satin);
  const cheek = [...arc(0.03, 0, 0.0185, 0.5, 1.5, 16), [0.0505, -0.0185], [0.0505, 0.0185]];
  const notch = (x: number) => [...arc(x, 0.0515, 0.003, 0, -1, 8), [x - 0.003, 0.06]];
  const flat = slab([...arc(-0.056, 0.056, 0.004, 1, 0.5, 4), ...notch(-0.05).reverse(), [-0.047, 0.06], [0.047, 0.06], ...notch(0.05).reverse(), [0.053, 0.06], ...arc(0.056, 0.056, 0.004, 0.5, 0, 4), ...arc(0.056, -0.056, 0.004, 0, -0.5, 4), ...arc(-0.056, -0.056, 0.004, -0.5, -1, 4)].reverse(), 0.0025, 0.0004, satin);
  const joint = along(head, facing,
    tongue, at(pin(0.0165, 0.02, satin, 28), 0.03, 0, 0, Math.PI / 2),
    ...[-1, 1].flatMap((hand) => {
      const dome = at(new Mesh(new SphereGeometry(1, 20, 12), satin), 0.03, 0, hand * 0.0233);
      dome.scale.set(0.0115, 0.0115, 0.0077);
      return [at(slab(cheek, 0.0132, 0.0014, satin), 0, 0, hand * 0.0169), dome];
    }),
    at(block(0.005, 0.037, 0.03, satin, 0.0005), 0.0485, 0, 0),
    at(turned([[0.036, 0], [0.0385, 0.001], [0.0435, 0.008], [0.0455, 0.01]].map(([x, y]) => [x, -y]).reverse().concat([[0, 0]]), satin), 0.0505, 0, 0, 0, 0, Math.PI / 2),
    at(flat, 0.06175, 0, 0, 0, Math.PI / 2),
    ...[-0.05, 0.05].flatMap((z) => [-0.05, 0.05].flatMap((y) => [at(pin(0.0042, 0.0028, silver), 0.0592, y, z, 0, 0, Math.PI / 2), at(pin(0.002, 0.003, dark, 6), 0.0592, y, z, 0, 0, Math.PI / 2)])),
    ...[-0.0375, 0.0375].flatMap((z) => [at(pin(0.0032, 0.0004, dark), 0.0604, -0.0375, z, 0, 0, Math.PI / 2), at(slot(0.0055, 0.014), 0.0604, 0.045, z * 1.02, z > 0 ? -0.5 : 0.5, 0, Math.PI / 2)]),
  );

  // two cables: from the monitor under the arm, through the clip, down the post and behind the desk
  arm.updateMatrixWorld(true);
  lower.updateMatrixWorld(true);
  const beside = new Vector3(-forward.z, 0, forward.x);
  plugs.forEach((given, i) => {
    const plug = given.clone().applyAxisAngle(UP, TURN), hand = i ? -0.0036 : 0.0036;
    const local = (x: number, y: number, z: number) => new Vector3(x, y, z).applyAxisAngle(UP, TURN).add(plug);
    const bar = (x: number) => spring.localToWorld(new Vector3(x, hangs - 0.0034, hand));
    const below = (x: number, y = -0.0205) => lower.localToWorld(new Vector3(x, y, -hand));
    const near = (x: number, y: number, z: number) => new Vector3(POST.x + x + hand, y, POST.z + z);
    const free = (reach: number, y: number) => elbow.clone().addScaledVector(forward, reach).addScaledVector(beside, hand).setY(POST.y + y);
    const path = [
      local(0.008, 0, 0), local(0.019, 0, -0.001), local(0.025 + i * 0.006, -0.009, -0.009), local(0.019 + i * 0.006, -0.03, -0.024),
      new Vector3(head.x + 0.05, 0.452, head.z - 0.004).addScaledVector(beside, hand), new Vector3(head.x, 0.438, head.z).addScaledVector(beside, hand),
      bar(SPRING - 0.02), bar(SPRING - 0.074), bar(SPRING - 0.11), bar(0.09), bar(0.062),
      free(0.056, 0.012), free(0.055, -0.011), below(0.092, -0.0228), below(0.066, -0.0232), below(0.04, -0.028), near(-0.02, 0.268, -0.03), near(0, 0.22, -0.0305), near(0, 0.15, -0.0305), near(0, 0.07, -0.0305),
      near(0, 0.036, -0.045), near(0, 0.014, -0.066), near(0, -0.02, -0.0705), near(0, -0.05, -0.0705),
      // sideways past the clamp, and up against the underside of the desk, beside its leg
      new Vector3(POST.x + 0.018, -0.071 + hand, EDGE - 0.0145), new Vector3(POST.x + 0.046, -0.071 + hand, EDGE - 0.013), new Vector3(POST.x + 0.054 - hand, -0.0665, EDGE + 0.008),
      new Vector3(POST.x + 0.054 - hand, -0.0575, EDGE + 0.045), new Vector3(POST.x + 0.054 - hand, -0.0541, EDGE + 0.08), new Vector3(POST.x + 0.054 - hand, -0.0541, EDGE + 0.16),
    ];
    parts.push(
      new Mesh(new TubeGeometry(new CatmullRomCurve3(path), 180, 0.0029, 6), dark),
      along(plug, new Vector3(Math.cos(TURN), 0, -Math.sin(TURN)), block(0.027, 0.0165, 0.0105, gloss, 0.002), at(pin(0.0042, 0.01, gloss, 12, 0.0032), 0.017, 0, 0, 0, 0, -Math.PI / 2)),
    );
  });
  // the hook behind the clamp that holds them
  const keeper = at(band(arc(0, -0.0035, 0.008, 0.36, -1.36, 20).map(([x, z]) => [x, 0, z]), UP, () => 0.014, 0.0016, gloss), POST.x, -0.03, EDGE - 0.0125);

  const whole = join([...parts, base, clamp, clip, lower, boss, upper, arm, fork, joint, keeper]);
  whole.rotation.y = -TURN;
  return whole;
}
