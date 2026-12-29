// Run with: bun scripts/check-scenes.ts
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import heads from "../components/fx/heads.json";
import outlines from "../components/fx/outlines.json";
import { COME, GAZE, gazeAt, GO, LIFT, LIFT_OFF, REACTIONS, SCENES, type Scene } from "../components/fx/scenes";

for (const [name, scene] of Object.entries(SCENES) as [keyof typeof SCENES, Scene][]) {
  assert.ok([...scene.play, scene.still, ...(name === "fly" || name === "teleport" ? [] : [...COME, ...GO])].every((frame) => Number.isInteger(frame) && frame >= 0 && frame < scene.count), `${name} only shows pictures it has`);
  if (name === "lift") assert.ok(scene.still === scene.count - 1 && LIFT < scene.size.below, "the lift ends with the door up");
  else if (!["corner", "gaze", "antics", "fly", "teleport"].includes(name)) assert.ok(scene.play.length > 30 && scene.play.length < 100, `${name} takes 3 to 9 seconds`);
  assert.ok(existsSync(new URL(`../public/desk/peek-${name}.webp`, import.meta.url)), `${name} is drawn: run scripts/render-me.mjs`);
  if (name !== "gaze" && name !== "antics") assert.match(outlines[name], /^polygon\((\d+% \d+%,?)+\)$/, `${name} can be clicked`);
  assert.equal(heads[name].length, scene.count, `${name} says where his head is in every picture: run scripts/render-me.mjs heads`);
  // In the first pictures of `projects` his head is still past the side of the screen.
  assert.ok(heads[name].every((spot, i) => spot.length === 2 && spot.every(Number.isFinite) && spot[0] >= 0 && (spot[0] <= 1 || (name === "projects" && i < 3))), `his head is in the width of ${name}`);
}
for (const [name, { scene, play, line }] of Object.entries(REACTIONS)) {
  assert.ok(play.length && play.every((frame) => Number.isInteger(frame) && frame >= 0 && frame < SCENES[scene].count), `${name} only shows pictures it has`);
  assert.ok(line.length <= 11, `the line of ${name} fits on a phone`);
}
assert.equal(gazeAt(GAZE.x.length - 1, GAZE.y.length - 1, true), SCENES.gaze.count - 1, "there is a picture for every way he looks");
assert.ok(SCENES.fly.play.every((frame) => !LIFT_OFF.includes(frame)), "he takes off once");
assert.equal(gazeAt(3, 2), SCENES.gaze.still, "at rest he looks ahead");
console.log("scenes ok");
