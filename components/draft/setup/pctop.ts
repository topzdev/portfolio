import {
  Box3, BufferAttribute, BufferGeometry, CatmullRomCurve3, CylinderGeometry, DoubleSide, Euler, ExtrudeGeometry, Float32BufferAttribute, Group, LatheGeometry, Matrix4,
  Mesh, NearestFilter, NoColorSpace, RepeatWrapping, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3, type Material,
} from "three";
import { at, block, join, paint, picture, type Item } from "./kit";

/* What stands on top of the PC: the headset on its wooden stand, the little plant and five figurines of our own. */

type Point = [number, number, number];

const curve = (points: Point[]) => new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
const tube = (points: Point[], radius: number, material: Material, steps = 24, sides = 8) =>
  new Mesh(new TubeGeometry(curve(points), steps, radius, sides), material);
const lathe = (points: [number, number][], material: Material, steps = 48) =>
  new Mesh(new LatheGeometry(points.map(([radius, y]) => new Vector2(radius, y)), steps), material);

/** Repeatable random numbers, so every visit draws the same grain and leaves. */
function dice(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

/** A strap or bar along a curve with a soft-cornered section. `size` gives half its width (along `across`) and half its thickness. */
function strap(points: Point[], across: Point | ((along: number) => Point), size: (along: number) => [number, number], material: Material, steps = 40, sides = 20) {
  const path = curve(points);
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  const row = sides + 1;
  const ring = (along: number) => {
    const middle = path.getPointAt(along);
    const ahead = path.getTangentAt(along);
    const wide = new Vector3(...(typeof across === "function" ? across(along) : across));
    wide.addScaledVector(ahead, -ahead.dot(wide)).normalize();
    const thick = ahead.clone().cross(wide);
    const [width, height] = size(along);
    for (let side = 0; side <= sides; side++) {
      const angle = (side / sides) * Math.PI * 2;
      const soft = (value: number) => Math.sign(value) * Math.abs(value) ** 0.5;
      const point = middle.clone().addScaledVector(wide, soft(Math.cos(angle)) * width).addScaledVector(thick, soft(Math.sin(angle)) * height);
      positions.push(point.x, point.y, point.z);
      uvs.push(side / sides, along);
    }
  };
  for (let step = 0; step <= steps; step++) ring(step / steps);
  for (let step = 0; step < steps; step++) {
    for (let side = 0; side < sides; side++) {
      const a = step * row + side;
      index.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
    }
  }
  // The ends get their own points, so their edges stay crisp.
  for (const end of [0, 1]) {
    const first = positions.length / 3;
    ring(end);
    positions.push(...path.getPointAt(end).toArray());
    uvs.push(0.5, end);
    for (let side = 0; side < sides; side++) index.push(first + row, first + side + (end ? 0 : 1), first + side + (end ? 1 : 0));
  }
  const shape = new BufferGeometry();
  shape.setAttribute("position", new Float32BufferAttribute(positions, 3));
  shape.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  shape.setIndex(index);
  shape.computeVertexNormals();
  // Close the shading over the lengthwise seam.
  const normals = shape.attributes.normal;
  for (let step = 0; step <= steps; step++) {
    const a = step * row;
    const both = new Vector3().fromBufferAttribute(normals, a).add(new Vector3().fromBufferAttribute(normals, a + sides)).normalize();
    normals.setXYZ(a, both.x, both.y, both.z);
    normals.setXYZ(a + sides, both.x, both.y, both.z);
  }
  return new Mesh(shape, material);
}

/* ---------- Headset on its stand ---------- */

/** The dark wood of the desk, for what stands on it. */
export function darkWood() {
  const map = picture(512, 512, (pen, width, height) => {
    const random = dice(11);
    pen.fillStyle = "#3b2018";
    pen.fillRect(0, 0, width, height);
    for (let line = 0; line < 420; line++) {
      const y = random() * height;
      const swing = 4 + random() * 10;
      pen.strokeStyle = random() > 0.45 ? `rgba(20,8,5,${0.04 + random() * 0.15})` : `rgba(122,68,46,${0.03 + random() * 0.09})`;
      pen.lineWidth = 0.5 + random() * 2.6;
      pen.beginPath();
      // Whole waves, so the grain also meets itself where the picture repeats.
      for (let x = 0; x <= width; x += 16) pen.lineTo(x, y + Math.sin((x / width) * Math.PI * 2 + y * 0.012) * swing);
      pen.stroke();
    }
  });
  map.wrapS = map.wrapT = RepeatWrapping;
  return paint("#ffffff", 0.5, 0, { map });
}

/** Lays the wood grain along the given axis of a board (0 x, 1 y, 2 z), at true scale on every face. */
function grain(board: Mesh, along: 0 | 1 | 2) {
  const { position, normal, uv } = board.geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const facing = [0, 1, 2].map((axis) => Math.abs(normal.getComponent(i, axis)));
    const cross = [0, 1, 2].filter((axis) => axis !== along).sort((a, b) => facing[a] - facing[b])[0];
    uv.setXY(i, position.getComponent(i, along) / 0.24, position.getComponent(i, cross) / 0.12 + along * 0.3);
  }
  return board;
}

/** One ear cup of a HyperX Cloud III S, facing `side` outwards (-1 left, 1 right), upright around the origin. */
function earCup(side: -1 | 1, shell: Material, trim: Material, leather: Material, cloth: Material, print: Material) {
  const cup = new Group();
  // Turned around the ear axis, then made oval.
  const oval = (points: [number, number][], material: Material, steps = 56) => {
    const part = lathe(points, material, steps);
    part.geometry.scale(0.9, 1, 1.06).rotateX(Math.PI / 2).rotateY((side * Math.PI) / 2);
    return part;
  };
  // Along the profile: the outside of the cup is at +y before it is turned. The domed plate sits in a groove on the tapered body.
  const dome = (radius: number) => 0.0154 + 0.0095 * (1 - (radius / 0.035) ** 2.5);
  cup.add(
    oval([[0.03, 0.0005], [0.0418, 0.0005], [0.0428, 0.0016], [0.0428, 0.0042], [0.0416, 0.0068], [0.0372, 0.0142], [0.0363, 0.0151], [0.0356, 0.0142], [0.035, 0.0154], ...[0.0335, 0.03, 0.024, 0.016, 0.008, 0].map((radius): [number, number] => [radius, dome(radius)])], shell),
    oval([[0.028, -0.0035], [0.0405, -0.0035], [0.0408, -0.001], [0.0408, 0.001], [0.036, 0.001]], trim),
  );
  const cushion: [number, number][] = [];
  for (let i = 0; i <= 14; i++) {
    const angle = Math.PI * (0.62 - (i / 14) * 1.72);
    cushion.push([0.0335 + Math.sign(Math.cos(angle)) * Math.abs(Math.cos(angle)) ** 0.8 * 0.0105, -0.0135 + Math.sign(Math.sin(angle)) * Math.abs(Math.sin(angle)) ** 0.8 * 0.0105]);
  }
  const pad = oval(cushion.reverse(), leather, 120);
  // The leather is gathered into folds around the outer wall.
  const { position } = pad.geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    const z = position.getZ(i);
    const angle = Math.atan2(y, z);
    const outer = Math.min(1, Math.max(0, (Math.hypot(y / 1.06, z / 0.9) - 0.033) / 0.008));
    const fold = (Math.sin(angle * 29) + 0.6 * Math.sin(angle * 37 + 1.3) + 0.5 * Math.sin(angle * 13)) * 0.0004 * outer;
    const length = Math.hypot(y, z);
    position.setY(i, y * (1 + fold / length));
    position.setZ(i, z * (1 + fold / length));
  }
  pad.geometry.computeVertexNormals();
  // computeVertexNormals leaves a visible line where the turning starts and ends.
  const normals = pad.geometry.attributes.normal;
  for (let i = 0; i < cushion.length; i++) {
    const last = normals.count - cushion.length + i;
    const both = new Vector3().fromBufferAttribute(normals, i).add(new Vector3().fromBufferAttribute(normals, last)).normalize();
    normals.setXYZ(i, both.x, both.y, both.z);
    normals.setXYZ(last, both.x, both.y, both.z);
  }
  cup.add(pad, oval([[0, -0.0075], [0.018, -0.0082], [0.028, -0.0075]], cloth, 32));

  // Vent at the top and the controls underneath, on the tapered body. Angles run from the front (0) over the top.
  const onBody = (angle: number, width: number, length: number, height: number) => {
    const part = block(width, length, height, trim, width * 0.45, 1);
    part.geometry.rotateY(side * 0.61);
    cup.add(at(part, side * 0.0092, Math.sin(angle) * 0.0403 * 1.06, Math.cos(angle) * 0.0403 * 0.9, -angle));
  };
  onBody(1.05, 0.0026, 0.0092, 0.0008);
  onBody(-2.5, 0.0044, 0.0044, 0.0018);
  if (side === 1) {
    onBody(-2.2, 0.0046, 0.0105, 0.0022); // power
    onBody(-1.6, 0.0034, 0.0092, 0.0008); // USB-C
  } else {
    onBody(-2.15, 0.0042, 0.0135, 0.003); // volume wheel
    onBody(-1.62, 0.0042, 0.0085, 0.0022); // Bluetooth switch
  }

  // The flat metal fork lies around the body and stands off a little where the slider meets it.
  const turned = (along: number) => 0.2 + along * Math.PI;
  const fork: Point[] = Array.from({ length: 13 }, (_, i) => {
    const angle = turned(i / 12);
    const radius = 0.0428 + 0.0036 * Math.max(0, Math.sin(angle)) ** 2;
    return [side * 0.0092, Math.sin(angle) * radius * 1.06, Math.cos(angle) * radius * 0.9];
  });
  const slope = (along: number): Point => [side * 0.82, -Math.sin(turned(along)) * 0.57, -Math.cos(turned(along)) * 0.57];
  cup.add(strap(fork, slope, () => [0.0046, 0.0012], shell, 32, 12));
  for (const end of [0, 12]) cup.add(at(new Mesh(new SphereGeometry(0.0015, 8, 6), trim), ...fork[end]));

  // The maker's mark, laid over the dome. Millimetres as read from outside.
  const stroke = (points: [number, number][], half: number, tip = 0.3) => {
    const onDome = points.map(([right, up]): Point => {
      const [y, z] = [up / 1000, (-side * right) / 1000];
      return [side * (dome(Math.hypot(y / 1.06, z / 0.9)) + 0.00005), y, z];
    });
    const [first, last] = [onDome[0], onDome[onDome.length - 1]];
    cup.add(strap(onDome, [0, last[2] - first[2], first[1] - last[1]], (along) => [half * (tip + (1 - tip) * Math.sin(along * Math.PI)), 0.00004], print, 8, 4));
  };
  stroke([[-7.6, 1.4], [-6.9, 3.4], [-6.2, 5.4]], 0.0012, 0.9);
  stroke([[-3.4, 0.6], [-2.6, 2.8], [-1.8, 5]], 0.0012, 0.9);
  stroke([[-7.4, 3.6], [-2, 2.6], [3, -0.8], [7.4, -6.4]], 0.0011);
  stroke([[7.8, 5.8], [5.4, 1], [1, -3], [-4, -5], [-10, -5.2]], 0.0012);
  return cup;
}

/** How the headset sits. The band is an arch `half` wide to each side and `arch` high; `band` places the top of it. */
type Fit = {
  half: number;
  arch: number;
  band: Group;
  turnY: number;
  cups: { side: -1 | 1; x: number; y: number; z: number; turnZ: number }[];
  /** The boom from its root on the cup to the capsule: a point just after the root, the curve, and where the capsule points. */
  boom: (root: Point) => { start: Point; path: Point[]; way: Point; across: Point };
};

function headset({ half, arch, band, turnY, cups, boom }: Fit) {
  const shell = paint("#222427", 0.46);
  const trim = paint("#0c0d0e", 0.5);
  const cloth = paint("#101113", 0.95);
  const leatherBump = picture(512, 128, (pen, width, height) => {
    const random = dice(5);
    pen.fillStyle = "#808080";
    pen.fillRect(0, 0, width, height);
    for (let crease = 0; crease < 260; crease++) {
      const x = random() * width;
      const y = random() * height;
      pen.strokeStyle = random() > 0.5 ? "rgba(20,20,20,.35)" : "rgba(235,235,235,.25)";
      pen.lineWidth = 0.6 + random() * 1.6;
      pen.beginPath();
      pen.moveTo(x, y);
      pen.quadraticCurveTo(x + random() * 8 - 4, y + 12, x + random() * 8 - 4, y + 16 + random() * 24);
      pen.stroke();
    }
  });
  leatherBump.colorSpace = NoColorSpace;
  const print = paint("#57504c", 0.5);
  const leather = paint("#17181a", 0.48, 0, { bumpMap: leatherBump, bumpScale: 0.6 });

  const padding = paint("#191a1c", 0.56);

  // Heights are measured from the top of the band.
  const over = (angle: number, z = 0): Point => [Math.sin(angle) * half, (Math.cos(angle) - 1) * arch - 0.0088, z];
  const arc = (from: number, to: number, steps: number, z = 0) => Array.from({ length: steps + 1 }, (_, i) => over(from + ((to - from) * i) / steps, z));
  const end = 1.5;
  band.add(
    strap(arc(-end, end, 12), [0, 0, 1], () => [0.0182, 0.0088], padding, 48, 20),
    // The seam where the outer cover meets the padding.
    ...[-1, 1].map((edge) => tube(arc(0.25 - end, end - 0.25, 12, edge * 0.0181), 0.0004, trim, 40, 4)),
    // Long hard caps on both ends, a little narrower at the bottom.
    ...[-1, 1].map((turn) => strap(arc(turn * (end - 0.27), turn * (end + 0.08), 3), [0, 0, 1], (along) => [0.0189 - 0.0016 * along, 0.0094 - 0.0022 * along], shell, 8, 24)),
  );
  band.updateMatrix();
  const whole = new Group();
  whole.add(band);
  for (const { side, x, y, z, turnZ } of cups) {
    const cup = at(earCup(side, shell, trim, leather, cloth, print), x, y, z, 0, turnY, turnZ);
    cup.scale.setScalar(1.1);
    cup.updateMatrix();
    const onCup = (...point: Point) => new Vector3(...point).applyMatrix4(cup.matrix).toArray() as Point;
    const onBand = (inward: number, down: number, front: number) => {
      const [endX, endY] = over(side * end);
      return new Vector3(endX - side * inward, endY - down, front).applyMatrix4(band.matrix).toArray() as Point;
    };
    whole.add(
      cup,
      // The slider comes out of the cap and flares into the fork.
      strap([onBand(0, -0.004, 0), onCup(side * 0.0098, 0.06, 0), onCup(side * 0.0092, 0.0462, 0)], [Math.sin(turnY), 0, Math.cos(turnY)], (along) => [0.0066 + 0.0065 * along ** 4, 0.0013], shell, 20, 12),
      tube([onBand(0.004, -0.004, 0.006), onBand(0.013, 0.004, 0.009), onBand(0.019, 0.018, 0.012), onCup(side * 0.004, 0.056, 0.014), onCup(side * 0.004, 0.044, 0.012)], 0.0011, trim, 24, 6),
    );
    if (side === 1) {
      // The microphone is plugged in.
      const root = onCup(0.0075, -0.0475, 0.0255);
      const { start, path, way, across } = boom(root);
      const tip = path[path.length - 1];
      const beyond = (length: number): Point => [tip[0] + length * way[0], tip[1] + length * way[1], tip[2] + length * way[2]];
      whole.add(
        strap([onCup(0.0075, -0.037, 0.0195), root, start], [0, 0, 1], (along) => [0.0046 - 0.002 * along, 0.0046 - 0.002 * along], shell, 6, 12),
        tube(path, 0.0021, trim, 24, 8),
        strap([tip, beyond(0.006)], across, () => [0.0042, 0.0038], trim, 2, 12),
        strap([beyond(0.004), beyond(0.017), beyond(0.03)], across, (along) => [0.0092 * (1 - Math.abs(along * 2 - 1) ** 5 * 0.45), 0.0064 * (1 - Math.abs(along * 2 - 1) ** 5 * 0.5)], shell, 14, 16),
      );
    }
  }
  return whole;
}

/** A point part of the way from one to another. */
const between = (from: Point, to: Point, share: number, x = 0, y = 0, z = 0): Point =>
  [from[0] + (to[0] - from[0]) * share + x, from[1] + (to[1] - from[1]) * share + y, from[2] + (to[2] - from[2]) * share + z];

/** The headset on its wooden stand. */
export function createHeadphones(): Item {
  const wood = darkWood();
  const stand = new Group();
  stand.add(
    grain(at(block(0.084, 0.026, 0.136, wood, 0.002, 3), 0, 0.013, 0), 2),
    grain(at(block(0.08, 0.226, 0.022, wood, 0.002, 3), 0, 0.139, -0.056), 1),
  );
  // The arm is cut from thick wood: level on top, sloping up to a blunt nose underneath.
  const side = new Shape([[-0.068, 0.2735], [0.052, 0.2735], [0.052, 0.2475], [-0.046, 0.232], [-0.068, 0.232]].map(([z, y]) => new Vector2(-z, y)));
  const arm = new ExtrudeGeometry(side, { depth: 0.08, bevelThickness: 0.0016, bevelSize: 0.0016, bevelOffset: -0.0016, bevelSegments: 3 });
  arm.rotateY(Math.PI / 2).translate(-0.04, 0, 0);
  stand.add(grain(new Mesh(arm, wood), 2));

  // Swung to one side: the band rests on both top edges of the arm, and the microphone hangs down towards the front.
  const turnY = -0.2;
  const tip: Point = [-0.03, 0.05, 0.072];
  const resting = join([headset({
    half: 0.078, arch: 0.09, turnY,
    band: at(new Group(), -0.0373, 0.2996, 0.008, 0, turnY, 0.47),
    cups: [{ side: -1, x: -0.019, y: 0.098, z: -0.006, turnZ: 0.46 }, { side: 1, x: 0.046, y: 0.152, z: 0.014, turnZ: -0.36 }],
    boom: (root) => ({
      start: between(root, tip, 0.1),
      path: [root, between(root, tip, 0.3, 0.001, -0.004, 0.004), between(root, tip, 0.65, 0.001, -0.004, 0.005), tip],
      way: [-0.55, -0.62, 0.56], across: [1, 0, 0],
    }),
  })]);
  resting.name = "headset"; // he takes it off the stand, which stays
  return new Group().add(join([stand]), resting);
}

/**
 * The same headset as worn, facing +z, with the origin midway between the ear cups.
 * `ear` is how far out each cup sits, `top` how high the band reaches, `arch` how much of that is the curved band, and `mouth` where the microphone ends.
 */
export function createHeadset(ear = 0.067, top = 0.17, arch = 0.09, mouth: Point = [0.028, -0.066, 0.1], half = ear + 0.011) {
  return join([headset({
    half, arch, turnY: 0,
    band: at(new Group(), 0, top, 0),
    cups: [{ side: -1, x: -ear, y: 0, z: 0, turnZ: 0 }, { side: 1, x: ear, y: 0, z: 0, turnZ: 0 }],
    boom: (root) => {
      // Forward along the cheek first, then in to the mouth.
      const cheek: Point = [root[0] + (mouth[0] - root[0]) * 0.25, root[1] + (mouth[1] - root[1]) * 0.6, root[2] + (mouth[2] - root[2]) * 0.6];
      const way = new Vector3(...mouth).sub(new Vector3(...cheek)).normalize();
      const tip = new Vector3(...mouth).addScaledVector(way, -0.03).toArray() as Point;
      return { start: between(root, cheek, 0.15), path: [root, between(root, cheek, 0.5, 0.002), between(cheek, tip, 0.3), tip], way: way.toArray() as Point, across: [0, 1, 0] };
    },
  })]);
}

/* ---------- Plant ---------- */

/** Half the width of a leaf, from the notch (0) to the tip (1), as a share of its widest point. */
const leafWidth = (along: number) => (along < 0.2 ? 0.78 + 0.22 * Math.sin((along / 0.2) * (Math.PI / 2)) : (1 - (along - 0.2) / 0.8) ** 0.9 * (1 + 0.72 * ((along - 0.2) / 0.8)));

/** The face of a leaf: across the picture is across the leaf, bottom to top is notch to tip. */
function leafPicture() {
  return picture(512, 512, (pen, size) => {
    const random = dice(23);
    pen.fillStyle = "#2f6234";
    pen.fillRect(0, 0, size, size);
    // Pale patches fill the fields between the side veins and break up towards the green edge.
    const vein = (start: number, side: number, out: number): [number, number] => [size / 2 + side * out * size * 0.5, size - (start + out * (0.2 + start * 0.06) + out * out * 0.1) * size];
    const starts = [-0.22, -0.06, 0.08, 0.24, 0.42, 0.6, 0.78];
    for (const side of [-1, 1]) {
      for (let field = 0; field < starts.length; field++) {
        const gap = (starts[field + 1] ?? 1) - starts[field];
        for (let dab = 0; dab < 190; dab++) {
          const out = 0.04 + random() ** 0.8 * 0.74;
          const within = 0.24 + random() * 0.52;
          const [x, y] = vein(starts[field] + gap * within, side, out);
          pen.strokeStyle = ["rgba(226,232,204,.55)", "rgba(205,217,178,.5)", "rgba(240,241,222,.5)", "rgba(178,198,150,.45)"][Math.floor(random() * 4)];
          pen.lineWidth = 3 + random() * 7 * (1 - out * 0.6);
          pen.beginPath();
          pen.moveTo(x, y);
          pen.lineTo(x + side * (6 + random() * 16), y - 3 - random() * 9 + (random() - 0.5) * 14);
          pen.stroke();
        }
      }
    }
    pen.lineCap = "round";
    for (const side of [-1, 1]) {
      for (const start of starts) {
        for (let step = 0; step < 24; step++) {
          pen.strokeStyle = "#234a29";
          pen.lineWidth = 6 - step * 0.17;
          pen.beginPath();
          pen.moveTo(...vein(start, side, step / 24));
          pen.lineTo(...vein(start, side, (step + 1) / 24));
          pen.stroke();
          // Fine branches off the side veins.
          if (step > 2 && random() > 0.25) {
            const [x, y] = vein(start, side, step / 24);
            const lean = random() > 0.5 ? -1 : 1;
            pen.strokeStyle = "rgba(40,82,46,.85)";
            pen.lineWidth = 1.2 + random() * 1.6;
            pen.beginPath();
            pen.moveTo(x, y);
            pen.quadraticCurveTo(x + side * 10, y + lean * 9, x + side * (12 + random() * 12), y + lean * (14 + random() * 14));
            pen.stroke();
          }
        }
      }
    }
    pen.fillStyle = "#234a29";
    pen.beginPath();
    pen.moveTo(size / 2 - 9, size);
    pen.lineTo(size / 2 + 9, size);
    pen.lineTo(size / 2 + 2, 0);
    pen.lineTo(size / 2 - 2, 0);
    pen.fill();
    pen.fillStyle = "#c9d6a8";
    pen.fillRect(size / 2 - 1.5, size * 0.1, 3, size * 0.9);
  });
}

/** A heart-shaped leaf lying flat with its notch at the origin and its tip along +z. */
function leaf(length: number, width: number, droop: number, material: Material, seed: number) {
  const rows = 16;
  const columns = 12;
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column <= columns; column++) {
      const along = row / rows;
      const out = (column / columns) * 2 - 1;
      const edge = Math.abs(out);
      const half = leafWidth(along) * width * 0.5;
      const back = Math.sin(Math.PI * edge ** 0.75) ** 0.8 * (1 - along) ** 2.6 * length * 0.36;
      const wave = Math.sin(along * 9 + seed + (out > 0 ? 1.7 : 0)) * edge ** 2 * length * 0.045;
      // Raised halves with the midrib as a valley.
      const lift = Math.sin(Math.min(1, edge * 1.15) * Math.PI * 0.62) * half * 0.3 - edge ** 3 * half * 0.22;
      positions.push(out * half, lift + wave - droop * length * along ** 2 - (1 - along) ** 4 * edge * length * 0.07, along * length - back);
      uvs.push(column / columns, along);
      if (row < rows && column < columns) {
        const a = row * (columns + 1) + column;
        index.push(a, a + columns + 1, a + 1, a + 1, a + columns + 1, a + columns + 2);
      }
    }
  }
  const shape = new BufferGeometry();
  shape.setAttribute("position", new Float32BufferAttribute(positions, 3));
  shape.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  shape.setIndex(index);
  shape.computeVertexNormals();
  return new Mesh(shape, material);
}

export function createPlant(): Item {
  const ceramic = paint("#eeebe4", 0.5);
  const soil = paint("#2b1d14", 1);
  const stem = paint("#6f8a4c", 0.55);
  const blade = paint("#ffffff", 0.5, 0, { map: leafPicture(), side: DoubleSide });
  const parts: Mesh[] = [
    lathe([[0, 0.0012], [0.0205, 0.0012], [0.0212, 0], [0.0228, 0], [0.0238, 0.001], [0.0318, 0.0628], [0.0318, 0.0636], [0.0312, 0.064], [0.0298, 0.064], [0.0292, 0.0634], [0.0282, 0.054]], ceramic, 40),
  ];
  // Crumbly soil: a low mound with small lumps.
  const ground = new SphereGeometry(0.0284, 24, 7, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.16, 1);
  const lumps = ground.attributes.position;
  for (let i = 0; i < lumps.count; i++) {
    const x = lumps.getX(i) * 900;
    const z = lumps.getZ(i) * 900;
    lumps.setY(i, lumps.getY(i) + (Math.sin(x * 1.1) * Math.sin(z * 1.3) + 0.6 * Math.sin(x * 2.3 + z)) * 0.0006);
  }
  ground.computeVertexNormals();
  parts.push(at(new Mesh(ground, soil), 0, 0.0555, 0));

  // Each leaf: compass direction, reach and height of the stem end, length, width, dip of the leaf, droop of the tip.
  const leaves = [
    [-1.75, 0.034, 0.142, 0.056, 0.05, 0.02, 0.1],
    [-0.75, 0.024, 0.152, 0.054, 0.052, 0.24, 0.2],
    [1.7, 0.03, 0.145, 0.06, 0.052, 0.34, 0.14],
    [2.85, 0.026, 0.151, 0.054, 0.05, 0.12, 0.2],
    [0.85, 0.04, 0.12, 0.052, 0.046, 0.55, 0.16],
    [0, 0.034, 0.112, 0.044, 0.042, 0.95, 0.12],
  ];
  leaves.forEach(([yaw, reach, height, length, width, dip, droop], i) => {
    const x = Math.sin(yaw);
    const z = Math.cos(yaw);
    const base = 0.0045;
    parts.push(
      at(leaf(length, width, droop, blade, i * 1.9), x * reach, height, z * reach, dip, yaw),
      tube([[x * base, 0.056, z * base], [x * reach * 0.3, 0.056 + (height - 0.056) * 0.45, z * reach * 0.3], [x * reach * 0.72, height - 0.012, z * reach * 0.72], [x * reach, height, z * reach]], 0.0011, stem, 10, 6),
      // The sheath the stem grows from.
      at(new Mesh(new CylinderGeometry(0.0011, 0.0022, 0.02, 7, 1, true), stem), x * base * 1.1, 0.066, z * base * 1.1, z * 0.1, 0, -x * 0.1),
    );
  });
  for (const part of parts) if (part.material === blade) part.rotation.order = "YXZ";
  return join(parts);
}

/* ---------- Figurines ---------- */

/* The figurines are sculpted in millimetres from soft blobs that melt into each other: a form tells how far a point is from
   its surface (negative inside) and `sculpt` turns it into a smooth mesh. */
type Form = { far: (x: number, y: number, z: number) => number; box: Box3 };

const boxAround = (x: number, y: number, z: number, rx: number, ry: number, rz: number) => new Box3(new Vector3(x - rx, y - ry, z - rz), new Vector3(x + rx, y + ry, z + rz));

const ball = (x: number, y: number, z: number, rx: number, ry = rx, rz = rx): Form => ({
  box: boxAround(x, y, z, rx, ry, rz),
  far: (px, py, pz) => {
    const a = (px - x) / rx;
    const b = (py - y) / ry;
    const c = (pz - z) / rz;
    const near = Math.sqrt(a * a + b * b + c * c);
    const slope = Math.sqrt((a / rx) ** 2 + (b / ry) ** 2 + (c / rz) ** 2);
    return slope < 1e-6 ? -Math.min(rx, ry, rz) : (near * (near - 1)) / slope;
  },
});

/** A round bar from a to b that may get thicker or thinner. */
const limb = (a: Point, b: Point, ra: number, rb = ra): Form => {
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const length = dx * dx + dy * dy + dz * dz;
  return {
    box: boxAround(...a, ra, ra, ra).union(boxAround(...b, rb, rb, rb)),
    far: (x, y, z) => {
      const along = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / length));
      return Math.hypot(x - a[0] - dx * along, y - a[1] - dy * along, z - a[2] - dz * along) - ra - (rb - ra) * along;
    },
  };
};

/** Bars through a row of points, each with its own radius. */
const chain = (points: [number, number, number, number][], soft = 1) =>
  melt(soft, ...points.slice(1).map(([x, y, z, r], i) => limb(points[i].slice(0, 3) as Point, [x, y, z], points[i][3], r)));

const slab = (x: number, y: number, z: number, hx: number, hy: number, hz: number, round: number): Form => ({
  box: boxAround(x, y, z, hx, hy, hz),
  far: (px, py, pz) => {
    const a = Math.abs(px - x) - hx + round;
    const b = Math.abs(py - y) - hy + round;
    const c = Math.abs(pz - z) - hz + round;
    return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - round;
  },
});

/** Joins forms; the first number is how softly they flow together. */
function melt(soft: number, ...forms: Form[]): Form {
  return {
    box: forms.reduce((box, form) => box.union(form.box), new Box3()),
    far: (x, y, z) => {
      let all = Infinity;
      for (const { far } of forms) {
        const next = far(x, y, z);
        const blend = Math.max(soft - Math.abs(all - next), 0);
        all = Math.min(all, next) - (blend * blend) / (4 * soft);
      }
      return all;
    },
  };
}

const carve = (form: Form, tool: Form): Form => ({ box: form.box, far: (x, y, z) => Math.max(form.far(x, y, z), -tool.far(x, y, z)) });

/** Turns a form that was made around the origin and moves it into place. */
function turn(form: Form, x: number, y: number, z: number, turnX: number, turnY = 0, turnZ = 0): Form {
  const place = new Matrix4().makeRotationFromEuler(new Euler(turnX, turnY, turnZ)).setPosition(x, y, z);
  const e = place.clone().invert().elements;
  return {
    box: form.box.clone().applyMatrix4(place),
    far: (px, py, pz) =>
      form.far(e[0] * px + e[4] * py + e[8] * pz + e[12], e[1] * px + e[5] * py + e[9] * pz + e[13], e[2] * px + e[6] * py + e[10] * pz + e[14]),
  };
}

const both = (make: (side: -1 | 1) => Form) => [make(-1), make(1)];

/** Meshes a form with surface nets: one point per crossed grid cell, pulled onto the surface and shaded by its true slope. */
function sculpt(form: Form, cell: number) {
  const low = form.box.min.clone().subScalar(cell * 1.5);
  const count = form.box.max.clone().sub(low).divideScalar(cell).ceil().addScalar(2);
  const [nx, ny, nz] = [count.x, count.y, count.z];
  const spot = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const value = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) value[spot(i, j, k)] = form.far(low.x + i * cell, low.y + j * cell, low.z + k * cell);

  const slope = (p: Vector3) => {
    const h = cell * 0.12;
    return new Vector3(
      form.far(p.x + h, p.y, p.z) - form.far(p.x - h, p.y, p.z),
      form.far(p.x, p.y + h, p.z) - form.far(p.x, p.y - h, p.z),
      form.far(p.x, p.y, p.z + h) - form.far(p.x, p.y, p.z - h),
    ).divideScalar(2 * h);
  };
  const points: number[] = [];
  const normals: number[] = [];
  const pointOf = new Int32Array(value.length).fill(-1);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const sum = new Vector3();
    let crossings = 0;
    for (let corner = 0; corner < 8; corner++) {
      for (let axis = 0; axis < 3; axis++) {
        if (corner & (1 << axis)) continue;
        const a = [corner & 1, (corner >> 1) & 1, corner >> 2];
        const b = [...a];
        b[axis] = 1;
        const from = value[spot(i + a[0], j + a[1], k + a[2])];
        const to = value[spot(i + b[0], j + b[1], k + b[2])];
        if (from < 0 === to < 0) continue;
        a[axis] = from / (from - to);
        sum.add(new Vector3(...a));
        crossings++;
      }
    }
    if (!crossings) continue;
    const point = sum.divideScalar(crossings).add(new Vector3(i, j, k)).multiplyScalar(cell).add(low);
    for (let pull = 0; pull < 2; pull++) {
      const way = slope(point);
      const step = form.far(point.x, point.y, point.z) / Math.max(way.lengthSq(), 0.2);
      point.addScaledVector(way, -Math.max(-cell / 2, Math.min(cell / 2, step)));
    }
    pointOf[spot(i, j, k)] = points.length / 3;
    points.push(point.x, point.y, point.z);
    normals.push(...slope(point).normalize().toArray());
  }
  const index: number[] = [];
  const step = [1, nx, nx * ny];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const here = spot(i, j, k);
    for (let axis = 0; axis < 3; axis++) {
      const inside = value[here] < 0;
      if (inside === value[here + step[axis]] < 0) continue;
      const u = step[(axis + 1) % 3];
      const v = step[(axis + 2) % 3];
      const [a, b, c, d] = [here - u - v, here - v, here, here - u].map((cellAt) => pointOf[cellAt]);
      index.push(...(inside ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
    }
  }
  const shape = new BufferGeometry();
  shape.setAttribute("position", new Float32BufferAttribute(points, 3));
  shape.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  shape.setIndex(index);
  return shape;
}

type Corner = { point: Vector3; normal: Vector3 };
type Triangle = [Corner, Corner, Corner];

/** Cuts the triangles along the edge of `where`, so painted areas get a clean outline. */
function cut(triangles: Triangle[], where: Form) {
  const inside: Triangle[] = [];
  const outside: Triangle[] = [];
  const rim: [Corner, Corner][] = [];
  const far = ({ point }: Corner) => where.far(point.x, point.y, point.z);
  const between = (a: Corner, b: Corner, share: number): Corner => ({ point: a.point.clone().lerp(b.point, share), normal: a.normal.clone().lerp(b.normal, share).normalize() });
  const visit = (triangle: Triangle, depth: number) => {
    const signs = triangle.map((corner) => far(corner) < 0);
    if (depth < 3) {
      const middles = triangle.map((corner, i) => between(corner, triangle[(i + 1) % 3], 0.5));
      // A narrow stripe can pass between the corners: look closer there.
      if (middles.some((middle, i) => signs[i] === signs[(i + 1) % 3] && far(middle) < 0 !== signs[i])) {
        const [a, b, c] = triangle;
        const [ab, bc, ca] = middles;
        for (const part of [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]] as Triangle[]) visit(part, depth + 1);
        return;
      }
    }
    if (signs[0] === signs[1] && signs[1] === signs[2]) {
      (signs[0] ? inside : outside).push(triangle);
      return;
    }
    const alone = signs.findIndex((sign, i) => sign !== signs[(i + 1) % 3] && sign !== signs[(i + 2) % 3]);
    const [a, b, c] = [0, 1, 2].map((i) => triangle[(alone + i) % 3]);
    const edge = (to: Corner) => {
      let [low, high] = [0, 1];
      for (let i = 0; i < 8; i++) {
        const half = (low + high) / 2;
        if (far(between(a, to, half)) < 0 === signs[alone]) low = half;
        else high = half;
      }
      return between(a, to, (low + high) / 2);
    };
    const [ab, ac] = [edge(b), edge(c)];
    (signs[alone] ? inside : outside).push([a, ab, ac]);
    (signs[alone] ? outside : inside).push([ab, b, c], [ab, c, ac]);
    rim.push(signs[alone] ? [ab, ac] : [ac, ab]);
  };
  for (const triangle of triangles) visit(triangle, 0);
  return { inside, outside, rim };
}

/** Pushes triangles out by `lift` along their normals; a step at the rim closes the gap. */
function raised(triangles: Triangle[], rim: [Corner, Corner][], lift: number) {
  const points: number[] = [];
  const normals: number[] = [];
  const add = ({ point, normal }: Corner, height: number, facing = normal) => {
    points.push(...point.clone().addScaledVector(normal, height).toArray());
    normals.push(...facing.toArray());
  };
  for (const triangle of triangles) for (const corner of triangle) add(corner, lift);
  if (lift) {
    for (const [a, b] of rim) {
      const facing = b.point.clone().sub(a.point).cross(a.normal).multiplyScalar(Math.sign(lift)).normalize();
      for (const [corner, height] of [[a, lift], [a, 0], [b, 0], [a, lift], [b, 0], [b, lift]] as [Corner, number][]) add(corner, height, facing);
    }
  }
  const shape = new BufferGeometry();
  shape.setAttribute("position", new Float32BufferAttribute(points, 3));
  shape.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  return shape;
}

const colours = {
  black: "#141416", white: "#f1eee6", cream: "#ead9b5", grey: "#8b9096", dark: "#34383e", sky: "#4f9fc9", orange: "#e0762c", ginger: "#cf7d35", rust: "#94501f",
  pink: "#e08d8f", lilac: "#8f7cc0", violet: "#66549a", brown: "#7a5236", bark: "#4d3222", navy: "#2b3a78", pale: "#a9d3ea", amber: "#eda321", teal: "#1f9c98", deep: "#15706f", coral: "#e8745b",
};
type Colour = keyof typeof colours;
type Finish = { satin: Material; gloss: Material };

/** One picture holds all paint colours, so all figurines together need only two materials. */
function figurePaint(): Finish {
  const names = Object.values(colours);
  const map = picture(names.length, 1, (pen) => names.forEach((colour, i) => {
    pen.fillStyle = colour;
    pen.fillRect(i, 0, 1, 1);
  }));
  map.magFilter = map.minFilter = NearestFilter;
  map.generateMipmaps = false;
  return { satin: paint("#ffffff", 0.42, 0, { map }), gloss: paint("#ffffff", 0.12, 0, { map }) };
}

function figure(index: 0 | 1 | 2 | 3 | 4, finish: Finish): Group {
  const body = new Group();
  const add = (shape: BufferGeometry, colour: Colour, material = finish.satin) => {
    const u = (Object.keys(colours).indexOf(colour) + 0.5) / Object.keys(colours).length;
    const uv = new Float32Array(shape.attributes.position.count * 2);
    for (let i = 0; i < uv.length; i += 2) uv.set([u, 0.5], i);
    shape.setAttribute("uv", new BufferAttribute(uv, 2));
    const part = new Mesh(shape, material);
    body.add(part);
    return part;
  };
  /** A sculpted form in one colour, with areas in other colours that may stand out or lie deeper. The first area wins. */
  const clay = (colour: Colour, form: Form, cell = 2.3, areas: { colour: Colour; where: Form; lift?: number; material?: Material }[] = []) => {
    const shape = sculpt(form, cell);
    if (!areas.length) return add(shape, colour);
    const { position, normal } = shape.attributes;
    const corners = Array.from({ length: position.count }, (_, i): Corner => ({ point: new Vector3().fromBufferAttribute(position, i), normal: new Vector3().fromBufferAttribute(normal, i) }));
    let rest: Triangle[] = [];
    for (let i = 0; i < shape.index!.count; i += 3) rest.push([0, 1, 2].map((n) => corners[shape.index!.getX(i + n)]) as Triangle);
    for (const { colour: other, where, lift = 0, material } of areas) {
      const { inside, outside, rim } = cut(rest, where);
      add(raised(inside, rim, lift), other, material);
      rest = outside;
    }
    return add(raised(rest, [], 0), colour);
  };
  const bead = (colour: Colour, x: number, y: number, z: number, rx: number, ry = rx, rz = rx) =>
    at(add(new SphereGeometry(1, rx > 1.5 ? 14 : 7, rx > 1.5 ? 8 : 4).scale(rx, ry, rz), colour, finish.gloss), x, y, z);
  /** A shiny dark eye with a small highlight. */
  const eye = (x: number, y: number, z: number, r: number, yaw: number) => {
    bead("black", x, y, z, r, r * 1.15, r * 0.6).rotation.y = yaw;
    bead("white", x - r * 0.3, y + r * 0.45, z + r * 0.5, r * 0.28);
  };

  if (index === 0) {
    // A round little robot, waving.
    const torso = melt(3, ball(0, 17.5, 0, 10.5, 10, 9.5), ball(0, 13, 0, 9, 6, 8.5));
    const head = slab(0, 39, 0, 13, 9.5, 10.5, 8.5);
    clay("white", torso, 2.4, [
      { colour: "dark", where: slab(0, 14, 9, 5.4, 2.7, 6, 1.4), lift: 0.6 },
      { colour: "grey", where: slab(0, 19.4, 0, 20, 0.7, 20, 0.1), lift: -0.3 },
    ]);
    clay("white", head, 2.4, [
      { colour: "grey", where: carve(slab(0, 39, 10, 10.6, 7.2, 6, 5.2), slab(0, 39, 10, 9.6, 6.2, 8, 4.4)), lift: 0.6 },
      { colour: "black", where: slab(0, 39, 10, 10.6, 7.2, 6, 5.2), material: finish.gloss },
    ]);
    for (const side of [-1, 1]) {
      // Smiling eyes on the screen.
      at(add(new TorusGeometry(1.9, 0.6, 6, 12, Math.PI), "pale", finish.gloss), side * 4.3, 38.6, 10.5);
      at(add(new CylinderGeometry(4.6, 5.2, 3, 28), "sky"), side * 13.6, 39, 0, 0, 0, side * -Math.PI / 2);
      at(add(new CylinderGeometry(2.4, 2.8, 1.4, 20), "dark"), side * 15.6, 39, 0, 0, 0, side * -Math.PI / 2);
    }
    clay("dark", melt(0.8, limb([0, 26, 0], [0, 31, 0], 4.2), ...both((side) => limb([side * 5, 3, 0], [side * 5, 9, 0], 2.6)), chain([[-9, 21, 0, 2.2], [-14, 17, 2, 2], [-14.5, 11, 4, 2]]), chain([[9, 21, 0, 2.2], [15, 21, 2, 2], [17.5, 27, 4, 2]])), 2.34);
    at(add(new CylinderGeometry(0.9, 0.9, 8, 12), "dark"), 0, 51, 0);
    bead("orange", 0, 55.4, 0, 2.3);
    clay("sky", melt(1.5, ...both((side) => ball(side * 5.4, 3, 1.5, 4.6, 3.4, 6)), ...both((side) => ball(side * 10, 21.5, 0, 3.6))), 2.22);
    // Mitten hands with a thumb.
    clay("sky", melt(2, ball(-14.6, 8.6, 4.8, 3.4, 3.9, 3.2), limb([-12.8, 9.4, 6], [-11, 8, 7.8], 1.7, 1.4)), 1.68);
    clay("sky", melt(2, ball(18, 30, 4.4, 3.4, 4.1, 3), limb([16.2, 29.5, 5], [13.8, 31.2, 5.6], 1.7, 1.4)), 1.68);
    (["orange", "sky", "cream"] as Colour[]).forEach((colour, i) => bead(colour, (i - 1) * 3, 14, 9.6, 1, 1, 0.7));
  }

  if (index === 1) {
    // An astronaut in an orange suit.
    const suit = melt(2.2, ball(0, 20, 0, 9, 9.5, 7), ...both((side) => limb([side * 4.4, 5, 0], [side * 4, 15, 0], 4.2, 4.6)), chain([[-7.5, 25, 0, 3.6], [-12.5, 19, 1.5, 3.4], [-13, 14, 4.5, 3]]), chain([[7.5, 25, 0, 3.6], [13.5, 26.5, 1, 3.4], [16.5, 32.5, 2, 3]]));
    const helmet = ball(0, 40.5, 0, 13, 12.4, 12.6);
    clay("orange", suit, 3.08, [{ colour: "dark", where: slab(0, 14.6, 0, 9.6, 1.1, 12, 0.3), lift: 0.6 }, { colour: "dark", where: melt(0.1, ball(-13.1, 13.2, 4.9, 4.8), ball(17, 33.6, 2.1, 4.8), slab(0, 7.4, 0, 12, 1.2, 9, 0.3)), lift: 0.4 }]);
    clay("white", helmet, 3.25, [
      { colour: "grey", where: carve(ball(0, 40.3, 12, 11, 8.8, 9.6), ball(0, 40.3, 12, 9.6, 7.4, 9)), lift: 0.8 },
      { colour: "navy", where: ball(0, 40.3, 12, 11, 8.8, 9.6), material: finish.gloss },
      { colour: "orange", where: slab(0, 50, -4, 1.7, 14, 20, 0.5), lift: 0.3 },
    ]);
    at(add(new TorusGeometry(7.6, 1.5, 8, 28), "grey"), 0, 29.4, 0, Math.PI / 2);
    clay("white", melt(1.4, slab(0, 21, -8.6, 7.6, 9, 4, 2.6), ...both((side) => limb([side * 4, 14.5, -12], [side * 4, 26, -12], 2.3))), 2.94);
    clay("white", melt(1.8, ...both((side) => ball(side * 4.7, 3, 1.6, 4.9, 3.6, 6.4)), ball(-13.2, 10.8, 5.6, 3.5, 3.9, 3.4), limb([-11.4, 11.4, 7], [-9.8, 10.2, 8.6], 1.8, 1.5), ball(17.4, 36.4, 2.4, 3.5, 4.1, 3.2), limb([15.4, 35.6, 3.4], [13.2, 37.2, 4], 1.8, 1.5)), 2.41);
    // The control box on the chest.
    clay("white", slab(0, 21.4, 7.2, 4.6, 3.2, 1.9, 0.9), 1.54);
    bead("sky", -2.2, 22.4, 9, 0.9, 0.9, 0.6);
    bead("coral", 0.6, 22.4, 9, 0.9, 0.9, 0.6);
    at(add(new CylinderGeometry(0.35, 0.35, 5.6, 8), "dark"), 0, 19.9, 9.1, 0, 0, Math.PI / 2);
    for (const side of [-1, 1]) at(add(new CylinderGeometry(3.4, 3.9, 2, 24), "orange"), side * 13, 40.5, 0, 0, 0, side * -Math.PI / 2);
  }

  if (index === 2) {
    // A ginger cat with its paws in the pocket of a lilac hoodie.
    const hoodie = melt(2.5, ball(0, 18.5, 0, 10, 11, 8.6), ball(0, 11.5, 0, 9.6, 5, 8.4), ...both((side) => chain([[side * 7.5, 25, 0, 4], [side * 12, 18, 2.4, 3.8], [side * 8, 13.6, 7.4, 3.2]], 1.5)));
    const head = melt(2.5, ball(0, 39, 1, 13, 10.6, 11), ...both((side) => ball(side * 6.5, 35.6, 4, 6, 5, 6)), ...both((side) => limb([side * 7.6, 45, 0], [side * 10, 54, -0.5], 4.6, 1.6)));
    clay("ginger", head, 1.95, [
      { colour: "rust", where: melt(0.2, limb([0, 44, 10], [0, 53, 2], 1), ...both((side) => limb([side * 3.6, 45.6, 9], [side * 3.4, 53, 2], 0.9)), ...both((side) => limb([side * 10.4, 38, 8], [side * 16, 39.6, 2], 0.9)), ...both((side) => limb([side * 10.4, 34.6, 9], [side * 16, 35, 3], 0.9))) },
      { colour: "pink", where: both((side) => turn(ball(0, 0, 0, 2.3, 4.6, 6), side * 9, 48.8, 6, 0, side * 0.1, side * -0.28)).reduce((a, b) => melt(0.1, a, b)) },
    ]);
    clay("lilac", hoodie, 2.66, [
      { colour: "violet", where: slab(0, 7.6, 0, 13, 1.7, 12, 0.6), lift: 0.5 },
      { colour: "violet", where: slab(0, 14.4, 9, 5.4, 3.4, 5, 1.6), lift: 0.6 },
    ]);
    // The hood lies folded around the neck.
    clay("lilac", melt(3, chain([[-5, 27.4, 6.6, 2.4], [-9, 29, 0, 3], [-6, 30.4, -7, 3.6], [0, 30.6, -9.4, 4.2], [6, 30.4, -7, 3.6], [9, 29, 0, 3], [5, 27.4, 6.6, 2.4], [0, 26.4, 8, 2.2]], 2), ball(0, 26, -9, 6, 6, 3.4)), 2.87);
    for (const side of [-1, 1]) {
      add(new TubeGeometry(curve([[side * 2.6, 26.6, 9.4], [side * 3, 24, 9.8], [side * 2.8, 20.6, 9.7]]), 10, 0.5, 8), "white");
      bead("white", side * 2.8, 20.2, 9.7, 0.75, 1.1, 0.75);
    }
    clay("ginger", melt(1.5, ...both((side) => limb([side * 4.6, 3, 0], [side * 4.4, 9, 0], 3.7)), ...both((side) => ball(side * 4.9, 2.7, 2.4, 4.2, 3, 5.6)), chain([[0, 8, -7, 2.4], [5, 5, -12, 2.4], [12, 8, -12, 2.3], [14.5, 15, -10, 2.4], [13, 21, -9.5, 2.2]], 1.5)), 2.9, [{ colour: "cream", where: ball(13, 23, -9.5, 5) }]);
    clay("cream", melt(1.4, ball(-2.6, 35, 11, 3.8, 3.1, 2.8), ball(2.6, 35, 11, 3.8, 3.1, 2.8), ball(0, 33, 10.2, 2.6, 2, 2)), 1.54);
    bead("pink", 0, 36.8, 13.6, 1.3, 0.95, 0.9);
    for (const side of [-1, 1]) eye(side * 5.6, 40.6, 10.8, 2, side * 0.45);
  }

  if (index === 3) {
    // A small owl who studies the stars.
    const owl = melt(3.5, ball(0, 15.5, 0, 11.6, 13, 10.6), ball(0, 29, 0.6, 12, 9.6, 10.4));
    const cloak = carve(slab(0, 14, -7, 20, 11, 12, 3), turn(slab(0, 0, 0, 7, 30, 20, 3), 0, 10, 14, 0));
    clay("brown", owl, 3.25, [
      { colour: "cream", where: melt(0.1, ...both((side) => turn(ball(0, 0, 0, 6.2, 6.4, 5), side * 5, 29.4, 9, 0, side * 0.36))), lift: 0.6 },
      { colour: "cream", where: ball(0, 13, 11, 7.6, 9.6, 7), lift: 0.3 },
      // The cloak covers the back and shoulders.
      { colour: "navy", where: cloak, lift: 1.3 },
    ]);
    // Feather marks on the belly.
    for (const [x, y] of [[-3.4, 18], [0, 18.6], [3.4, 18], [-1.8, 15], [1.8, 15], [-3.8, 12], [0, 12], [3.8, 12], [-1.8, 9], [1.8, 9]]) {
      const z = 0.4 + 10.6 * Math.sqrt(1 - (x / 11.6) ** 2 - ((y - 15.5) / 13) ** 2);
      bead("brown", x, y, z, 1, 0.6, 0.45);
    }
    for (const side of [-1, 1]) {
      bead("amber", side * 5.1, 29.8, 10.4, 4, 4, 1.7).rotation.y = side * 0.36;
      eye(side * 5.1, 29.8, 11.7, 2.4, side * 0.3);
    }
    clay("orange", melt(0.5, limb([0, 27.6, 10.6], [0, 24.6, 13], 1.9, 0.5), ...both((side) => melt(0.4, ...[-2.2, 0, 2.2].map((toe) => limb([side * 4.6, 1.5, 5], [side * 4.6 + toe, 1.2, 10.2], 1.5, 1.1)), limb([side * 4.6, 1.5, 5], [side * 4.4, 5, 1], 1.6, 2.4)))), 1.49);
    clay("bark", melt(1.5, turn(ball(0, 0, 0, 3, 8.6, 5.6), -12, 14.5, 2.6, 0, 0, -0.14), turn(ball(0, 0, 0, 3.2, 7.6, 4.8), 11.4, 17, 3, -0.7, 0, 0.2)), 2.22);
    at(add(new TorusGeometry(11.1, 0.9, 6, 32).scale(1, 0.92, 1), "navy"), 0, 22.6, 0.2, Math.PI / 2 + 0.06);
    bead("pale", 0, 22.2, 11.2, 1.5, 1.5, 0.9);
    // Pointed hat with a bent tip.
    const hat = chain([[0, 36, -0.4, 9.6], [0.6, 46, -1.4, 5.6], [2.4, 53, -2.4, 3.2], [6.8, 57, -3, 2]], 2.4);
    clay("navy", carve(hat, slab(0, 26, 0, 20, 10, 20, 0.1)), 2.4, [{ colour: "pale", where: turn(slab(0, 0, 0, 13, 1.3, 13, 0.4), 0.2, 40, -0.8, -0.08), lift: 0.5 }]);
    at(add(new LatheGeometry([[0, -0.6], [13, -1.1], [14.6, -0.9], [15.2, -0.2], [14.8, 0.5], [13, 0.7], [10.6, 1.4], [9, 3]].map(([x, y]) => new Vector2(x, y)), 36), "navy"), 0, 36.8, -0.4, -0.1);
    const star = new Shape(Array.from({ length: 10 }, (_, i) => new Vector2(Math.sin((i * Math.PI) / 5), Math.cos((i * Math.PI) / 5)).multiplyScalar(i % 2 ? 0.85 : 1.9)));
    for (const [angle, y, size] of [[0.25, 46, 1], [-0.75, 43.8, 0.7], [1.5, 44.6, 0.8], [2.9, 46, 1], [-2.2, 44.5, 0.75], [0.5, 51.4, 0.55]]) {
      // Walk out from the middle of the hat to its surface.
      let out = 0;
      const [cx, cz] = y > 50 ? [2, -2.2] : [0.5, -1.2];
      while (hat.far(cx + Math.sin(angle) * out, y, cz + Math.cos(angle) * out) < 0) out += 0.1;
      const shape = new ExtrudeGeometry(star, { depth: 0.5, bevelEnabled: false });
      const mark = at(add(shape, "cream"), cx + Math.sin(angle) * (out - 0.15), y, cz + Math.cos(angle) * (out - 0.15), -0.4, angle);
      mark.rotation.order = "YXZ";
      mark.scale.setScalar(size);
    }
    // Wooden staff with a blue crystal.
    clay("bark", melt(0.6, chain([[12.4, 0.8, 6.6, 1], [12.8, 14, 7.6, 1.05], [13.2, 30, 8.6, 1]]), ...both((side) => chain([[13.2, 30, 8.6, 0.9], [13.2 + side * 2.6, 32.6, 8.6, 0.8], [13.2 + side * 1.9, 35.6, 8.6, 0.6]]))), 1.16);
    bead("sky", 13.2, 34.4, 8.6, 1.9, 2.8, 2.32);
  }

  if (index === 4) {
    // A chunky baby dragon, sitting.
    const trunk = melt(3, ball(0, 13.5, -1, 11.4, 13, 10.4), limb([0, 20, 0], [0, 29, 1], 7.6, 7));
    const dragon = melt(
      2.4, trunk, ball(0, 36, 1.6, 12, 9.8, 10.6), ball(0, 32.6, 9.6, 8, 5.4, 5.6), ...both((side) => ball(side * 3.6, 35.6, 13, 2, 1.7, 1.8)),
      ...both((side) => ball(side * 9.4, 5.8, 2, 4.8, 6, 7)), ...both((side) => ball(side * 9.2, 2.6, 8, 4, 2.8, 4.6)),
      ...both((side) => chain([[side * 8.6, 20.5, 3, 3.2], [side * 10.4, 15.6, 8, 2.8], [side * 7.2, 14.6, 10.8, 2.5]], 1)),
      chain([[0, 5, -8, 6], [6, 4, -14, 4.6], [12.5, 3.4, -11.5, 3.5], [17, 5.4, -7.5, 2.6], [18, 10.5, -5.5, 1.7]], 2),
    );
    const plates = carve(ball(0, 13, 11, 6.2, 12.4, 8), melt(0.1, ...[5.5, 9.7, 13.9, 18.1, 22.3].map((y) => slab(0, y, 10, 12, 0.75, 12, 0.1))));
    clay("teal", dragon, 2.9, [{ colour: "cream", where: { box: plates.box, far: (x, y, z) => Math.max(plates.far(x, y, z), trunk.far(x, y, z) - 0.9) } }]);
    clay("cream", melt(0.4, ...both((side) => chain([[side * 5.6, 43, -2, 2.4], [side * 7.6, 49, -4, 1.7], [side * 7.4, 53, -6.6, 1.2]]))), 1);
    // Ears, spines and the tip of the tail.
    clay("deep", melt(0.5, ...both((side) => turn(ball(0, 0, 0, 5, 2.7, 1.9), side * 14, 38.6, -2, 0, side * 0.5, side * 0.45))), 1.54);
    clay("coral", melt(0.2, ...([[45, -3, 3.6], [41, -8, 3.4], [34, -10.4, 3], [26, -9.4, 3.2], [19, -11.6, 3.4], [11, -13, 3]] as Point[]).map(([y, z, r]) => limb([0, y, z + 1], [0, y + 2.4, z - 3], r * 0.65, 0.9)), turn(ball(0, 0, 0, 1.3, 4, 3.2), 18.2, 13.6, -5, 0.3)), 1.67);
    const wing = new Shape();
    wing.moveTo(0, 0);
    wing.bezierCurveTo(2, 7, 6, 11, 13, 13);
    wing.quadraticCurveTo(11.4, 9, 13.4, 5);
    wing.quadraticCurveTo(9.4, 4.6, 8.6, 0);
    wing.quadraticCurveTo(5, 1, 3, -3);
    for (const side of [-1, 1]) {
      const mirrored = new Shape(wing.getPoints(10).map(({ x, y }) => new Vector2(x * side, y)));
      const sheet = () => new ExtrudeGeometry(mirrored, { depth: 0.7, bevelThickness: 0.5, bevelSize: 0.5, bevelSegments: 1 });
      const hung = at(new Group(), side * 6, 19, -9, 0, side * 0.45, 0);
      hung.add(add(sheet(), "coral"));
      for (const [x, y, bend] of [[13, 13, 2.2], [13.2, 5, 1.2], [8.4, 0.3, 0.3]]) hung.add(add(new TubeGeometry(curve([[0, 0, 0.4], [side * x * 0.45, y * 0.5 + bend, 0.4], [side * x, y, 0.4]]), 12, 0.95, 8), "deep"));
      body.add(hung);
      eye(side * 6.4, 38.6, 10.4, 2.5, side * 0.5);
      bead("deep", side * 3.4, 36, 14.7, 0.7, 0.55, 0.4);
      for (const claw of [-2.2, 0, 2.2]) bead("cream", side * 9.2 + claw, 1.6, 12.1 - Math.abs(claw) * 0.25, 1, 1, 1.46);
    }
  }

  const whole = new Group();
  body.position.y = 2.6;
  // Round black display base with a stepped edge.
  const base = add(new LatheGeometry([[15.6, 0], [16, 0.4], [16, 1.8], [15.5, 2.2], [14.6, 2.3], [14.4, 2.8], [14, 3], [0, 3]].map(([x, y]) => new Vector2(x, y)), 28), "black");
  whole.add(body, base);
  whole.scale.setScalar(0.001);
  return whole;
}

export const createFigure = (index: 0 | 1 | 2 | 3 | 4): Item => join([figure(index, figurePaint())]);

/** The five together: three, a gap, then two, as they stand along the edge of the PC. */
export function createFigures(): Item {
  const finish = figurePaint();
  const places = [[0, -0.077, -0.014, 0.2], [2, -0.041, 0.002, -0.1], [3, -0.004, 0.013, 0.12], [1, 0.039, -0.008, -0.25], [4, 0.077, 0.016, -0.12]] as const;
  const each = places.map(([index, x, z, yaw]) => at(join([figure(index, finish)]), x, 0, z, 0, yaw));
  const all = new Group().add(...each);
  all.userData.each = each; // one by one, from left to right
  return all;
}
