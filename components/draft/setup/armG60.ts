import { BufferGeometry, CircleGeometry, CylinderGeometry, Float32BufferAttribute, Group, LatheGeometry, Matrix4, Mesh, Shape, Vector2, Vector3, type Material, type Object3D } from "three";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { at, block, join, paint, picture } from "./kit";
import { cable, slab, tube } from "./metal";
import type { Stretch } from "./rgb";

/* The NB North Bayou G60-G, folded: the cast lower arm climbs to the front, beside the monitor's left edge, and the spring arm comes over it to the plate.
   The parts of each arm are drawn in a side view: x runs along the arm and y is up. */

const LOWER = 0.183, SPRING = 0.267, SEAM = 0.05, RISE = 0.216;
const QUARTER = Math.PI / 2;

/** A cut through a casting, from its back to its front edge in the side view, with how much of its depth is rounded at either end. */
type Cut = [back: number[], front: number[], wide: number, roundBack: number, roundFront: number];

function skin(rows: Vector3[][], material: Material) {
  const bands = rows.slice(1).map((next, i) => {
    const count = next.length, faces: number[] = [];
    for (let a = 0; a < count; a++) {
      const b = (a + 1) % count;
      faces.push(a, b, b + count, a, b + count, a + count);
    }
    const points = [...rows[i], ...next];
    const band = new BufferGeometry().setFromPoints(points).setIndex(faces);
    band.setAttribute("uv", new Float32BufferAttribute(new Float32Array(points.length * 2), 2));
    return toCreasedNormals(band, 1.1);
  });
  return new Mesh(mergeGeometries(bands), material);
}

/** Metal cast through the cuts, with a crisp bend at each of them. */
const cast = (cuts: Cut[], material: Material) => skin(cuts.map(([back, front, wide, roundBack, roundFront]) => {
  const half = Array.from({ length: 13 }, (_, i) => [1 - Math.cos((i / 12) * QUARTER), Math.sin((i / 12) * QUARTER) * wide / 2]);
  const side = [...half.map(([t, z]) => [t * roundBack, z]), ...half.map(([t, z]) => [1 - t * roundFront, z]).reverse()];
  return [...side, ...side.map(([t, z]) => [t, -z]).reverse()].map(([t, z]) => new Vector3(back[0] + (front[0] - back[0]) * t, back[1] + (front[1] - back[1]) * t, z));
}), material);

/** A plain small round, for screws, holes and seams, where the soft rim of a tube would not show. */
const rod = (radius: number, height: number, material: Material) => new Mesh(new CylinderGeometry(radius, radius, height, 24), material);

/** Pins that go through an arm from side to side. */
const pin = (x: number, y: number, radius: number, wide: number, material: Material) => at(tube(radius, wide, material), x, y, 0, QUARTER);

/** The foot: a wedge with round corners, 126 mm deep, with the column 35 mm from its rear edge. */
function foot(grey: Material) {
  const row = (inset: number, up: (z: number) => number) => [[-0.071, -0.035], [-0.0645, 0.091], [0.0645, 0.091], [0.071, -0.035]].flatMap(([x, z], corner) => (
    Array.from({ length: 7 }, (_, i) => {
      const angle = (3 - corner - i / 6) * QUARTER, side = z + Math.sin(angle) * (0.012 - inset) - Math.sign(z) * 0.012;
      return new Vector3(x + Math.cos(angle) * (0.012 - inset) - Math.sign(x) * 0.012, up(side), side);
    })));
  const top = (z: number) => 0.025 - (0.01 * (z + 0.035)) / 0.126;
  return skin([row(0.001, () => 0), row(0, () => 0.001), row(0, (z) => top(z) - 0.002), row(0.0006, (z) => top(z) - 0.0006), row(0.002, top), row(0, top).map(() => new Vector3(0, top(0.028), 0.028))], grey);
}

/** The light strip on top of the arm: from the foot up the column and the lower arm, around the elbow and along the spring arm. */
function tapeOver(lower: Matrix4, bracket: Matrix4, elbow: Vector3, tilt: number): Stretch[] {
  /** Along points in the side view of a part. It shines away from the metal, to the left of its way. */
  const run = (part: Matrix4, points: number[][]) => points.slice(1).map(([x, y], i): Stretch => {
    const [fromX, fromY] = points[i];
    return [new Vector3(fromX, fromY, 0).applyMatrix4(part), new Vector3(x, y, 0).applyMatrix4(part), new Vector3(fromY - y, x - fromX, 0).normalize().transformDirection(part)];
  });
  const sprung = (x: number, y: number) => [0.03 + x * Math.cos(tilt) - y * Math.sin(tilt), 0.063 + x * Math.sin(tilt) + y * Math.cos(tilt)];
  const up = run(lower, [[-0.0345, -0.0245], [-0.0281, -0.016], [-0.0281, 0.0523], [0.155, 0.1985]]);
  const on = run(bracket, [[-0.0281, 0.0445], [0.0016, 0.0686], [0.0112, 0.0737], sprung(-0.001, 0.0222), sprung(0.031, 0.0222), sprung(0.045, 0.0188), sprung(0.25, 0.0188)]);

  // Around the elbow it climbs from the one to the other in a soft S.
  const angle = (spot: Vector3) => Math.atan2(spot.z - elbow.z, spot.x - elbow.x);
  const from = up[up.length - 1][1], to = on[0][0], start = angle(from), turn = Math.atan2(Math.sin(angle(to) - start), Math.cos(angle(to) - start));
  const ring = Array.from({ length: 17 }, (_, i) => {
    const t = i / 16, way = t * t * (3 - 2 * t), high = 3 * t * (1 - t) ** 2 * 0.6 + 3 * t * t * (1 - t) * 0.4 + t ** 3;
    return new Vector3(elbow.x + Math.cos(start + turn * way) * 0.0284, from.y + (to.y - from.y) * high, elbow.z + Math.sin(start + turn * way) * 0.0284);
  });
  [ring[0], ring[16]] = [from, to];
  return [...up, ...ring.slice(1).map((spot, i): Stretch => {
    const along = spot.clone().sub(ring[i]).normalize(), out = spot.clone().add(ring[i]).multiplyScalar(0.5).sub(elbow).setY(0);
    return [ring[i], spot, out.addScaledVector(along, -out.dot(along)).normalize()];
  }), ...on];
}

const badge = () => new Mesh(new CircleGeometry(0.0175, 32), paint("#ffffff", 0.35, 0, { map: picture(256, 256, (pen, size) => {
  pen.fillStyle = "#f2b90f";
  pen.fillRect(0, 0, size, size);
  pen.textAlign = "center";
  pen.font = "italic 900 118px Arial, sans-serif";
  pen.fillStyle = "#d3261f";
  pen.fillText("N", 92, 152);
  pen.fillStyle = "#1a1a1a";
  pen.fillText("B", 164, 152);
  pen.font = "italic 700 24px Arial, sans-serif";
  pen.fillText("NORTH BAYOU", 128, 184);
}) }));

export function createG60(plate: Vector3, plugs: Vector3[]): Group {
  const grey = paint("#64676b", 0.42, 0.55), black = paint("#17181a", 0.55), dark = paint("#08080a", 0.8), silver = paint("#d4d6d8", 0.3, 0.7), yellow = badge();
  const column = new Vector3(-0.06, 0, -0.105), swivel = new Vector3(plate.x, plate.y, plate.z - 0.096);

  // The elbow is where both arms reach each other: two sides and the distance between their far ends give the corner.
  const pivot = SEAM + RISE + 0.063, tilt = Math.asin((plate.y + 0.0175 - pivot) / SPRING), reach = 0.03 + SPRING * Math.cos(tilt) + 0.05;
  const across = swivel.clone().sub(column).setY(0), gap = across.length();
  const along = (LOWER ** 2 - reach ** 2 + gap ** 2) / (2 * gap), aside = Math.sqrt(LOWER ** 2 - along ** 2);
  across.divideScalar(gap);
  const elbow = new Vector3(column.x + across.x * along - across.z * aside, 0, column.z + across.z * along + across.x * aside);
  const facing = (from: Vector3, to: Vector3) => Math.atan2(from.z - to.z, to.x - from.x);

  const lower = at(new Group(), column.x, SEAM, column.z, 0, facing(column, elbow));
  lower.updateMatrix();
  lower.add(
    cast([
      [[-0.0275, 0], [0.0275, 0], 0.055, 0.5, 0.5], [[-0.0275, 0.03], [0.0275, 0.018], 0.055, 0.5, 0.5],
      [[-0.0275, 0.052], [0.0275, 0.028], 0.053, 0.5, 0.3], [[-0.0275, 0.052], [0.0275, 0.05], 0.052, 0.5, 0.05],
      [[0.1555, RISE - 0.018], [0.174, 0.166], 0.052, 0.55, 0.05], [[0.1555, RISE - 0.018], [0.18, 0.142], 0.052, 0.45, 0.05],
      [[0.1555, RISE - 0.018], [0.2105, 0.165], 0.053, 0.4, 0.5], [[0.1555, RISE - 0.008], [0.2105, RISE - 0.02], 0.055, 0.5, 0.5],
      [[0.1555, RISE - 0.001], [0.2105, RISE - 0.001], 0.055, 0.5, 0.5],
    ], grey),
    slab([[-0.008, 0.012], [0.01, 0.012], [0.012, 0.024], [0.034, 0.048], [0.034, 0.062], [0.158, 0.16], [0.174, 0.156], [0.195, 0.173], [0.195, RISE - 0.012], [0.175, RISE - 0.012], [0.175, 0.19], [-0.008, 0.05]], 0.0555, 0.001, grey),
    slab([[0.029, 0.033], [0.05, 0.036], [0.066, 0.05], [0.079, 0.064], [0.094, 0.069], [0.112, 0.082], [0.124, 0.097], [0.138, 0.101], [0.156, 0.114], [0.166, 0.128], [0.181, 0.143], [0.172, 0.17], [0.029, 0.062]], 0.049, 0.001, black),
    ...[[0.058, 0.064], [0.142, 0.13]].map(([x, y]) => at(rod(0.0035, 0.0525, black), x, y, 0, QUARTER)),
    at(rod(0.0268, 0.004, dark), 0, 0, 0), at(rod(0.0268, 0.004, dark), LOWER, RISE, 0),
  );

  const bracket = new Group().add(
    cast([
      [[-0.0275, 0.001], [0.0275, 0.001], 0.055, 0.5, 0.5], [[-0.0275, 0.012], [0.0275, 0.01], 0.055, 0.5, 0.5], [[-0.0275, 0.014], [0.0125, 0.02], 0.0545, 0.68, 0.05],
      [[-0.0275, 0.045], [0.01, 0.045], 0.053, 0.7, 0.05], [[0.002, 0.068], [0.0115, 0.073], 0.046, 0.6, 0.05], [[0.0114, 0.0729], [0.0115, 0.073], 0.046, 0.6, 0.05],
    ], grey),
    slab([[0, 0.006], [0.026, 0.006], [0.038, 0.014], [0.04, 0.03], [0.047, 0.055], [0.046, 0.072], [0.036, 0.08], [0.022, 0.08], [0.005, 0.068]], 0.038, 0.002, grey),
  );

  // From here the middle of the rear pivot is the origin, and the arm lies along x.
  const cheek = Array.from({ length: 9 }, (_, i) => { const turn = QUARTER * (1 + i / 5.6 - 0.5); return [Math.cos(turn) * 0.016, Math.sin(turn) * 0.016]; });
  const crown = Array.from({ length: 13 }, (_, i) => { const x = i / 6 - 1; return [x * 0.0263, 0.018 - 0.0055 * x * x]; });
  const spring = new Group().add(
    ...[-1, 1].map((hand) => at(slab([...cheek, [0.012, -0.041], [0.28, -0.041], [0.286, -0.034], [0.286, 0], [0.27, 0.0115], [0.026, 0.0115]], 0.0045, 0.0012, grey), 0, 0, hand * 0.02425)),
    at(slab([...crown, [0.0263, 0.0075], [-0.0263, 0.0075]], 0.212, 0.0008, grey), 0.146, 0, 0, 0, QUARTER),
    at(block(0.034, 0.012, 0.024, grey, 0.0025), 0.014, 0.0155, 0), slab([[0.036, 0.006], [0.25, 0.006], [0.24, -0.039], [0.05, -0.039]], 0.045, 0.001, dark),
    slab([[-0.004, -0.032], [-0.008, -0.042], [0.006, -0.057], [0.038, -0.058], [0.05, -0.047], [0.074, -0.046], [0.09, -0.058], [0.152, -0.058], [0.166, -0.047], [0.182, -0.047], [0.196, -0.058], [0.27, -0.057], [0.279, -0.047], [0.279, -0.039], [0.012, -0.036]], 0.0485, 0.0015, black),
    pin(0, 0, 0.009, 0.0545, silver), pin(SPRING, 0, 0.009, 0.0545, silver), pin(0.002, -0.042, 0.007, 0.0535, silver), pin(SPRING, -0.044, 0.007, 0.0535, silver),
    at(yellow, 0.22, -0.011, 0.0268), at(yellow.clone(), 0.22, -0.011, -0.0268, 0, Math.PI),
  );

  // The head hangs level from the front pivot; its own origin is the swivel axis at the height of the plate.
  const head = new Group().add(
    slab([[-0.062, 0.024], [-0.04, 0.03], [-0.03, 0.022], [-0.018, 0.001], [0, 0.001], [0, -0.025], [-0.054, -0.034], [-0.062, -0.026]], 0.034, 0.002, grey), at(rod(0.005, 0.0345, dark), -0.034, 0.012, 0, QUARTER),
  );
  const pad = new Shape();
  const e = 0.057, s = 0.034;
  pad.moveTo(-e, -e).lineTo(-s, -e).quadraticCurveTo(0, -e + 0.034, s, -e).lineTo(e, -e).lineTo(e, -s).quadraticCurveTo(e - 0.034, 0, e, s).lineTo(e, e);
  pad.lineTo(s, e).quadraticCurveTo(0, e - 0.034, -s, e).lineTo(-e, e).lineTo(-e, s).quadraticCurveTo(-e + 0.034, 0, -e, -s).closePath();
  const yoke = [[0.0175, 0], [0.0175, 0.032], [0.0515, 0.048], [0.0515, 0.064], [0.04, 0.064], [0.04, 0.054], [0.012, 0.046]];
  const neck = new Group().add(
    at(tube(0.0185, 0.0255, grey), 0, -0.0105, 0), at(rod(0.0175, 0.002, dark), 0, 0.003, 0), at(tube(0.0185, 0.0165, grey), 0, 0.0115, 0), at(rod(0.006, 0.004, silver), 0, -0.0245, 0),
    at(slab([...yoke, ...yoke.map(([x, y]) => [-x, y]).reverse()], 0.036, 0.002, grey), 0, 0, 0, QUARTER),
    ...[-1, 1].flatMap((hand) => [at(tube(0.0185, 0.0115, grey), hand * 0.04575, 0, 0.062, 0, 0, QUARTER), at(rod(0.016, 0.001, dark), hand * 0.0516, 0, 0.062, 0, 0, QUARTER), at(rod(0.0145, 0.002, grey), hand * 0.0517, 0, 0.062, 0, 0, QUARTER)]),
    at(rod(0.0145, 0.08, black), 0, 0, 0.062, 0, 0, QUARTER), at(block(0.076, 0.036, 0.022, grey, 0.003), 0, 0, 0.082),
    at(block(0.118, 0.118, 0.003, grey, 0.001), 0, 0, 0.0945), at(slab(pad.getPoints(8).slice(0, -1).map(({ x, y }) => [x, y]), 0.0022, 0.0008, grey), 0, 0, 0.0923),
    ...[-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [at(rod(0.0045, 0.003, silver), x * 0.05, y * 0.05, 0.0908, QUARTER), at(rod(0.0025, 0.001, dark), x * 0.0375, y * 0.0375, 0.0909, QUARTER)])),
  );

  const flare = [[0.034, 0], [0.0305, 0.003], [0.0285, 0.007], [0.0275, 0.012], [0.0275, 0.0272], [0.0265, 0.0278]].map(([x, y]) => new Vector2(x, y));
  const base = new Group().add(
    foot(grey), at(new Mesh(new LatheGeometry(flare, 32), grey), 0, SEAM - 0.029, 0),
    // the clamp: a tapered plate with two ribs behind the desk, and a shelf with two screws under it
    at(slab([[-0.047, 0], [-0.041, -0.095], [-0.036, -0.1], [0.036, -0.1], [0.041, -0.095], [0.047, 0]], 0.005, 0.001, black), 0, 0.001, -0.0385),
    ...[-0.012, 0.012].map((x) => at(slab([[-0.0085, 0], [-0.0085, 0.095], [0.0085, 0.095], [0.0085, 0]], 0.009, 0.004, black), x, -0.097, -0.043)),
    at(block(0.08, 0.005, 0.058, grey, 0.001), 0, -0.068, -0.007), at(block(0.08, 0.038, 0.004, grey, 0.001), 0, -0.0515, -0.0335),
    ...[-0.0275, 0.0275].flatMap((x) => [
      at(tube(0.0225, 0.004, silver), x, -0.0548, 0.003), at(rod(0.0215, 0.002, dark), x, -0.0518, 0.003), at(rod(0.0045, 0.055, silver), x, -0.0823, 0.003),
      at(rod(0.01, 0.014, black), x, -0.1123, 0.003), at(block(0.044, 0.012, 0.009, black, 0.003), x, -0.1123, 0.003, 0, 0.5),
    ]),
  );

  const folded = new Group();
  folded.position.set(elbow.x, SEAM + RISE, elbow.z);
  folded.rotation.y = facing(elbow, swivel);
  folded.updateMatrix();

  // Two cables: from the plugs into the cover of the spring arm, past the elbow into the cover below, then down the column, over the desk edge and up against the underside of the desk.
  const spot = (x: number, y: number, z: number) => new Vector3(x, y, z).applyMatrix4(lower.matrix).toArray();
  const fold = (x: number, y: number, z: number) => new Vector3(x, y, z).applyMatrix4(folded.matrix).toArray();
  const routes = [
    [[0.235, 0.202, 0.06], fold(0.24, -0.038, 0.061), fold(0.226, -0.004, 0.024), fold(0.213, 0.029, 0)],
    [[0.424, 0.202, 0.06], fold(0.411, -0.044, 0.072), fold(0.371, -0.009, 0.044), fold(0.336, 0.021, 0.021), fold(0.309, 0.024, 0.004), fold(0.281, 0.028, 0)],
  ];
  const wires: Object3D[] = plugs.flatMap(({ x, y, z }, i) => {
    const off = i * 0.0075;
    return [
      cable([[x, y - 0.015, z], [x, y - 0.024, z - 0.005], ...routes[i]], 0.003, black),
      cable([spot(0.123 + off, 0.236, -0.02), spot(0.12 + off, 0.212, -0.027), spot(0.112 + off, 0.185, -0.031), spot(0.1 + off, 0.15, -0.031), spot(0.09 + off, 0.12, -0.03), spot(0.083 + off, 0.1, -0.022), spot(0.08 + off, 0.09, -0.01)], 0.003, black),
      cable([
        spot(0.05, 0.05, 0.008 + off), spot(0.042 - i * 0.003, 0.033, 0.011 + off), spot(0.0315 - i * 0.005, 0.014, 0.0145 + off), spot(0.0295 - i * 0.005, -0.004, 0.0165 + off), spot(0.0325 - i * 0.004, -0.019, 0.021 + off),
        [column.x - 0.0465 - off, 0.0275, -0.131], [column.x - 0.0515 - off, 0.023, -0.143], [column.x - 0.0515 - off, 0.004, -0.147], [column.x - 0.0515 - off, -0.045, -0.1475], [column.x - 0.053 - off, -0.062, -0.139], [column.x - 0.055 - off, -0.0575, -0.11], [column.x - 0.055 - off, -0.0541, -0.07], [column.x - 0.055 - off, -0.0541, 0.02],
      ], 0.003, black),
    ];
  });
  const [clipX, clipY, clipZ] = spot(0.095, 0.123, -0.0302);
  wires.push(at(block(0.02, 0.008, 0.0085, black, 0.002), clipX, clipY, clipZ, 0, lower.rotation.y), at(block(0.02, 0.0085, 0.008, black, 0.002), column.x - 0.0515, 0.0275, -0.131));

  // The lead of the light strip runs along the back of the foot and leaves beside the clamp.
  const lead = column.x + 0.055;
  wires.push(cable([[column.x, 0.0245, -0.138], [column.x + 0.02, 0.0264, -0.136], [lead - 0.007, 0.0264, -0.135], [lead, 0.0245, -0.139], [lead, 0.015, -0.1425], [lead, -0.045, -0.1425], [lead, -0.056, -0.132], [lead, -0.0524, -0.1], [lead, -0.0524, 0]], 0.0014, black));

  const arm = join([
    at(base, column.x, 0, column.z), lower, at(bracket, elbow.x, SEAM + RISE, elbow.z, 0, facing(elbow, swivel)),
    at(new Group().add(at(spring, 0.03, 0.063, 0, 0, 0, tilt)), elbow.x, SEAM + RISE, elbow.z, 0, facing(elbow, swivel)),
    at(head, swivel.x, swivel.y, swivel.z, 0, facing(elbow, swivel)), at(neck, swivel.x, swivel.y, swivel.z),
    ...plugs.map(({ x, y, z }) => at(block(0.016, 0.034, 0.009, black, 0.002), x, y, z)), ...wires,
  ]);
  arm.userData.tape = tapeOver(lower.matrix, folded.matrix, elbow, tilt);
  return arm;
}
