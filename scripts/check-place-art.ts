// Run with: bun scripts/check-place-art.ts
// Every place on /me has a sticker and the drawing of its stamp, and no file is left over.
import assert from "node:assert/strict";
import { existsSync, readdirSync, statSync } from "node:fs";
import { albums } from "../lib/data/photos";
import { photoFolder } from "../lib/photoUrl";

for (const [folder, heaviest] of [["public/stickers", 40_000], ["public/stamps", 12_000]] as const) {
  for (const { photos } of albums) {
    const file = `${folder}/${photoFolder(photos[0].file)}.webp`;
    assert.ok(existsSync(file) && statSync(file).size < heaviest, `${file} is missing or too heavy`);
  }
  assert.equal(readdirSync(folder).length, albums.length, `${folder} has a file of no place`);
}

console.log("Stickers and stamps: OK");
