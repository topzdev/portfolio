import { BufferGeometry, Float32BufferAttribute, Group, Mesh, SphereGeometry, Vector3 } from "three";
import { paint } from "./kit";

/*
 * My left hand as it looks to me while it holds my phone: thumb on the front of the left edge, fingers behind, their
 * tips past the right one. Millimetres from the middle of the phone's foot, z towards the eye.
 */
type Point = [x: number, y: number, z: number, radius: number];

/** Each bone is a chain of round points; `flat` squeezes it front to back, for the palm. */
const BONES: { flat?: number; points: Point[] }[] = [
  // thumb, from its tip down to the ball of the hand
  { points: [[-40, 77, 5, 7.5], [-48, 68, 4, 10], [-57, 56, 1, 10.5], [-60, 34, -1, 13], [-57, 10, -9, 18]] },
  // ball of the thumb, heel and palm
  { flat: 0.62, points: [[-55, 16, -15, 20], [-50, -10, -17, 25], [-22, -6, -20, 20]] },
  { flat: 0.5, points: [[-48, 38, -18, 17], [-26, 20, -20, 26], [-14, -2, -21, 20]] },
  // wrist and arm, out of the picture
  { flat: 0.72, points: [[-52, -10, -18, 26], [-74, -52, -18, 29], [-112, -120, -16, 37], [-160, -200, -14, 46]] },
  // index, middle, ring and little finger
  { points: [[-40, 44, -19, 12], [0, 62, -14, 9.5], [30, 66, -12, 8.5], [45, 63, -7, 7.5]] },
  { points: [[-36, 24, -20, 12], [6, 40, -15, 10], [34, 41, -13, 9], [48, 36, -8, 7.5]] },
  { points: [[-32, 6, -21, 12], [4, 17, -16, 10], [32, 16, -13, 8.5], [45, 11, -9, 7]] },
  { points: [[-28, -10, -20, 11], [0, -8, -16, 8.5], [10, -14, -14, 7.5], [20, -14, -11, 6.5]] },
];
const BLEND = 7; // how far two bones melt into each other
/** A ball round each bone, so a bone that is too far off to matter is not measured. */
const BALLS = BONES.map(({ points }) => {
  const middle = [0, 1, 2].map((axis) => points.reduce((sum, point) => sum + point[axis], 0) / points.length);
  const radius = Math.max(...points.map(([x, y, z, r]) => Math.sqrt((x - middle[0]) ** 2 + (y - middle[1]) ** 2 + (z - middle[2]) ** 2) + r));
  return [...middle, radius];
});

/** Distance to the skin, negative inside. */
function skin(x: number, y: number, z: number) {
  let all = 1e3;
  for (let b = 0; b < BONES.length; b++) {
    const { flat = 1, points } = BONES[b];
    const [mx, my, mz, round] = BALLS[b];
    if ((Math.sqrt((x - mx) ** 2 + (y - my) ** 2 + (z - mz) ** 2) - round) * flat > all + BLEND) continue;
    let bone = 1e3;
    for (let i = 1; i < points.length; i++) {
      const [ax, ay, az, ar] = points[i - 1];
      const [bx, by, bz, br] = points[i];
      const [dx, dy, dz] = [bx - ax, by - ay, (bz - az) / flat];
      const [px, py, pz] = [x - ax, y - ay, (z - az) / flat];
      const t = Math.max(0, Math.min(1, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz)));
      bone = Math.min(bone, (Math.sqrt((px - dx * t) ** 2 + (py - dy * t) ** 2 + (pz - dz * t) ** 2) - (ar + (br - ar) * t)) * flat);
    }
    const near = Math.max(BLEND - Math.abs(all - bone), 0) / BLEND;
    all = Math.min(all, bone) - near * near * BLEND * 0.25;
  }
  return all;
}

/** A smooth mesh over `skin`: one point in each cell it passes through, one face across each grid edge it cuts. */
function wrap(low: Vector3, high: Vector3, step: number) {
  const [nx, ny, nz] = [high.x - low.x, high.y - low.y, high.z - low.z].map((size) => Math.ceil(size / step) + 1);
  const field = new Float32Array(nx * ny * nz);
  // Most of the box is nowhere near the skin: a block whose middle is further off than its own corners takes that one value.
  const BLOCK = 6;
  const reach = step * BLOCK; // more than half its diagonal, to be safe
  for (let c = 0; c < nz; c += BLOCK) for (let b = 0; b < ny; b += BLOCK) for (let a = 0; a < nx; a += BLOCK) {
    const half = (BLOCK - 1) / 2;
    const middle = skin(low.x + (a + half) * step, low.y + (b + half) * step, low.z + (c + half) * step);
    for (let k = c; k < Math.min(c + BLOCK, nz); k++) for (let j = b; j < Math.min(b + BLOCK, ny); j++) for (let i = a; i < Math.min(a + BLOCK, nx); i++) {
      field[i + nx * (j + ny * k)] = Math.abs(middle) > reach ? middle : skin(low.x + i * step, low.y + j * step, low.z + k * step);
    }
  }
  const places: number[] = [];
  const cell = new Int32Array(nx * ny * nz).fill(-1);
  const corners = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1];
  const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const at = i + nx * (j + ny * k);
    const sum = [0, 0, 0];
    let cuts = 0;
    for (const [a, b] of EDGES) {
      const [from, to] = [field[at + corners[a]], field[at + corners[b]]];
      if (from < 0 === to < 0) continue;
      const t = from / (from - to);
      for (let axis = 0; axis < 3; axis++) sum[axis] += ((a >> axis) & 1) + (((b >> axis) & 1) - ((a >> axis) & 1)) * t;
      cuts++;
    }
    if (!cuts) continue;
    cell[at] = places.length / 3;
    places.push(low.x + (i + sum[0] / cuts) * step, low.y + (j + sum[1] / cuts) * step, low.z + (k + sum[2] / cuts) * step);
  }
  const faces: number[] = [];
  const stride = [1, nx, nx * ny];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const at = i + nx * (j + ny * k);
    for (let axis = 0; axis < 3; axis++) {
      const inside = field[at] < 0;
      if (inside === field[at + stride[axis]] < 0) continue;
      const [u, v] = [stride[(axis + 1) % 3], stride[(axis + 2) % 3]];
      const [a, b, c, d] = [cell[at - u - v], cell[at - v], cell[at], cell[at - u]];
      if (inside) faces.push(a, b, c, a, c, d);
      else faces.push(a, c, b, a, d, c);
    }
  }
  const shape = new BufferGeometry();
  shape.setAttribute("position", new Float32BufferAttribute(places, 3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}

/** To be added to the phone, whose foot it is measured from. */
// shortcut: shaped on the spot, a short stall on the first look (longer on a slow phone); ship it as a mesh file if it shows.
export function createHand(step: number) {
  const flesh = paint("#b4835f", 0.7, 0, { emissive: "#3d2417" });
  const shape = wrap(new Vector3(-215, -255, -44), new Vector3(62, 92, 18), step).scale(0.001, 0.001, 0.001);
  const nail = new Mesh(new SphereGeometry(0.001, 24, 16), paint("#c08774", 0.3, 0, { emissive: "#2a1610" }));
  nail.scale.set(4.6, 6.8, 1.8);
  nail.position.set(-0.0435, 0.0725, 0.0142);
  nail.rotation.z = -0.72; // it lies along the thumb
  return new Group().add(new Mesh(shape, flesh), nail);
}
