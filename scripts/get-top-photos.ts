/**
 * Saves the two photos at the top of /me into public/travel, in the sizes the page asks for: from the site itself they show sooner than from Cloudinary.
 * They are personal, so git ignores that folder. Runs automatically before `dev` and `build`.
 */
import { existsSync, mkdirSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { photoUrl, TOP_PHOTOS, topPhoto } from "../lib/photoUrl";

/** WebP by the Accept header and not in the address, which would be one more size to pay for. */
async function get(url: string) {
  const answer = await fetch(url, { headers: { accept: "image/webp" }, signal: AbortSignal.timeout(15_000) });
  if (!answer.ok || answer.headers.get("content-type") !== "image/webp") throw new Error(`answered ${answer.status} ${answer.headers.get("content-type")}`);
  return Buffer.from(await answer.arrayBuffer());
}

await Promise.all(TOP_PHOTOS.flatMap((file) => (["small", "top"] as const).map(async (size) => {
  const path = join(import.meta.dirname, "../public", topPhoto(file, size));
  if (existsSync(path)) return;
  const url = photoUrl(file, size);
  for (let left = 3; ; left--) {
    try {
      const picture = await get(url);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(`${path}.part`, picture);
      renameSync(`${path}.part`, path); // never half a photo under the real name
      return;
    } catch (error) {
      if (left > 1) await new Promise((done) => setTimeout(done, 2000));
      else {
        console.error(`\nThe build stopped: a photo at the top of /me could not be fetched from Cloudinary (${error instanceof Error ? error.message : error}).\n${url}\nThe site that is online now is not touched. Build again when Cloudinary works.\n`);
        process.exit(1);
      }
    }
  }
})));
