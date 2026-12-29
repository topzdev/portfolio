// Run with: bun scripts/check-stage.ts
import assert from "node:assert/strict";
import { anotherPose, anyWay, nextPlace, teleports, type Place, type View } from "../components/fx/onStage";

const spot = (name: View["name"], clear: number, seen = clear > 0): View => ({ name, clear, seen });
const ask = (at: Place, more: Partial<Parameters<typeof nextPlace>[0]> = {}) => nextPlace({ at, claimed: false, corner: true, open: false, still: true, spots: [], ...more });

assert.equal(ask("corner"), "corner", "stays in the corner without a section");
assert.equal(ask("corner", { spots: [spot("skills", 1)] }), "skills", "goes to a section when the page is still");
assert.equal(ask("corner", { spots: [spot("skills", 1)], still: false }), "corner", "not while it scrolls");
assert.equal(ask("corner", { spots: [spot("skills", 0.6)] }), "corner", "not to one that is half there");
assert.equal(ask("skills", { spots: [spot("skills", 0.6)] }), "skills", "but he stays there");
assert.equal(ask("skills", { spots: [spot("skills", 0.6), spot("music", 1)] }), "skills", "also with the next one there");
assert.equal(ask("skills", { spots: [spot("skills", 0.2), spot("music", 1)] }), "music", "on to the next one");
assert.equal(ask("skills", { spots: [spot("skills", 0.2)] }), "corner", "or back to the corner");
assert.equal(ask("skills", { spots: [spot("skills", 0.2)], still: false }), "skills", "scrolls along with the page");
assert.equal(ask("skills", { spots: [spot("skills", 0)], still: false }), "corner", "in the corner at once when the section is gone");
assert.equal(ask("skills"), "corner", "also when the whole page is");
assert.equal(ask("out", { corner: false, spots: [spot("projects", 1)] }), "projects", "from the hero right to the first section");
assert.equal(ask("corner", { corner: false }), "out", "the hero asks already");
assert.equal(ask("corner", { open: true, spots: [spot("skills", 1)] }), "out", "makes way for the chat");
assert.equal(ask("skills", { open: true, spots: [spot("skills", 0.4)] }), "skills", "at a section he is not in its way");
for (const at of ["out", "corner", "skills"] as const) for (const still of [true, false]) for (const open of [true, false]) assert.equal(ask(at, { claimed: true, still, open, spots: [spot("skills", 1)] }), "out", "never a second one of him beside About me or the footer");

assert.deepEqual([teleports("corner", "skills"), teleports("skills", "corner"), teleports("music", "testimonials"), teleports("out", "projects")], [true, true, true, true]);
assert.deepEqual([teleports("corner", "music"), teleports("contact", "corner"), teleports("music", "contact")], [false, false, false], "still flies to some");
for (const random of [0, 0.34, 0.5, 0.67, 0.999]) {
  assert.ok([0, 1, 2].includes(anotherPose(-1, random)));
  for (const last of [0, 1, 2]) assert.ok([0, 1, 2].includes(anotherPose(last, random)) && anotherPose(last, random) !== last, "another pose every time");
}
for (const last of [0, 1, 2]) assert.notEqual(anotherPose(last, 0), anotherPose(last, 0.999), "either of the other two");
const all = [0, 0.25, 0.5, 0.75];
assert.deepEqual(all.map((random) => anyWay("visit", random, true)), ["fly", "rope", "armor", "web"], "every way is as likely");
assert.deepEqual(all.map((random) => anyWay("visit", random, false)), ["fly", "fly", "rope", "rope"], "nothing new before the page has loaded");
assert.deepEqual([anyWay("teleport", 0.999, true), anyWay("teleport", 0.999, false), anyWay("leave", 0.999, true), anyWay("leave", 0.999, false)], ["portal", "blink", "armor", "fly"]);
console.log("stage ok");
