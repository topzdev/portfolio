/** His little scenes at the section edges. The pictures in public/desk/peek-*.webp are drawn from his 3D model by scripts/render-me.mjs, which also says how he moves in them. */
export type Scene = {
  /** What a picture shows, in metres: its width, and how far it goes above and below the edge he is at. */
  size: { width: number; above: number; below: number };
  /** How many pictures there are, without the ones of `between`. */
  count: number;
  /** After those, one more for each of these: halfway from the first to the second, so that he moves twice as smoothly there. `tween` puts it between them. */
  between?: [number, number][];
  /** The pictures in the order they are shown, 11 a second. */
  play: number[];
  /** The one for visitors who want less motion. */
  still: number;
};

const run = (from: number, to: number) => Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => from + Math.sign(to - from) * i);
const times = (count: number, frames: number[]) => Array.from({ length: count }, () => frames).flat();
const hold = (frame: number, count: number) => Array.from({ length: count }, () => frame);
/** Pictures 0 to 6 bring him in, and the other way round they take him away. 7 is a blink and 8 to 13 are what he does there. */
export const [COME, GO] = [run(0, 6), run(5, 0)];
const DO = run(8, 13);
/** How he takes off in `fly`: down on his knees, and a jump. */
export const LIFT_OFF = [0, 1, 1, 2];
/** A pull-up: up fast, every other picture, a moment with his chin over the line, and down slowly. */
const PULL = [15, 17, 19, 21, ...hold(23, 4), ...run(22, 14), 6, 6, 6];
/** From each picture to the next one, and with `round` from the last to the first. */
const steps = (frames: number[], round = false) => frames.map((frame, i): [number, number] => [frame, frames[(i + 1) % frames.length]]).slice(0, round ? undefined : -1);
const visit = (...middle: number[]) => [...COME, ...hold(6, 5), 7, 7, ...middle, 7, 7, ...hold(6, 4), ...GO];

export const SCENES = {
  projects: { size: { width: 1, above: 0, below: 0.86 }, count: 14, between: steps(DO, true), play: visit(6, 6, ...times(5, DO)), still: 9 },
  skills: { size: { width: 1.2, above: 0.2, below: 1.06 }, count: 14, between: steps(DO, true), play: visit(6, 6, ...times(4, DO)), still: 6 },
  music: { size: { width: 1.1, above: 1.2, below: 0.62 }, count: 14, between: steps(DO, true), play: visit(...times(6, DO)), still: 6 },
  testimonials: { size: { width: 1.2, above: 0.96, below: 0.14 }, count: 14, between: steps(DO, true), play: visit(6, 6, ...times(3, DO)), still: 6 },
  /** 14 to 23 pull him up. */
  contact: { size: { width: 1.3, above: 0.46, below: 2.28 }, count: 24, between: [...steps(DO, true), ...steps(run(14, 23))], play: visit(6, ...times(3, PULL), ...DO), still: 6 },
  /** Not at a section but at the bottom of the screen, as the button of the chat: his arm comes up (8 to 10) and swings from side to side (11 to 15). REACTIONS has what he does there. The edge is the bottom of the screen, but on a phone all of him is on it, down to his shoes. */
  corner: { size: { width: 1.16, above: 0.98, below: 1.12 }, count: 16, between: [...steps(run(0, 6)), [6, 8], ...steps(run(8, 13)), [11, 14], [14, 15]], play: [], still: 6 },
  /** In the footer: he lifts the section above it like a barbell, out of a squat. Scrolling shows the pictures (Footer.module.css), so it has no `play`. The edge here is where the door ends, and he starts with it `LIFT` metres lower. */
  lift: { size: { width: 1.24, above: 0.12, below: 2.06 }, count: 28, play: [], still: 27 },
  /** The corner again, while he looks around: a picture for every way in GAZE, each with his eyes open and shut. */
  gaze: { size: { width: 1.16, above: 0.98, below: 1.12 }, count: 42, play: [], still: 34 },
  /** The corner again: two flexes of nine pictures each and a yawn of ten. */
  antics: { size: { width: 1.16, above: 0.98, below: 1.12 }, count: 28, play: [], still: 5 },
  /** Flies up the screen, his right fist first, when the page goes back to the top. 0 to 2 are how he takes off (LIFT_OFF). */
  fly: { size: { width: 1.16, above: 2.5, below: 0 }, count: 11, play: run(3, 10), still: 3 },
  /** Three poses before he is gone, three pictures each: a third of the way there, nearly there and there. 0 to 2: on one leg with a finger sign, 3 to 5: a side lunge with a finger at his lips, 6 to 8: two fingers at his forehead. */
  teleport: { size: { width: 2.2, above: 2.05, below: 0 }, count: 9, play: [], still: 2 },
  /** The corner again, while music plays: 0 to 7 sway with his fists up, 8 to 15 point to the sky and down, and 16 and 17 are the way there from how he stands. */
  dance: { size: { width: 1.16, above: 0.98, below: 1.12 }, count: 18, between: [...steps(run(0, 7), true), ...steps(run(8, 15), true)], play: [...times(2, run(0, 7)), ...times(2, run(8, 15))], still: 0 },
  /** The corner again, after a long quiet time: 0 to 4 nod off, and 5 to 8 breathe. */
  doze: { size: { width: 1.16, above: 0.98, below: 1.12 }, count: 9, play: [5, 6, 7, 8, 7, 6].flatMap((frame) => hold(frame, 4)), still: 5 },
  /** Down a rope into a section. The rope goes on over the picture (ChatGuy.module.css). */
  rope: { size: { width: 1, above: 2.2, below: 0 }, count: 6, play: run(0, 5), still: 0 },
  /** Another way down into a section: upside down on a thread, in a suit with its hood pulled up. */
  web: { size: { width: 1.2, above: 1.6, below: 0 }, count: 6, play: run(0, 5), still: 0 },
  /** Another way to fly, in flight armour with the faceplate up: picture for picture as in `fly`. */
  armor: { size: { width: 1.16, above: 2.5, below: 0 }, count: 11, play: run(3, 10), still: 3 },
} satisfies Record<string, Scene>;

/** Where he looks in the pictures of `gaze`: from the visitor's left to right, and from up to level. The middle of the bottom row is how he stands in the corner. */
export const GAZE = { x: [-2, -1.4, -0.8, -0.25, 0.4, 1.05, 1.7], y: [-2.2, -1.1, 0] };
export const gazeAt = (column: number, row: number, shut = false) => (row * GAZE.x.length + column) * 2 + Number(shut);

/** What he does in the corner now and then, and what his bubble says meanwhile. A line has 11 letters at most: it has to fit next to the edge of a phone. */
export type Reaction = { scene: keyof typeof SCENES; play: number[]; line: string };
export const REACTIONS = {
  wave: { scene: "corner", play: [8, 9, 10, ...times(3, [11, 12, 13, 12, 11, 14, 15, 14]), 11, 10, 9, 8], line: "Hey there!" },
  biceps: { scene: "antics", play: [...run(0, 8), ...times(3, [7, 6, 5, 6, 7, 8]), ...run(7, 0)], line: "Too strong!" },
  chest: { scene: "antics", play: [...run(9, 17), ...hold(17, 14), ...run(16, 9)], line: "Gym day!" },
  yawn: { scene: "antics", play: [...run(18, 27), ...hold(27, 11), ...run(26, 18)], line: "So sleepy" },
  /** Comes up again on the other side, after he was in the way. */
  aside: { scene: "corner", play: [...COME, ...hold(6, 10)], line: "Oops!" },
  /** Comes up again after his flight. */
  landing: { scene: "corner", play: [...COME, ...hold(6, 14)], line: "Ta-da!" },
  fly: { scene: "fly", play: SCENES.fly.play, line: "Up we go!" },
  /** Comes up again when the chat closes. */
  goodbye: { scene: "corner", play: [...COME, 8, 9, 10, ...times(3, [11, 12, 13, 12, 11, 14, 15, 14]), 11, 10, 9, 8], line: "See you!" },
  asleep: { scene: "doze", play: SCENES.doze.play, line: "Zzz..." },
  awake: { scene: "doze", play: run(4, 0), line: "I'm awake!" },
} satisfies Record<string, Reaction>;

export const [DANCE_IN, DANCE_OUT] = [[16, 17], [17, 16]];
export const NOD_OFF = run(0, 4).flatMap((frame) => hold(frame, 2));

export const LIFT = 1.5;

export const FRAME = 1000 / 11;

/** How many pictures its sheet has. */
export const all = ({ count, between = [] }: Scene) => count + between.length;
export const pictureAt = (scene: Scene, frame: number) => `${(frame / (all(scene) - 1)) * 100}%`;

/** `frames` in half steps: each picture, and then the one halfway to the next, or itself again where there is none. `round` is for what goes on and on. */
export function tween({ count, between = [] }: Scene, frames: number[], round = false): number[] {
  return frames.flatMap((from, i) => {
    const to = frames[i + 1] ?? (round ? frames[0] : from);
    const half = between.findIndex((pair) => pair.includes(from) && pair.includes(to) && from !== to);
    // In a quick pull-up he skips every other picture, and that one is halfway.
    return [from, half >= 0 ? count + half : Math.abs(from - to) === 2 && Math.min(from, to) > DO[5] ? (from + to) / 2 : from];
  });
}

/** One keyframe for each of `frames`, that jumps to the next one. Without those that change nothing, as each one takes the browser time before he starts. */
export function changes(frames: number[], look: (frame: number) => Record<string, string>): Keyframe[] {
  const looks = frames.map((frame, i) => ({ ...look(frame), offset: i / (frames.length - 1), easing: "step-end" }));
  const same = (one: Keyframe, other: Keyframe) => Object.keys(one).every((key) => key === "offset" || one[key] === other[key]);
  return looks.filter((one, i) => !i || i === looks.length - 1 || !same(one, looks[i - 1]));
}

/** Shows the pictures `frames` of a scene, which are half steps, one after the other on an element that has its sheet as background. */
export function playScene(element: HTMLElement, scene: Scene, frames: number[], options?: KeyframeAnimationOptions): Animation {
  const shown = changes([...frames, frames[frames.length - 1]], (frame) => ({ backgroundPositionX: pictureAt(scene, frame) }));
  return element.animate(shown, { duration: (frames.length * FRAME) / 2, fill: "both", ...options });
}
