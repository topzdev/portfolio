import {
  ACESFilmicToneMapping, DirectionalLight, HemisphereLight, Mesh, PCFShadowMap, PMREMGenerator, PointLight, type Camera, type Object3D, type Scene, type WebGLRenderer,
} from "three";
import { flowLight, setGlow, setRise } from "./rgb";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

/** `lightRoom`, with the shaders for its reflections made ahead: they take long, and `fromScene` waits for them. */
export async function lightRoomSoon(...where: Parameters<typeof lightRoom>) {
  const [, renderer] = where;
  const seen = new Set<unknown>(), shaders: Promise<unknown>[] = [];
  // A rehearsal: the maker thinks it draws, but only the shaders are asked for. The real one then finds them ready.
  const rehearsal = Object.assign(Object.create(renderer), { render(scene: Object3D, camera: Camera) {
    const what = scene instanceof Mesh ? scene.material : scene;
    if (seen.has(what)) return;
    seen.add(what);
    shaders.push(renderer.compileAsync(scene, camera));
  } }) as WebGLRenderer;
  const maker = new PMREMGenerator(rehearsal);
  const room = new RoomEnvironment();
  const unused = maker.fromScene(room, 0.03);
  await Promise.all(shaders);
  const light = lightRoom(...where);
  for (const thing of [unused, room, maker]) thing.dispose(); // after the real one, or the shaders would go too
  return light;
}

/** The light in the room: the light strip behind the monitors at night, or plain daylight. */
export function lightRoom(scene: Scene, renderer: WebGLRenderer, small = false) {
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const maker = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const surroundings = maker.fromScene(room, 0.03);
  room.dispose();
  maker.dispose();
  scene.environment = surroundings.texture;

  const sky = new HemisphereLight("#fff4e6", "#5a3a28");
  const sun = new DirectionalLight("#fff1df");
  sun.position.set(-1.6, 3, 2.6);
  sun.target.position.set(0, 0.6, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.004;
  Object.assign(sun.shadow.camera, { left: -1.8, right: 1.8, top: 1.8, bottom: -1.8, near: 0.5, far: 7 });
  const lamp = new PointLight("#ff9a4a", 1, 4, 1.6);
  lamp.position.set(0.05, 0.98, -0.36);
  lamp.castShadow = true;
  lamp.shadow.mapSize.setScalar(small ? 512 : 1024);
  lamp.shadow.radius = 6;
  lamp.shadow.bias = -0.002;
  lamp.shadow.normalBias = 0.01;
  Object.assign(lamp.shadow.camera, { near: 0.02, far: 4 });
  // What the two monitors throw back onto the desk and the chair.
  const glow = new PointLight("#ffe9c4", 1, 2.6, 1.5);
  glow.position.set(-0.05, 1.12, 0.28);
  scene.add(sky, sun, sun.target, lamp, glow);
  // Nothing big moves, so shadows are only drawn again when the light changes.
  renderer.shadowMap.autoUpdate = false;

  let dark = false, open = 1;
  /** By day less light comes in when the curtains close. */
  const daylight = () => {
    const share = dark ? 1 : 0.6 + 0.4 * open;
    scene.environmentIntensity = (dark ? 0.1 : 0.55) * share;
    sky.intensity = (dark ? 0.12 : 0.7) * share;
    sun.intensity = (dark ? 0.1 : 2.4) * share;
  };
  const night = (on: boolean) => {
    dark = on;
    daylight();
    lamp.intensity = on ? 1.7 : 0.25;
    setGlow(on ? 1 : 0.3);
    glow.intensity = on ? 0.4 : 0;
    renderer.shadowMap.needsUpdate = true;
    renderer.toneMappingExposure = on ? 1.15 : 1;
  };
  night(false);
  /** The strip and the monitors go up with the desk. */
  const rise = (higher: number) => {
    lamp.position.y = 0.98 + higher;
    glow.position.y = 1.12 + higher;
    setRise(higher);
  };
  rise(0);
  return { night, rise, curtains: (next: number) => { if (next !== open) { open = next; daylight(); } }, update: (seconds: number) => flowLight(seconds, lamp), dispose: () => {
    for (const thing of [surroundings, sun, lamp]) thing.dispose(); // the sun and the lamp hold their shadow maps
  } };
}
