import { Group, Mesh, SkinnedMesh, type Material, type Object3D, type Scene, type Texture } from "three";
import { breathe } from "../breathe";
import { createCamera } from "./camera";
import { createChair } from "./chair";
import { createGamepad, createKeyboard, createMouse, createPhoneStand } from "./inputs";
import { at } from "./kit";
import { createLaptop } from "./laptop";
import { createTallMonitor, createUltrawide } from "./monitors";
import { createPc } from "./pc";
import { createMinifigs } from "./minifigs";
import { createHeadphones, createPlant } from "./pctop";
import { createStrip } from "./rgb";
import { createDesk, createMat, createRoom, forgetPaintings } from "./room";
import { createCoffee, createShelf } from "./shelf";
import { createClock, createEarbuds, createEcho, createSpeaker, createWallet } from "./small";
import { createSign } from "./sign";
import { createWindow, type Window } from "./window";

const DESK = 0.74;
const MAT = DESK + 0.004;
const PC_TOP = DESK + 0.412;

/** What each thing is called while it loads. */
const NAMES = {
  room: "My room", window: "Window and curtains", desk: "Standing desk", mat: "Mousepad", strip: "Govee light strip", sign: "My name on the wall",
  wide: "Ultrawide monitor", tall: "Upright monitor", laptop: "MacBook Pro", speakerLeft: "Left speaker", speakerRight: "Right speaker", clock: "Clock", echo: "Echo Dot",
  gamepad: "Gamepad", phoneStand: "iPhone", keyboard: "Keyboard", mouse: "Mouse", earbuds: "AirPods Pro 3", wallet: "Wallet stand", coffee: "Coffee", pc: "Gaming PC",
  headphones: "Headset", plant: "Plant", figures: "Figures", shelf: "Awards and books", camera: "Tripod and camera", chair: "Chair",
};

/** Small things that nothing else is built from, so the desk can be shown before they are made. */
const LATER = ["speakerLeft", "speakerRight", "clock", "echo", "gamepad", "mouse", "earbuds", "wallet", "headphones", "plant"];

/** One of them: `make` builds it once, off the desk, and `land` puts it in the empty group that holds its place. */
export type Late = { holder: Object3D; make: () => Object3D; land: () => void };

function shade(thing: Object3D) {
  thing.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    const clear = [part.material].flat().some((material: Material) => material.transparent);
    part.castShadow = !clear;
    part.receiveShadow = !clear;
  });
}

/** Puts Christian's desk in a scene, item by item. The pictures are what the screens show. With `later`, the small things are left in that list to be built. */
export async function furnish(scene: Scene, pictures: { wide: Texture; tall: Texture; laptop: Texture; phone: Texture }, onProgress?: (done: number, total: number, name: string) => void, small = false, later?: Late[]) {
  const make = {
    room: () => createRoom(),
    window: () => createWindow(small),
    desk: () => createDesk(),
    mat: () => at(createMat(), -0.06, DESK, 0.15),
    sign: () => at(createSign(), 0.12, 1.42, -0.468),
    // Each monitor has its own arm on the back edge; both models share one origin.
    wide: () => at(createUltrawide(pictures.wide), -0.33, DESK, -0.25),
    strip: () => createStrip(items.wide, DESK, -0.47),
    tall: () => at(createTallMonitor(pictures.tall), -0.33, DESK, -0.25, 0, 0.2),
    laptop: () => at(createLaptop(pictures.laptop), -0.58, DESK, 0.08, 0, 0.14),
    speakerLeft: () => at(createSpeaker(false), -0.54, DESK, -0.28, 0, 0.1),
    speakerRight: () => at(createSpeaker(), 0.478, DESK, -0.285, 0, -0.12),
    clock: () => at(createClock(), -0.14, DESK, -0.16),
    echo: () => at(createEcho(), -0.02, DESK, -0.13),
    gamepad: () => at(createGamepad(), 0.2, DESK, -0.15),
    phoneStand: () => at(createPhoneStand(pictures.phone), 0.075, MAT, 0.05),
    keyboard: () => at(createKeyboard(), -0.05, MAT, 0.2),
    mouse: () => at(createMouse(), 0.25, MAT, 0.2),
    earbuds: () => at(createEarbuds(), -0.24, MAT, 0.1),
    wallet: () => at(createWallet(), 0.22, MAT, 0.03, 0, -0.1),
    coffee: () => at(createCoffee(), 0.375, DESK, 0.18),
    pc: () => at(createPc(), 0.67, DESK, 0.05),
    headphones: () => at(createHeadphones(), -0.79, DESK, 0.24, 0, 0.35),
    plant: () => at(createPlant(), 0.62, PC_TOP, -0.02),
    figures: () => at(createMinifigs(), 0.564, PC_TOP, 0.05, 0, -Math.PI / 2),
    shelf: () => at(createShelf(), 1.2, 0, -0.18),
    camera: () => at(createCamera(), -1.06, 0, 0.05, 0, 1.08), // forward of the screens, so no arm stands between it and me
    chair: () => at(createChair(), -0.2, 0, 0.72, 0, 0.12),
  };
  const items = {} as Record<keyof typeof make, Object3D> & { window: Window; sign: ReturnType<typeof createSign> };
  const total = Object.keys(make).length - (later ? LATER.length : 0);
  let done = 0;
  for (const [name, create] of Object.entries(make) as [keyof typeof make, () => Window & ReturnType<typeof createSign>][]) {
    if (later && LATER.includes(name)) {
      const holder = items[name] = new Group() as Object3D as Window & ReturnType<typeof createSign>;
      let made: Object3D | undefined;
      const build = () => {
        if (made) return made;
        made = create();
        if (name === "echo") made.userData.power?.(false);
        shade(made);
        return made;
      };
      later.push({ holder, make: build, land: () => { holder.add(build()); Object.assign(holder.userData, made!.userData); } });
      continue;
    }
    items[name] = create();
    onProgress?.(++done, total, NAMES[name]);
    await breathe();
  }
  forgetPaintings(); // they are in their canvases now
  items.echo.userData.power?.(false);
  scene.add(...Object.values(items));
  shade(scene);
  // The sun and the lamp shine past it: it may not darken the desk, and its curtains move while shadows stand still.
  items.window.traverse((part) => { part.castShadow = false; });
  return items;
}

/** Frees everything a scene keeps on the graphics card. */
export function discard(scene: Scene) {
  scene.traverse((part) => {
    if (part instanceof SkinnedMesh) part.skeleton.dispose();
    if (!(part instanceof Mesh)) return;
    part.geometry.dispose();
    for (const material of [part.material].flat() as Material[]) {
      for (const value of Object.values(material)) if ((value as Texture | null)?.isTexture) (value as Texture).dispose();
      material.dispose();
    }
  });
}
