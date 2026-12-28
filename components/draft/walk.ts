/** `stride` is where he is in his step, in radians: two steps are a full turn. `turn` is how far he faces the way he goes (the visitor's left), 0 to 1. */
export type Pose = { stride: number; turn: number };

const LOOP = 8;
/** How far down his soles are, in heights of his box, from its top. At 1 / SOLES of his size they are on the line under it. */
const SOLES = 2.06;
/** His turn to the visitor over two steps, `p` running from 0 to 1. */
const turned = (p: number) => 1 - p * p * (3 - 2 * p);
/** What is on /desk/walk.webp, side by side (scripts/render-me.mjs), all of him: two steps, then two more as he turns to the visitor. */
export const SHEET: Pose[] = [
  ...Array.from({ length: LOOP }, (_, i) => ({ stride: (i / LOOP) * Math.PI * 2, turn: 1 })),
  ...Array.from({ length: LOOP }, (_, i) => ({ stride: ((i + 1) / LOOP) * Math.PI * 2, turn: turned((i + 1) / LOOP) })),
];

/** The picture on the sheet that comes closest. In his turn it goes by `turn` alone: on the way back out his stride is not the sheet's. */
export function sheetFrame({ stride, turn }: Pose): number {
  if (turn > (1 + SHEET[LOOP].turn) / 2) return Math.round((stride / (Math.PI * 2)) * LOOP) % LOOP;
  let best = LOOP;
  for (let i = LOOP + 1; i < SHEET.length; i++) if (Math.abs(SHEET[i].turn - turn) < Math.abs(SHEET[best].turn - turn)) best = i;
  return best;
}

/** Whether there is room for his stride `beside` the line under him, to its right. `width` is that of his box. */
export const hasRoom = (beside: number, width: number) => beside >= width * 0.8;

/** How big he is as he sets off. With room beside the line, as big as keeps his soles on a screen with `below` pixels from the top of his box down.
 * Without, small enough to walk on the line. */
export const fit = (below: number, height: number, wide: boolean) => (wide ? Math.min(1, Math.max(0.65, below / height / SOLES)) : 1 / SOLES);

/** How many steps take him `far`, in heights of his box at rest: about as far as his legs go, so that his feet don't slide.
 * An even number, so that he arrives the way the pictures of his turn to the visitor are drawn, and at least two before he turns. */
export const stepsFor = (far: number) => 2 * Math.max(2, Math.round(far * 1.05));

/** Whether he belongs in his place. `top` is that of his box, and `late` is that the visitor has stopped with most of it on screen. */
export function wanted(isIn: boolean, top: number, height: number, viewport: number, late: boolean, wide: boolean): boolean {
  const showing = (viewport - top) / height;
  if (top + height < 0) return isIn; // scrolled on past him
  if (isIn) return showing >= 0.35; // back up, and he leaves again
  if (showing < 0.4) return false;
  // Once his feet would be on screen, or he is as high as he gets. Without room beside the line, his feet are on it.
  return late || top <= 80 || top + height * (wide ? SOLES : 1) <= viewport;
}

/** His walk in, `done` running from 0 to 1. `left` is the share of the way still to go. He turns to the visitor over the last two of the `steps`. */
export function walkAt(done: number, steps: number): Pose & { left: number } {
  const left = (1 - Math.min(1, Math.max(0, done))) ** 1.4; // slows down as he arrives
  return { left, stride: (1 - left) * steps * Math.PI, turn: turned(1 - Math.min(1, (left * steps) / 2)) };
}
