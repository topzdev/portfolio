import { Group, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, TorusGeometry, Vector3, type Object3D } from "three";
import type { Look } from "../deskApps";
import { prefersReducedMotion } from "@/lib/utils";
import { at, block, paint, picture } from "./kit";
import { createSweat } from "./sweat";

/* Clawd, the mascot of Claude (by Anthropic), in soft blocks. Everything here is counted in his own pixels: his body is 8.4 wide and 6 high. */

const FRONT = 2.75; // his face, from his middle
const LEG = 1.5; // the bottom of his body
const HEIGHT = LEG + 6;
const EYE = { x: 1.7, y: 3.1 };

const material = {
  skin: paint("#cf6242", 0.8), cheek: paint("#ef8f86", 0.9), black: paint("#0b0b0d", 0.35), eye: paint("#0b0b0d", 0.9), purple: paint("#6a43b0", 0.8), lilac: paint("#a98be6", 0.8), gold: paint("#e3a93c", 0.35, 0.5), white: paint("#fbf8f1", 0.8),
  yellow: paint("#ffc928", 0.5), red: paint("#e0484d", 0.6), blue: paint("#2f7fd8", 0.6), green: paint("#3aa66d", 0.6), wood: paint("#9a6a3c", 0.8), plate: paint("#8e96a3", 0.35, 0.45), dark: paint("#5a616d", 0.45, 0.4), steel: paint("#b9bec6", 0.35, 0.7), shine: paint("#8d97a8", 0.2),
};
type Paint = keyof typeof material;
const box = (width: number, height: number, depth: number, x: number, y: number, z: number, color: Paint) => at(block(width, height, depth, material[color], 0.22, 2), x, y, z);

/** How he holds himself right now. Turns are in radians, the rest in pixels. */
type Pose = { /** Off the ground. */ up?: number; nod?: number; turn?: number; tilt?: number; arms?: [left: number, right: number]; eyes?: number };
/** What he only wears while he reads one of the books. */
type Costume = Look | "bible" | "mastery";
type Outfit = { wears: Object3D[]; /** In his right hand as you see him. */ holds?: Object3D[]; /** In the other one. */ lifts?: Object3D[]; moves: (time: number, wears: Object3D[]) => Pose };

/** The flexes of FLEXES in buildMe.ts, in the same order, the way he does them. Each arm, the one on the visitor's left first: how far it is up, how far the forearm leans in from upright, and how far it is in front of him. Then his body: up, to his left and tilted to his left. */
type Arm = [up: number, lean: number, front: number];
type Flexed = [left: Arm, right: Arm, body: [up: number, turn: number, tilt: number]];
const FLEXES: Flexed[] = [
  [[0, 0.12, 0], [0, 0.12, 0], [0.08, 0, 0]],
  [[0.55, -1.35, 0], [-0.1, 0.45, 0], [0.3, -0.55, 0.2]],
  [[-0.2, 1.9, 1], [-0.5, 1.75, 0.9], [0.05, -0.5, 0]],
  [[-0.15, 1.95, 1], [-0.15, 1.95, 1], [-0.12, 0, 0]],
];
const SKY = 1; // two fingers up in this one
const swing = (time: number, speed: number) => Math.sin(time * speed);
const bounce = (time: number, speed: number) => Math.abs(Math.sin(time * speed));

/** His head follows the lines on the page beside him. After five lines he looks up at the visitor, `calm` from 0 to 1, and thinks about it. */
const reading = (time: number, speed: number) => {
  const line = (time * speed) % 7;
  const calm = Math.max(0, Math.min(1, (line - 5) * 4, (7 - line) * 4));
  const across = line % 1;
  const way = across < 0.8 ? across / 0.8 : (1 - across) / 0.2; // slowly along the line, quickly back
  return { turn: (0.4 + way * 0.5) * (1 - calm), calm };
};

/** What he wears, and how he is with it. The top of his head is at y = 6. */
const outfits = (): Record<Costume, Outfit> => ({
  curious: { wears: [], moves: (time) => ({ turn: Math.round(swing(time, 0.8) * 1.4) * 0.2, tilt: swing(time, 1.3) * 0.08, arms: [0, bounce(time, 0.4) > 0.8 ? 0.9 + swing(time, 14) * 0.35 : 0] }) },
  wizard: {
    wears: [
      new Group().add(box(10.2, 0.6, 7, 0, 6.1, 0, "purple"), box(7, 0.6, 5, 0, 6.6, 0, "lilac"), box(5.8, 1.1, 4.4, 0, 7.3, 0, "purple"), box(3.8, 1, 3.1, 0.2, 8.2, 0, "purple"), box(2, 0.9, 1.9, 0.8, 9, 0, "purple"), box(1.4, 0.3, 0.3, 0, 7.4, 2.25, "gold"), box(0.3, 1.4, 0.3, 0, 7.4, 2.28, "gold")),
      ...[0, 1, 2, 3].map(() => box(0.5, 0.5, 0.5, 0, 0, 0, "gold")),
    ],
    holds: [box(0.45, 3.4, 0.45, 1.5, 1.7, 0.6, "wood"), box(0.9, 0.9, 0.9, 1.5, 3.6, 0.6, "gold")],
    moves: (time, [, ...sparks]) => {
      sparks.forEach((spark, index) => {
        const age = (time * 0.6 + index / 4) % 1;
        const way = index * 2.4 + 0.5;
        spark.position.set(6.6 + Math.cos(way) * age * 2.6, 6 + age * 2.6, Math.sin(way) * age * 2.6);
        spark.rotation.set(time * 2, time * 3, 0);
        spark.scale.setScalar(Math.sin(age * Math.PI) + 0.001);
      });
      return { arms: [0.2, 0.55 + swing(time, 3) * 0.3], tilt: swing(time, 1.5) * 0.06 };
    },
  },
  cool: {
    wears: [new Group().add(box(8.7, 0.45, 0.4, 0, 4.1, FRONT + 0.2, "black"), ...[-EYE.x - 0.2, EYE.x + 0.2].flatMap((x) => [box(3.1, 1.9, 0.5, x, 3.35, FRONT + 0.3, "black"), box(0.9, 0.35, 0.2, x - 0.6, 3.85, FRONT + 0.5, "shine")]), ...[-4.3, 4.3].map((x) => box(0.3, 0.45, 3, x, 4.1, 1.5, "black")))],
    moves: (time) => ({ tilt: 0.1 + swing(time, 1) * 0.05, turn: -0.2, nod: bounce(time, 1.6) * 0.1, arms: [-0.35, -0.35] }),
  },
  dj: {
    wears: [new Group().add(box(9.4, 0.7, 1.3, 0, 6.3, 0, "black"), ...[-4.55, 4.55].flatMap((x) => [box(0.7, 2.6, 1.3, x, 5.3, 0, "black"), box(1.1, 2.5, 2.8, x, 4.2, 0, "black"), box(0.3, 1.4, 1.6, x + Math.sign(x) * 0.6, 4.2, 0, "red")]))],
    moves: (time) => ({ up: bounce(time, 5) * 0.9, tilt: swing(time, 5) * 0.14, arms: [0.7 + swing(time, 10) * 0.4, 0.7 - swing(time, 10) * 0.4], nod: 0.06 }),
  },
  builder: {
    wears: [new Group().add(box(9.4, 0.6, 7, 0, 5.9, 0.6, "yellow"), box(8, 1.7, 5.4, 0, 6.8, 0, "yellow"), box(5.8, 0.7, 4, 0, 7.8, 0, "yellow"), box(1.4, 2.4, 5.7, 0, 7.15, 0, "yellow"))],
    holds: [box(0.55, 3.4, 0.55, 1.5, 1.5, 0.6, "wood"), box(1.4, 1.2, 2.6, 1.5, 3.3, 0.8, "steel")],
    moves: (time) => {
      const hit = Math.max(0, swing(time, 6)) ** 0.6;
      return { arms: [0, 0.9 - hit * 1.3], nod: hit * 0.1, turn: 0.15 };
    },
  },
  boss: {
    wears: [new Group().add(box(6, 1.2, 4, 0, 6.5, 0, "gold"), ...[-2.4, 0, 2.4].flatMap((x) => [box(1.1, 1.4, 0.8, x, 7.5, 1.55, "gold"), box(1.1, 1.4, 0.8, x, 7.5, -1.55, "gold")]), ...(["red", "blue", "red"] as const).map((color, index) => box(0.7, 0.7, 0.3, index * 2 - 2, 6.5, 2.05, color)))],
    moves: (time) => ({ nod: -0.14, turn: swing(time, 0.6) * 0.3, arms: [-0.55, -0.55], up: bounce(time, 1) * 0.12 }),
  },
  party: {
    wears: [
      new Group().add(box(4.4, 1, 3.8, 0, 6.4, 0, "blue"), box(3.3, 1, 2.9, 0, 7.3, 0, "yellow"), box(2.2, 0.9, 2, 0, 8.2, 0, "red"), box(1.2, 1.2, 1.2, 0, 9.1, 0, "white")),
      ...(["red", "yellow", "blue", "green", "lilac", "gold", "white", "red"] as const).map((color) => box(0.7, 0.7, 0.2, 0, 0, 0, color)),
    ],
    moves: (time, [, ...paper]) => {
      paper.forEach((one, index) => {
        const age = (time * 0.35 + index * 0.137) % 1;
        one.position.set(Math.sin(index * 2.1) * 6, 10 - age * 9, Math.cos(index * 3.7) * 3.4);
        one.rotation.set(time * 3 + index, time * 2, index);
        one.scale.setScalar(Math.min(1, age * 6, (1 - age) * 6) + 0.001);
      });
      const beat = (time * 0.45) % 1; // every now and then he spins in the air
      return { up: bounce(time, 6) * 1.2, turn: beat > 0.78 ? ((beat - 0.78) / 0.22) * Math.PI * 2 : 0, arms: [1 + swing(time, 12) * 0.3, 1 + swing(time, 12) * 0.3] };
    },
  },
  sleepy: {
    wears: [
      new Group().add(box(8.8, 1.1, 5.9, 0, 5.9, 0, "white"), box(7.2, 1.2, 4.6, 0.2, 6.9, 0, "blue"), box(4.8, 1, 3.4, 1.4, 7.8, 0, "blue"), box(2.6, 1, 2.2, 3.5, 7.8, 0, "blue"), box(1.3, 2.2, 1.5, 4.9, 6.8, 0, "blue"), box(1.5, 1.5, 1.5, 4.9, 5.4, 0.3, "white")),
      ...[0, 1, 2].map(() => new Group().add(box(2, 0.5, 0.4, 0, 0.9, 0, "white"), at(box(0.5, 2.1, 0.4, 0, 0, 0, "white"), 0, 0, 0, 0, 0, -0.8), box(2, 0.5, 0.4, 0, -0.9, 0, "white"))),
    ],
    moves: (time, [, ...letters]) => {
      letters.forEach((letter, index) => {
        const age = (time * 0.28 + index / 3) % 1;
        letter.position.set(-4.6 - age * 2 + swing(time + index, 2) * 0.4, 6 + age * 3.6, 1);
        letter.scale.setScalar(Math.sin(age * Math.PI) * (0.5 + age * 0.5) + 0.001);
      });
      return { eyes: 0.16, nod: 0.16 + swing(time, 1.2) * 0.05, tilt: 0.12, arms: [-0.5, -0.5] };
    },
  },
  reader: {
    wears: [
      new Group().add(box(3.2, 2.5, 0.35, -1.65, 0.6, FRONT + 0.9, "blue"), box(3.2, 2.5, 0.35, 1.65, 0.6, FRONT + 0.9, "blue"), box(2.8, 2.1, 0.3, -1.5, 0.75, FRONT + 0.8, "white"), box(2.8, 2.1, 0.3, 1.5, 0.75, FRONT + 0.8, "white"), ...[-1.65, 1.65].map((x) => box(1.5, 0.35, 0.2, x, 0.9, FRONT + 1.1, "gold"))),
      new Group().add(...[-EYE.x, EYE.x].map((x) => at(new Mesh(new TorusGeometry(1.25, 0.17, 10, 28), material.gold), x, EYE.y, FRONT + 0.3)), box(0.9, 0.28, 0.28, 0, EYE.y + 0.2, FRONT + 0.3, "gold")),
    ],
    moves: (time) => ({ nod: 0.08, turn: swing(time, 1.1) * 0.12, arms: [-0.2, -0.2] }),
  },
  bible: {
    // A crusader: a steel helmet that leaves his face free, and steel armor with a white strip and a red cross on it.
    wears: [new Group().add(
      cube(9.3, 2.5, 6.6, 0, 5.75, 0, "plate", 1.1),
      box(9.3, 4.6, 2.8, 0, 3, -1.9, "plate"), box(9.6, 0.5, 6.8, 0, 4.7, 0, "gold"), box(0.8, 2.2, 0.5, 0, 3.7, FRONT + 0.4, "gold"), cube(0.7, 2.6, 6.9, 0, 5.85, 0, "dark", 0.34),
      box(9, 1.1, 6.2, 0, 0.8, 0, "plate"), box(8.7, 1, 6, 0, -0.1, 0, "dark"), box(3.4, 2.7, 0.3, 0, 0.1, 3.1, "white"), box(0.6, 2.2, 0.3, 0, 0.1, 3.3, "red"), box(1.7, 0.6, 0.3, 0, 0.6, 3.3, "red"),
    )],
    holds: [cube(2, 2, 2.4, 0.7, 0, 0, "dark", 0.6), cube(2.7, 1.4, 3.2, 0.7, 1, 0, "plate", 0.6)],
    lifts: [cube(2, 2, 2.4, -0.7, 0, 0, "dark", 0.6), cube(2.7, 1.4, 3.2, -0.7, 1, 0, "plate", 0.6), box(1, 8, 0.8, -2.1, 2.2, 1.9, "gold"), box(4.2, 1, 0.8, -2.1, 4, 1.9, "gold")],
    moves: (time) => {
      const { turn, calm } = reading(time, 0.42);
      return { turn, nod: 0.06 + calm * 0.12 * bounce(time, 2.4), arms: [0.05 + calm * 0.1, -0.3], tilt: swing(time, 1.1) * 0.03 };
    },
  },
  mastery: {
    wears: [new Group().add(...[-EYE.x, EYE.x].map((x) => at(new Mesh(new TorusGeometry(1.25, 0.17, 10, 28), material.gold), x, EYE.y, FRONT + 0.3)), box(0.9, 0.28, 0.28, 0, EYE.y + 0.2, FRONT + 0.3, "gold"))],
    lifts: [box(0.6, 3.4, 0.6, -1.5, 1.7, 1, "yellow"), box(0.6, 0.6, 0.6, -1.5, 3.6, 1, "red"), box(0.4, 0.5, 0.4, -1.5, -0.2, 1, "black")],
    moves: (time) => {
      const { turn, calm } = reading(time, 0.6);
      return { turn, nod: 0.08 + calm * 0.08, arms: [0.15 + calm * (0.5 + swing(time, 9) * 0.2), -0.2], tilt: calm * 0.12 };
    },
  },
});

const cube = (width: number, height: number, depth: number, x: number, y: number, z: number, color: Paint, soft: number) => at(block(width, height, depth, material[color], soft, 5), x, y, z);

/** His own headset and buds, to go with mine. */
const headset = () => new Group().add(
  box(9.9, 0.6, 1, 0, 6.35, -0.3, "black"), box(1.6, 0.3, 1.1, 0, 6.75, -0.3, "red"),
  ...[-4.7, 4.7].flatMap((x) => [box(0.6, 2, 0.9, x, 5.6, -0.3, "black"), box(1.4, 2.6, 3, x, 4.3, 0.2, "black"), box(0.3, 1.4, 1.6, x + Math.sign(x) * 0.75, 4.3, 0.2, "red")]),
  box(0.35, 0.35, 2.4, 4.8, 2.5, 2.4, "black"), box(1.8, 0.35, 0.35, 4, 2.2, 3.5, "black"), box(0.9, 0.7, 0.7, 2.9, 2.2, 3.5, "dark"),
);
const earbuds = () => new Group().add(...[-4.45, 4.45].flatMap((x) => [box(0.8, 1, 1, x, 3.3, 0.5, "white"), box(0.45, 1.7, 0.45, x, 2.2, 0.9, "white")]));

/** `thing` stands on its own origin. */
export function createClawd() {
  const thing = new Group();
  const body = new Group();
  const wardrobe = outfits();
  // Seen from the front all four stand next to each other, so they also fit on a thin edge.
  const legs = [[-2.95, 1], [-1.05, -1], [1.05, -1], [2.95, 1]].map(([x, way]) => ({ part: cube(1.5, LEG + 1, 1.5, x, 0, 0, "skin", 0.45), way }));
  const eyes = [-EYE.x, EYE.x].map((x) => at(new Group().add(cube(1.35, 1.6, 0.4, 0, 0, 0, "eye", 0.2), cube(0.48, 0.48, 0.2, 0.3, 0.4, 0.2, "white", 0.1)), x, EYE.y, FRONT));
  const arms = [-1, 1].map((side) => at(new Group().add(cube(2, 1.8, 2, side * 0.6, 0, 0, "skin", 0.6)), side * 4, 2.4, 0));
  // Only there while he flexes: the round muscle, and the forearm with the fist above it.
  const fingers = [-0.5, 0.5].map((x) => cube(0.75, 2.1, 0.9, x, 4.6, 0.1, "skin", 0.35));
  const muscles = arms.map((arm, index) => {
    const side = index * 2 - 1;
    const muscle = at(cube(2.5, 2.3, 2.5, 0, 0.55, 0, "skin", 1.1), side * 1.35, 0.4, 0);
    const forearm = at(new Group().add(cube(1.7, 3.2, 1.8, 0, 1.4, 0, "skin", 0.6), cube(2.1, 1.7, 2.1, -side * 0.15, 3, 0.1, "skin", 0.7)), side * 3.1, -0.1, 0, 0, 0, side * 0.12);
    arm.add(muscle, forearm);
    if (side < 0) forearm.add(...fingers);
    return { muscle, forearm, upper: arm.children[0], side };
  });
  body.add(cube(8.4, 6, FRONT * 2, 0, 3, 0, "skin", 1), ...eyes, ...arms, ...[-3.05, 3.05].map((x) => cube(1.05, 0.6, 0.2, x, 1.85, FRONT - 0.02, "cheek", 0.1)));
  for (const { wears, holds = [], lifts = [] } of Object.values(wardrobe)) {
    for (const one of wears) body.add(one);
    for (const one of holds) arms[1].add(one);
    for (const one of lifts) arms[0].add(one);
  }
  thing.add(body, ...legs.map(({ part }) => part));
  const audio = { headphones: headset(), earbuds: earbuds() };
  body.add(audio.headphones, audio.earbuds);

  const now = structuredClone(FLEXES[0]); // on his way from one flex to the next
  let before = 0;
  let look: Costume = "curious";
  let ears: keyof typeof audio | null = null;
  const listen = () => {
    audio.headphones.visible = ears === "headphones" && look !== "dj"; // that outfit has its own
    audio.earbuds.visible = ears === "earbuds";
  };
  let changed = -9, landed = -9, blinkAt = 3;
  const dress = (next: Costume, time = -9) => {
    look = next;
    changed = time;
    listen();
    for (const [name, { wears, holds = [], lifts = [] }] of Object.entries(wardrobe)) for (const one of [...wears, ...holds, ...lifts]) one.visible = name === next;
  };
  dress(look);

  const soft = picture(64, 64, (pen) => {
    pen.clearRect(0, 0, 64, 64);
    const fade = pen.createRadialGradient(32, 32, 6, 32, 32, 32);
    fade.addColorStop(0, "rgba(0,0,0,0.6)");
    fade.addColorStop(1, "rgba(0,0,0,0)");
    pen.fillStyle = fade;
    pen.fillRect(0, 0, 64, 64);
  });
  const shade = at(new Mesh(new PlaneGeometry(1, 0.7), new MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false })), 0, 0, 0, -Math.PI / 2);

  const speech = picture(520, 200, () => {});
  const bubble = new Mesh(new PlaneGeometry(13, 5), new MeshBasicMaterial({ map: speech, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
  bubble.renderOrder = 9;
  bubble.visible = false;
  let mood: "happy" | "sulky" | null = null;
  let spoke = -9;
  const beside = new Vector3();
  let refusing = false, refused = -9; // shaking his head "no"

  let sweat: ReturnType<typeof createSweat> | null = null; // made when it first gets hot
  let isHot = false, heat = 0, still = false;

  return {
    thing,
    /** What he says, next to his head. Like his shadow, it is not a part of him. */
    bubble,
    say: (words: string | null, how: "happy" | "sulky" = "happy", time = 0) => {
      bubble.visible = !!words;
      mood = words ? how : null;
      if (!words) return;
      spoke = time;
      const pen = (speech.image as HTMLCanvasElement).getContext("2d")!;
      pen.clearRect(0, 0, 520, 200);
      pen.fillStyle = "#ffffff";
      pen.strokeStyle = "#0b2239";
      pen.lineWidth = 8;
      pen.beginPath();
      pen.roundRect(8, 8, 450, 184, 60);
      pen.stroke();
      pen.fill();
      pen.beginPath();
      pen.moveTo(452, 110);
      pen.lineTo(512, 160);
      pen.lineTo(440, 158);
      pen.stroke();
      pen.fill();
      Object.assign(pen, { fillStyle: "#0b2239", textAlign: "center", textBaseline: "middle", font: '800 80px "Segoe UI", "Helvetica Neue", Arial, sans-serif' });
      pen.fillText(words, 233, 98, 410);
      speech.needsUpdate = true;
    },
    /** His shadow on a flat place. It is not a part of him, so it never lights up with him. */
    shade,
    dress,
    /** He wears what I wear on my ears. */
    wear: (what: keyof typeof audio | null) => { ears = what; listen(); },
    /** Shakes his head "no" for as long as `how` is true, or once. */
    refuse: (how: boolean | "once", time: number) => {
      if (how === "once") refused = time;
      else refusing = how;
    },
    /** It is hot, or cool again: he sweats, sinks in a bit and fans himself with one arm. */
    hot: (on: boolean) => {
      isHot = on;
      if (!on || sweat) return;
      still = prefersReducedMotion();
      // At the front of his head and below its top, so that his hats don't hide them.
      body.add((sweat = createSweat([[[3.5, 5.3, 3], [3.6, 3.6, 3.1]], [[-4.3, 5.1, 2.1], [-4.6, 3.3, 2.2]], [[4.4, 4.6, 2.1], [6, 5.3, 2.4]]], 1.9)));
    },
    /** How tall he is without a hat, in metres. */
    size: (metres: number) => { thing.scale.setScalar(metres / HEIGHT); },
    /** `flight` is how far he is in a jump, from 0 to 1. On his feet it is 0. `gaze` is how far he turns on his legs to face the visitor, and `stance` how far his legs are apart from front to back. `flex`, from 0 to 1, shows his muscles, in the way that is number `which`. */
    update: (time: number, flight: number, gaze: number, stance: number, flex: number, which: number) => {
      const ease = flex < 0.05 ? 1 : 1 - Math.exp(-Math.min(0.1, time - before) * 6);
      if (sweat) {
        heat = still ? Number(isHot) : MathUtils.clamp(heat + ((isHot ? 1 : -1) * Math.min(0.1, Math.max(0, time - before))) / 0.6, 0, 1);
        sweat.update(time, look === "bible" ? 0 : heat); // his helmet covers those spots
      }
      before = time;
      FLEXES[which].forEach((part, i) => part.forEach((to, k) => { now[i][k] += (to - now[i][k]) * ease; }));
      const [chin, twist, bow] = now[2];
      const { wears, moves } = wardrobe[look];
      const usual = moves(time, wears);
      // Happy, he hops and waves. Sulky, he looks down at you, shakes his head and holds up his arms like a ghost.
      const { up = 0, nod = 0, turn = 0, tilt = 0, arms: [ownLeft, ownRight] = [0, 0], eyes: open = 1 } = !mood ? usual
        : mood === "happy" ? { up: time - spoke < 1.4 ? bounce(time - spoke, 6.7) * 1.6 : 0, tilt: swing(time, 3) * 0.08, arms: [0.2, 1 + swing(time, 13) * 0.35] as [number, number] }
        : { nod: 0.14, turn: swing(time - spoke, 5) * 0.22, tilt: swing(time, 2) * 0.05, arms: [0.95 + swing(time, 7) * 0.15, 0.95 - swing(time, 7) * 0.15] as [number, number], eyes: 0.5 };
      // In the heat his arms hang, and now and then one of them fans him. With something in his hands, or hopping, he keeps his own way.
      const limp = flight || mood || usual.up !== undefined || wardrobe[look].holds || wardrobe[look].lifts ? 0 : heat;
      const fan = heat && !still ? MathUtils.smoothstep(time % 8, 0, 0.4) * (1 - MathUtils.smoothstep(time % 8, 3.6, 4)) : 0;
      const [left, right] = [MathUtils.lerp(ownLeft, -0.6, limp), MathUtils.lerp(ownRight, -0.6 + fan * (1.4 + swing(time, 14) * 0.6), limp)];
      if (flight) landed = time;
      const no = !flight && (refusing || time - refused < 0.8) ? swing(time, 13) * 0.45 : null;
      const pop = Math.max(0, 1 - (time - changed) / 0.9); // two jumps of joy when he gets something new
      const joy = Math.abs(Math.sin(pop * Math.PI * 2)) * pop * 2.6;
      const soft = Math.max(0, 1 - (time - landed) / 0.4) * (flight ? 0 : 1); // his knees give way when he lands
      const squash = 1 - Math.sin(soft * Math.PI) * 0.2 + Math.sin(pop * Math.PI * 4) * 0.12 * pop + swing(time, 2.1) * 0.018 - heat * 0.07 * (1 - flex);
      const calm = 1 - flex;
      const pump = flex * bounce(time, 3.2);
      const lifted = up * calm + joy; // his legs come along
      body.position.y = LEG + lifted;
      body.scale.set(2 - squash, squash, 2 - squash);
      body.rotation.set(flight ? -0.1 : nod * calm - flex * chin, gaze + flex * twist + (no ?? turn * calm + pop * pop * Math.PI * 2), tilt * calm - flex * bow + flex * swing(time, 1.6) * 0.07 + swing(time, 0.7) * swing(time, 0.31) * 0.05);
      arms[0].rotation.z = flight ? -1.1 : -left * calm - joy * 0.3 - pump * 0.1 - flex * now[0][0];
      arms[1].rotation.z = flight ? 1.1 : right * calm + joy * 0.3 + pump * 0.1 + flex * now[1][0];
      muscles.forEach(({ muscle, forearm, upper, side }, i) => {
        const [, lean, front] = now[i];
        arms[i].rotation.y = -side * front * 0.6 * flex;
        forearm.position.z = front * 1.6 * flex;
        muscle.visible = forearm.visible = flex > 0.02;
        muscle.scale.setScalar(Math.max(0.01, flex * 0.8 + pump * 0.4));
        forearm.scale.setScalar(Math.max(0.01, flex));
        forearm.rotation.set(0, side * front * 0.6 * flex, side * (lean - pump * 0.2 * (1 - front))); // his own turn undoes that of his arm
        const long = i ? limp * fan * calm : 0; // the arm that fans is up and longer, or nobody sees it
        arms[i].position.y = 2.4 + long * 1.3 - limp * calm * 0.4;
        upper.scale.x = 1 + flex * 0.5 + long * 0.6;
        upper.position.x = side * (0.6 + flex * 0.8 + long * 0.6);
      });
      for (const finger of fingers) finger.visible = which === SKY && flex > 0.5;
      const { holds = [], lifts = [] } = wardrobe[look];
      for (const one of [...holds, ...lifts]) one.visible = flex < 0.3; // his hands are fists now
      legs.forEach(({ part, way }, index) => {
        part.position.set(part.position.x, (LEG + 1) / 2 + lifted, way * stance);
        part.rotation.x = flight ? Math.sin(time * 18 + index * 2) * 0.5 : 0;
      });
      if (mood) {
        bubble.rotation.y = thing.rotation.y + gaze;
        bubble.position.copy(thing.position).add(beside.set(-12, 7.6, 1).multiplyScalar(thing.scale.x).applyAxisAngle(bubble.up, bubble.rotation.y));
        bubble.scale.setScalar(thing.scale.x * Math.min(1, 0.4 + (time - spoke) * 4));
      }
      if (time > blinkAt + 0.16) blinkAt = time + 1.8 + Math.random() * 3;
      const shut = Math.max(0, 1 - Math.abs((time - blinkAt) / 0.08 - 1)); // down and up again
      for (const eye of eyes) eye.scale.y = open * (1 - shut * 0.88);
    },
  };
}
