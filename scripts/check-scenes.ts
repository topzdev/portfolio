// Run with: bun scripts/check-scenes.ts
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import heads from "../components/fx/heads.json";
import outlines from "../components/fx/outlines.json";
import { COME, DANCE_IN, DANCE_OUT, GAZE, gazeAt, GO, LIFT, LIFT_OFF, NOD_OFF, REACTIONS, SCENES, type Scene } from "../components/fx/scenes";

/** Without the pictures that bring him in and take him away. */
const SPECIAL = ["fly", "teleport", "dance", "doze", "rope", "web", "armor"];
for (const [name, scene] of Object.entries(SCENES) as [keyof typeof SCENES, Scene][]) {
  assert.ok([...scene.play, scene.still, ...(SPECIAL.includes(name) ? [] : [...COME, ...GO])].every((frame) => Number.isInteger(frame) && frame >= 0 && frame < scene.count), `${name} only shows pictures it has`);
  if (name === "lift") assert.ok(scene.still === scene.count - 1 && LIFT < scene.size.below, "the lift ends with the door up");
  else if (!["corner", "gaze", "antics", ...SPECIAL].includes(name)) assert.ok(scene.play.length > 30 && scene.play.length < 100, `${name} takes 3 to 9 seconds`);
  assert.ok(existsSync(new URL(`../public/desk/peek-${name}.webp`, import.meta.url)), `${name} is drawn: run scripts/render-me.mjs`);
  if (!["gaze", "antics", "dance", "doze"].includes(name)) assert.match(outlines[name as keyof typeof outlines], /^polygon\((\d+% \d+%,?)+\)$/, `${name} can be clicked`);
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
assert.ok([...DANCE_IN, ...DANCE_OUT].every((frame) => frame < SCENES.dance.count) && NOD_OFF.every((frame) => frame < SCENES.doze.count), "he gets in and out of a dance, and nods off");
assert.equal(gazeAt(3, 2), SCENES.gaze.still, "at rest he looks ahead");
assert.deepEqual(SCENES.armor, SCENES.fly, "in armour he flies as he does without");
console.log("scenes ok");
