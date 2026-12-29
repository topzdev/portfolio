// Run with: bun scripts/check-photos.ts
// The photos on the desk's phone and on the map of /me: every file is there, small, listed, and holds nothing but the picture. Every place is on the map and can be reached.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { PH_VIEWBOX } from "../lib/data/philippinesMap";
import { albums } from "../lib/data/photos";
import { fitGroup, groupPins, MAX_ZOOM, pinsOf, WHOLE, zoomAt } from "../lib/photoMap";

const listed = albums.flatMap(({ photos }) => photos.flatMap(({ file, alt }) => {
  assert.ok(alt, `${file} needs words for screen readers`);
  return [`${file}.webp`, `${file}-small.webp`];
}));
assert.deepEqual(readdirSync("public/photos").sort(), [...listed].sort(), "the files in public/photos are the listed ones");
for (const file of listed) {
  const data = readFileSync(`public/photos/${file}`);
  assert.ok(data.length < (file.endsWith("-small.webp") ? 25_000 : 500_000), `${file} is too big`);
  assert.equal(data.readUInt32LE(4) + 8, data.length, `${file} has something after the picture`);
  // Every part of a WebP file has a name. Only the picture itself may be there: no EXIF, XMP or ICCP.
  for (let at = 12; at < data.length; at += 8 + data.readUInt32LE(at + 4) + (data.readUInt32LE(at + 4) % 2))
    assert.match(data.toString("latin1", at, at + 4), /^VP8[ L]$/, `${file} holds more than the picture`);
}

const pins = pinsOf(albums);
for (const { place, x, y } of pins) assert.ok(x > 0 && x < PH_VIEWBOX.width && y > 0 && y < PH_VIEWBOX.height, `${place} is off the map`);
for (const width of [280, 350, 520]) {
  assert.equal(groupPins(pins, MAX_ZOOM, width).length, pins.length, `every place has its own pin at full zoom, ${width}px wide`);
  // Tapping a group must always get closer to that.
  for (let k = 1; k < MAX_ZOOM; k *= 1.2) for (const group of groupPins(pins, k, width)) if (group.length > 1) assert.ok(fitGroup(group).k > k, `${group.map(({ place }) => place)} stays one pin`);
}
// Zooming keeps the point under the finger where it is, and out again is the whole map.
const [view, point] = [{ k: 2, x: 60, y: 100 }, { x: 150, y: 200 }];
const closer = zoomAt(view, 4, point);
assert.ok(Math.abs((point.x - view.x) * view.k - (point.x - closer.x) * closer.k) < 1e-9);
assert.deepEqual(zoomAt(closer, 0.5, point), WHOLE);

console.log(`${listed.length / 2} photos: OK`);
