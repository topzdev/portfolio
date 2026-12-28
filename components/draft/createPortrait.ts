import {
  ACESFilmicToneMapping, DirectionalLight, HemisphereLight, Mesh, PCFShadowMap, PerspectiveCamera, PMREMGenerator, Quaternion, Scene, SkinnedMesh, Vector3, WebGLRenderer, type Material, type Texture,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { buildMe } from "./buildMe";
import type { Pose } from "./walk";

/** The part of him in the picture at rest, in metres from his soles. That box is ASPECT times as wide as it is high. */
const [BOTTOM, TOP, ASPECT] = [1, 2.04, 0.9];
const FAR = 4;
/** While he walks the picture goes on downwards, this many times as high, so that his soles are in it too. */
export const FULL = 2.2;

export type Portrait = Awaited<ReturnType<typeof createPortrait>>;

/** Christian on his feet, from the waist up (all of him while he walks), in the daylight of the desk but with less from the front, as he faces it. All times are in seconds, from one clock. */
export async function createPortrait(canvas: HTMLCanvasElement) {
  // Fails here, before his models load, if the browser cannot draw 3D.
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production"; // reading each shader's log blocks a phone for seconds
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();

  const maker = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const surroundings = maker.fromScene(room, 0.03);
  room.dispose();
  maker.dispose();
  scene.environment = surroundings.texture;
  scene.environmentIntensity = 0.45;

  const light = (color: string, intensity: number, x: number, y: number, z: number) => {
    const made = new DirectionalLight(color, intensity);
    made.position.set(x, y, z);
    made.target.position.set(0, 1.4, 0);
    scene.add(made, made.target);
    return made;
  };
  scene.add(new HemisphereLight("#fff4e6", "#5a3a28", 0.5));
  const sun = light("#fff1df", 1.5, -1.6, 3.8, 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(1024);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.004;
  Object.assign(sun.shadow.camera, { left: -0.8, right: 0.8, top: 0.8, bottom: -0.8, near: 1, far: 7 });
  // From behind, so that his black shirt has an edge on a dark page.
  light("#cfe0ff", 7, -2, 2.6, -1.8);
  light("#cfe0ff", 7, 2, 2.6, -1.8);

  const dispose = () => {
    scene.traverse((part) => {
      if (part instanceof SkinnedMesh) part.skeleton.dispose();
      if (!(part instanceof Mesh)) return;
      part.geometry.dispose();
      for (const material of [part.material].flat() as Material[]) {
        for (const value of Object.values(material)) if ((value as Texture | null)?.isTexture) (value as Texture).dispose();
        material.dispose();
      }
    });
    sun.dispose();
    surroundings.dispose();
    renderer.dispose();
  };

  const camera = new PerspectiveCamera((2 * Math.atan((TOP - BOTTOM) / 2 / FAR) * 180) / Math.PI, ASPECT, 1, 8);
  camera.position.set(0, (TOP + BOTTOM) / 2, FAR);

  try {
    const rig = await buildMe();
    const { me, stand, look, act, tap, update } = rig;
    me.traverse((part) => { if (part instanceof Mesh) part.castShadow = part.receiveShadow = true; });
    scene.add(me);
    stand(1);
    update(0, true);
    await renderer.compileAsync(scene, camera);

    const pose: Pose = { stride: 0, turn: 0 };
    const [axis, turned] = [new Vector3(), new Quaternion()];
    /** Turns a joint forward (+) or back, on top of the pose that `update` just gave it. */
    const swing = (name: string, angle: number) => {
      const bone = me.getObjectByName(name)!;
      bone.parent!.getWorldQuaternion(turned).invert();
      axis.set(-1, 0, 0).applyQuaternion(me.quaternion).applyQuaternion(turned);
      bone.quaternion.premultiply(turned.setFromAxisAngle(axis, angle));
    };
    const at = (name: string) => me.worldToLocal(me.getObjectByName(name)!.getWorldPosition(new Vector3()));
    /** How far forward of straight down the line between two joints points. */
    const slant = (from: Vector3, to: Vector3) => Math.atan2(to.z - from.z, from.y - to.y);
    const [THIGH, SHIN] = [at("thighL").distanceTo(at("shinL")), at("shinL").distanceTo(at("footL"))];
    const REACH = (THIGH + SHIN) * 0.998; // from hip to ankle with the knee as good as straight
    const STEP = 0.5; // metres: what `stepsFor` (walk.ts) makes of one step, so that a planted foot stays where it is
    /** Bends a leg so that its ankle is `ahead` of its hip and `down` under it, with the sole level. */
    const leg = (end: string, ahead: number, down: number) => {
      me.updateMatrixWorld(true);
      const [hip, knee, ankle] = [at(`thigh${end}`), at(`shin${end}`), at(`foot${end}`)];
      const far = Math.min(Math.hypot(ahead, down), (THIGH + SHIN) * 0.9995);
      const thigh = Math.atan2(ahead, down) + Math.acos(Math.min(1, (THIGH ** 2 + far ** 2 - SHIN ** 2) / (2 * THIGH * far)));
      const shin = Math.atan2(ahead - THIGH * Math.sin(thigh), down - THIGH * Math.cos(thigh));
      const lifted = thigh - slant(hip, knee);
      const bent = shin - slant(knee, ankle) - lifted;
      swing(`thigh${end}`, lifted);
      swing(`shin${end}`, bent);
      swing(`foot${end}`, -lifted - bent);
    };
    /** A side view of a step: `stride` goes round once in two steps. At `turn` 0 he faces the visitor on straight legs, below 0 he is on the way back. */
    const walk = () => {
      const { stride, turn } = pose;
      const far = Math.abs(turn);
      me.rotation.set(0.04 * far, (-Math.PI / 2) * turn, 0);
      me.position.x = 0.035 * turn; // his front shoe stays in the picture
      me.position.y = 0;
      let bob = 0;
      for (const [end, side] of [["L", 1], ["R", -1]] as const) {
        const part = (((stride / (Math.PI * 2) + (side > 0 ? 0 : 0.5)) % 1) + 1) % 1;
        const planted = part < 0.5;
        const on = (part % 0.5) * 2; // how far through this half of the cycle
        const ahead = (planted ? 0.5 - on : on * on * (3 - 2 * on) - 0.5) * STEP * far;
        const down = Math.sqrt(REACH ** 2 - ahead ** 2);
        leg(end, ahead, planted ? down : down - Math.sin(Math.PI * on) * 0.09 * far);
        if (planted) bob = down - REACH; // the body rides on the leg it stands on
        swing(`upperArm${end}`, -Math.cos(stride) * side * 0.38 * far);
        swing(`foreArm${end}`, (0.25 - Math.cos(stride) * side * 0.15) * far);
      }
      me.position.y = bob;
    };
    return {
      look, act, tap, dispose,
      /** For scripts/render-me.mjs, which puts him in other scenes. */
      stage: { renderer, scene, camera, rig, swing },
      /** How he is on his way, from the next picture on. */
      walk: (next: Pose) => {
        if (next.turn || pose.turn) look(next.turn * 0.15, 0);
        Object.assign(pose, next);
      },
      /** `width` and `height` of the box he has at rest. `below` above 1 draws on under it, without moving what is in the box. */
      resize: (width: number, height: number, below = 1) => {
        renderer.setPixelRatio(Math.min(devicePixelRatio, matchMedia("(max-width: 48rem), (pointer: coarse)").matches ? 1.5 : 2));
        renderer.setSize(width, height * below, false);
        if (below > 1) camera.setViewOffset(width, height, 0, 0, width, height * below);
        else camera.clearViewOffset();
      },
      render: (seconds: number, still = false) => {
        update(seconds, still);
        walk();
        renderer.render(scene, camera);
      },
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
