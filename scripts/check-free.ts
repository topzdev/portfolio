// Run with: bun scripts/check-free.ts
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { CAMERA_BOX, keep, pivot, TARGET_BOX } from "../components/draft/setup/free";
import { BACK, HEIGHT, LEFT, RIGHT, ROOM_END } from "../components/draft/setup/room";

assert.ok(CAMERA_BOX.min.x > LEFT && CAMERA_BOX.max.x < RIGHT && CAMERA_BOX.min.y > 0 && CAMERA_BOX.max.y < HEIGHT && CAMERA_BOX.min.z > BACK && CAMERA_BOX.max.z < ROOM_END, "the camera stays between the walls");
assert.ok(CAMERA_BOX.containsBox(TARGET_BOX), "it can always see the point it turns about");

const roll = (far: number) => (Math.random() - 0.5) * far;
const slack = CAMERA_BOX.clone().expandByScalar(1e-6);
for (let i = 0; i < 20000; i++) {
  const eye = new Vector3(roll(30), roll(30), roll(30)), target = new Vector3(roll(8), roll(8), roll(8));
  const way = eye.clone().sub(target).normalize();
  keep(eye, target);
  assert.ok(slack.containsPoint(eye) && TARGET_BOX.containsPoint(target), "nothing gets out");
  assert.ok(eye.clone().sub(target).normalize().dot(way) > 0.9999, "it still looks the same way");
}
const eye = new Vector3(0.35, 1.55, 2.9), target = new Vector3(0.12, 1.1, 0);
keep(eye, target);
assert.deepEqual([eye.toArray(), target.toArray()], [[0.35, 1.55, 2.9], [0.12, 1.1, 0]], "inside, nothing moves");

// The window lies outside the box: it turns about a point before it, and the picture does not jump.
const [from, to] = [new Vector3(0.35, 1.42, 1.25), new Vector3(-1.35, 1.27, 0.97)];
const about = pivot(from, to, new Vector3());
assert.ok(TARGET_BOX.clone().expandByScalar(1e-6).containsPoint(about) && about.clone().sub(from).normalize().dot(to.clone().sub(from).normalize()) > 0.9999, "takes over without a jump");
console.log("free ok");
