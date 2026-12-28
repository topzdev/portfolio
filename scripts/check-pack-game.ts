// Run with: bun scripts/check-pack-game.ts
import assert from "node:assert/strict";
import { newGame, step, type Game, type Kind } from "../components/draft/packRules";

const falling = (kind: Kind, x: number, score = 3): Game => ({
  ...newGame(),
  score,
  nextDrop: 9,
  items: [{ id: 0, kind, x, y: 0.73 }],
});

assert.equal(step(falling("coffee", 0.55), 0.05, 0.1).score, 4, "a thing over the bag scores");
assert.equal(step(falling("coffee", 0.55), 0.05, 0.1).items.length, 0, "and is gone, so it scores once");
assert.equal(step(falling("coffee", 0.8), 0.05, 0.1).score, 3, "a miss changes nothing");
assert.equal(step(falling("bug", 0.5), 0.05, 0.1).score, 2, "a bug costs a point");
assert.equal(step(falling("bug", 0.5, 0), 0.05, 0.1).score, 0, "the score never goes below zero");

let game = newGame();
for (let i = 0; i < 20 * 60 + 5; i++) game = step(game, 1 / 60, 0.1);
assert.equal(game.left, 0, "a round ends");
assert.ok(game.made > 25 && game.items.length < 8, "things keep falling and are cleared away");
console.log("pack game ok");
