// Run with: bun scripts/check-photos.ts
// The photos on the desk's phone: every file is there, small, listed, and holds nothing but the picture.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { albums } from "../lib/data/photos";

const listed = albums.flatMap(({ photos }) => photos.flatMap(({ file, alt }) => {
  assert.ok(alt, `${file} needs words for screen readers`);
  return [`${file}.webp`, `${file}-small.webp`];
}));
assert.deepEqual(readdirSync("public/photos").sort(), [...listed].sort(), "the files in public/photos are the listed ones");
for (const file of listed) {
  const data = readFileSync(`public/photos/${file}`);
  assert.ok(data.length < (file.endsWith("-small.webp") ? 25_000 : 160_000), `${file} is too big`);
  assert.equal(data.readUInt32LE(4) + 8, data.length, `${file} has something after the picture`);
  // Every part of a WebP file has a name. Only the picture itself may be there: no EXIF, XMP or ICCP.
  for (let at = 12; at < data.length; at += 8 + data.readUInt32LE(at + 4) + (data.readUInt32LE(at + 4) % 2))
    assert.match(data.toString("latin1", at, at + 4), /^VP8[ L]$/, `${file} holds more than the picture`);
}
console.log(`${listed.length / 2} photos: OK`);
