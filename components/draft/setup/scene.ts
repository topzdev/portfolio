import { Color, PerspectiveCamera, Scene, SRGBColorSpace, TextureLoader, WebGLRenderer } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { breathe } from "../breathe";
import { discard, furnish } from "./furnish";
import { lightRoomSoon } from "./light";
import { setLight } from "./rgb";
import { paintAhead } from "./room";
import { drawLaptop, drawLock, drawWide } from "./screens";
import { caughtUp, warmUp } from "./warm";

type Spot = [x: number, y: number, z: number];
export type View = "all" | "desk" | "pc" | "chair" | "shelf";

/** Places to look from: where the camera stands and what it looks at. */
const VIEWS: Record<View, [Spot, Spot]> = {
  all: [[0.3, 1.7, 3.3], [0.1, 0.68, 0]],
  desk: [[-0.05, 1.35, 1.1], [-0.05, 0.86, -0.1]],
  pc: [[0.3, 1.3, 1.15], [0.66, 0.98, 0]],
  chair: [[-1.0, 1.5, 2.95], [-0.15, 0.7, 0.5]],
  shelf: [[1.05, 1.2, 1.15], [1.2, 0.8, 0]],
};

/** Christian's real desk, at its real size. */
export async function createSetup(canvas: HTMLCanvasElement) {
  const painting = paintAhead(); // first, so it is done by the time the room is built
  const [ceiling, tallPicture, laptopPaper, lock] = await Promise.all(["wide", "tall", "laptop", "phone-lock"].map((name) => new TextureLoader().loadAsync(`/desk/${name}.webp`)));
  tallPicture.colorSpace = SRGBColorSpace;
  tallPicture.anisotropy = 8;
  await breathe(); // here and below: the page can react between the big pieces of work

  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production"; // reading each shader's log blocks a phone for seconds
  const small = matchMedia("(max-width: 48rem), (pointer: coarse)").matches;
  const scene = new Scene();
  scene.background = new Color("#1a120d");
  await breathe();
  const light = await lightRoomSoon(scene, renderer, small);
  setLight(null);
  await breathe();

  const wideScreen = drawWide(ceiling.image as CanvasImageSource);
  await breathe();
  const laptopScreen = drawLaptop(laptopPaper.image as HTMLImageElement);
  await breathe();
  const lockScreen = drawLock(lock.image as CanvasImageSource);
  await breathe();
  await painting;
  const items = await furnish(scene, { wide: wideScreen, tall: tallPicture, laptop: laptopScreen, phone: lockScreen }, undefined, small);
  items.sign.stack(false); // side by side: the words of the name start on top of each other
  const { chair, pc, wide, tall, keyboard } = items;

  const camera = new PerspectiveCamera(32, 1, 0.02, 30);
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, { enableDamping: true, minDistance: 0.25, maxDistance: 12, maxPolarAngle: Math.PI / 2 - 0.02 });

  let seen: View = "all";
  const look = (name: View) => {
    seen = name;
    const [from, to] = VIEWS[name];
    chair.visible = name !== "desk"; // it would stand in front of the camera
    controls.target.set(...to);
    camera.position.set(...from);
    // A tall phone screen sees less from side to side, so it stands further back. The least distances leave headroom for the header over the name, more on a very short view.
    camera.position.sub(controls.target).multiplyScalar((name === "all" ? Math.max(camera.aspect > 2 ? 1.5 : 1.15, 1.4 / camera.aspect) : Math.max(1, 1.35 / camera.aspect))).add(controls.target);
    controls.update();
  };
  /** `detail` under 1 draws less sharply. */
  const resize = (width: number, height: number, detail = 1) => {
    renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2) * detail);
    renderer.setSize(width, height, false);
    const turned = camera.aspect < 1 !== width < height;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (turned) look(seen); // how far back it stands depends on the shape
  };
  const render = (seconds: number) => {
    controls.update();
    for (const item of Object.values(items)) item.userData.update?.(seconds);
    light.update(seconds);
    renderer.render(scene, camera);
  };

  await caughtUp(renderer); // or giving the canvas its size would wait for it
  return {
    look,
    resize,
    render,
    renderer,
    /** Wait for this before the first picture, or it freezes a phone for seconds. */
    ready: (signal: AbortSignal) => warmUp(renderer, scene, camera, signal),
    night: (on: boolean) => { light.night(on); items.window.userData.night(on); },
    power: (on: boolean) => { for (const item of [pc, wide, tall, keyboard]) item.userData.power?.(on); },
    dispose() {
      controls.dispose();
      light.dispose();
      discard(scene);
      renderer.dispose();
    },
  };
}
