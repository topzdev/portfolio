import { breathe } from "./breathe";
import {
  Bone, BufferAttribute, BufferGeometry, Euler, Float32BufferAttribute, Group, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Quaternion, SkinnedMesh, SphereGeometry, Vector3, type Material, type Object3D,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { createHeadset } from "./setup/pctop";
import { createWornEarbuds } from "./setup/small";
import { createSweat, type Slide } from "./setup/sweat";
import { prefersReducedMotion } from "@/lib/utils";

/* Everything is in metres. He faces +z with his soles at y=0, and the model stands with its arms out: he sits here until `stand` gets him up. */

export type Action = "rest" | "type" | "mouse" | "think" | "grab" | "drink" | "phone" | "flex" | "carry" | "show" | "sulk";

type Spot = [x: number, y: number, z: number];
/** One arm, for his left (+x). The other one mirrors it. */
export type Pose = {
  /** Where the wrist goes. */
  at: Vector3;
  /** Turns +y to where the fingers point and +z to what the palm faces. */
  turn: Quaternion;
  /** Which way the elbow points. */
  elbow: Vector3;
  /** In degrees: how far the three joints of the index, middle, ring and little finger and the thumb are bent from the hand, then how far the thumb comes out of the palm, and how far the shoulder drops. */
  bends: number[];
  drop: number;
};
const curled = (curl: number) => [...[1, 1, 1, 1, 0.35].flatMap((share) => [1, 2, 3].map((link) => curl * link * share)), 0];
export const pose = (at: Spot, fingers: Spot, palm: Spot, elbow: Spot, curl: number | number[], drop: number): Pose => {
  const y = new Vector3(...fingers).normalize();
  const x = y.clone().cross(new Vector3(...palm)).normalize();
  return { at: new Vector3(...at), turn: new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, x.clone().cross(y))), elbow: new Vector3(...elbow), bends: typeof curl === "number" ? curled(curl) : curl, drop };
};
const DOWN: Spot = [0.35, -1, -0.6];
const KEYS = pose([0.125, 0.785, 0.185], [-0.2, -0.1, 1], [0, -1, 0], DOWN, 16, 12);
const MOUSE = pose([0.2, 0.785, 0.24], [-0.1, -0.1, 1], [0, -1, 0], DOWN, 14, 10);
export const LAP = pose([0.16, 0.665, 0.25], [-0.15, -0.12, 1], [0, -1, 0], DOWN, 14, 12);
const CHIN = pose([0.035, 1.055, 0.205], [-0.15, 1, -0.1], [0, 0, -1], [0.5, -1, 0.3], 62, 6);
const SIDE = pose([0.27, 0.477, 0.03], [0.04, -1, 0.12], [-1, 0, 0], [0.3, 0, -1], 14, 6); // next to his legs, once he stands
/** How his cup stands while he drinks, seen from him: its foot forward and the straw to his face. */
const TILT = new Quaternion().setFromEuler(new Euler(-0.4, Math.PI / 2, 0));
/** How his phone turns in his hand. */
export const UPRIGHT = new Quaternion().setFromEuler(new Euler(0, 0, -0.7));
/** Between his lips, from the head bone, and the end of the straw, from the middle of the hand round the cup. */
const MOUTH = new Vector3(0, 0.0095, 0.1404);
const STRAW = new Vector3(0.008, 0.133, -0.0025);
const GRAB_GRIP = [20, 50, 65, 40, 50, 80, 10, 50, 95, 20, 40, 55, 10, 30, 50, -40];
/** Measured on the cup: every finger and the thumb touch it, within a millimetre or two, and nothing goes through it. It belongs to `GRIP.cup` and to both cup poses. */
const CUP_GRIP = [5, 30, 50, 33, 50, 75, 44, 56, 73, 43, 57, 69, 44, 41, 19, 69];
const CUP_OPEN = [-5, 8, 16, 2, 14, 26, 6, 18, 30, 8, 20, 32, 62, 55, 45, 69];
const SIP = pose([0, 0, 0], [-0.566, 0.607, 0.558], [-0.799, -0.234, -0.554], [0.6, -1, 0], CUP_GRIP, 4); // the straw says where
/** How the cup turns in his right hand. It stands upright in it when he takes it from the desk. */
export const HELD = new Quaternion(SIP.turn.x, -SIP.turn.y, -SIP.turn.z, SIP.turn.w).invert().multiply(TILT);
const PHONE_GRIP = [0, 0, 30, 8, 8, 38, 0, 45, 90, 24, 69, 114, -20, -20, -20, -40];
const READ = pose([0.08, 0.95, 0.27], [-0.34, 0.74, 0.58], [-0.66, 0.25, -0.71], [0.5, -1, -0.2], PHONE_GRIP, 10);
const SHOW = pose([0.37, 1.06, 0.36], [0.64, 0.77, 0], [0, 0.04, 1], [0.2, -1, 0], PHONE_GRIP, 4); // his phone, held up for the visitor
/** A fist: the fingers rolled into the palm, with the thumb across them. */
export const FIST = [80, 180, 265, 80, 180, 265, 80, 180, 265, 80, 180, 265, 0, -60, -95, 10];
/** A front double biceps: elbows at his shoulders and a little forward, fists beside his head, wrists straight. */
const FLEX = pose([0.385, 1.36, 0.08], [-0.45, 0.88, 0.08], [-0.85, -0.4, 0.45], [1, -0.2, 0.25], FIST, -4);
const CRAB = pose([0.122, 0.86, 0.27], [-0.8, -0.35, 0.3], [-0.2, -0.6, -1], [1, 0.05, -0.1], FIST, -10);
/** Two fingers and the thumb up, the other two rolled in. */
const SKYWARD = [0, 4, 8, 0, 4, 8, 75, 165, 240, 80, 175, 255, 0, 0, 0, 0];
/** The ways he flexes, one at a time. The arm on the visitor's left comes first. `head` is where he looks, in degrees to his left and up, or the visitor when it is missing. His chest turns to his left, tilts to his left and leans forward by `turn`, `tilt` and `lean`. `perch` is where his boi stands from his left shoulder, in metres out and up, and `squeeze` how far his fists come in with each pump. */
type Flexing = { arms: [Pose, Pose]; head?: [yaw: number, pitch: number]; turn: number; tilt: number; lean: number; perch: [out: number, up: number]; squeeze: number };
/** His boi does them too: FLEXES in setup/clawd.ts has the same order. */
const FLEXES: Flexing[] = [
  { arms: [FLEX, FLEX], turn: 0, tilt: 0, lean: -5, perch: [0.101, 0.066], squeeze: 1 },
  // One arm to the sky, and he looks after it.
  {
    arms: [
      pose([0.51, 1.61, 0.1], [0.14, 0.98, 0.05], [-0.65, 0, 1], [0.6, -1, -0.3], SKYWARD, -16),
      pose([0.475, 1.28, 0.08], [-0.8, 0.6, 0.1], [-0.5, -0.8, 0.3], [1, -0.5, 0.1], FIST, 2),
    ], head: [-52, 30], turn: -6, tilt: 7, lean: -5, perch: [0.135, 0.028], squeeze: 0,
  },
  // Side chest: turned to the side, one hand round the other wrist.
  {
    arms: [
      pose([0.13, 0.885, 0.285], [-1, -0.05, -0.12], [0, -0.15, -1], [1, -0.5, 0.1], [40, 85, 125, 40, 85, 125, 40, 85, 125, 40, 85, 125, 0, -15, -20, 0], 0),
      pose([-0.015, 0.875, 0.215], [-1, 0.05, 0.05], [0, 0.6, -0.8], [0.7, -1, -0.6], FIST, -4),
    ], turn: -38, tilt: 0, lean: -6, perch: [0.055, -0.004], squeeze: 0,
  },
  // Most muscular: over his fists, elbows out.
  { arms: [CRAB, CRAB], turn: 0, tilt: 0, lean: 9, perch: [0.035, 0], squeeze: 0 },
];
/** His right hand beside his face, its palm to it, to fan some air when it is hot. */
const FAN = pose([0.25, 1.13, 0.2], [-0.3, 1, 0.1], [-1, -0.25, -0.35], [0.7, -1, 0.1], [0, 4, 8, -2, 4, 8, 0, 5, 9, 3, 8, 12, -8, -5, 0, 20], 4);
/** Where his sweat runs, on his skin, in the units of his head, and never over his eyes: both temples, a cheek and between his brows. */
const SWEAT: Slide[] = [[[0.48, 0.8, 0.84], [0.8, 0.2, 0.64]], [[-0.66, 0.66, 0.73], [-0.82, -0.1, 0.61]], [[0.8, -0.12, 0.62], [0.76, -0.58, 0.66]], [[-0.2, 0.82, 0.9], [-0.06, 0.4, 0.97]]];
const CARRY = pose([0.14, 0.745, 0.2], [0, 0, 1], [0, 1, 0], DOWN, 6, 10);
/** The middle of the cup and the foot of the phone, from the wrist: along the fingers and out of the palm. */
export const GRIP = { cup: new Vector3(0, 0.1, 0.056), phone: new Vector3(-0.038, 0.071, 0.034) };

const FINGERS = ["index", "middle", "ring", "little"];
const RAD = Math.PI / 180;
const [X, Y, Z] = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)];
const about = (axis: Vector3, degrees: number) => new Quaternion().setFromAxisAngle(axis, degrees * RAD);
/** The turn whose x is `along` and whose y is as near to `up` as it can be. */
const frame = (along: Vector3, up: Vector3) => {
  const x = along.clone().normalize();
  const y = up.clone().addScaledVector(x, -up.dot(x)).normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, x.clone().cross(y)));
};
/** How much of a look at the visitor is done by turning his head, and how much by his eyes. */
const LOOK = { head: 0.8, eyes: 0.2 };
const LIGHTER = [2.58, 3.02, 3.64] as const; // times the colors in the model, so that his arms and neck match his head
/** His head is made like his memoji (scripts/sculpt-head.py): 1 there is this many metres here, and its middle, between his eyes, comes here. */
const HEAD = 0.118;
const EYES = new Vector3(0, 1.715, 0.035);
/** The opening of his left ear, from where the headset and the earbuds hang. */
export const EAR: Spot = [0.113, 0.001, 0.013];
export const SIT = 0.423; // how far his hips come down, so that his thighs lie flat and his soles stay on the floor

export type Me = Awaited<ReturnType<typeof buildMe>>;

/** Christian, on a chair that is not included, or on his feet. */
export async function buildMe() {
  const [{ scene: model }, { scene: head }] = await Promise.all(["/desk/me.glb", "/desk/head.glb"].map((file) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(file)));
  const me = new Group().add(model);
  me.updateMatrixWorld(true);

  /* How every bone stands in the model, parents first. `goal` is how far it is turned from that now, seen from the room. */
  const bones: { name: string; bone: Bone; home: Vector3; rest: Quaternion; parent: string | null }[] = [];
  const skins: SkinnedMesh[] = [];
  model.traverse((part) => {
    if (part instanceof Bone) bones.push({ name: part.name, bone: part, home: part.getWorldPosition(new Vector3()), rest: part.getWorldQuaternion(new Quaternion()), parent: part.parent instanceof Bone ? part.parent.name : null });
    if (part instanceof SkinnedMesh) skins.push(part);
  });
  const rig = Object.fromEntries(bones.map((one) => [one.name, one]));
  const goal = Object.fromEntries(bones.map(({ name }) => [name, new Quaternion()]));
  const joint = Object.fromEntries(bones.map(({ name, home }) => [name, home.clone()]));
  const outer = rig.hips.bone.parent!.getWorldQuaternion(new Quaternion()).invert();
  const outerPlace = rig.hips.bone.parent!.matrixWorld.clone().invert();

  /* What sits on his head doesn't bend, so it hangs on the head bone, where it can move by itself. In `skull` the head is where the model has it. */
  const skull = new Group();
  rig.head.bone.matrixWorld.clone().invert().decompose(skull.position, skull.quaternion, skull.scale);
  rig.head.bone.add(skull);
  for (const skin of skins) {
    skin.frustumCulled = false; // its box is that of the standing model
    if (skin.material instanceof MeshStandardMaterial && skin.material.name === "skin") skin.material.color.setRGB(...LIGHTER);
  }
  head.scale.setScalar(HEAD);
  head.position.copy(EYES);
  skull.add(head);
  const face: Record<string, Object3D> = {};
  // The head's colours are packed as 8-bit sRGB (scripts/pack-models.mjs); three.js wants linear ones.
  const linear = Float32Array.from({ length: 256 }, (_, i) => (i <= 10 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4));
  for (const part of [...head.children]) {
    const colour = part instanceof Mesh ? (part.geometry.attributes.color as BufferAttribute) : undefined;
    if (colour?.array instanceof Uint8Array) {
      const packed = colour.array;
      (part as Mesh).geometry.setAttribute("color", new Float32BufferAttribute(Float32Array.from(packed, (byte, i) => (i % 4 === 3 ? byte / 255 : linear[byte])), 4));
    }
    face[part.name] = part;
    if (part instanceof Mesh) part.material = new MeshStandardMaterial({ vertexColors: true, roughness: part.name === "skin" ? 0.52 : 0.65 });
  }
  /** A second shape for a part of his face, from how far each point of it moves up and forward, in the units of the head. */
  const bend2 = (part: Mesh, move: (x: number) => [up: number, forward: number]) => {
    const spots = part.geometry.attributes.position;
    const moved = new Float32Array(spots.count * 3);
    for (let i = 0; i < spots.count; i++) moved.set(move(spots.getX(i) * part.scale.x).map((far) => far / part.scale.y), i * 3 + 1);
    part.geometry.morphAttributes.position = [new BufferAttribute(moved, 3)];
    part.geometry.morphTargetsRelative = true;
    part.updateMorphTargets();
    return part;
  };
  // The frown: the inner ends of the brows come down, and so do the corners of the mouth. Its middle comes forward, over the upper lip.
  const frowns = [bend2(face.brows as Mesh, (x) => [(Math.abs(x) - 0.45) * 0.38 - 0.04, 0]), bend2(face.mouth as Mesh, (x) => [0.055 - 1.7 * x * x, Math.max(0, 0.05 - 0.8 * x * x)])];
  /* His biceps, and less of the triceps behind it, for the flex: his skin and his sleeve swell together, so neither comes through the other, and the sleeve slides up a little. */
  const muscled = skins.filter(({ material }) => ["skin", "cloth_black"].includes((material as Material).name));
  for (const skin of muscled) {
    const { position, normal } = skin.geometry.attributes;
    const [moved, turned] = [new Float32Array(position.count * 3), new Float32Array(position.count * 3)];
    for (let i = 0; i < position.count; i++) {
      const out = Math.abs(position.getX(i));
      const slid = (skin.material as Material).name === "skin" ? 0 : 0.036 * MathUtils.smoothstep(out, 0.24, 0.4);
      moved[i * 3] = -slid * Math.sign(position.getX(i));
      const along = MathUtils.clamp((out - slid - 0.385) / 0.115, -1, 1); // -1 near the shoulder, 1 near the elbow
      // Under the edge of the sleeve there is some air, or his arm comes through it when it is far up or down.
      const air = out < 0.24 || out > 0.45 ? 0 : slid ? 0.005 * MathUtils.smoothstep(out, 0.28, 0.38) : 0.009 * (MathUtils.smoothstep(out, 0.345, 0.375) - 1);
      if (Math.abs(along) === 1 && !air) continue;
      const [y, z] = [position.getY(i) - rig.upperArmL.home.y, position.getZ(i) - rig.upperArmL.home.z];
      const [far, front] = [Math.hypot(y, z), z / Math.hypot(y, z)];
      const most = 0.007 + 0.027 * Math.max(0, front) ** 1.5;
      const swell = most * (1 - along * along) ** 2 + air;
      moved.set([(y / far) * swell, (z / far) * swell], i * 3 + 1);
      // The slope of the swelling, or the light would not show it.
      turned[i * 3] = ((most * 4 * along * (1 - along * along)) / 0.115) * Math.sign(position.getX(i)) * Math.max(0, (normal.getY(i) * y + normal.getZ(i) * z) / far);
    }
    Object.assign(skin.geometry.morphAttributes, { position: [new BufferAttribute(moved, 3)], normal: [new BufferAttribute(turned, 3)] });
    skin.geometry.morphTargetsRelative = true;
    skin.updateMorphTargets();
  }
  /* His neck is one piece with his face, so that no seam shows. Down in the collar it moves like the neck of the model, which goes, and further up more and more like his head. */
  const old = skins.find(({ material }) => (material as Material).name === "skin")!;
  const [from, bones4, shares] = [old.geometry.attributes.position, old.geometry.attributes.skinIndex, old.geometry.attributes.skinWeight];
  const inNeck = Array.from({ length: from.count }, (_, i) => Math.abs(from.getX(i)) < 0.1);
  const joints = Array.from(inNeck.keys()).filter((i) => inNeck[i]);
  const triangles = Array.from(old.geometry.index!.array);
  old.geometry.setIndex(triangles.filter((_, i) => !inNeck[triangles[i - (i % 3)]]));
  const whole = face.skin as Mesh<BufferGeometry, MeshStandardMaterial>;
  whole.updateMatrix();
  const fit = new Matrix4().compose(EYES, new Quaternion(), new Vector3().setScalar(HEAD)).multiply(whole.matrix);
  const points = whole.geometry.attributes.position;
  const [which, much] = [new Uint16Array(points.count * 4), new Float32Array(points.count * 4)];
  const headBone = old.skeleton.bones.indexOf(rig.head.bone);
  const point = new Vector3();
  const top = [0, 0, 0, 0];
  // The old neck's joint data, copied out once: reading it through the attributes for every point blocked phones for seconds.
  const [spots, bound, held, near] = [new Float64Array(joints.length * 3), new Uint16Array(joints.length * 4), new Float64Array(joints.length * 4), new Float64Array(joints.length)];
  joints.forEach((j, n) => {
    spots.set([from.getX(j), from.getY(j), from.getZ(j)], n * 3);
    for (let k = 0; k < 4; k++) {
      bound[n * 4 + k] = bones4.getComponent(j, k);
      held[n * 4 + k] = shares.getComponent(j, k);
    }
  });
  let blended = 0;
  const far = new Float64Array(joints.length); // squared distances
  const share = new Float64Array(old.skeleton.bones.length); // by bone, for one point. Not a Map: that took a second on phones.
  // For each small box of space, the points of the old neck that can count for a spot in it, listed once and in their own order: the weights come out the same to the last bit.
  const BOX = 0.01;
  const HALF = (BOX * Math.sqrt(3)) / 2; // from the middle of a box to its corners
  const boxes = new Map<number, number[]>();
  const around = ({ x, y, z }: Vector3) => {
    const [a, b, c] = [Math.floor(x / BOX), Math.floor(y / BOX), Math.floor(z / BOX)];
    const key = (a * 4096 + b) * 4096 + c;
    let list = boxes.get(key);
    if (!list) {
      let closest = Infinity;
      // Not Math.hypot: it is several times slower.
      for (let n = 0; n < far.length; n++) closest = Math.min(closest, (far[n] = Math.sqrt((spots[n * 3] - (a + 0.5) * BOX) ** 2 + (spots[n * 3 + 1] - (b + 0.5) * BOX) ** 2 + (spots[n * 3 + 2] - (c + 0.5) * BOX) ** 2)));
      const within = Math.hypot(closest + HALF, Math.sqrt(0.0037)) + HALF + 1e-6;
      list = [];
      for (let n = 0; n < far.length; n++) if (far[n] <= within) list.push(n);
      boxes.set(key, list);
    }
    return list;
  };
  for (let i = 0; i < points.count; i++) {
    point.fromBufferAttribute(points, i).applyMatrix4(fit);
    const rigid = MathUtils.smoothstep(point.y + 0.45 * (point.z - EYES.z), 1.535, 1.645);
    if (rigid === 1) {
      which[i * 4] = headBone;
      much[i * 4] = 1;
      continue;
    }
    if (++blended % 500 === 0) { // still heavy: the page reacts in between
      await breathe();
    }
    share.fill(0);
    share[headBone] = rigid;
    // The nearby points of the old neck together, near ones most: only the nearest would bend it in steps.
    let total = 0;
    let closest = Infinity;
    const list = around(point);
    for (const n of list) closest = Math.min(closest, (far[n] = (spots[n * 3] - point.x) ** 2 + (spots[n * 3 + 1] - point.y) ** 2 + (spots[n * 3 + 2] - point.z) ** 2));
    // Farther than this counts for less than a ten-thousandth, and is left out below: no need to work it out.
    for (const n of list) total += near[n] = far[n] > closest + 0.0037 ? 0 : Math.exp(-far[n] / 0.0004) + 1e-12;
    for (const n of list) {
      if (near[n] < total * 1e-4) continue;
      for (let k = n * 4; k < n * 4 + 4; k++) share[bound[k]] += (held[k] * (1 - rigid) * near[n]) / total;
    }
    // The four bones with the largest shares, largest first.
    let sum = 0;
    for (let k = 0; k < 4; k++) {
      let best = 0;
      for (let bone = 1; bone < share.length; bone++) if (share[bone] > share[best]) best = bone;
      which[i * 4 + k] = best;
      sum += top[k] = share[best];
      share[best] = -1; // taken
    }
    for (let k = 0; k < 4; k++) much[i * 4 + k] = top[k] / sum;
  }
  whole.geometry.setAttribute("skinIndex", new BufferAttribute(which, 4)).setAttribute("skinWeight", new BufferAttribute(much, 4));
  const skinned = new SkinnedMesh(whole.geometry, whole.material);
  skinned.frustumCulled = false;
  skinned.bind(old.skeleton, fit);
  whole.removeFromParent();
  old.parent!.add(skinned);

  /* Eyes: a white ball with the iris in caps on it. The glint stays where it is when he looks around. */
  const cap = (radius: number, width: number, color: string, roughness = 0.3) => {
    const mesh = new Mesh(new SphereGeometry(radius, 40, 18, 0, Math.PI * 2, 0, width < radius ? Math.asin(width / radius) : Math.PI), new MeshStandardMaterial({ color, roughness }));
    mesh.rotation.x = Math.PI / 2;
    return mesh;
  };
  const eyes = [-1, 1].map((side) => {
    const ball = new Group().add(cap(0.45, 0.45, "#f4f1ec"), cap(0.453, 0.158, "#2b2a24"), cap(0.455, 0.142, "#4b493f"), cap(0.457, 0.104, "#050505"));
    const glint = new Mesh(new SphereGeometry(0.036, 16, 10), new MeshBasicMaterial({ color: "#ffffff" }));
    glint.scale.z = 0.3;
    glint.position.set(-0.068, 0.07, 0.447);
    const lid = cap(0.462, 0.462, "#e9ab86", 0.52); // his skin, for the moment he blinks
    lid.visible = false;
    const eye = new Group().add(ball, glint, lid);
    eye.position.set(side * 0.3, 0, 0.41);
    eye.rotation.y = side * 0.31; // the ball lies in the curve of his face
    head.add(eye);
    return { ball, lid };
  });

  /** Red cheeks: the skin there once more, see-through and fading out to the edge. */
  const blush = () => {
    const { position, normal } = whole.geometry.attributes;
    const index = whole.geometry.index!;
    const [at, up, colors]: number[][] = [[], [], []];
    const corner = new Vector3();
    for (let i = 0; i < index.count; i += 3) {
      const three = [0, 1, 2].map((k) => index.getX(i + k));
      const spots = three.map((j) => corner.fromBufferAttribute(position, j).applyMatrix4(whole.matrix).toArray());
      const red = spots.map(([x, y, z]) => (z < 0.3 ? 0 : 1 - MathUtils.smoothstep(Math.hypot(Math.abs(x) - 0.6, (y + 0.3) * 1.25), 0.04, 0.3)));
      if (!red.some(Boolean)) continue;
      three.forEach((j, k) => {
        at.push(...spots[k]);
        up.push(normal.getX(j), normal.getY(j), normal.getZ(j));
        colors.push(1, 1, 1, red[k]);
      });
    }
    const shape = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(at, 3)).setAttribute("normal", new Float32BufferAttribute(up, 3)).setAttribute("color", new Float32BufferAttribute(colors, 4));
    const red = new Mesh(shape, new MeshStandardMaterial({ color: "#f0413c", roughness: 0.52, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }));
    red.raycast = () => {};
    return red;
  };

  const hands = [-1, 1].map(() => new Group());
  me.add(...hands);
  const arms = [-1, 1].map((side, index) => {
    const end = side > 0 ? "L" : "R";
    const out = new Vector3(side, 0, 0);
    const [shoulder, elbow, wrist] = [`upperArm${end}`, `foreArm${end}`, `hand${end}`];
    return {
      side, end, shoulder, elbow, wrist, hand: hands[index],
      upper: rig[shoulder].home.distanceTo(rig[elbow].home),
      lower: rig[elbow].home.distanceTo(rig[wrist].home),
      bendRest: frame(out, Z).invert(),
      // the hand of the model points out with its palm down
      handRest: new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(new Vector3(0, 0, -side), out, new Vector3(0, -1, 0))).invert(),
      now: { at: LAP.at.clone(), turn: LAP.turn.clone(), elbow: LAP.elbow.clone(), bends: [...LAP.bends], drop: LAP.drop },
    };
  });

  /** In degrees: how far each finger of the model points away from the middle one. A fist has them next to each other. */
  const spread = FINGERS.map((finger) => {
    const [from, to] = [rig[`${finger}1L`].home, rig[`${finger}3L`].home];
    return Math.atan2(to.z - from.z, to.x - from.x) / RAD;
  });
  /** From 0 to 1: how far a finger is rolled into a fist, while he flexes. */
  const rolled = (bends: number[], finger: number) => busy.flex * MathUtils.clamp(bends[finger * 3 + 1] / 180, 0, 1);
  const [reach, across, upper, lower, normal] = Array.from({ length: 5 }, () => new Vector3());
  const twist = new Quaternion();
  /** Puts a joint where its parent has it. */
  const place = (name: string) => {
    const { home, parent } = rig[name];
    joint[name].subVectors(home, rig[parent!].home).applyQuaternion(goal[parent!]).add(joint[parent!]);
  };
  /** Bends an arm so that its wrist gets to its hand, and pulls the hand back when it is out of reach. */
  const bend = ({ side, end, shoulder, elbow, wrist, hand, upper: long, lower: short, bendRest, handRest, now }: (typeof arms)[number]) => {
    place(`clavicle${end}`);
    goal[`clavicle${end}`].copy(goal.upperChest).multiply(about(Z, -now.drop * side));
    place(shoulder);
    reach.subVectors(hand.position, joint[shoulder]).clampLength(0.12, (long + short) * 0.995);
    const far = reach.length();
    reach.normalize();
    hand.position.copy(joint[shoulder]).addScaledVector(reach, far);
    across.copy(now.elbow).setX(now.elbow.x * side);
    across.addScaledVector(reach, -across.dot(reach)).normalize();
    const cosine = Math.min(1, Math.max(-1, (long ** 2 + far ** 2 - short ** 2) / (2 * long * far)));
    upper.copy(reach).multiplyScalar(cosine).addScaledVector(across, Math.sqrt(1 - cosine ** 2));
    lower.copy(reach).multiplyScalar(far).addScaledVector(upper, -long).normalize();
    normal.crossVectors(upper, lower).normalize();
    goal[shoulder].copy(frame(upper, lower)).multiply(bendRest);
    goal[elbow].copy(frame(lower, normal.cross(lower))).multiply(bendRest);
    goal[wrist].copy(hand.quaternion).multiply(handRest);
    // Half of the turn of the hand is in the forearm.
    twist.copy(goal[wrist]).multiply(goal[elbow].clone().invert());
    const turned = 2 * Math.atan2(twist.x * lower.x + twist.y * lower.y + twist.z * lower.z, twist.w);
    goal[elbow].premultiply(twist.setFromAxisAngle(lower, (turned - Math.PI * 2 * Math.round(turned / (Math.PI * 2))) / 2));
    for (const link of [1, 2, 3]) {
      FINGERS.forEach((finger, i) => goal[`${finger}${link}${end}`].copy(goal[wrist]).multiply(about(Z, -now.bends[i * 3 + link - 1] * side)).multiply(about(Y, spread[i] * side * rolled(now.bends, i))));
      goal[`thumb${link}${end}`].copy(goal[wrist]).multiply(about(X, -now.bends[15] * side)).multiply(about(Y, -now.bends[11 + link] * side));
    }
  };
  let up = 0, rise = 0; // how far he stands, 0 to 1, and how far his hips are above the seat
  let walked = 0, stepping = 0, stride = 0;
  const [THIGH, SHIN] = [rig.thighL.home.distanceTo(rig.shinL.home), rig.shinL.home.distanceTo(rig.footL.home)];
  const [SEATED, LOW] = [THIGH * Math.sin(93 * RAD) + SHIN * Math.sin(4 * RAD), THIGH * Math.cos(93 * RAD) + SHIN * Math.cos(4 * RAD)]; // his ankle from his hip: forward and down
  const restPose = { ...LAP, at: LAP.at.clone(), turn: LAP.turn.clone(), elbow: LAP.elbow.clone() };
  /** His feet go under him, then his knees stretch. On his way through the room he steps. */
  const legs = () => {
    const back = Math.min(1, up / 0.4);
    const forward = SEATED * (1 - back * back * (3 - 2 * back));
    for (const { side, end } of arms) {
      const lift = Math.max(0, Math.sin(stride + (side > 0 ? Math.PI : 0))) * 0.07 * stepping * up;
      const down = LOW + rise - lift;
      const far = Math.min((THIGH + SHIN) * 0.9995, Math.hypot(forward, down));
      const thigh = Math.atan2(forward, down) + Math.acos(Math.min(1, (THIGH ** 2 + far ** 2 - SHIN ** 2) / (2 * THIGH * far)));
      const shin = Math.atan2(forward - THIGH * Math.sin(thigh), down - THIGH * Math.cos(thigh));
      const out = about(Y, 7 * side * (1 - up));
      goal[`thigh${end}`].copy(out).multiply(about(X, -thigh / RAD));
      goal[`shin${end}`].copy(out).multiply(about(X, -shin / RAD));
    }
    joint.hips.copy(rig.hips.home).y -= SIT - rise;
    rig.hips.bone.position.copy(joint.hips).applyMatrix4(outerPlace);
    restPose.at.lerpVectors(LAP.at, SIDE.at, up);
    restPose.turn.slerpQuaternions(LAP.turn, SIDE.turn, up);
    restPose.elbow.lerpVectors(LAP.elbow, SIDE.elbow, up);
    restPose.drop = LAP.drop + (SIDE.drop - LAP.drop) * up;
    thought.position.y = 1.22 + rise;
  };

  /* Thought bubble, shown while thinking. */
  const matte = (color: string) => new MeshStandardMaterial({ color, roughness: 0.7 });
  const ball = (radius: number, x: number, y: number, z: number, material: MeshStandardMaterial) => {
    const mesh = new Mesh(new SphereGeometry(radius, 28, 20), material);
    mesh.position.set(x, y, z);
    return mesh;
  };
  const [white, blue] = [matte("#ffffff"), matte("#0570b5")];
  const puffs = [[1.0, 0.92, 0.06], [1.2, 1.18, 0.1], [1.5, 1.68, 0.26], [1.8, 1.8, 0.3], [2.02, 1.64, 0.22], [1.76, 1.6, 0.28]].map(([x, y, radius]) => ball(radius, x, y, 0, white));
  const dots = [1.56, 1.76, 1.96].map((x) => ball(0.055, x, 1.7, 0.36, blue));
  const thought = new Group().add(...puffs, ...dots);
  thought.scale.setScalar(0.18);
  thought.position.set(-0.03, 1.22, 0);
  me.add(thought);

  /* The headset from the PC and the earbuds from the desk, in the size of his head. */
  await breathe();
  const wearables = { headset: createHeadset(0.122, 0.279, 0.187, [0.04, -0.075, 0.155], 0.156), earbuds: createWornEarbuds(EAR, 1.5) };
  for (const thing of Object.values(wearables)) {
    thing.position.set(0, 1.69, 0.02);
    thing.visible = false;
    skull.add(thing);
  }
  let worn: Object3D | null = null;
  let music = false;
  const wear = (what: keyof typeof wearables | null) => {
    worn = what && wearables[what];
    for (const thing of Object.values(wearables)) thing.visible = thing === worn;
  };

  const target = { x: 0, y: 0 };
  const now = { x: 0, y: 0 };
  /** The way to the eyes of the visitor from his own, in degrees: to his left and up. Only where `watch` is called. */
  const visitor = { yaw: 0, pitch: 0 };
  const watched = { yaw: 0, pitch: 0 };
  let blinkAt = 2.5;
  let tapAt = -10;
  let frown = 0; // 0 to 1
  let action: Action = "rest";
  const reachFor = pose([0.17, 0.8, 0.45], [-0.1, 0, 1], [-1, 0, 0], [0.8, -1, 0], GRAB_GRIP, 6);
  const cupFor = pose([0.17, 0.8, 0.45], [-0.094, 0.342, 0.935], [-1, 0, -0.1], [0.8, -1, 0], CUP_OPEN, 6);
  let grabs = reachFor;
  let struck: [Pose, Pose] | null = null;
  let last = -1;
  let refusing = false, refused = -9, shaking = 0; // shaking his head "no", and how much, 0 to 1
  let sweat: { drops: ReturnType<typeof createSweat>; cheeks: ReturnType<typeof blush>; calm: boolean } | null = null; // made when it first gets hot
  let isHot = false, hotAt = 0, heat = 0, fanning = false;
  let begun = 0; // when he began this action
  let slow = 0.4; // and how gently: to and from a sip takes longer
  /** How far he is into each action, 0 to 1. */
  const busy: Record<Action, number> = { rest: 1, type: 0, mouse: 0, think: 0, grab: 0, drink: 0, phone: 0, flex: 0, carry: 0, show: 0, sulk: 0 };

  let flexed = Math.floor(Math.random() * FLEXES.length); // the one of FLEXES he did last
  /** How his head and chest are in it now, on the way from the one before. */
  const posing = { head: [0, 0], away: 0, turn: 0, tilt: 0, lean: 0, perch: [0, 0] };
  /** From 0 to 1: he squeezes his muscles, in step with his boi. */
  const pump = (time: number) => Math.abs(Math.sin(time * 3.2));
  const nod = (turn: Quaternion, angle: number) => turn.clone().multiply(new Quaternion().setFromAxisAngle(X, angle));
  /** The pose for one hand right now. `cursor` runs from -1 to 1 across the screen. */
  const poseFor = (side: number, time: number, cursor: { x: number; y: number }): Pose => {
    if (struck) return struck[side > 0 ? 1 : 0];
    if (fanning && action === "rest" && side < 0) return { ...FAN, turn: nod(FAN.turn, Math.sin(time * 11) * 0.5) };
    if (action === "think") return side > 0 ? CHIN : restPose;
    if (action === "flex") {
      const { arms: both, squeeze } = FLEXES[flexed];
      const next = both[side > 0 ? 1 : 0];
      return { ...next, at: next.at.clone().add(new Vector3(-0.012, -0.012, 0).multiplyScalar(pump(time) * squeeze)) };
    }
    if (action === "carry") return CARRY;
    if (action === "mouse" && side < 0) return { ...MOUSE, at: MOUSE.at.clone().add(new Vector3(-cursor.x * 0.028, 0, -cursor.y * 0.018)) };
    if (action === "grab" && side < 0) return grabs;
    if (action === "drink" && side < 0) return SIP;
    if (action === "phone" && side < 0) return { ...READ, turn: nod(READ.turn, Math.max(0, Math.sin(time * 4)) * 0.06) };
    if (action === "show" && side < 0) return SHOW;
    if (action === "rest" || action === "drink" || action === "phone" || action === "show" || action === "sulk") return restPose;
    if (action !== "type") return KEYS;
    const press = Math.sin(time * 15 + (side > 0 ? Math.PI : 0));
    return { ...KEYS, at: KEYS.at.clone().add(new Vector3(Math.sin(time * 2.3 + side) * 0.016, press * 0.006, 0)), turn: nod(KEYS.turn, press * 0.07), bends: curled(16 + press * 4) };
  };

  /** `gaze` is where his work is, in the same -1 to 1 space as `look`. */
  const update = (time: number, still: boolean, cursor = { x: 0, y: 0 }) => {
    const gap = Math.min(0.1, Math.max(0, time - last));
    const ease = still || last < 0 ? 1 : 1 - Math.exp(-gap * 9);
    if (sweat) {
      heat = still || sweat.calm ? Number(isHot) : MathUtils.clamp(heat + (isHot ? gap : -gap) / 0.6, 0, 1);
      sweat.drops.update(still ? 0 : time, heat);
      sweat.cheeks.visible = heat > 0;
      sweat.cheeks.material.opacity = heat * 0.5;
      // For 4 of every 10 seconds, the first time soon. Not while he gets up or sits down.
      const fans = isHot && !still && !sweat.calm && action === "rest" && busy.rest > 0.9 && up % 1 === 0 && (time - hotAt + 8.5) % 10 < 4;
      if (fans !== fanning && action === "rest") [begun, slow] = [time, 0.5];
      fanning = fans;
    }
    const refuses = refusing || time - refused < 0.8;
    shaking = still ? 0 : shaking + (Number(refuses && action !== "drink") - shaking) * (1 - Math.exp(-gap * 10));
    const soft = ease * MathUtils.smoothstep(time - begun, still ? -1 : 0, still ? 0 : slow); // his hands start slowly
    last = time;
    if (gap) stepping += (Math.min(1, walked / gap / 0.35) - stepping) * (1 - Math.exp(-gap * 12));
    stride += gap * 11;
    walked = 0;
    legs();
    now.x += (target.x - now.x) * ease;
    now.y += (target.y - now.y) * ease;
    const turns = still || last < 0 ? 1 : 1 - Math.exp(-gap * (action === "sulk" ? 1.6 : 5));
    frown += (Number(action === "sulk") - frown) * (still ? 1 : 1 - Math.exp(-gap * 2.5));
    for (const part of frowns) part.morphTargetInfluences![0] = frown;
    watched.yaw += (visitor.yaw - watched.yaw) * turns;
    watched.pitch += (visitor.pitch - watched.pitch) * turns;
    for (const name of Object.keys(busy) as Action[]) busy[name] += ((name === action ? 1 : 0) - busy[name]) * soft;
    const { rest, type, think, mouse, grab, drink, phone, flex, carry, sulk } = busy;
    // In step with his boi. Less with his hand on his chin or in a sulk, and not at all with the straw in his mouth: the cup would swing along.
    const no = Math.sin(time * 13) * 24 * shaking * (1 - drink) * (1 - 0.7 * think) * (1 - 0.4 * sulk);

    for (const skin of muscled) skin.morphTargetInfluences![0] = flex * (0.8 + 0.3 * pump(time));
    const form = FLEXES[flexed];
    for (const key of ["turn", "tilt", "lean"] as const) posing[key] += (form[key] - posing[key]) * soft;
    form.perch.forEach((far, i) => { posing.perch[i] += (far - posing.perch[i]) * soft; });
    (form.head ?? [0, 0]).forEach((angle, i) => { posing.head[i] += (angle - posing.head[i]) * soft; });
    posing.away += (Number(!!form.head) - posing.away) * soft;

    // Eyes on what he is doing, up at the thought while thinking, otherwise on the visitor.
    const free = 1 - 0.75 * (type + mouse + think + grab + drink + phone);
    const idly = free * (1 - sulk); // sulking, his eyes stay on the visitor and not on the mouse
    const gaze = {
      x: now.x * idly + Math.sin(time * 1.7) * 0.22 * type + 0.75 * think - cursor.x * 0.4 * mouse - 0.8 * grab,
      y: now.y * idly + 0.5 * type - 0.7 * think + (0.3 + cursor.y * 0.2) * mouse + 0.9 * grab + 0.9 * drink + 1.5 * phone + 0.6 * carry,
    };
    const [yaw, pitch] = [watched.yaw * free, watched.pitch * free];
    const tap = Math.max(0, 1 - (time - tapAt) / 0.7);
    const pop = Math.sin(tap * Math.PI);

    // His back leans to his work and breathes, and his neck and head share the rest.
    const lean = 3 * type + 3 * mouse + 5 * grab + 2 * phone + 2 * carry + posing.lean * flex + (still ? 0 : Math.sin(time * 1.6) * 0.5) + 80 * (up * (1 - up)); // forward while he gets up
    goal.spine.copy(about(X, lean / 2));
    goal.chest.copy(about(Y, now.x * 2 * (1 - sulk) + yaw * 0.15 + posing.turn * flex)).multiply(about(Z, -posing.tilt * flex)).multiply(about(X, lean));
    goal.upperChest.copy(goal.chest);
    const [nodding, turning, tilting] = [gaze.y * 9 + (still || !music ? 0 : Math.abs(Math.sin(time * 4)) * 4) - pop * 5 - pitch * LOOK.head + heat * rest * 5, gaze.x * 20 + yaw * LOOK.head, still ? 0 : Math.sin(time * 0.9) * 0.7 + pop * 5 - think * 5];
    const away = posing.away * flex; // his head follows his arm, and not the visitor
    gaze.x += (Math.sign(posing.head[0]) - gaze.x) * away;
    gaze.y += (-Math.sign(posing.head[1]) - gaze.y) * away;
    goal.head.copy(about(Y, turning * (1 - away) + posing.head[0] * flex + no)).multiply(about(X, (nodding + lean * 0.5) * (1 - away) - posing.head[1] * flex)).multiply(about(Z, tilting));
    goal.neck.copy(goal.upperChest).slerp(goal.head, 0.5);
    for (const name of ["spine", "chest", "upperChest", "neck", "head"]) place(name);
    SIP.at.copy(STRAW).applyQuaternion(TILT).negate().add(reach.copy(MOUTH).applyQuaternion(goal.head)).add(joint.head);
    SIP.at.setX(-SIP.at.x).sub(reach.copy(GRIP.cup).applyQuaternion(SIP.turn)).y -= rise;

    for (const arm of arms) {
      const { side, hand } = arm;
      const next = poseFor(side, time, cursor);
      arm.now.at.lerp(next.at, soft);
      arm.now.turn.slerp(next.turn, soft);
      arm.now.elbow.lerp(next.elbow, soft);
      next.bends.forEach((bend, i) => { arm.now.bends[i] += (bend - arm.now.bends[i]) * soft; });
      arm.now.drop += (next.drop - arm.now.drop) * soft;
      const { at, turn } = arm.now;
      hand.position.copy(at).setX(at.x * side).y += rise;
      if (side > 0) hand.quaternion.copy(turn);
      else hand.quaternion.set(turn.x, -turn.y, -turn.z, turn.w);
      FINGERS.forEach((finger, i) => rig[`${finger}1${arm.end}`].bone.scale.setScalar(1 + 0.25 * rolled(arm.now.bends, i))); // no gaps between them
      bend(arm);
    }
    for (const { name, bone, rest, parent } of bones) {
      if (parent) bone.quaternion.copy(goal[parent]).multiply(rig[parent].rest).invert();
      else bone.quaternion.copy(outer);
      bone.quaternion.multiply(goal[name]).multiply(rest);
    }

    thought.visible = think > 0.02;
    puffs.forEach((puff, index) => puff.scale.setScalar(Math.max(0.001, Math.min(1, think * 2.4 - index * 0.25))));
    dots.forEach((mesh, index) => {
      mesh.scale.setScalar(Math.max(0.001, think * 2 - 1));
      mesh.position.y = 1.7 + Math.max(0, Math.sin(time * 5 - index * 0.8)) * 0.06;
    });

    if (time > blinkAt + 0.16) blinkAt = time + 2.4 + Math.random() * 3;
    const shut = !still && (time > blinkAt || drink > 0.985); // he enjoys his sip
    for (const { ball, lid } of eyes) {
      lid.visible = shut;
      ball.rotation.set(MathUtils.clamp(gaze.y * 0.23 - pitch * LOOK.eyes * RAD, -0.23, 0.23), MathUtils.clamp(gaze.x * 0.23 + yaw * LOOK.eyes * RAD, -0.23, 0.23), 0);
    }
    face.lashes.scale.y = Math.abs(face.lashes.scale.y) * (shut ? -1 : 1); // the lashes of a shut eye hang down
    face.brows.position.y = pop * 0.05 + think * 0.035;
  };

  return {
    me,
    update,
    /** The hand on the visitor's left (0) or right (1), for things it holds: +y is along the fingers and +z out of the palm. */
    hands,
    look: (x: number, y: number) => Object.assign(target, { x, y }),
    /** Looks at the eyes of the visitor, a spot in the room. What is behind him he leaves alone. Call it before each update. */
    watch: (spot: Vector3) => {
      me.worldToLocal(reach.copy(spot)).sub(across.copy(EYES).setY(EYES.y - SIT + rise));
      const side = Math.atan2(reach.x, reach.z) / RAD;
      const seen = 1 - MathUtils.smoothstep(Math.abs(side), 85, 115);
      visitor.yaw = MathUtils.clamp(side, -70, 70) * seen;
      visitor.pitch = MathUtils.clamp(Math.atan2(reach.y, Math.hypot(reach.x, reach.z)) / RAD, -30, 30) * seen;
    },
    act: (next: Action) => {
      if (next !== action) [begun, slow] = [last, next === "drink" || action === "drink" ? 0.9 : 0.4];
      action = next;
    },
    /** Picks another way to flex than the last one, for the next time or right away. Returns if he reaches for the sky, which needs a wider picture. */
    flexAnew: () => {
      flexed = (flexed + 1 + Math.floor(Math.random() * (FLEXES.length - 1))) % FLEXES.length;
      begun = last;
      return !!FLEXES[flexed].head;
    },
    /** Which one of FLEXES he does, or did last. */
    get flexed() { return flexed; },
    /** Where his boi stands from his left shoulder while he flexes, in metres out and up. */
    get perch() { return posing.perch; },
    /** Puts the hand on the visitor's left around `point` to grab something, as far as the arm is long. Round the cup it only closes when he has it. */
    reach: (point: Vector3, cup: "open" | "closed" | null = null) => {
      grabs = cup ? cupFor : reachFor;
      cupFor.bends = cup === "closed" ? CUP_GRIP : CUP_OPEN;
      grabs.at.set(-point.x, point.y - rise, point.z).sub(GRIP.cup.clone().applyQuaternion(grabs.turn));
    },
    /** Both arms the way you want them, the one on the visitor's left first and mirrored like all poses. For the pictures of scripts/render-me.mjs. */
    strike: (arms: [Pose, Pose] | null) => { struck = arms; },
    /** 0 is on his chair and 1 on his feet. */
    stand: (next: number) => {
      up = next;
      rise = SIT * next;
    },
    /** The top of his left shoulder, in the room. */
    shoulder: (spot: Vector3) => {
      rig.upperArmL.bone.getWorldPosition(spot);
      return spot.setY(spot.y + 0.075);
    },
    /** He went this far, in metres. */
    walk: (far: number) => { walked += far; },
    /** Shakes his head "no" for as long as `how` is true, or once. */
    refuse: (how: boolean | "once", time: number) => {
      if (how === "once") refused = time;
      else refusing = how;
    },
    /** It is hot, or cool again: he sweats, his cheeks turn red, and he fans his face when his hands are free. */
    hot: (on: boolean) => {
      if (on && !isHot) hotAt = last;
      isHot = on;
      if (!on || sweat) return;
      sweat = { drops: createSweat(SWEAT, 0.36), cheeks: blush(), calm: prefersReducedMotion() };
      head.add(sweat.drops, sweat.cheeks);
    },
    /** A little nod. */
    tap: (time: number) => { tapAt = time; },
    wear,
    /** What is on his ears now, for clicks. */
    get worn() { return worn; },
    /** Nods to the music. The caller decides what is on his ears. */
    listen: (on: boolean) => {
      music = on;
    },
  };
}
