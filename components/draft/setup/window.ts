import {
  Box3, CatmullRomCurve3, Color, Frustum, LatheGeometry, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PlaneGeometry, Texture, TubeGeometry, Vector2, Vector3,
  type Material, type Object3D,
} from "three";
import { prefersReducedMotion } from "@/lib/utils";
import { at, block, join, paint, picture, type Item } from "./kit";
import { HOLE, LEFT, noise, relief, rod, sheet } from "./room";

const { clamp, lerp, smoothstep } = MathUtils;

/** Where the curtains hang. */
const MIDDLE = -1.235;
/** The far edge of the balcony. */
const EDGE = -2.6;
const SECONDS = 1.2;

/** The picture of the town: how many pixels wide and high it is, where its horizon lies, and its zoom. */
export const [WIDE, TALL, HORIZON, ZOOM] = [2048, 1536, 680, 1050];
/** The sky and the land at a glance, until the town is drawn. */
const PLAIN = { day: ["#b4bfce", "#77827f"], night: ["#1c212d", "#0c0f14"] };

/** The town fills the far side of the balcony. It is looked up by direction, so it stays as far away as a real one when the camera moves, and it has no edges: past its sides it goes on mirrored. */
function createCity(small: boolean) {
  const city = new MeshBasicMaterial({ toneMapped: false, map: new Texture() });
  city.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace("void main() {", "varying vec3 vRay;\nvoid main() {")
      .replace("#include <project_vertex>", "#include <project_vertex>\n  vRay = (modelMatrix * vec4(transformed, 1.0)).xyz - cameraPosition;");
    shader.fragmentShader = shader.fragmentShader.replace("void main() {", `varying vec3 vRay;\nvoid main() {\n  if (cameraPosition.x < ${MIDDLE}) discard;`)
      .replace("#include <map_fragment>", `
        float turn = atan(-vRay.z, -vRay.x) * ${(ZOOM / WIDE).toFixed(5)} + 0.5;
        float up = vRay.y / length(vRay.xz) * ${(ZOOM / TALL).toFixed(5)} + ${(1 - HORIZON / TALL).toFixed(5)};
        diffuseColor *= texture2D(map, vec2(1.0 - abs(mod(turn, 2.0) - 1.0), up));`);
  };
  const mesh = at(new Mesh(new PlaneGeometry(9, 3.2), city), EDGE - 0.45, 1, 1, 0, Math.PI / 2);
  let dark = false, wanted = 0, drawn = -1;
  const show = (map: Texture) => {
    city.map!.dispose();
    city.map = map;
  };
  const plain = () => show(picture(1, 64, (pen) => PLAIN[dark ? "night" : "day"].forEach((color, i) => {
    pen.fillStyle = color;
    pen.fillRect(0, i * 28, 1, 64);
  })));
  /** Draws the town a few milliseconds at a time, so nothing else waits for it. */
  const draw = async () => {
    const job = (drawn = wanted);
    const { drawCity } = await import("./city");
    // shortcut: small screens get half the pixels (it is a little softer there), raise if it looks blurred
    const scale = small ? 0.5 : 1;
    const steps: Generator<void>[] = [];
    const map = picture(WIDE * scale, TALL * scale, (pen) => {
      pen.scale(scale, scale);
      steps.push(drawCity(pen, dark));
    });
    for (let until = performance.now() + 6; !steps[0].next().done;) if (performance.now() > until) {
      await new Promise((done) => setTimeout(done));
      if (job !== wanted) return map.dispose(); // day became night meanwhile
      until = performance.now() + 6;
    }
    show(map);
  };
  // Only drawn when the glass comes into a picture: a visitor who never looks this way doesn't pay for it. The town itself reaches far past the glass, behind the walls.
  const glass = new Box3(new Vector3(LEFT - 0.1, 0, HOLE.near), new Vector3(LEFT, HOLE.top, HOLE.far)), sight = new Frustum(), turn = new Matrix4();
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    if (drawn !== wanted && sight.setFromProjectionMatrix(turn.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).intersectsBox(glass)) draw().catch((error) => console.warn("The view can't be shown.", error)); // the plain sky stays
  };
  return { mesh, night: (on: boolean) => {
    dark = on;
    wanted++;
    plain();
  } };
}

const clear = () => paint("#c4d4d6", 0.06, 0, { transparent: true, opacity: 0.05, depthWrite: false });

/** The railing bows out: how far away it is along the balcony. */
const rim = (z: number) => EDGE + 0.12 - 0.42 * Math.sin((Math.PI * (z + 3)) / 8);

function balcony() {
  const floor = paint("#2f5427", 1), plaster = paint("#8d9290", 0.9), metal = paint("#8f979b", 0.42, 0.3);
  const tint = paint("#2f6a66", 0.08, 0, { transparent: true, opacity: 0.2, depthWrite: false });
  const line = (y: number) => new CatmullRomCurve3(Array.from({ length: 17 }, (_, i) => new Vector3(rim(i / 2 - 3), y, i / 2 - 3)));
  const rail = (y: number, radius: number, material: Material) => new Mesh(new TubeGeometry(line(y), 48, radius, 10), material);
  /** A slab from the wall to the railing, seen from above or from below. */
  const slab = (y: number, up: boolean, material: Material) => sheet(1, 24, material, (u, v) => {
    const z = v * 8 - 3;
    return [up ? lerp(rim(z), LEFT, 1 - u) : lerp(rim(z), LEFT, u), y, z];
  });
  return [
    slab(-0.01, true, floor), slab(2.45, false, plaster), rail(0.045, 0.06, plaster), rail(2.4, 0.08, plaster),
    rail(1.07, 0.034, metal), rail(0.9, 0.02, metal),
    ...[-2.3, -1, 0.3, 1.6, 2.9, 4.2].map((z) => at(block(0.04, 1, 0.05, metal, 0.004), rim(z), 0.55, z)),
    sheet(48, 1, tint, (u, v) => {
      const z = 5 - u * 8;
      return [rim(z), lerp(0.1, 0.89, v), z];
    }),
  ];
}

/** The sliding door and, past the grey curtain, the panes that go on to the bed. Seen from the room the desk side is on the right. */
function frame() {
  const { near, posts, far, top } = HOLE, [centre, , last] = posts, X = LEFT - 0.035, SILL = 0.95;
  const white = paint("#d9cbbb", 0.5, 0.15), seal = paint("#1c1a19", 0.8), glass = clear();
  const upright = (z: number, wide: number, deep: number, x = X) => at(block(deep, top - 0.08, wide, white, 0.004), x, (top + 0.08) / 2, z);
  const across = (y: number, high: number, deep: number, from = near, to = far) => at(block(deep, high, to - from, white, 0.004), X, y, (from + to) / 2);
  return [
    across(0.04, 0.08, 0.13), across(top - 0.035, 0.07, 0.09), upright(near + 0.025, 0.05, 0.08), upright(far - 0.025, 0.05, 0.08),
    ...posts.map((z) => upright(z, 0.085, 0.1, X + 0.012)), across(0.72, 0.085, 0.05, centre, last),
    // The last pane is a small window that opens, over a closed panel.
    across(SILL / 2, SILL, 0.03, last, far), across(SILL + 0.035, 0.07, 0.07, last, far), across(top - 0.1, 0.06, 0.07, last, far),
    ...[last + 0.07, far - 0.07].map((z) => at(block(0.07, top - SILL - 0.08, 0.055, white, 0.004), X, (top + SILL) / 2, z)),
    // Black rubber where the panels meet the frame.
    ...[0.084, top - 0.074].map((y) => at(block(0.05, 0.008, far - near, seal, 0.001), X, y, (near + far) / 2)),
    ...posts.flatMap((z) => [z - 0.046, z + 0.046]).map((z) => at(block(0.05, top - 0.15, 0.008, seal, 0.001), X, top / 2, z)),
    ...[near, ...posts].map((from, i) => [from, posts[i] ?? far]).map(([from, to]) => at(new Mesh(new PlaneGeometry(to - from, top), glass), X, top / 2, (from + to) / 2, 0, Math.PI / 2)),
  ];
}

const TOP = 2.35, RAIL = 2.29, ENDS = [0.1, 1.86, 4.3];

function railing() {
  const steel = paint("#b9b2a8", 0.28, 0.9);
  const knob = new LatheGeometry([
    [0, 0], [0.013, 0], [0.013, 0.012], [0.022, 0.016], [0.022, 0.024], [0.015, 0.028], [0.015, 0.034], [0.027, 0.044], [0.031, 0.056], [0.028, 0.068], [0.018, 0.077], [0, 0.081],
  ].map(([r, y]) => new Vector2(r, y)), 28);
  const [near, middle, far] = ENDS, X = MIDDLE - 0.048;
  return [
    at(rod(0.011, far - near + 0.06, steel), X, RAIL, (near + far) / 2, Math.PI / 2),
    at(new Mesh(knob, steel), X, RAIL, near - 0.028, -Math.PI / 2), at(new Mesh(knob.clone(), steel), X, RAIL, far + 0.028, Math.PI / 2),
    ...[near - 0.012, (near + middle) / 2, middle, (middle + far) / 2, far + 0.015].flatMap((z) => [
      at(rod(0.006, 0.09, steel), LEFT + 0.045, RAIL - 0.014, z, 0, 0, Math.PI / 2),
      at(rod(0.022, 0.006, steel), LEFT + 0.004, RAIL - 0.014, z, 0, 0, Math.PI / 2),
    ]),
  ];
}

/** One curtain. Its shape knows both poses, closed and gathered at its own end, and slides from one to the other. */
function curtain(color: string, sheen: string, weave: Texture, end: number, closed: number, gathered: number, seed: number, folds = 7) {
  const cloth = new MeshPhysicalMaterial({ color, roughness: 0.9, bumpMap: weave, bumpScale: 0.3, sheen: 0.55, sheenColor: new Color(sheen), sheenRoughness: 0.55 });
  const side = Math.sign(closed - end); // 1 for the curtain at the desk
  const pose = (edge: number, open: number) => sheet(150, 22, cloth, (u, v) => {
    const drop = 1 - v, along = side > 0 ? 1 - u : u; // from the end it is gathered at
    // Folds of uneven width that wander a little on the way down.
    const phase = along * folds + noise(along * 5 + seed, 1.5) * 1.6 + noise(along * 6 + seed, drop * 1.6 + 20) * 0.6 * drop;
    const wave = Math.sin(phase * Math.PI * 2);
    const fold = Math.sign(wave) * Math.abs(wave) ** 0.7;
    const depth = lerp(0.02, 0.05, smoothstep(drop, 0, 0.5)) * (0.55 + noise(along * 9 + seed, 40.5) * 0.7) * lerp(0.75, 1.15, open);
    // Where the closed curtains meet they hang flat, the grey one in front, or they would cut through each other.
    const meet = (1 - open) * smoothstep(along, 0.88, 0.94);
    // The outer edge leans out near the floor.
    const flare = smoothstep(drop, 0.1, 1);
    const cinch = Math.exp(-(((v * (TOP - 0.012) + 0.012 - RAIL) / 0.018) ** 2)) * 0.012;
    const x = MIDDLE + lerp(fold * depth, side * -0.015, meet) - cinch + drop * 0.02 + flare * (1 - along) * open * 0.04;
    return [Math.max(LEFT + 0.03, x), 0.012 + v * (TOP - 0.012), lerp(end, edge, along) + side * flare * (along * 0.05 * open - (1 - along) * 0.12)];
  }).geometry;
  const shape = pose(closed, 0), other = pose(gathered, 1);
  shape.morphAttributes = { position: [other.attributes.position], normal: [other.attributes.normal] };
  return new Mesh(shape, cloth);
}

/** Where a click counts as a click on the window. */
export const WINDOW_BOX = new Box3(new Vector3(LEFT, 0, ENDS[0] - 0.1), new Vector3(MIDDLE + 0.06, TOP, ENDS[2] + 0.05));

/** `inside` is what belongs to the room: the frame and the curtains, without the balcony and the city. */
export type Window = Item & { userData: { inside: Object3D; night: (on: boolean) => void; slide: (open: boolean) => void; update: (seconds: number) => void; open: number } };

/** The window beside the desk, with its curtains, the balcony and the city. `open` goes from 0 to 1. */
export function createWindow(small = false) {
  const weave = relief(64, 120, 260, (x, y) => ((x >> 2) + (y >> 2)) % 2 * 0.5 + noise(x, y) * 0.5);
  const curtains = [curtain("#15161d", "#4a4d66", weave, ENDS[0], 1.0, 0.4, 0), curtain("#77736e", "#a09a92", weave, ENDS[1], 0.96, 1.6, 50), curtain("#15161d", "#4a4d66", weave, ENDS[2], 1.8, 3.85, 90, 9)];
  const inside = join([...frame(), ...railing()]).add(...curtains);
  const whole = join(balcony()).add(inside) as Window;
  // Like the walls, it is out of the way for a camera behind it.
  whole.traverse((part) => {
    if (part instanceof Mesh) (part.material as Material).onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace("void main() {", `void main() {\n  if (cameraPosition.x < ${MIDDLE}) discard;`);
    };
  });
  const city = createCity(small);
  whole.add(city.mesh);

  let last = 0, goal = 1, way = 1;
  const pose = () => {
    whole.userData.open = smoothstep(way, 0, 1);
    for (const { morphTargetInfluences } of curtains) morphTargetInfluences![0] = whole.userData.open;
  };
  Object.assign(whole.userData, {
    inside,
    night: city.night,
    slide: (open: boolean) => {
      goal = open ? 1 : 0;
      if (prefersReducedMotion()) way = goal;
      pose();
    },
    update: (seconds: number) => {
      const step = clamp(seconds - last, 0, 0.1) / SECONDS;
      last = seconds;
      if (way === goal) return;
      way = goal > way ? Math.min(goal, way + step) : Math.max(goal, way - step);
      pose();
    },
  });
  pose();
  return whole;
}
