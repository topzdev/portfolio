// Run with: bun scripts/check-photos.ts [folder of the originals]
// The photos on the desk's phone and on the map of /me: every one has words, a good name and an address at Cloudinary, none is in this repo, and every place is on the map and can be reached.
// With the folder it also looks at its ready files: they are the listed ones and hold nothing but the picture.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { hobbies } from "../lib/data/hobbies";
import { boardPhotos, nextTrips } from "../lib/data/me";
import { PH_VIEWBOX } from "../lib/data/philippinesMap";
import { albums, photos } from "../lib/data/photos";
import { fitGroup, groupPins, growthOf, homeOf, MAP, MAX_ZOOM, pinsOf, scaleOf, tripView, zoomAt } from "../lib/photoMap";
import { photoFolder, photoUrl } from "../lib/photoUrl";
import { span, trips, visitsTo } from "../lib/trips";

for (const { file, alt, place } of photos) {
  assert.ok(alt, `${file} needs words for screen readers`);
  assert.match(file, /^[a-z-]+-20\d\d-[01]\d-[0-3]\d-\d+$/, `${file} is not <place>-<date>-<number>`);
  assert.equal(photoFolder(file), albums.find((album) => album.place === place)!.photos[0].file.replace(/-\d.*/, ""), `${file} is in the folder of another place`);
}
assert.equal(new Set(photos.map(({ file }) => file)).size, photos.length, "two photos have the same name");
assert.equal(photoUrl("el-nido-2025-05-17-4", "square").split("/upload/")[1], "c_fill,g_auto,h_240,w_240/f_auto,q_auto/v2/portfolio/travel/el-nido/el-nido-2025-05-17-4");
assert.equal(boardPhotos.length, 6, "a photo on the board has another name");
for (const { photo } of hobbies) assert.ok(!photo || photos.some(({ file }) => file === photo), `${photo} is not in the list`);
const tracked = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { encoding: "utf8" });
for (const { file } of photos) assert.ok(!tracked.includes(file), `${file} is in the repo`);
assert.ok(!tracked.includes("public/photos/"), "photos are on Cloudinary, not in public/photos");

// Every photo is in one trip, the trips are in order, and a day on which I only posted is never shown.
assert.deepEqual(trips.flatMap((trip) => trip.photos.map(({ file }) => file)).sort(), photos.map(({ file }) => file).sort(), "a photo is in no trip or in two");
assert.deepEqual(trips.map(({ id }) => id), [...new Set(trips.map(({ id }) => id))].sort(), "the trips are out of order, or two start on the same day");
for (const { place, photos } of albums) assert.equal(visitsTo(place).photos.length, photos.length, `${place}: a photo is missing from its visits`);
assert.deepEqual([span(["2023-04-17", "2023-04-15"]), span(["2024-11-04", "2024-10-31"]), span(["2025-12-31", "2026-01-02"]), span(["2024-01-28"]), span(["2025-07-06"])], ["15–17 Apr 2023", "31 Oct – 4 Nov 2024", "31 Dec 2025 – 2 Jan 2026", "28 Jan 2024", "Jul 2025"]);
assert.deepEqual(visitsTo("Boracay").when, ["15–17 Apr 2023"], "the photos posted in May are from the trip in April");

const originals = process.argv[2];
if (originals) {
  const ready = join(originals, "ready");
  const made = readdirSync(ready).flatMap((folder) => readdirSync(join(ready, folder)).map((file) => `${folder}/${file}`));
  assert.deepEqual(made.sort(), photos.map(({ file }) => `${photoFolder(file)}/${file}.webp`).sort(), "the ready files are the listed ones");
  for (const file of made) {
    const data = readFileSync(join(ready, file));
    assert.equal(data.readUInt32LE(4) + 8, data.length, `${file} has something after the picture`);
    // Every part of a WebP file has a name. Only the picture itself may be there: no EXIF, XMP or ICCP.
    for (let at = 12; at < data.length; at += 8 + data.readUInt32LE(at + 4) + (data.readUInt32LE(at + 4) % 2))
      assert.match(data.toString("latin1", at, at + 4), /^VP8[ L]$/, `${file} holds more than the picture`);
  }
}

const pins = pinsOf(albums);
for (const { place, x, y } of pins) assert.ok(x > 0 && x < PH_VIEWBOX.width && y > 0 && y < PH_VIEWBOX.height, `${place} is off the map`);
for (const { place, x, y } of pinsOf(nextTrips)) assert.ok(x > MAP.left && x < MAP.left + MAP.width && y > MAP.top && y < MAP.top + MAP.height, `${place} is off the map`);
for (const frame of [{ width: 280, height: 350 }, { width: 370, height: 460 }, { width: 1380, height: 800 }]) {
  const home = homeOf(frame);
  assert.equal(groupPins(pins, MAX_ZOOM, frame).length, pins.length, `every place has its own pin at full zoom, ${frame.width}px wide`);
  // Photos start small and never shrink below that; close by, some are larger.
  assert.ok(growthOf(groupPins(pins, 1, frame), 1, frame).every((times) => times === 1) && Math.max(...growthOf(groupPins(pins, 12, frame), 12, frame)) > 1.5);
  // Playing my trips, what travels is always in the picture.
  for (const a of pins) for (const b of pins) for (const part of [0, 0.25, 0.5, 0.75, 1]) {
    const seen = tripView(a, b, part, frame);
    const [left, top] = [(a.x + (b.x - a.x) * part - seen.x) * scaleOf(frame, seen.k) / frame.width, (a.y + (b.y - a.y) * part - seen.y) * scaleOf(frame, seen.k) / frame.height];
    assert.ok(left > 0.2 && left < 0.8 && top > 0.2 && top < 0.8, `${a.place} to ${b.place} leaves the picture, ${frame.width}px wide`);
  }
  // Tapping a group must always get closer to that.
  for (let k = 1; k < MAX_ZOOM; k *= 1.2) for (const group of groupPins(pins, k, frame)) if (group.length > 1) assert.ok(fitGroup(group, frame).k > k, `${group.map(({ place }) => place)} stays one pin, ${frame.width}px wide`);
  // The map opens with all of my places, zooming keeps the point under the finger where it is, and out again is how it opened.
  const point = { x: 150, y: 250 };
  const [view, closer] = [zoomAt(home, 2, frame, point), zoomAt(home, 4, frame, point)];
  for (const { place, x } of pins) assert.ok(x > home.x, `${place} is not on the map when it opens, ${frame.width}px wide`);
  assert.ok(Math.abs((point.x - view.x) * view.k - (point.x - closer.x) * closer.k) < 1e-9);
  const back = zoomAt(closer, 0.5, frame, point);
  assert.ok(back.k === 1 && Math.hypot(back.x - home.x, back.y - home.y) < 1e-9);
}

// Each pin's nearest outline on the drawn map: two places are on the same island only if they are on the same outline. Boracay is too small to have one.
const outlines = readFileSync("public/philippines.svg", "utf8").match(/ d="([^"]+)"/)![1].split("z").filter(Boolean).map((line) => {
  const [[x, y], ...steps] = line.slice(1).split(/[l ]/).map(Number).reduce<number[][]>((all, n, i) => (i % 2 ? all.at(-1)!.push(n) : all.push([n]), all), []);
  return steps.reduce((all, [dx, dy]) => [...all, [all.at(-1)![0] + dx, all.at(-1)![1] + dy]], [[x, y]]);
});
const outlineOf = ({ x, y }: { x: number; y: number }) => {
  const away = outlines.map((points) => {
    let inside = false;
    const near = points.map(([ax, ay], i) => {
      const [bx, by] = points[(i + 1) % points.length];
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
      const t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)));
      return Math.hypot(ax + t * (bx - ax) - x, ay + t * (by - ay) - y);
    });
    return inside ? 0 : Math.min(...near);
  });
  return away.indexOf(Math.min(...away));
};
const drawn = pins.filter(({ island }) => island !== "Boracay");
for (const a of drawn) for (const b of drawn) assert.equal(a.island === b.island, outlineOf(a) === outlineOf(b), `${a.place} (${a.island}) and ${b.place} (${b.island}): the map says otherwise`);

console.log(`${photos.length} photos in ${albums.length} places: OK${originals ? ", and so are the ready files" : ""}`);
