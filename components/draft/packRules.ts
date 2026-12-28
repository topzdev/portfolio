export const ROUND_SECONDS = 20;
export const KINDS = ["gamepad", "frame", "coffee", "lamp", "bug"] as const;

export type Kind = (typeof KINDS)[number];
/** x and y run from 0 to 1 across the playing field. */
export type Item = { id: number; kind: Kind; x: number; y: number };
export type Game = { items: Item[]; bag: number; score: number; left: number; nextDrop: number; made: number };

const BAG_TOP = 0.74;
const BAG_BOTTOM = 0.9;

export const newGame = (): Game => ({ items: [], bag: 0.5, score: 0, left: ROUND_SECONDS, nextDrop: 0, made: 0 });

/** Moves the game on by `seconds`. `reach` is how far from the bag's middle a thing still lands in it. */
export function step(game: Game, seconds: number, reach: number, random = Math.random): Game {
  const left = Math.max(0, game.left - seconds);
  const speed = 0.42 + (ROUND_SECONDS - left) * 0.018;
  let { score, nextDrop, made } = game;
  const items: Item[] = [];

  for (const item of game.items) {
    const y = item.y + speed * seconds;
    if (y >= BAG_TOP && item.y < BAG_BOTTOM && Math.abs(item.x - game.bag) <= reach) {
      score = Math.max(0, score + (item.kind === "bug" ? -1 : 1));
    } else if (y < 1.1) {
      items.push({ ...item, y });
    }
  }

  nextDrop -= seconds;
  if (nextDrop <= 0) {
    // Every third thing is a bug, so there is always something to dodge.
    const kind = made % 3 === 2 ? "bug" : KINDS[Math.floor(random() * (KINDS.length - 1))];
    items.push({ id: made, kind, x: 0.1 + random() * 0.8, y: -0.1 });
    made += 1;
    nextDrop = 0.65;
  }
  return { items, bag: game.bag, score, left, nextDrop, made };
}
