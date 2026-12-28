import {
  Box2, Box3, Color, Frustum, Group, HalfFloatType, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PerspectiveCamera, PointLight, Quaternion, Ray, Raycaster, Scene, Shape, ShapeGeometry, Spherical, SRGBColorSpace, TextureLoader,
  Vector2, Vector3, VideoTexture, WebGLRenderer, WebGLRenderTarget, PlaneGeometry, type Object3D,
} from "three";
import type { Passage } from "@/lib/data/verses";
import { APPS, BEAT, HEROES, PLAQUES, SCHOOL, KOFI, type AppId, type Drink, type Hero, type Look, type Plaque } from "../deskApps";
import { EAR, buildMe, GRIP, HELD, SIT, UPRIGHT, type Action } from "../buildMe";
import { createClawd } from "./clawd";
import { APP_PICTURE, createDesktop, type Open } from "./desktop";
import type { Play } from "./games";
import { breathe } from "../breathe";
import { discard, furnish, type Late } from "./furnish";
import { picture } from "./kit";
import { drawLaptop, drawLock, drawStart, musicAt, onSupport, socialAt } from "./screens";
import type { Book } from "./books";
import { createHighlight } from "./highlight";
import { lightRoom } from "./light";
import { setLight } from "./rgb";
import { prefersReducedMotion } from "@/lib/utils";
import { createHand } from "./hand";
import { createSongScreens, MUSIC_ICON, MUSIC_WINDOW, type Song } from "./song";
import { isKanye } from "./kanye";
import { COOLING_BOX, paintAhead } from "./room";
import { WINDOW_BOX } from "./window";
import type { Free } from "./free";
import type { Bedroom } from "./bedroom";

type Spot = [x: number, y: number, z: number];
/** `sulk`: the close look at him after the visitor switched off the PC on its case. */
export type View = "home" | "computer" | "work" | "screen" | "sulk" | Thing;
export type Plan = "greet" | "type" | "mouse" | "think" | "drink" | "phone" | "flex" | "sulk" | "film";
/** What a visitor can click, besides what is on the ultrawide. */
export type Thing = "me" | "pc" | "phone" | "coffee" | "keyboard" | "mouse" | "gamepad" | "laptop" | "awards" | "desk" | "wallet" | "mousepad" | "camera" | "webcam" | "clawd" | "wide" | "tall" | "wideArm" | "tallArm" | "speakers" | "headphones" | "earbuds" | "figures" | "plant" | "clock" | "echo" | "lights" | "chair" | "window" | Cooler | "bedroom" | "certificates" | ReadIt | Plaque | Hero;
export type Pick = { thing: Thing } | { app: AppId } | { link: AppId } | { close: true } | { screen: true } | { lift: true } | { url: string } | { music: true } | { start: true } | { pad: number } | { power: true } | { lid: true };

/** What keeps me cool. They are behind the visitor, in my bedroom. */
export type Cooler = "fan" | "aircon";
const BEHIND: readonly string[] = ["bedroom", "fan", "aircon"] satisfies Thing[];

/** The books on the shelf. A click opens one in front of the visitor. */
type ReadIt = "bible" | "mastery";
const READ_IT = ["bible", "mastery"] as const;
/** These are inside the box of the shelf. */
const ON_SHELF: string[] = [...READ_IT, ...PLAQUES, "certificates"];
/** The certificates are out of their stack while one of these is open. */
const SPREAD: readonly string[] = ["certificates", ...SCHOOL];
/** What he can wear on his ears. What he wears of it isn't on the desk. */
type Wearable = "headphones" | "earbuds";
/** The way his ears go, from the middle of what he wears. */
const EARS = [1, -1].map((side) => new Vector3(EAR[0] * side, EAR[1], EAR[2]));

/** Straight at the pages of the open book, which hangs in front of the shelf. */
const READING_VIEW: [[Spot, Spot, number], [Spot, Spot, number]] = [[[1.17, 1.29, 0.8], [1.2, 1, 0.25], 32], [[1.17, 1.44, 1.09], [1.2, 1, 0.25], 40]];

/** Camera places: where it stands, what it looks at and how wide it sees. The second one is for tall phone screens. */
const VIEWS: Partial<Record<View, [[Spot, Spot, number], [Spot, Spot, number]]>> & Record<"home", [[Spot, Spot, number], [Spot, Spot, number]]> = {
  home: [[[0.35, 1.55, 2.9], [0.12, 1.1, 0], 36], [[0.0, 1.5, 3.2], [-0.28, 1.17, 0], 40]],
  computer: [[[0.2, 1.6, 1.9], [0.02, 0.98, -0.1], 46], [[0.15, 1.75, 2.6], [0.05, 0.95, -0.1], 54]],
  work: [[[0.75, 1.65, 1.5], [-0.05, 1.05, 0], 36], [[0.85, 1.75, 1.75], [0.0, 1.0, 0], 38]],
  screen: [[[0.1, 1.24, 0.75], [0.03, 1.08, -0.16], 47], [[0.02, 1.29, 1.18], [0, 1.06, -0.16], 54]],
  pc: [[[0.4, 1.25, 1.05], [0.6, 0.98, 0.05], 34], [[0.42, 1.3, 1.3], [0.68, 0.98, 0.05], 36]],
  laptop: [[[-0.45, 1.12, 0.75], [-0.5, 0.9, 0], 34], [[-0.45, 1.15, 0.9], [-0.55, 0.85, 0], 38]],
  me: [[[-0.1, 1.45, 2.95], [-0.45, 1.17, 0.95], 32], [[-0.2, 1.4, 2.9], [-0.45, 1.08, 0.95], 60]],
  awards: [[[0.9, 1.2, 1.2], [1.12, 0.9, -0.25], 33], [[0.9, 1.2, 1.4], [1.12, 0.88, -0.25], 38]],
  desk: [[[0.95, 1.45, 2.1], [0.05, 0.72, 0], 38], [[0.9, 1.5, 2.5], [0, 0.72, 0], 40]],
  bible: READING_VIEW,
  mastery: READING_VIEW,
  figures: [[[0.06, 1.33, 0.2], [0.57, 1.19, 0.05], 24], [[-0.2, 1.42, 0.27], [0.57, 1.18, 0.05], 37]],
  // High enough over the camera for its screen, flipped up, to be clear of the header.
  camera: [[[-0.615, 1.41, 0.29], [-1.06, 1.295, 0.05], 26], [[-0.615, 1.41, 0.29], [-1.06, 1.302, 0.05], 38]],
  window: [[[1.5, 1.5, 1.35], [-1.35, 1.2, 1.75], 66], [[1.5, 1.45, 1.4], [-1.35, 1.0, 1.85], 80]],
  // From beside the desk back into the room, with me in the picture.
  bedroom: [[[1.5, 1.7, -0.3], [-0.65, 1.25, 2.3], 66], [[1.5, 1.6, -0.33], [-0.65, 1.0, 1.95], 86]],
  fan: [[[1.5, 1.4, 0.45], [-0.62, 0.72, 1.6], 44], [[1.5, 1.45, 0.2], [-0.65, 0.72, 1.4], 68]],
  aircon: [[[1.5, 1.3, 0.3], [-0.75, 1.78, 1.75], 56], [[1.5, 1.3, 0], [-0.75, 1.6, 1.6], 80]],
  // Over the ultrawide, down on its arm.
  lights: [[[0.35, 1.72, -0.2], [-0.2, 0.93, -0.3], 42], [[0.3, 1.8, -0.2], [-0.22, 0.9, -0.3], 50]],
};
VIEWS.sulk = [VIEWS.me![0], [...VIEWS.me![1].slice(0, 2), 44] as [Spot, Spot, number]]; // closer on a phone: there his arms are down
/** The same with the desk up and him on his feet. */
const STANDING: typeof VIEWS = {
  ...VIEWS,
  home: [[[0.3, 1.8, 3.1], [0.05, 1.4, 0], 37], [[0.0, 1.8, 3.7], [-0.28, 1.36, 0], 42]],
  // Higher and looking down more, or the picture runs past the top of the wall.
  computer: [[[0.2, 2.15, 1.9], [0.02, 1.32, -0.1], 46], [[0.15, 2.45, 2.6], [0.05, 1.22, -0.1], 54]],
  desk: [[[0.95, 1.7, 2.5], [0.05, 0.95, 0], 38], [[0.9, 1.8, 2.9], [0, 0.95, 0], 40]],
};
/** These don't go up with the desk, or have a place of their own above. */
const STAYS_LOW: string[] = ["home", "desk", "window", "awards", "chair", "camera", "clawd", ...BEHIND, ...ON_SHELF];
/** What he wears fills no picture of its own: this shows him with it, and the song on the upright monitor and the phone. */
const SONG_VIEW: [[Spot, Spot, number], [Spot, Spot, number]] = [[[0.75, 1.5, 2.5], [-0.33, 1.1, 0.35], 32], [[0.45, 1.5, 2.65], [-0.66, 1.11, 0.35], 36]];
/** Everything else fills the picture by its size, seen from this side. */
const ANGLES: Partial<Record<Thing, Spot>> = { headphones: [-0.5, 0.25, 1], earbuds: [-0.2, 0.9, 1], coffee: [-0.35, 0.5, 1], gamepad: [0.1, 0.6, 1], chair: [0.9, 0.7, 1], clawd: [0.12, 0.2, 1], webcam: [-0.25, 0.3, 1],
  certificates: [0, 0.05, 1], innovation: [0.36, 0.12, 1], service: [0, 0.12, 1], excellence: [-0.45, 0.12, 1], capstone: [0, 0.05, 1], techvoc: [0, 0.05, 1], academic: [0, 0.05, 1],
  daredevil: [-1, 0.22, 0.2], moonknight: [-1, 0.22, 0.2], ironman: [-1, 0.22, 0.2], loki: [-1, 0.22, 0.2], mystery: [-1, 0.22, 0.2],
  // Steeply down over the screens, to the arms behind them and under the shelf.
  wideArm: [0.45, 1, 0.12], tallArm: [-0.55, 1, 0.05] };
/** He may stay where he is for these, and rolls out of the way of everything else. */
const STAYS: View[] = ["home", "work", "sulk", "me", "phone", "chair", "window", "camera"]; // the last one films him
/** The shapes the views are made for. A screen of another shape sees less at the sides or at the top, like a picture that covers its box. */
const [WIDE, TALL] = [16 / 9, 0.68];
/** How far a thing moves to the right, as a share of the picture, to stay clear of its words on a wide screen. */
const ASIDE = 0.15;

/** Where he is and which way he faces: 0 is to the desk, half a turn is to the visitor. */
const SEATS = { visitor: [-0.45, 0.95, 2.9], desk: [-0.05, 0.56, 0], mouse: [0.05, 0.53, 0], cup: [0.14, 0.58, -0.35], phone: [-0.12, 0.62, -0.1], reading: [-0.25, 0.85, 1.75],
  // the idle scene: turned to his right, so the room sees his face
  filmed: [-0.1, 0.56, 1.08],
  // turned to whoever looks back into the room
  behind: [-0.38, 0.8, -1.75],
  // out of the middle of the webcam's picture, or he would hide my bed
  beside: [0.44, 0.92, 0.42],
  code: [-0.26, 0.51, -0.45], sip: [-0.2, 0.8, -2], stand: [-0.45, 0.62, 0.35], carry: [-0.45, 0.85, -1], laptop: [-0.38, 0.57, -0.3], aside: [-0.62, 1.2, -0.6] } as const;
/** Where his chair waits while he stands. */
const PARKED = [-0.95, 0.78, -0.5] as const;

type Carried = "cup" | "phone" | "laptop" | "keyboard";
/** `hold` is in his hands, `near` is what he reaches for. `out`: the keyboard is pushed aside, and the laptop has its place on the desk too. */
type Step = { seat: keyof typeof SEATS; act: Action; seconds: number; hold?: Carried; near?: Carried; out?: "keyboard" | "laptop" };
const sip = (out?: Step["out"]): Step[] => [
  { seat: "cup", act: "grab", seconds: 1.2, near: "cup", out },
  { seat: "cup", act: "grab", seconds: 0.5, near: "cup", hold: "cup", out },
  { seat: "sip", act: "drink", seconds: 3.4, hold: "cup", out },
  { seat: "cup", act: "grab", seconds: 1.2, near: "cup", hold: "cup", out },
  { seat: "cup", act: "grab", seconds: 0.5, near: "cup", out },
];
const PLANS: Record<Plan | "idle" | "busy" | "webcam", Step[]> = {
  /** While the Camera app is open: he keeps at it in front of the lens, and faces it the whole time. */
  webcam: [
    { seat: "beside", act: "rest", seconds: 7 }, // first the visitor sees my room
    { seat: "desk", act: "type", seconds: 6 },
    { seat: "mouse", act: "mouse", seconds: 4 },
    { seat: "cup", act: "grab", seconds: 1.3, near: "cup" },
    { seat: "cup", act: "grab", seconds: 0.5, near: "cup", hold: "cup" },
    { seat: "cup", act: "drink", seconds: 4, hold: "cup" },
    { seat: "cup", act: "grab", seconds: 1.2, near: "cup", hold: "cup" },
    { seat: "cup", act: "grab", seconds: 0.6, near: "cup" },
  ],
  greet: [{ seat: "visitor", act: "rest", seconds: 9 }],
  film: [{ seat: "filmed", act: "rest", seconds: 60 }],
  type: [{ seat: "desk", act: "type", seconds: 9 }],
  mouse: [{ seat: "mouse", act: "mouse", seconds: 9 }],
  think: [{ seat: "visitor", act: "think", seconds: 5 }],
  sulk: [{ seat: "visitor", act: "sulk", seconds: 60 }], // the page ends it sooner
  flex: [{ seat: "visitor", act: "flex", seconds: 7 }, { seat: "visitor", act: "rest", seconds: 9 }],
  drink: [
    { seat: "cup", act: "grab", seconds: 1.3, near: "cup" },
    { seat: "cup", act: "grab", seconds: 0.5, near: "cup", hold: "cup" },
    { seat: "visitor", act: "drink", seconds: 4.5, hold: "cup" },
    { seat: "cup", act: "grab", seconds: 1.2, near: "cup", hold: "cup" },
    { seat: "cup", act: "grab", seconds: 0.6, near: "cup" },
    { seat: "visitor", act: "rest", seconds: 5 },
  ],
  phone: [
    { seat: "phone", act: "grab", seconds: 1.2, near: "phone" },
    { seat: "phone", act: "grab", seconds: 0.5, near: "phone", hold: "phone" },
    { seat: "reading", act: "phone", seconds: 14, hold: "phone" },
    { seat: "phone", act: "grab", seconds: 1.2, near: "phone", hold: "phone" },
    { seat: "phone", act: "grab", seconds: 0.6, near: "phone" },
  ],
  /** What he does when nobody asks for anything: seen from the front of the room (this one also opens the page), and seen over his shoulder. */
  idle: [
    { seat: "code", act: "type", seconds: 9 },
    ...sip(),
    { seat: "visitor", act: "rest", seconds: 6 },
    { seat: "code", act: "type", seconds: 5 },
    { seat: "code", act: "grab", seconds: 0.8, near: "keyboard" },
    { seat: "code", act: "grab", seconds: 0.9, near: "keyboard", out: "keyboard" },
    { seat: "stand", act: "grab", seconds: 1.2, near: "laptop", out: "keyboard" },
    { seat: "stand", act: "carry", seconds: 1, hold: "laptop", out: "keyboard" },
    { seat: "carry", act: "carry", seconds: 1.4, hold: "laptop", out: "keyboard" },
    { seat: "laptop", act: "carry", seconds: 1.3, hold: "laptop", out: "laptop" },
    { seat: "laptop", act: "carry", seconds: 0.7, out: "laptop" },
    { seat: "laptop", act: "type", seconds: 8, out: "laptop" },
    ...sip("laptop"),
    { seat: "laptop", act: "type", seconds: 6, out: "laptop" },
    { seat: "laptop", act: "carry", seconds: 0.6, out: "laptop" },
    { seat: "laptop", act: "carry", seconds: 0.8, hold: "laptop", out: "laptop" },
    { seat: "carry", act: "carry", seconds: 1.3, hold: "laptop", out: "keyboard" },
    { seat: "stand", act: "carry", seconds: 1.3, hold: "laptop", out: "keyboard" },
    { seat: "stand", act: "grab", seconds: 0.9, near: "laptop", out: "keyboard" },
    { seat: "code", act: "grab", seconds: 0.9, near: "keyboard", out: "keyboard" },
    { seat: "code", act: "grab", seconds: 0.9, near: "keyboard" },
    { seat: "code", act: "type", seconds: 9 },
    { seat: "visitor", act: "rest", seconds: 6 },
  ],
  busy: [{ seat: "mouse", act: "mouse", seconds: 6 }, { seat: "desk", act: "type", seconds: 7 }],
};

const LAP = new Vector3(0, 0.78, 0.33); // where the laptop is between his two hands
const NAMES: Record<Thing, string> = {
  me: "Me", pc: "My PC", phone: "My phone", coffee: "My coffee", keyboard: "My keyboard", mouse: "My mouse", gamepad: "My gamepad", mousepad: "My mousepad", camera: "My camera", webcam: "My webcam", clawd: "My boi", laptop: "Wish list", awards: "My awards", desk: "My desk", wallet: "Wallet stand",
  wide: "My main monitor", tall: "My second monitor", wideArm: "Main monitor arm", tallArm: "Second monitor arm", speakers: "My speakers", headphones: "My headphones", earbuds: "AirPods Pro 3", figures: "My desk heroes", plant: "My plant", clock: "Aircon remote", echo: "My Echo Dot", lights: "LED strip", chair: "My Sihoo M57", window: "My window", certificates: "School certificates", bible: "My Bible", mastery: "Mastery, by Robert Greene",
  innovation: "Tech-Driven Innovation Award", service: "5 Years of Dedicated Service", excellence: "Technology & Automation Excellence Award", capstone: "Best Capstone Project", techvoc: "Best in Technical-Vocational", academic: "Academic Excellence Award with Honors",
  fan: "My fan", aircon: "My aircon", bedroom: "My bedroom",
  daredevil: "Daredevil", moonknight: "Moon Knight", ironman: "Iron Man", loki: "Loki", mystery: "??",
};
const BEND = 1.5; // the curve of the ultrawide, in metres
/** What of the picture is behind the words of the page, for my boi. */
const PAGE = { wide: [new Box2(new Vector2(-1, -1), new Vector2(-0.38, -0.25)), new Box2(new Vector2(-0.4, -1), new Vector2(0.4, -0.45))], tall: [new Box2(new Vector2(-1, -1), new Vector2(1, -0.1))] };
/** These fill the picture, so my boi may be in front of them. */
const NO_EDGE: string[] = ["desk", "window", "chair", "me", "headphones", "earbuds", "bedroom"];
/** Their boxes are much bigger than they are, or move. */
const SEE_PAST: string[] = ["me", "chair", "awards", "desk", "window", "lights", "mousepad", "clawd", "wide", "wideArm", "tallArm", "fan", "aircon"];
const MY_BOX = new Vector3(0.52, 0.9, 0.46);
const CHAIR_BOX = new Vector3(0.6, 1.2, 0.6);
/** Where his hand goes for each thing, from the middle of its foot. */
const TOUCH: Record<Carried, Vector3> = { cup: new Vector3(0, 0.06, 0), phone: new Vector3(0.02, 0.05, 0.02), laptop: new Vector3(0.15, 0.02, 0.08), keyboard: new Vector3(0.13, 0.03, 0.04) };
/** Where the laptop and the keyboard are while he works on the laptop. */
const OUT: Partial<Record<Carried, Vector3>> = { laptop: new Vector3(-0.275, 0.746, 0.27), keyboard: new Vector3(0.05, 0.744, 0.2) };
const FLAT = new Quaternion();
/** A little hill from 0 to 1 and back, for things that are lifted over others on their way. */
const hill = (t: number) => 4 * t * (1 - t);
const smooth = (from: number, to: number, t: number) => MathUtils.smoothstep(t, from, to);

/** A feed of our own to scroll through, three screens tall. */
const drawFeed = () => picture(484, 3072, (pen, width, height) => {
  pen.fillStyle = "#f4f6f9";
  pen.fillRect(0, 0, width, height);
  const colors = ["#0993e5", "#ffd600", "#d9727a", "#3f9a7c", "#6b4fd8", "#ff8a3d"];
  for (let i = 0; i * 512 < height; i++) {
    const y = i * 512 + 28;
    pen.fillStyle = "#ffffff";
    pen.beginPath();
    pen.roundRect(22, y, width - 44, 480, 34);
    pen.fill();
    pen.fillStyle = colors[i % 6];
    pen.beginPath();
    pen.arc(74, y + 52, 28, 0, Math.PI * 2);
    pen.roundRect(42, y + 100, width - 84, 270, 24);
    pen.fill();
    pen.fillStyle = colors[(i + 1) % 6];
    pen.beginPath();
    pen.arc(140 + i * 40, y + 240, 70, 0, Math.PI * 2);
    pen.fill();
    pen.fillStyle = "#c3ccd6";
    for (const [x, down, long] of [[118, 42, 190], [42, 396, 380], [42, 430, 260]]) {
      pen.beginPath();
      pen.roundRect(x, y + down, long, 18, 9);
      pen.fill();
    }
  }
});

/** An arrow that lies on the curved screen. */
function createPointer() {
  const outline = new Shape([[0, 0], [0, -17], [4.2, -13.2], [7, -19.5], [9.8, -18.3], [7, -12.2], [12.4, -12.2]].map(([x, y]) => new Vector2(x, y)));
  const pointer = new Group();
  const back = new Mesh(new ShapeGeometry(outline), new MeshBasicMaterial({ color: "#10131a" }));
  const front = new Mesh(back.geometry, new MeshBasicMaterial({ color: "#ffffff" }));
  back.scale.setScalar(1.3);
  back.position.set(-1.4, 2.4, -0.6);
  pointer.add(back, front);
  back.raycast = front.raycast = () => {}; // or it floats under the real mouse and takes the click meant for the screen
  pointer.scale.setScalar(0.0016);
  return pointer;
}

/** The four parts of loading, in this order. */
export type LoadStep = "engine" | "pictures" | "things" | "lights";
export type Progress = (step: LoadStep, done: number, total: number, name: string) => void;

export type Home = Awaited<ReturnType<typeof createHome>>;

/** Christian at his desk for the Home page. `small` is for phones. */
export async function createHome(canvas: HTMLCanvasElement, { small, onPick, onHover, onProgress }: { small: boolean; onProgress: Progress; onPick: (pick: Pick) => void; onHover: (name: string | null) => void }) {
  const painting = paintAhead(); // first, so it is done by the time the room is built
  const loader = new TextureLoader();
  const load = async (name: string) => {
    const texture = await loader.loadAsync(`/desk/${name}.webp`);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  };
  let loaded = 0;
  const count = async <T,>(name: string, file: Promise<T>) => {
    const done = await file;
    onProgress("pictures", ++loaded, 5, name);
    return done;
  };
  const [ceiling, tall, lockPaper, startPaper, me] = await Promise.all([
    count("Desktop wallpaper", load("wide")), count("Second wallpaper", load("tall")), count("Lock screen", load("phone-lock")), count("Home screen", load("phone-start")),
    count("My 3D memoji", buildMe()),
  ]);
  await breathe(); // here and below: the page can react between the big pieces of work

  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production"; // reading each shader's log blocks a phone for seconds
  const scene = new Scene();
  scene.background = new Color("#1a120d");
  await breathe();
  const light = lightRoom(scene, renderer, small);
  setLight(null);
  const front = new PointLight("#ffd9b0", 0, 4, 1.4); // his face would be black at night without it
  front.position.set(0.35, 1.7, 2.3);
  scene.add(front);
  await breathe();

  const desktop = createDesktop(ceiling.image as CanvasImageSource);
  await breathe();
  const song = createSongScreens(tall.image as CanvasImageSource);
  const lockScreen = drawLock(lockPaper.image as CanvasImageSource);
  await breathe();
  const startScreen = drawStart(startPaper.image as CanvasImageSource);
  await breathe();
  // The lid is shut until the visitor opens it, so its wallpaper is only fetched then (see `lid` below). Until it arrives nothing is drawn there.
  const laptopPaper = new Image();
  const laptopScreen = drawLaptop(laptopPaper);
  await breathe();
  await painting;
  const later: Late[] = [];
  const items = await furnish(scene, { wide: desktop.texture, tall: song.monitor, laptop: laptopScreen, phone: lockScreen }, (...now) => onProgress("things", ...now), small, later);
  const powered = [items.pc, items.wide, items.tall, items.keyboard];

  /* All that goes up and down with the desk top. */
  const riser = new Group().add(items.mat, items.strip, items.sign, items.wide, items.tall, items.laptop, items.speakerLeft, items.speakerRight, items.clock, items.echo, items.gamepad, items.phoneStand,
    items.keyboard, items.mouse, items.earbuds, items.wallet, items.coffee, items.pc, items.headphones, items.plant, items.figures);
  scene.add(riser);

  /* Him and the chair, which goes where he goes until he stands up. They throw no shadow, so the shadows in the room never have to be drawn again. */
  const seat = new Group().add(me.me);
  me.me.rotation.y = Math.PI;
  for (const one of [seat, items.chair]) one.traverse((part) => { part.castShadow = false; });
  scene.add(seat);

  items.keyboard.position.set(-0.06, items.keyboard.position.y, 0.235); // turned to where he sits
  items.keyboard.rotation.y = -0.3;

  /* The things he can move. They stay in the room and follow his hand. */
  scene.updateMatrixWorld(true);
  const carry = (thing: Object3D) => {
    scene.attach(thing);
    thing.traverse((part) => { part.castShadow = false; });
    return { thing, spot: thing.position.clone(), turn: thing.quaternion.clone(), base: thing.position.clone(), held: 0, out: 0 };
  };
  const carried = { cup: carry(items.coffee.userData.cup), phone: carry(items.phoneStand.userData.phone), laptop: carry(items.laptop.userData.laptop), keyboard: carry(items.keyboard) };
  await breathe();

  let feed: ReturnType<typeof drawFeed> | undefined; // painted when he first scrolls it
  const myFeed = () => {
    if (!feed) (feed = drawFeed()).repeat.y = 1 / 3;
    return feed;
  };
  let glass: MeshPhysicalMaterial | undefined;
  let phoneFace: Mesh | undefined;
  carried.phone.thing.traverse((part) => { if (part instanceof Mesh && part.material instanceof MeshPhysicalMaterial && part.material.emissiveMap) [phoneFace, glass] = [part, part.material]; });
  const lid = { shut: true, now: 0 }; // closed until the visitor opens it
  let flipped = 0; // the screen of the Ace Pro 2: up to the front while it is being looked at
  /* What that screen shows: me at my desk, drawn from where its lens is. Small, and ten times a second is enough. */
  const footage = new WebGLRenderTarget(small ? 384 : 640, small ? 216 : 360, { type: HalfFloatType, samples: 4 });
  const filming = new PerspectiveCamera(36, 16 / 9, 0.1, 12);
  Object.assign(items.camera.userData.view as MeshBasicMaterial, { map: footage.texture });
  const lensSpot = new Vector3();
  let filmed = 0; // when the last picture was taken
  let warm = false, warming = false; // that picture needs shaders of its own, made without holding up the page
  let visitor: { video: HTMLVideoElement; texture: VideoTexture } | null = null; // their own camera, when they allow it
  let watched = 0;
  let inHand = 0; // seconds since he picked the phone up

  /* My phone, seen with my own eyes: it is in front of the desk, in my hand, and he is not in the picture. */
  let pov = 0; // 0 to 1, how far the phone has come to my eyes
  let hand: Object3D | undefined; // shaped when first looked at
  const EYE_LEAN = 0.4; // how far down I look at it
  const povSpot = new Vector3();
  // A sheet of dark glass between my hand and the room: screens ignore the lamps, so turning those down would not dim them.
  const shade = new Mesh(new PlaneGeometry(4, 4), new MeshBasicMaterial({ color: "#000000", transparent: true, depthWrite: false, toneMapped: false }));
  shade.renderOrder = 10;
  shade.raycast = () => {};
  scene.add(shade);
  let dark = false;
  const povTurn = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -EYE_LEAN);

  const screen = items.wide.userData.screen as Mesh;
  const { width: screenWidth, height: screenHeight } = (screen.geometry as PlaneGeometry).parameters;
  const pointer = createPointer();
  screen.parent!.add(pointer);
  /* What the webcam on the monitor sees, laid over the window of the Camera app, curved like the screen. */
  const [spanLeft, spanTop, spanWide, spanTall] = APP_PICTURE;
  const shot = new PlaneGeometry(spanWide * screenWidth, spanTall * screenHeight, 32, 1);
  shot.translate((spanLeft + spanWide / 2 - 0.5) * screenWidth, (0.5 - spanTop - spanTall / 2) * screenHeight, 0);
  for (let i = 0; i < shot.attributes.position.count; i++) {
    const angle = shot.attributes.position.getX(i) / BEND, reach = BEND - 0.001; // under the arrow
    shot.attributes.position.setXYZ(i, reach * Math.sin(angle), shot.attributes.position.getY(i), BEND - reach * Math.cos(angle));
  }
  /* My bedroom. It is fetched and built when something is about to look that way, and hidden from everything else. */
  let bedroom: Bedroom | null = null;
  let building: Promise<void> | undefined;
  let given = -Infinity; // when it last could not be had
  const cooling: Record<Cooler, boolean> = { fan: true, aircon: true };
  const buildBedroom = () => building ??= import("./bedroom").then(async ({ createBedroom }) => {
    await breathe();
    if (stop.signal.aborted) return;
    const made = createBedroom();
    made.visible = false;
    for (const name of ["fan", "aircon"] as const) made.cooling[name].userData.power?.(cooling[name]);
    scene.add(made);
    // Its shaders are made without holding up the page, for the page and for the pictures the cameras take.
    const forPage = renderer.compileAsync(made, camera, scene);
    renderer.setRenderTarget(footage);
    const forCameras = renderer.compileAsync(made, camera, scene);
    renderer.setRenderTarget(null);
    await Promise.all([forPage, forCameras]);
    if (stop.signal.aborted) return;
    made.night(dark);
    for (const name of ["fan", "aircon"] as const) parts[name] = [made.cooling[name]];
    bedroom = made;
  }).catch((error) => {
    console.warn("My bedroom can't be shown.", error);
    building = undefined;
    given = performance.now();
  });
  /** Asked for with every picture, so after a lost connection it waits before it tries again. */
  const wantBedroom = () => { if (!bedroom && performance.now() - given > 10_000) buildBedroom(); };
  const webcamShot = new Mesh(shot, new MeshBasicMaterial());
  webcamShot.raycast = () => {}; // a click goes to the screen under it
  webcamShot.visible = false;
  screen.parent!.add(webcamShot);
  webcamShot.material.map = footage.texture; // one of the two is looked at at a time
  const webcamEye = new PerspectiveCamera(64, (spanWide * screenWidth) / (spanTall * screenHeight), 0.02, 12);
  let unseen = false; // he sits at the desk for the webcam, and is left out of the visitor's own view

  /* Clicks are tested against boxes: testing every triangle would take too long. A box stays empty until its thing is there. */
  const fitted: [Box3, Object3D, number][] = [];
  const fit = (box: Box3, thing: Object3D, around = 0) => {
    fitted.push([box, thing, around]);
    return box.setFromObject(thing).expandByScalar(around);
  };
  const boxes = Object.fromEntries(([
    ["pc", items.pc], ["phone", items.phoneStand], ["coffee", items.coffee], ["keyboard", items.keyboard], ["mouse", items.mouse], ["mousepad", items.mat], ["camera", items.camera], ["webcam", items.wide.userData.webcam], ["gamepad", items.gamepad], ["laptop", items.laptop], ["awards", items.shelf], ["desk", items.desk], ["wallet", items.wallet],
    ["tall", items.tall.userData.panel], ["speakers", items.speakerRight], ["headphones", items.headphones], ["earbuds", items.earbuds], ["figures", items.figures], ["plant", items.plant], ["clock", items.clock], ["echo", items.echo],
  ] as [Thing, Object3D][]).map(([name, item]) => [name, fit(new Box3(), item)])) as Record<Thing, Box3>;
  boxes.coffee.union(new Box3().setFromObject(carried.cup.thing));
  boxes.phone.union(new Box3().setFromObject(carried.phone.thing));
  const books = items.shelf.userData as Record<ReadIt, Book>;
  for (const name of READ_IT) boxes[name] = new Box3().setFromObject(books[name]);
  const plaques = items.shelf.userData.plaques as Record<Plaque, Object3D>;
  for (const name of PLAQUES) boxes[name] = new Box3().setFromObject(plaques[name]);
  // The stack answers as one. The camera looks at the certificates where they end up, side by side.
  const spread = items.shelf.userData.spread as (gap: number, wanted: boolean, jump: boolean) => boolean;
  const school = () => SCHOOL.reduce((box, name) => box.union(new Box3().setFromObject(plaques[name as Plaque])), new Box3());
  boxes.certificates = school();
  spread(0, true, true);
  const spreadBox = school();
  for (const name of SCHOOL) boxes[name as Plaque] = new Box3().setFromObject(plaques[name as Plaque]);
  spread(0, false, true);
  const [daredevil, moonknight, loki, ironman, mystery] = items.figures.userData.each as Object3D[]; // as they stand, from left to right
  const heroes: Record<Hero, Object3D> = { daredevil, moonknight, ironman, loki, mystery };
  for (const name of HEROES) boxes[name] = new Box3().setFromObject(heroes[name]);
  boxes.window = WINDOW_BOX;
  Object.assign(boxes, COOLING_BOX);
  boxes.me = new Box3();
  boxes.chair = new Box3();
  boxes.clawd = new Box3(); // after his own box: he may sit on his shoulder
  boxes.webcam.min.y = boxes.webcam.max.y - 0.045; // without its cable
  boxes.webcam.max.x = boxes.webcam.min.x + 0.085;
  // A click on the main screen opens my desktop; its back and bezel answer as the monitor.
  boxes.wide = new Box3().setFromObject(items.wide.userData.panel);
  const targets = Object.entries(boxes) as [Thing, Box3][];
  targets.push(["speakers", fit(new Box3(), items.speakerLeft)]);
  /* The arms and the light strip are thin and their boxes mostly air, so a hit has to touch the metal, with no screen in front of it. */
  const arms: Partial<Record<Thing, Object3D>> = { wideArm: items.wide.userData.arm, tallArm: items.tall.userData.arm, lights: items.strip.userData.grip };
  const panels: Object3D[] = [items.wide.userData.panel, items.tall.userData.panel];
  const shaped: Partial<Record<Thing, Object3D>> = { wide: panels[0], tall: panels[1] };
  for (const [name, arm] of Object.entries(arms) as [Thing, Object3D][]) targets.push([name, (boxes[name] = new Box3().setFromObject(arm))]);
  // Small things are hard to hit, so they answer a little around them too.
  const margin = small ? 0.03 : 0.015;
  for (const name of ["mouse", "gamepad", "clock", "echo", "earbuds", "wallet"] as const) targets.push([name, fit(new Box3(), items[name], margin)]);
  targets.push(["webcam", boxes.webcam.clone().expandByScalar(margin)]);
  /** The buttons that move the desk, at its right front corner. */
  const buttons = new Box3().setFromObject(items.desk.userData.panel).expandByScalar(small ? 0.045 : 0.03);
  /** The power button on the PC case. */
  const powerKey = new Box3().setFromObject(items.pc.userData.button).expandByScalar(small ? 0.028 : 0.018);
  const onDesk = [buttons, powerKey, ...targets.filter(([name]) => !["me", "desk", "laptop", "keyboard", ...STAYS_LOW].includes(name)).map(([, box]) => box)];

  await breathe();

  /* My boi. He jumps from one place to the next by himself. */
  const boi = createClawd();
  scene.add(boi.thing, boi.shade, boi.bubble);
  await breathe();
  const rim = new Box3().setFromObject(screen);
  /** Where he can stand. `most` is how tall he fits there, in metres. On an edge his feet stay in line with it, `turn`, and only the rest of him turns to the visitor. */
  type Perch = { at: (to: Vector3) => Vector3; most: number; stance: number; turn?: number; flat?: true; /** Sideways, where it slopes. */ slope?: number };
  const PERCHES: Record<string, Perch> = {
    monitor: { at: (to) => to.set(0.285, 1.249 + rise, -0.108), most: 0.15, stance: 0.05, turn: -0.19 },
    corner: { at: (to) => to.set(0.145, 1.249 + rise, -0.122), most: 0.13, stance: 0.05, turn: -0.1 },
    pc: { at: (to) => to.set(0.735, 1.151 + rise, 0.245), most: 0.14, stance: 0.5, turn: 0, flat: true },
    desk: { at: (to) => to.set(0.62, 0.74 + rise, 0.335), most: 0.13, stance: 1, flat: true },
    shoulder: {
      at: (to) => {
        seat.worldToLocal(me.shoulder(to));
        // On his shoulder, or on his raised arm while he flexes.
        to.x += Math.sign(to.x) * (-0.016 + flex * me.perch[0]);
        to.y += -0.037 + flex * me.perch[1];
        return seat.localToWorld(to);
      }, most: 0.07, stance: 0.5, slope: -0.24,
    },
    book: {
      at: (to) => {
        const book = books[read];
        const { foot } = book.userData;
        // On the empty part of the page. On a phone the card covers that, so there he stands on the top edge and looks down.
        if (shape < 1) return book.localToWorld(to.set(foot.x * 0.28, foot.y, -foot.z));
        book.localToWorld(to.copy(foot).setZ(foot.z * 0.86)).z += 0.026; // his back stays out of the page
        return to;
      }, most: 0.043, stance: 0.05, turn: 0,
    },
  };
  let read: ReadIt = "bible"; // the last one that was open
  let look: Look = "curious";
  let reads = false; // dressed for that book
  let flex = 0; // from 0 to 1, he flexes together with me
  /** `check`: the picture has changed, so he may have to step aside. */
  const roam = { on: "monitor", from: new Vector3(), flight: 1, wait: 9, size: 0, check: false };
  /** What he says about the app that is open. `greets`: he still has to say it. `talks`: for how many more seconds. */
  const line = () => (view === "screen" && shown && shown in APPS && APPS[shown as AppId].says) || null;
  const chat = { greets: false, talks: 0 };
  const probe = new PerspectiveCamera(); // the camera at the end of its way
  const [mySpot, myRoom] = [new Vector3(), new Box3()];
  const [signBox, myBig] = [new Box3(), new Box3()];
  /** Part of the picture's height that he takes, whatever the camera shows. In his own picture the camera comes to him instead. */
  const sizeOn = (name: string) => {
    const { at, most } = PERCHES[name];
    if (view === "clawd") return Math.min(most, 0.11);
    if (name === "book") return most;
    const share = view === "home" || (view === "screen" && shape < 1) ? 0.07 : view === "screen" ? 0.085 : 0.115; // little room above the monitor
    return Math.min(most, share * 2 * at(mySpot).distanceTo(aim.from) * Math.tan((aim.fov * Math.PI) / 360));
  };
  /** The part of the picture that a box covers, from -1 to 1. */
  const covers = ({ min, max }: Box3) => {
    const area = new Box2();
    for (let i = 0; i < 8; i++) {
      const { x, y } = mySpot.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).project(probe);
      area.expandByPoint(new Vector2(x, y));
    }
    return area;
  };
  /** 3: he has to be there. 2: he is well in the picture there and hides nothing. 1: he is out of the picture. 0: neither. */
  const fits = (name: string) => {
    if (name === "book") return view === read && books[read].userData.out > 0.6 ? 3 : -1;
    if (name === "shoulder") return (view === "me" || view === wearing) && ["rest", "think", "flex"].includes(PLANS[plan][step].act) ? 3 : 0;
    if (name === "corner" && line()) return 3; // he comes to have a look at the app
    if (name === "pc" && view === "pc") return 3; // on top of it, by the power button he guards
    const size = sizeOn(name);
    PERCHES[name].at(mySpot);
    myRoom.min.set(mySpot.x - size * 0.65, mySpot.y, mySpot.z - size * 0.4);
    myRoom.max.set(mySpot.x + size * 0.65, mySpot.y + size * 1.4, mySpot.z + size * 0.4);
    if (myRoom.getCenter(mySpot).applyMatrix4(probe.matrixWorldInverse).z > -0.1) return 1; // behind the camera
    const area = covers(myRoom);
    if (area.max.x < -1 || area.min.x > 1 || area.max.y < -1 || area.min.y > 1) return view === "home" ? 0 : 1;
    if (area.min.x < -0.97 || area.max.x > 0.97 || area.min.y < -0.97 || area.max.y > 0.88) return 0;
    if ((shape < 1 ? PAGE.tall : PAGE.wide).some((words) => words.intersectsBox(area))) return 0;
    const shown = view === "home" ? signBox : view === "screen" || view === "work" ? myBig.copy(rim).translate(mySpot.set(0, rise, 0)) : NO_EDGE.includes(view) ? null : boxes[view as Thing];
    if (view === "home") {
      if (name === "corner" && shape >= 1) return 0; // his hat would be over the name; on the monitor it goes between the two words
      area.max.y -= (area.max.y - area.min.y) * 0.27; // without the hat
    }
    if (shown && covers(shown).intersectsBox(area)) return 0;
    // Nothing may stand in front of him.
    const { min, max } = myRoom;
    for (const [x, y] of [[min.x, 0.55], [max.x, 0.55], [(min.x + max.x) / 2, 0.55], [(min.x + max.x) / 2, 0.15]]) {
      const ray = new Ray(probe.position.clone(), mySpot.set(x, min.y + size * y, max.z).sub(probe.position).normalize());
      const far = mySpot.set(x, min.y + size * y, max.z).distanceTo(probe.position);
      if (Object.entries(boxes).some(([other, box]) => !SEE_PAST.includes(other) && (ray.intersectBox(box, mySpot)?.distanceTo(probe.position) ?? Infinity) < far - 0.03)) return 0;
    }
    return 2;
  };
  /** He goes to a better place, or with `anyway` to any other good one. */
  const hop = (anyway = false) => {
    probe.position.copy(aim.from);
    probe.fov = aim.fov;
    probe.setViewOffset(shape, 1, -shape * aim.aside, aim.up, shape, 1);
    probe.lookAt(aim.to);
    probe.updateMatrixWorld();
    signBox.setFromObject(items.sign);
    signBox.min.y += (signBox.max.y - signBox.min.y) * 0.2; // only the "g" goes lower, and he stays clear of it
    const names = Object.keys(PERCHES);
    const good = view === "clawd" ? names.map((name) => (name === "book" ? -1 : 2)) : names.map(fits);
    const now = good[names.indexOf(roam.on)];
    const top = Math.max(...good);
    roam.wait = 9 + Math.random() * 6;
    if (!anyway && now === top) return;
    const others = names.filter((name, i) => name !== roam.on && good[i] === top);
    if (!others.length) return;
    roam.from.copy(boi.thing.position);
    Object.assign(roam, { on: others[Math.floor(Math.random() * others.length)], flight: last < 0 ? 1 : 0 });
  };

  const camera = new PerspectiveCamera(34, 1, 0.05, 20);
  const lens = { from: new Vector3(), to: new Vector3(), fov: 34, aside: 0, up: 0 };
  const aim = { from: new Vector3(), to: new Vector3(), fov: 34, aside: 0, up: 0 };
  const orbit = { yaw: 0, pitch: 0 }; // how far the visitor has turned the thing in the picture
  /* In the full screen the visitor moves the camera: `steer` is there while that is open, and `own` is true from their first move until something flies the camera again. */
  let steer: Free | null = null;
  let steering = false, own = false;
  let glance: Thing | null = null; // a short look at something else, after which the camera goes back to the open view
  let glancing = 0; // seconds left of it
  const [sight, sightTurn] = [new Frustum(), new Matrix4()];
  let turning = false; // the camera turns round, to my bedroom or back
  let view: View = "home";
  let wearing: Wearable | null = null;
  let shape = WIDE;
  let standing = false;
  let raised = 0; // how far the desk is on its way up, 0 to 1
  let rise = 0; // the same in metres, with a soft start and stop
  const high = new Vector3();
  /* The page's own music player lies on the glass of the open screen, so it can be read, scrolled and used with the keyboard. */
  let player: HTMLElement | null = null;
  const roomy = window.matchMedia("(min-width: 64rem) and (min-aspect-ratio: 1/1)"); // as in the CSS of .app: on anything smaller the player is in the card
  const pinned = () => player !== null && roomy.matches;
  /** Straight at the music window on the upright monitor, as big as fits between the card, the video and the question box. */
  const faceTall = () => {
    const { clientWidth: across, clientHeight: down } = canvas;
    const glassFace = items.tall.userData.screen;
    const { width, height } = (glassFace.geometry as PlaneGeometry).parameters;
    const [x, y, w, h] = MUSIC_WINDOW;
    const from = 48 + Math.min(400, (across - 96 - MathUtils.clamp(across * 0.36, 288, 640)) / 2), to = across - 244;
    const tall = Math.min(down - 176, ((to - from) * h * height) / (w * width));
    aim.fov = 34;
    aim.aside = (from + to) / 2 / across - 0.5;
    aim.up = 12 / down;
    glassFace.updateWorldMatrix(true, false);
    glassFace.localToWorld(aim.to.set((x + w / 2 - 0.5) * width, (0.5 - y - h / 2) * height, 0));
    aim.from.set(0, 0, 1).transformDirection(glassFace.matrixWorld).multiplyScalar((h * height * down) / tall / 2 / Math.tan((17 * Math.PI) / 180)).add(aim.to);
  };
  /** Straight at the phone in my hand. */
  const facePhone = () => {
    const { clientWidth: across, clientHeight: down } = canvas;
    const upright = shape < 1;
    povSpot.set(-0.1, 1.02 + rise, 0.5);
    aim.to.set(0, upright ? 0.066 : 0.08, 0).applyQuaternion(povTurn).add(povSpot); // upright, a little under its middle, for the hand
    aim.from.set(0, 0, upright ? 0.84 : 0.34).applyQuaternion(povTurn).add(aim.to);
    aim.fov = 34;
    aim.up = upright ? 0.22 : 0.015; // between the header and its card
    aim.aside = upright ? 0 : pinned() ? Math.min(ASIDE, (across - 236 - down * 0.19) / across - 0.5) : ASIDE; // its right edge stays clear of the video
  };
  let reaching = false; // he flexes with one arm to the sky
  const pose = (view: View) => {
    if (view === "phone") return facePhone();
    if (view === "tall" && pinned()) return faceTall();
    const upright = shape < 1;
    aim.aside = upright || view === "home" || view === "computer" || view === "work" || view === "screen" || view === "sulk" ? 0 : ASIDE;
    // On a phone the PC and the laptop sit lower, or my boi on the one and the screen of the other are under the header.
    aim.up = upright ? (view === "home" ? 0.14 : view === "pc" || view === "laptop" || view === "computer" ? 0.07 : 0.17) : view === "home" ? 0 : view === "screen" || view === "computer" ? 0.08 : 0.015; // the chips are under the computer
    const place = view === wearing ? SONG_VIEW : VIEWS[view];
    if (place) {
      const [from, to] = place[upright ? 1 : 0];
      let fov = place[upright ? 1 : 0][2];
      aim.from.set(...from);
      aim.to.set(...to);
      if (rise && STANDING[view] !== place && view !== wearing) {
        const [up, down, wide] = STANDING[view]![upright ? 1 : 0];
        aim.from.lerp(high.set(...up), rise / SIT);
        aim.to.lerp(high.set(...down), rise / SIT);
        fov += ((wide - fov) * rise) / SIT;
      } else if (!STAYS_LOW.includes(view)) {
        aim.from.y += rise;
        aim.to.y += rise;
      }
      if (reaching && view === "me") {
        aim.to.y += upright ? 0.17 : 0.09;
        if (upright) aim.to.x -= 0.07;
        fov += upright ? 11 : 4;
      }
      const narrow = upright || view === "home" || view === "window" ? Math.min(1, (upright ? TALL : WIDE) / shape) : 1; // close-ups keep their full height on very wide screens; the window would be lost among the desk
      // The whole computer also has to fit across the narrowest phones.
      const across = view === "computer" && upright ? TALL / shape : narrow;
      aim.fov = (Math.atan(Math.tan((fov * Math.PI) / 360) * across) * 360) / Math.PI;
      if (steering && view === "home") aim.up = 0; // no header and no words around it there
      return;
    }
    const box = view === "certificates" ? spreadBox : boxes[view as Thing];
    aim.fov = ([...PLAQUES, ...HEROES] as string[]).includes(view) ? 20 : 34; // from further away, the one next to it does not look bigger
    const half = Math.atan(Math.tan((aim.fov * Math.PI) / 360) * Math.min(1, shape * (1 - 2 * aim.aside)));
    box.getCenter(aim.to);
    const far = Math.max(0.3, (box.getSize(aim.from).length() / 2 / Math.sin(half)) * (view === "clawd" ? 1.2 : 1.05)); // my boi may wear a hat
    aim.from.set(...(ANGLES[view as Thing] ?? [0.15, 0.4, 1])).setLength(far).add(aim.to);
    // On a phone the glass of the PC is between that side and the speaker: seen from the screens' side, and small enough to sit above the card.
    if (view === "speakers" && upright) { aim.from.set(-0.15, 0.45, 1).setLength(far * 1.45).add(aim.to); aim.up = 0.28; }
  };
  const frame = () => {
    pose(glance ?? view);
    if (view !== "phone" && !(view === "tall" && pinned())) steer?.fit(aim); // some views stand behind a wall, which only shows in the full screen
  };
  const settle = () => {
    lens.from.copy(aim.from);
    lens.to.copy(aim.to);
    Object.assign(lens, { fov: aim.fov, aside: aim.aside, up: aim.up });
  };
  frame();
  settle();

  let plan: keyof typeof PLANS = "idle";
  let step = 0;
  let left = PLANS.idle[0].seconds;
  let on = true;
  let shown: Open = "code";
  let last = -1;
  let nextKey = 0;
  let bootLeft = 0;
  let afterBoot: Open = "code";
  const cursor = { x: 0, y: 0 };
  let overScreen: Vector2 | null = null;
  const place = { x: SEATS.code[0] as number, z: SEATS.code[1] as number, turn: SEATS.code[2] as number };
  const [spot, handTurn, around, aimed] = [new Vector3(), new Quaternion(), new Spherical(), new Spherical()];
  const goal = new Vector3();
  const myBox = new Vector3();
  let sipped = false; // this time round

  /** The desk comes down while the camera is looked at: raised, its upright monitor stands in the way. */
  const deskUp = () => standing && view !== "camera";

  /** Puts the desk, all that is on it, the light and him this high. */
  let drawn = 0; // when the shadows were last drawn again
  const lift = (next: number) => {
    raised = next;
    const more = SIT * smooth(0, 1, next) - rise;
    rise += more;
    items.desk.userData.lift(rise);
    riser.position.y = rise;
    for (const { min, max } of onDesk) {
      min.y += more;
      max.y += more;
    }
    boxes.desk.setFromObject(items.desk);
    light.rise(rise);
    me.stand(smooth(0, 1, next));
    if (last - drawn > 0.12 || next === Number(deskUp())) {
      drawn = last;
      renderer.shadowMap.needsUpdate = true;
    }
    frame();
  };

  let minute = Math.floor(Date.now() / 60000);
  /** Keeps the clocks on the screens right. The Lasco remote does the same for itself. */
  const tellTime = () => {
    const now = Math.floor(Date.now() / 60000);
    if (now === minute) return;
    minute = now;
    desktop.redraw();
    for (const page of [laptopScreen, lockScreen, startScreen]) page.userData.redraw();
  };

  /** Makes room in the picture for a raised arm, or takes it back. */
  const reach = (now: boolean) => {
    if (now === reaching) return;
    reaching = now;
    frame();
  };
  const start = (next: keyof typeof PLANS) => {
    plan = next;
    step = 0;
    left = PLANS[next][0].seconds;
    reach(next === "flex" && me.flexAnew());
  };

  /** Lays the player over the glass. The camera looks straight at it, so two corners say it all. */
  const pin = () => {
    if (!player) return;
    const face = view === "tall" ? (items.tall.userData.screen as Mesh) : pov > 0.99 ? phoneFace : undefined;
    const ready = face && (on || view !== "tall") && pinned() && lens.from.distanceTo(aim.from) + lens.to.distanceTo(aim.to) < 0.004;
    player.style.visibility = ready ? "visible" : "hidden";
    player.style.opacity = ready ? "1" : "0";
    if (!ready) return;
    if (!face.geometry.boundingBox) face.geometry.computeBoundingBox();
    const { min, max } = face.geometry.boundingBox!;
    const [x, y, w, h] = view === "tall" ? MUSIC_WINDOW : [0, 0, 1, 1];
    const corner = (u: number, v: number) => face.localToWorld(spot.set(min.x + (max.x - min.x) * u, max.y - (max.y - min.y) * v, max.z)).project(camera).toArray();
    face.updateWorldMatrix(true, false);
    camera.updateMatrixWorld();
    const [left, top] = corner(x, y);
    const [right, bottom] = corner(x + w, y + h);
    const { clientWidth, clientHeight } = canvas;
    Object.assign(player.style, {
      left: `${((left + 1) / 2) * clientWidth}px`, top: `${((1 - top) / 2) * clientHeight}px`,
      width: `${((right - left) / 2) * clientWidth}px`, height: `${((top - bottom) / 2) * clientHeight}px`,
    });
  };

  /** Moves everything on by the time since the last call. `jump` puts it where it is going at once. */
  const update = (seconds: number, jump = false) => {
    const gap = last < 0 ? 0 : Math.min(0.1, Math.max(0, seconds - last));
    last = seconds;
    const moving = raised !== Number(deskUp());
    if (!moving && !(view === "phone" && PLANS[plan][step].act === "phone")) left -= gap; // he holds the phone still for as long as the visitor looks at it
    const peeking = on && view === "screen" && desktop.looking(); // the webcam films me at work
    if (peeking && plan !== "webcam") start("webcam");
    if (left <= 0) {
      // With the lid closed he leaves the laptop alone: what needs it, or the keyboard out of its way, is left out.
      while (lid.shut && ((next) => next && (next.out || next.near === "keyboard" || next.near === "laptop"))(PLANS[plan][step + 1])) step++;
      if (step + 1 < PLANS[plan].length) {
        left = PLANS[plan][++step].seconds;
        reach(false);
      }
      else start(peeking ? "webcam" : view === "camera" ? "film" : view === "home" ? "idle" : view === "phone" ? "phone" : view === "me" || view === wearing || (view === "clawd" && roam.on === "shoulder") ? "greet" : "busy");
    }
    const planned = PLANS[plan][step];
    const away = !peeking && !STAYS.includes(view) && !(view === "clawd" && roam.on === "shoulder") && view !== wearing && planned.act !== "drink" && !planned.hold; // he would block the view
    // Away from the desk, and while it moves, his hands have nothing to work on.
    const now: Step = BEHIND.includes(glance ?? view) ? { seat: moving ? "visitor" : "behind", act: "rest", seconds: 0 } : away || moving ? { seat: away ? "aside" : "visitor", act: "rest", seconds: 0 }
      : view === "phone" && planned.act === "phone" ? { ...planned, seat: "visitor", act: "show" } : planned;
    const ease = (speed: number) => (jump ? 1 : 1 - Math.exp(-gap * speed));

    const [x, z, turn] = SEATS[now.seat];
    const [stepX, stepZ] = [(x - place.x) * ease(4), (z - place.z) * ease(4)];
    place.x += stepX;
    place.z += stepZ;
    const swing = turn - place.turn;
    const turned = (swing - Math.PI * 2 * Math.round(swing / (Math.PI * 2))) * ease(now.act === "sulk" ? 1.3 : 4); // the short way round
    place.turn += turned;
    me.walk(Math.hypot(stepX, stepZ) + Math.abs(turned) * 0.12);
    // The desk waits until he is clear of it.
    if (moving && Math.hypot(x - place.x, z - place.z) < 0.06) lift(deskUp() ? Math.min(1, raised + gap / 3.6) : Math.max(0, raised - gap / 3.6));
    seat.position.set(place.x, 0, place.z);
    seat.rotation.y = place.turn;
    seat.updateMatrixWorld(true);
    boxes.me.setFromCenterAndSize(spot.set(place.x, 1.02, place.z), myBox.copy(MY_BOX).setY(MY_BOX.y + rise * 2));
    // His chair is pushed back while he gets up, and then rolls to the side.
    seat.localToWorld(items.chair.position.set(0, 0, 0.1 - 0.08 * smooth(0.6, 0.9, place.z) + 0.18 * smooth(0.2, 0.6, raised))); // at the desk its armrests need the room
    const parked = smooth(0.6, 1, raised);
    items.chair.position.lerp(spot.set(PARKED[0], 0, PARKED[1]), parked);
    const spin = PARKED[2] - place.turn;
    items.chair.rotation.y = place.turn + (spin - Math.PI * 2 * Math.round(spin / (Math.PI * 2))) * parked;
    boxes.chair.setFromCenterAndSize(spot.copy(items.chair.position).setY(CHAIR_BOX.y / 2), CHAIR_BOX);
    if (view === "chair") frame(); // it rolls

    if (now.near) me.reach(me.me.worldToLocal(spot.copy(goal.lerp(spot.copy(carried[now.near].base).add(TOUCH[now.near]), ease(9)))), now.near !== "cup" ? null : now.hold ? "closed" : "open");
    else me.hands[0].localToWorld(goal.copy(GRIP.cup)); // the next reach starts from his hand, so it never jerks
    me.act(now.act);
    me.watch(peeking ? boxes.wide.getCenter(lensSpot) : view === "camera" ? items.camera.userData.camera.getWorldPosition(lensSpot).setY(lensSpot.y + 0.106) : jump ? aim.from : camera.position);
    me.update(jump ? seconds + 1 : seconds, jump, cursor);
    seat.updateMatrixWorld(true);

    if (!moving && roam.flight >= 1) {
      if ((roam.wait -= gap) <= 0 && view !== "clawd") hop(["home", "work", "me"].includes(view));
      else if (roam.check || (view !== "clawd" && ["shoulder", "book"].some((name) => (roam.on === name) !== (fits(name) > 0)))) hop();
      roam.check = false;
    }
    roam.flight = jump ? 1 : Math.min(1, roam.flight + gap / 1.1);
    if (chat.greets && line() && roam.on === "corner" && roam.flight >= 1) {
      boi.say(line(), shown === "Claude" ? "happy" : "sulky", seconds);
      Object.assign(chat, { greets: false, talks: 5 });
    }
    if (chat.talks > 0 && ((chat.talks -= gap) <= 0 || !line())) {
      chat.talks = 0;
      boi.say(null);
    }
    const { thing: boiThing } = boi;
    if ((view === "bible" || view === "mastery") && roam.on !== "book") read = view; // he first leaves the book he is on
    if (reads !== (roam.on === "book")) {
      reads = !reads;
      boi.dress(reads ? read : look, seconds);
    }
    flex += (Number(now.act === "flex") - flex) * ease(6);
    const perch = PERCHES[roam.on];
    const boiGoal = sizeOn(roam.on);
    roam.size += (boiGoal - roam.size) * (roam.size ? ease(4) : 1);
    boi.size(roam.size);
    const landing = perch.at(spot);
    boiThing.position.lerpVectors(roam.from, landing, smooth(0, 1, roam.flight)).y += hill(roam.flight) * (0.04 + 0.2 * Math.min(1, roam.from.distanceTo(landing)));
    const toCamera = Math.atan2(camera.position.x - boiThing.position.x, camera.position.z - boiThing.position.z);
    const facing = (perch.turn ?? toCamera) - boiThing.rotation.y;
    boiThing.rotation.y += Math.atan2(Math.sin(facing), Math.cos(facing)) * ease(5);
    boiThing.rotation.z += ((perch.slope ?? 0) * (1 - flex * me.perch[1] * 33) * Math.floor(roam.flight) - boiThing.rotation.z) * ease(6);
    boiThing.rotation.x += ((roam.on === "book" && shape >= 1 ? -0.4 : 0) - boiThing.rotation.x) * ease(5); // he leans back like the page, so his face shows from above
    const gaze = roam.on === "book" ? 0 : toCamera - boiThing.rotation.y; // there he looks at the page
    boi.update(seconds, roam.flight < 1 ? roam.flight : 0, MathUtils.clamp(Math.atan2(Math.sin(gaze), Math.cos(gaze)), -0.6, 0.6), perch.stance, flex, me.flexed);
    boi.shade.visible = roam.flight >= 1 && !!perch.flat;
    boi.shade.position.copy(boiThing.position).y += 0.001;
    boi.shade.scale.setScalar(roam.size * 1.7);
    boxes.clawd.setFromCenterAndSize(spot.copy(boiThing.position).setY(boiThing.position.y + roam.size * 0.62), myBox.set(1.35, 1.24, 0.8).multiplyScalar(roam.size));
    if (view === "clawd") frame();

    for (const [name, item] of Object.entries(carried) as [Carried, (typeof carried)[Carried]][]) {
      item.held += ((now.hold === name ? 1 : 0) - item.held) * ease(name === "laptop" ? 5 : 9);
      item.out += ((now.out === name || (now.out && name === "keyboard") ? 1 : 0) - item.out) * ease(5);
      if (item.held < 0.001) item.held = 0;
      if (item.out < 0.001) item.out = 0;
      item.base.lerpVectors(item.spot, OUT[name] ?? item.spot, item.out);
      item.base.y += rise;
      (name === "phone" || name === "cup" ? me.hands[0] : seat).getWorldQuaternion(handTurn);
      if (name === "laptop") {
        item.base.y += hill(item.out) * 0.1; // over its stand
        me.me.localToWorld(spot.copy(LAP)).y += rise;
      } else me.hands[0].localToWorld(spot.copy(GRIP[name as keyof typeof GRIP] ?? spot.set(0, 0, 0)));
      if (name === "cup") spot.addScaledVector(high.set(0, 1, 0).applyQuaternion(handTurn.multiply(HELD)), -0.06);
      if (name === "phone") handTurn.multiply(UPRIGHT);
      item.thing.position.lerpVectors(item.base, spot, item.held);
      if (name === "laptop") item.thing.position.y += hill(item.held) * 0.04;
      item.thing.quaternion.slerpQuaternions(item.turn, FLAT, item.out);
      item.thing.quaternion.slerp(handTurn, item.held);
    }
    pov += (Number(view === "phone") - pov) * ease(6);
    if (pov < 0.001) pov = 0;
    if (view === "phone" && !hand) carried.phone.thing.add((hand = createHand(small ? 3.5 : 2.5)));
    povSpot.set(-0.1, 1.02 + rise, 0.5);
    carried.phone.thing.position.lerp(povSpot, pov);
    carried.phone.thing.quaternion.slerp(povTurn, pov);
    if (hand) hand.visible = pov > 0.6;
    // Looking out of the window on a wide screen, he would sit right in front of the camera.
    const gone = view === "window" && shape >= 1;
    const within = own && [boxes.me, boxes.chair].some((box) => box.containsPoint(camera.position)); // he rolled to where the visitor is
    me.me.visible = items.chair.visible = pov < 0.5 && !gone && !within;
    boi.thing.visible = pov < 0.5 && !(gone && roam.on === "shoulder");
    for (const item of Object.values(carried)) item.thing.visible = !(gone && item.held > 0.01); // or what he holds hangs in the air
    if (pov) boi.shade.visible = false;
    shade.visible = pov > 0;
    shade.material.opacity = pov * (dark ? 0.6 : 0.68);
    shade.position.set(0, 0, -0.075).applyQuaternion(povTurn).add(povSpot); // just behind my arm
    if (spread(gap, SPREAD.includes(view), jump)) renderer.shadowMap.needsUpdate = true;
    for (const name of READ_IT) {
      const other = books[name === "bible" ? "mastery" : "bible"].userData;
      // One at a time: a book waits until the other one is back in its place.
      if (books[name].userData.move(gap, view === name && (jump || !other.out), jump)) renderer.shadowMap.needsUpdate = true;
      boxes[name].setFromObject(books[name]);
    }
    if (now.act !== "drink") sipped = false;
    else if (!sipped && planned.seconds - left > 1.2) { // the straw is in his mouth
      sipped = true;
      items.coffee.userData.sip();
    }
    items.coffee.userData.pour(gap, !carried.cup.held);
    // He opens it before he takes it.
    const shut = Number(lid.shut && !carried.laptop.held && !carried.laptop.out && now.near !== "laptop");
    if (lid.now !== shut) {
      lid.now = jump ? shut : MathUtils.clamp(lid.now + Math.sign(shut - lid.now) * gap * 1.6, 0, 1);
      items.laptop.userData.lid(smooth(0, 1, lid.now)); // it throws no shadow, see `carry`
    }
    const up = Number(view === "camera");
    if (flipped !== up) {
      flipped = jump || prefersReducedMotion() ? up : MathUtils.clamp(flipped + Math.sign(up - flipped) * gap * 1.4, 0, 1);
      items.camera.userData.flip(smooth(0, 1, flipped));
      if (flipped === up) renderer.shadowMap.needsUpdate = true;
    }
    boxes.laptop.setFromObject(carried.laptop.thing);
    boxes.keyboard.setFromObject(carried.keyboard.thing);
    if (glass) {
      inHand = carried.phone.held > 0.5 ? inHand + gap : 0;
      glass.emissiveMap = song.on ? song.phone : view === "phone" ? startScreen : !inHand ? lockScreen : inHand < 5 ? startScreen : myFeed();
      // one flick for each move of his thumb
      const flick = (seconds * 4) / (Math.PI * 2);
      if (feed) feed.offset.y = 2 / 3 - (((Math.floor(flick) + Math.min(1, (flick % 1) * 2.5)) * 0.11) % (2 / 3));
    }

    if (bootLeft > 0 && (bootLeft -= gap) <= 0) desktop.open(afterBoot);
    if (on && now.act === "type" && now.out !== "laptop" && seconds > nextKey) {
      nextKey = seconds + (small ? 0.3 : 0.16);
      desktop.type();
    }
    // The arrow follows the visitor's mouse, or wanders while he works alone.
    const u = overScreen?.x ?? 0.5 + (now.act === "mouse" ? Math.sin(seconds * 0.9) * 0.3 : cursor.x * 0.4);
    const v = overScreen?.y ?? 0.5 + (now.act === "mouse" ? Math.sin(seconds * 1.4) * 0.25 : -cursor.y * 0.35);
    const angle = ((u - 0.5) * screenWidth) / BEND;
    pointer.position.set(Math.sin(angle) * (BEND - 0.004), (v - 0.5) * screenHeight, BEND - Math.cos(angle) * (BEND - 0.004));
    pointer.rotation.y = -angle;
    pointer.visible = on && bootLeft <= 0;

    if (steer) steer.controls.enabled = view !== "phone" && !packing; // the phone is held to the eyes, and a finger moves the bag
    if (glance && (glancing -= gap) <= 0) {
      glance = null;
      frame();
    }
    if (own && steer) steer.move(lens.from, lens.to);
    else {
      const glide = steering && prefersReducedMotion() ? 1 : ease(3.2);
      // Half a turn: straight from one point to the other, the camera would dive at the floor. It turns like a head instead.
      if (!jump && glide < 1 && spot.subVectors(lens.from, lens.to).dot(high.subVectors(aim.from, aim.to)) < 0) turning = true;
      if (turning) {
        around.setFromVector3(spot.subVectors(lens.from, lens.to));
        const goal = aimed.setFromVector3(high.subVectors(aim.from, aim.to));
        const way = Math.atan2(Math.sin(goal.theta - around.theta), Math.cos(goal.theta - around.theta));
        around.theta += MathUtils.clamp(way * glide, -2.6 * gap, 2.6 * gap);
        around.phi += (goal.phi - around.phi) * glide;
        around.radius += (goal.radius - around.radius) * glide;
        lens.from.lerp(aim.from, glide);
        lens.to.copy(lens.from).sub(spot.setFromSpherical(around));
        turning = Math.abs(way) > 0.02;
      } else {
        lens.from.lerp(aim.from, glide);
        lens.to.lerp(aim.to, glide);
      }
      lens.fov += (aim.fov - lens.fov) * glide;
      lens.aside += (aim.aside - lens.aside) * glide;
      lens.up += (aim.up - lens.up) * glide;
    }
    if (pinned()) Object.assign(orbit, { yaw: 0, pitch: 0 }); // the player can't turn with it
    spot.subVectors(lens.from, lens.to);
    around.setFromVector3(spot);
    around.theta += orbit.yaw;
    if (!own) around.phi = Math.min(1.5, Math.max(0.35, around.phi + orbit.pitch));
    camera.position.setFromSpherical(around).add(lens.to);
    if (!small && !jump && !own && view === "home") camera.position.x += cursor.x * 0.04;
    camera.setViewOffset(shape, 1, -shape * lens.aside, lens.up, shape, 1); // this also sets the aspect
    camera.fov = lens.fov;
    camera.lookAt(lens.to);
    camera.updateProjectionMatrix();
    pin();
  };

  /* What lights up under the mouse. */
  const highlight = createHighlight(renderer, scene, camera);
  const parts: Record<Thing | "screen" | "lift" | "power", Object3D[]> = {
    me: [me.me], chair: [items.chair], pc: [items.pc], phone: [items.phoneStand, carried.phone.thing], coffee: [items.coffee, carried.cup.thing], keyboard: [items.keyboard], mouse: [items.mouse], mousepad: [items.mat], camera: [items.camera], webcam: [items.wide.userData.webcam], clawd: [boi.thing],
    gamepad: [items.gamepad], laptop: [items.laptop, carried.laptop.thing], awards: [items.shelf], desk: [items.desk], wallet: [items.wallet], wide: [items.wide.userData.panel], tall: [items.tall.userData.panel], wideArm: [items.wide.userData.arm], tallArm: [items.tall.userData.arm], speakers: [items.speakerLeft, items.speakerRight], headphones: [items.headphones],
    earbuds: [items.earbuds], figures: [items.figures], plant: [items.plant], clock: [items.clock], echo: [items.echo], lights: [items.strip], window: [items.window.userData.inside], fan: [], aircon: [], bedroom: [], bible: [books.bible], mastery: [books.mastery], innovation: [plaques.innovation], service: [plaques.service], excellence: [plaques.excellence], capstone: [plaques.capstone], techvoc: [plaques.techvoc], academic: [plaques.academic], certificates: SCHOOL.map((name) => plaques[name as Plaque]),
    daredevil: [daredevil], moonknight: [moonknight], ironman: [ironman], loki: [loki], mystery: [mystery], screen: [items.wide.userData.panel], lift: [items.desk.userData.panel], power: [items.pc.userData.button],
  };
  const lightUp = (pick: Pick | null) => {
    if (pick && "thing" in pick) highlight.set(pick.thing === wearing && me.worn ? [me.worn] : parts[pick.thing]);
    else highlight.set(pick && "screen" in pick ? parts.screen : pick && "lift" in pick ? parts.lift : pick && "power" in pick ? parts.power : pick && "lid" in pick ? parts.laptop : []);
  };

  const caster = new Raycaster();
  const at = new Vector2();
  const hitSpot = new Vector3();
  const find = (clientX: number, clientY: number): { pick: Pick | null; name: string | null } => {
    const area = canvas.getBoundingClientRect();
    caster.setFromCamera(at.set(((clientX - area.left) / area.width) * 2 - 1, 1 - ((clientY - area.top) / area.height) * 2), camera);
    const ray: Ray = caster.ray;
    if (view === "phone" && phoneFace && glass?.emissiveMap === startScreen) {
      const touch = caster.intersectObject(phoneFace, false)[0]?.uv;
      const link = touch && socialAt(touch.x, touch.y);
      if (link) return { pick: { url: link.url }, name: `Open my ${link.label}` };
      if (touch && musicAt(touch.x, touch.y)) return { pick: { music: true }, name: "Play my favorites" };
    }
    if (view === "phone" && phoneFace && caster.intersectObject(phoneFace, false).length) return { pick: null, name: null }; // nothing answers through the phone
    if (view === "tall" && on && !song.on) {
      const touch = caster.intersectObject(items.tall.userData.screen, false)[0]?.uv;
      if (touch && MUSIC_ICON.containsPoint(touch)) return { pick: { music: true }, name: "Play my favorites" };
    }
    if (view === "laptop" && lid.shut && ray.intersectsBox(boxes.laptop)) return { pick: { lid: true }, name: "Open the lid" };
    if (view === "laptop" && !lid.shut) {
      const touch = caster.intersectObject(items.laptop.userData.screen, false)[0]?.uv;
      if (touch && onSupport(touch.x, touch.y)) return { pick: { url: KOFI }, name: "Support me on Ko-fi" };
    }
    let nearest = Infinity, thing: Thing | null = null;
    const upClose = view === "figures" || view in heroes;
    for (const [name, box] of targets) {
      if (name in heroes && !upClose) continue; // from further away they answer together
      if (SPREAD.includes(view) ? name === "certificates" : SCHOOL.includes(name)) continue; // one stack, or each on its own
      if ((name === view && !own && name !== "wide" && name !== "window" && !BEHIND.includes(name) && name !== "clawd" && !ON_SHELF.includes(name)) || name === wearing) continue; // open already, or not on the desk
      if (((!me.me.visible || unseen) && (name === "me" || name === "chair")) || (!boi.thing.visible && name === "clawd")) continue; // out of the picture
      if (BEHIND.includes(name) && !bedroom?.visible) continue;
      if (name === "window" && camera.position.x < WINDOW_BOX.max.x) continue; // seen from behind, it is not drawn
      let far = ray.intersectBox(box, hitSpot)?.distanceTo(ray.origin) ?? Infinity;
      // He sits in the chair's box. His own is mostly air over the upright monitor and the arms, and testing his shape is slow: only there.
      const hiding = name === "me" && [boxes.tall, boxes.wideArm, boxes.tallArm].some((behind) => ray.intersectsBox(behind));
      if ((name === "chair" || hiding) && far < nearest) far = caster.intersectObject(hiding ? me.me : items.chair)[0]?.distance ?? Infinity;
      // The tripod's box is mostly air, and the elbow of the second arm stands in it.
      if (name === "camera" && far < nearest && ray.intersectsBox(boxes.tallArm)) far = caster.intersectObject(items.camera)[0]?.distance ?? Infinity;
      if (shaped[name] && far < nearest) far = caster.intersectObject(shaped[name])[0]?.distance ?? Infinity;
      // Up close, the boxes of the plant and the case stand in front of two of the heroes: only what is drawn counts.
      if (upClose && (name === "plant" || name === "pc") && far < nearest) far = caster.intersectObject(items[name])[0]?.distance ?? Infinity;
      const arm = arms[name];
      if (arm && far < nearest) {
        far = caster.intersectObject(arm)[0]?.distance ?? Infinity;
        if ((caster.intersectObjects(panels)[0]?.distance ?? Infinity) < far) far = Infinity;
      }
      if (far < nearest || (far < Infinity && thing === "awards" && ON_SHELF.includes(name)) || (far < Infinity && thing === "figures" && name in heroes) || (far < Infinity && thing === "me" && name === "clawd" && roam.on === "shoulder")) [nearest, thing] = [far, name];
    }
    if (thing === view && !own && ON_SHELF.includes(thing)) thing = null; // it is open already
    // What is open still hides the big boxes behind it, or pointing at the closed laptop names the LED strip.
    if (thing && SEE_PAST.includes(thing) && !SEE_PAST.includes(view) && view in boxes && (ray.intersectBox(boxes[view as Thing], hitSpot)?.distanceTo(ray.origin) ?? Infinity) < nearest) thing = null;
    // What he wears is inside his own box. His ears answer a little around them, because the buds are tiny.
    if (wearing && wearing !== view && me.worn) {
      const worn = me.worn;
      const far = Math.min(caster.intersectObject(worn, true)[0]?.distance ?? Infinity, ...EARS.map((ear) => {
        const spot = worn.localToWorld(hitSpot.copy(ear));
        return ray.distanceToPoint(spot) < (small ? 0.075 : 0.05) ? spot.distanceTo(ray.origin) : Infinity;
      }));
      if (far < nearest || (far < Infinity && thing === "me")) [nearest, thing] = [far, wearing];
    }
    const wall = caster.intersectObject(screen, false)[0];
    overScreen = wall && wall.distance < nearest + 0.001 ? wall.uv!.clone() : null;
    if (overScreen) {
      if (view !== "screen" && view !== "work") return { pick: { screen: true }, name: "My desktop" };
      const hit = on ? desktop.hit(overScreen.x, overScreen.y) : null;
      if (hit === "close") return { pick: { close: true }, name: "Close" };
      if (hit === "link") return { pick: { link: shown as AppId }, name: APPS[shown as AppId].link!.label };
      if (hit && typeof hit === "object" && !("url" in hit)) return { pick: hit, name: null };
      if (hit && typeof hit === "object") return { pick: { url: hit.url }, name: `Open the ${hit.name} website` };
      if (hit) return { pick: { app: hit }, name: hit };
      return { pick: null, name: null };
    }
    const press = ray.intersectBox(powerKey, hitSpot)?.distanceTo(ray.origin) ?? Infinity;
    // Not through the case, from its other side.
    if (press < nearest + 0.06 && press < (ray.intersectBox(boxes.pc, hitSpot)?.distanceTo(ray.origin) ?? Infinity) + 0.04) return { pick: { power: true }, name: on ? "Turn the PC off" : "Turn the PC on" };
    const far = ray.intersectBox(buttons, hitSpot)?.distanceTo(ray.origin) ?? Infinity;
    if (far < nearest || (far < Infinity && (thing === "desk" || thing === "mousepad"))) return { pick: { lift: true }, name: standing ? "Sit down" : "Stand up" };
    return { pick: thing && { thing }, name: thing && (thing === wearing ? "See what’s playing" : thing === "fan" || thing === "aircon" ? `Turn my ${thing} ${cooling[thing] ? "off" : "on"}` : NAMES[thing]) };
  };

  let loud = false; // the music comes from the speakers
  let heard = false; // the Echo Dot hears the visitor
  /** Only what is on his ears leaves the desk: the stand and the case stay. */
  const offDesk = () => {
    for (const [from, name, on] of [[items.headphones, "headset", "headphones"], [items.earbuds, "bud-left", "earbuds"], [items.earbuds, "bud-right", "earbuds"]] as const) {
      const part = from.getObjectByName(name);
      if (part) part.visible = wearing !== on;
    }
  };
  const wear = (what: Wearable | null) => {
    wearing = what;
    me.wear(what === "headphones" ? "headset" : what);
    boi.wear(what);
    offDesk();
    renderer.shadowMap.needsUpdate = true;
  };

  let packing = false, gaming = false;
  const screenBox = new Box3();
  const stop = new AbortController();
  /* Dragging turns whatever is in the picture. On a phone up and down still scrolls the page. */
  let grip: { x: number; y: number; moved: boolean } | null = null;
  // A press anywhere else ends the last drag, or dragging a slider would turn the camera.
  window.addEventListener("pointerdown", () => { grip = null; }, { capture: true, signal: stop.signal });
  canvas.addEventListener("pointerdown", (event) => { grip = { x: event.clientX, y: event.clientY, moved: false }; }, { signal: stop.signal });
  window.addEventListener("pointermove", (event) => {
    if (!grip || !event.buttons || (!steer && (view === "home" || view === "screen"))) return;
    const [x, y] = [event.clientX - grip.x, event.clientY - grip.y];
    if (!grip.moved && Math.hypot(x, y) < 6) return;
    grip = { x: event.clientX, y: event.clientY, moved: true };
    if (steer && view !== "phone") return; // its controls turn it, and in the bag game nothing does
    if (view === "window" || BEHIND.includes(glance ?? view)) return; // turned, it shows the blank wall beside it; still a drag, so it does not click
    orbit.yaw = Math.min(0.9, Math.max(-0.9, orbit.yaw - x * 0.006));
    orbit.pitch = Math.min(0.5, Math.max(-0.7, orbit.pitch - y * 0.004));
  }, { signal: stop.signal });
  canvas.addEventListener("click", (event) => {
    if (grip?.moved) return;
    const { pick } = find(event.clientX, event.clientY);
    if (!pick) return;
    // A finger can't point first, so he shakes his head once as it taps.
    if (switchesOff(pick) && (event as PointerEvent).pointerType !== "mouse") refuse("once");
    onPick(pick);
    if ("lid" in pick || "power" in pick) { lightUp(null); onHover(null); } // or the label stays, and now says the wrong thing
  }, { signal: stop.signal });
  canvas.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" && !packing) return; // a finger moves the bag
    let y = event.clientY;
    if (packing && event.pointerType !== "mouse") { // a thumb rests below the monitor, so only left and right count
      const area = canvas.getBoundingClientRect();
      y = area.top + ((1 - screenBox.setFromObject(screen).getCenter(hitSpot).project(camera).y) / 2) * area.height;
    }
    const { pick, name } = find(event.clientX, y);
    canvas.style.cursor = pick ? "pointer" : steer ? "grab" : "";
    lightUp(event.buttons ? null : pick);
    refuse(switchesOff(pick));
    onHover(name);
  }, { signal: stop.signal });
  canvas.addEventListener("pointerleave", () => { overScreen = null; refuse(false); lightUp(null); onHover(null); }, { signal: stop.signal });

  /** A click on this turns something off. */
  const switchesOff = (pick: Pick | null) => !!pick && ("power" in pick ? on : "thing" in pick && (pick.thing === "fan" || pick.thing === "aircon") && cooling[pick.thing]);
  /** My boi and I shake our heads "no" while the visitor is about to switch something off, or once. */
  function refuse(how: boolean | "once") {
    for (const one of [boi, me]) one.refuse(!prefersReducedMotion() && how, last);
  }

  /** Puts one of the small things in its place. */
  const land = (entry: Late) => {
    const { holder, land: put } = entry;
    later.splice(later.indexOf(entry), 1);
    put();
    for (const [box, thing, around] of fitted) if (thing === holder) box.setFromObject(thing).expandByScalar(around);
    offDesk();
    items.echo.userData.power?.(heard);
    if (later.length) return;
    renderer.shadowMap.needsUpdate = true; // once, for all of them
    roam.check = true;
  };
  /** All that is still missing, at once: for a still picture. */
  const complete = () => { while (later.length) land(later[0]); };
  /** For a close look before it is there: only that thing, at once. */
  const need = (thing: View) => {
    for (const entry of later.filter(({ holder }) => parts[thing as Thing]?.includes(holder))) land(entry);
  };
  /** Builds them one at a time, when the page has nothing else to do, with their shaders made before they are shown. */
  let arriving = false;
  const arrive = async () => {
    arriving = true;
    while (later.length) {
      await new Promise<void>((done) => {
        if ("requestIdleCallback" in window) requestIdleCallback(() => setTimeout(done), { timeout: 500 });
        else setTimeout(done, 100);
      });
      if (stop.signal.aborted) return;
      const next = later[0];
      if (!next) return;
      const made = next.make();
      const shaders = [renderer.compileAsync(made, camera, scene)];
      if (warming) { // the pictures the cameras take have shaders of their own
        renderer.setRenderTarget(footage);
        shaders.push(renderer.compileAsync(made, camera, scene));
        renderer.setRenderTarget(null);
      }
      await Promise.all(shaders).catch(() => {}); // then they are made as it is first drawn
      if (stop.signal.aborted) return;
      if (later.includes(next)) land(next); // a close look may have been quicker
    }
  };

  const show = (next: Open) => {
    shown = next;
    chat.greets = roam.check = true;
    if (bootLeft > 0) afterBoot = next;
    else desktop.open(next);
  };

  return {
    renderer,
    update,
    complete,
    render: (seconds: number) => {
      if (!arriving && later.length) arrive(); // after the first picture
      items.pc.userData.update?.(seconds);
      items.clock.userData.update?.(seconds);
      for (const speaker of [items.speakerLeft, items.speakerRight]) speaker.userData.push?.(loud ? (1 - ((performance.now() / BEAT) % 1)) ** 2 : 0);
      tellTime();
      items.window.userData.update(seconds);
      light.curtains(items.window.userData.open);
      light.update(seconds);
      if (visitor && visitor.video.videoWidth && Math.abs(seconds - watched) > 0.03) { // just under a frame at 30 a second
        watched = seconds;
        // Cut to the shape of the screen, and mirrored.
        const { video, texture } = visitor, shape = video.videoWidth / video.videoHeight / (16 / 9);
        const [across, down] = [Math.min(1, 1 / shape), Math.min(1, shape)];
        texture.repeat.set(-across, down);
        texture.offset.set((1 + across) / 2, (1 - down) / 2);
        texture.needsUpdate = true;
        desktop.watch();
      }
      // Looking at the Camera app, he would sit right in front of it: left out here, once the view has come close.
      const peeking = on && view === "screen" && desktop.looking();
      unseen = peeking && lens.from.distanceTo(aim.from) < 0.6;
      const inTheWay = unseen ? [me.me, items.chair, carried.cup.thing, carried.phone.thing].filter((one) => one.visible && (one === me.me || one === items.chair || me.hands.some((hand) => hand.getWorldPosition(povSpot).distanceTo(one.getWorldPosition(lensSpot)) < 0.2))) : [];
      for (const one of inTheWay) one.visible = false;
      const webcamOn = peeking && flipped === 0; // the flip screen shows the same picture until it has folded
      const onShow = !visitor && (flipped > 0 || peeking); // one of my pictures of myself is on show
      const back = aim.to.z > aim.from.z;
      const way = camera.getWorldDirection(lensSpot).z;
      // The fan stands beside me, so some views of me and of the window have it in them.
      const fanSeen = sight.setFromProjectionMatrix(sightTurn.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).intersectsBox(COOLING_BOX.fan);
      if (onShow || steering || back || way > 0 || (fanSeen && view !== "home")) wantBedroom(); // at home only its edge might be
      // On the way there it is in the picture sooner: the camera is still turning.
      const inSight = !!bedroom && (steering || fanSeen || way > (back ? -0.4 : 0));
      if (bedroom) {
        bedroom.visible = inSight;
        if (inSight || onShow) bedroom.update(seconds);
      }
      const ready = warm && (!!bedroom || given > 0); // or the room behind me would come in later
      webcamShot.visible = webcamOn && !visitor && ready;
      renderer.render(scene, camera);
      highlight.render();
      for (const one of inTheWay) one.visible = true;
      // After the picture on the page: a shadow map due now is drawn with the camera in it.
      if (onShow && !warming) {
        warming = true;
        renderer.setRenderTarget(footage);
        renderer.compileAsync(scene, filming).then(() => { warm = true; });
        renderer.setRenderTarget(null);
      }
      if (onShow && ready && Math.abs(seconds - filmed) > (small ? 0.1 : 0.066)) {
        filmed = seconds;
        // Its own camera can't be in its picture.
        const body = (webcamOn ? items.wide.userData.webcam : items.camera.userData.camera) as Object3D;
        const eye = webcamOn ? webcamEye : filming;
        if (webcamOn) {
          boxes.webcam.getCenter(eye.position).z = boxes.webcam.max.z;
          eye.lookAt(-0.05, 1.25 + rise, 0.6); // fixed, as a webcam is
        } else {
          body.getWorldPosition(eye.position).y += 0.106; // the lens, over the foot of the mount
          eye.lookAt(place.x, 1.13 + rise, place.z);
        }
        body.visible = webcamShot.visible = false;
        if (bedroom) bedroom.visible = true;
        renderer.setRenderTarget(footage);
        renderer.render(scene, eye);
        renderer.setRenderTarget(null);
        if (bedroom) bedroom.visible = inSight;
        body.visible = true;
        webcamShot.visible = webcamOn;
      }
    },
    ready: () => renderer.compileAsync(scene, camera),
    resize: (width: number, height: number, sharpness: number) => {
      renderer.setPixelRatio(Math.min(devicePixelRatio, sharpness));
      renderer.setSize(width, height, false);
      camera.aspect = shape = width / height;
      items.sign.stack(shape < 1);
      frame();
      if (!steer) settle(); // or turning the phone would take the visitor's own view away
      if (last < 0) hop();
      else roam.check = true;
    },
    night: (on: boolean) => {
      dark = on;
      light.night(on);
      highlight.night(on);
      items.window.userData.night(on);
      items.sign.night(on);
      bedroom?.night(on);
      if (on) refuse(false); // they are off now
      front.intensity = on ? 2.3 : 0;
    },
    /** Moves the camera and gives him something to do. */
    play: (next: Plan, from: View) => {
      need(from);
      view = from;
      if (view !== "screen" && shown === "Camera") show("code"); // its picture is only drawn from the desktop view
      own = false;
      glance = null;
      if (from === "echo") wantBedroom(); // what is asked for next may be in there
      refuse(false); // the button that asked may be gone, and never say that it was left
      lightUp(null);
      Object.assign(orbit, { yaw: 0, pitch: 0 });
      frame();
      start(from === "clawd" && roam.on === "shoulder" ? "greet" : next);
      roam.check = true;
      if (next === "sulk" && prefersReducedMotion()) update(last, true); // there at once, without the slow turn
    },
    dress: (next: Look) => {
      look = next;
      if (!reads) boi.dress(next, last);
    },
    /** Sends my boi somewhere else. */
    hop: () => {
      hop(true);
      if (view === "clawd") start(roam.on === "shoulder" ? "greet" : "mouse");
    },
    /** Moves the desk up or down, and he gets up or sits down with it. */
    stand: (up: boolean) => {
      standing = up;
      lightUp(null);
      start("greet");
      roam.check = true;
    },
    show,
    refuse,
    ask: (words: string) => { shown = "question"; if (on) desktop.ask(words); },
    /** Puts the visitor's camera on the Ace Pro 2 and in the Camera app, or takes it away. */
    webcam: (video: HTMLVideoElement | null) => {
      visitor?.texture.dispose();
      visitor = video && { video, texture: new VideoTexture(video) };
      if (visitor) visitor.texture.colorSpace = SRGBColorSpace;
      const screen = items.camera.userData.view as MeshBasicMaterial;
      Object.assign(screen, { map: visitor?.texture ?? footage.texture, toneMapped: !visitor, needsUpdate: true });
      items.camera.userData.theirs(Boolean(video));
      desktop.webcam(video);
    },
    game: (now: Play | null) => {
      desktop.game(now);
      gaming = now?.phase === "playing";
      packing = gaming && now?.app === "Pack my bag";
      canvas.style.touchAction = packing || steer ? "none" : "";
    },
    /** Where the visitor points in the open window, from 0 to 1 across it. Null when not at the monitor. */
    aim: () => overScreen && desktop.across(overScreen.x),
    nextPaper: () => { shown = null; desktop.nextPaper(); },
    power: (next: boolean) => {
      on = next;
      if (!next) refuse(false);
      for (const item of powered) item.userData.power?.(next);
      if (!next) return;
      afterBoot = shown;
      bootLeft = 1.8;
      desktop.open("boot");
    },
    setLight,
    /** Turns my fan or my aircon on or off. With both off it gets hot. */
    cool: (name: Cooler, next: boolean) => {
      cooling[name] = next;
      bedroom?.cooling[name].userData.power?.(next);
      if (!next) refuse(false);
      for (const one of [boi, me]) one.hot(!cooling.fan && !cooling.aircon);
    },
    /** A short look at something, while the open card stays. */
    glance: (thing: Thing) => {
      need(thing);
      Object.assign(orbit, { yaw: 0, pitch: 0 });
      own = false;
      glance = thing;
      glancing = 5;
      wantBedroom();
      frame();
    },
    /** Lets the visitor turn, slide and zoom the camera, or takes it back. */
    free: async (now: boolean) => {
      steering = now;
      if (!now) {
        steer?.dispose();
        steer = null;
        own = false;
        frame();
        canvas.style.cursor = "";
        return;
      }
      // Together, so nobody can turn to a side that isn't there yet.
      const [{ createFree }] = await Promise.all([import("./free"), buildBedroom()]);
      if (!steering || steer || stop.signal.aborted) return;
      const start = () => {
        if (own || !steer) return;
        own = true;
        steer.take(camera.position, lens.to, lens.fov);
        Object.assign(orbit, { yaw: 0, pitch: 0 }); // it is in that position already
      };
      const solid = [boxes.pc, boxes.wide, boxes.tall, boxes.laptop, boxes.desk, boxes.awards, boxes.me, boxes.chair, ...(bedroom?.solid ?? [])];
      steer = createFree(canvas, solid, { onStart: start, busy: () => gaming, smooth: !prefersReducedMotion() });
      frame();
    },
    /** Fills my cup with a new drink. */
    fill: (drink: Drink) => items.coffee.userData.fill(drink),
    /** Closes the laptop, or opens it. */
    lid: (closed: boolean) => {
      lid.shut = closed;
      if (!closed && !laptopPaper.src) {
        laptopPaper.onload = () => { laptopScreen.userData.redraw(); frame(); };
        laptopPaper.src = "/desk/laptop.webp";
      }
      frame();
    },
    curtain: (open: boolean) => items.window.userData.slide(open),
    look: (x: number, y: number) => { Object.assign(cursor, { x, y }); },
    /** He nods to the music, and puts the headset on if his ears are free, for the speakers too. */
    listen: (music: boolean, onSpeakers: boolean) => {
      loud = music && onSpeakers;
      if (music && !wearing) wear("headphones");
      me.listen(music);
    },
    /** The ring of the Echo Dot is lit while it hears the visitor. */
    hear: (hearing: boolean) => items.echo.userData.power?.((heard = hearing)),
    write: (book: ReadIt, passage: Passage) => books[book].userData.write(passage),
    wear,
    wearing: () => wearing,
    song: (now: Song | null) => {
      items.pc.userData.dance?.(!!now?.playing && isKanye(now));
      song.show(now);
    },
    /** The page's music player, which goes on the glass of the screen that is open. */
    player: (element: HTMLElement | null) => {
      if (element === player) return;
      player = element;
      frame(); // the upright monitor comes closer for it
    },
    tap: () => me.tap(last),
    dispose() {
      stop.abort();
      steer?.dispose();
      light.dispose();
      highlight.dispose();
      feed?.dispose();
      lockScreen.dispose();
      startScreen.dispose();
      song.dispose();
      tall.dispose();
      ceiling.dispose();
      footage.dispose();
      visitor?.texture.dispose();
      discard(scene);
      renderer.dispose();
    },
  };
}
