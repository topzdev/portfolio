// Run with: bun scripts/check-walk.ts
import assert from "node:assert/strict";
import { fit, hasRoom, SHEET, sheetFrame, stepsFor, walkAt, wanted } from "../components/draft/walk";

assert.equal(SHEET.length, 16);
SHEET.forEach((pose, i) => assert.equal(sheetFrame(pose), i, `picture ${i} shows its own pose`));
assert.deepEqual(walkAt(0, 4), { left: 1, stride: 0, turn: 1 }, "starts all the way out, facing left");
const end = walkAt(1.2, 4);
assert.deepEqual([end.left, end.turn], [0, 0], "ends in place, facing the visitor, also when a frame comes late");
for (const steps of [2, 4, 6, 8]) {
  const at = (left: number) => walkAt(1 - left ** (1 / 1.4), steps);
  assert.ok(Math.abs(at(2 / steps).turn - 1) < 1e-9, "faces the way he goes until the last two steps");
  assert.ok(Math.abs(at(1 / steps).turn - 0.5) < 1e-9, "half turned one step from the end");
  assert.ok(Math.abs(walkAt(1, steps).stride % (Math.PI * 2)) < 1e-9, "ends as the last picture is drawn");
}

let before = walkAt(0, 6);
for (let i = 0; i <= 200; i++) {
  const now = walkAt(i / 200, 6);
  assert.ok(now.left <= before.left && now.turn <= before.turn, "never goes back");
  assert.ok(SHEET[sheetFrame(now)], "always has a picture");
  before = now;
}
assert.deepEqual([hasRoom(176, 432), hasRoom(416, 432)], [false, true], "a 1440 screen has no room beside the line, a 1920 one does");
// A box 500 high. With room: as big as keeps his soles on screen, within limits. Without: his soles are on the line.
assert.deepEqual([fit(1200, 500, true), +fit(772.5, 500, true).toFixed(3), fit(0, 500, true)], [1, 0.75, 0.65]);
assert.equal(fit(1200, 500, false), 1 / 2.06);
assert.equal(wanted(false, 800, 480, 900, true, false), false, "not while he is barely on screen");
assert.equal(wanted(false, 400, 480, 900, false, true), false, "waits for room for his legs");
assert.equal(wanted(false, 400, 480, 900, false, false), true, "comes once the line is on screen, to walk on it");
assert.equal(wanted(false, 450, 480, 900, false, false), false, "not before");
assert.equal(wanted(false, 400, 480, 900, true, true), true, "comes anyway when the visitor stops");
assert.equal(wanted(false, 60, 480, 900, false, true), true, "comes when he is as high as he gets");
assert.equal(wanted(true, 500, 480, 900, false, true), true, "stays");
assert.equal(wanted(true, 750, 480, 900, false, true), false, "leaves when scrolled back up");
assert.equal(wanted(true, -900, 480, 900, false, true), true, "stays when scrolled on");
assert.equal(wanted(false, -900, 480, 900, true, true), false, "does not come for nobody");
for (let far = 0; far < 6; far += 0.1) assert.ok(stepsFor(far) % 2 === 0 && stepsFor(far) >= 4, "side on first, and arrives the way his turn is drawn");
console.log("walk ok");
