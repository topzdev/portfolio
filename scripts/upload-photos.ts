// Run with the folder of the originals and the file with the keys: bun scripts/upload-photos.ts <folder> <env file> [photo ...]
// Sends <folder>/ready to Cloudinary, all photos or only the named ones, then asks for every address the site uses. The keys stay in that file: this never prints them.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { hobbies } from "../lib/data/hobbies";
import { boardPhotos } from "../lib/data/me";
import { photos } from "../lib/data/photos";
import { PHOTO_CLOUD, photoFolder, photoId, photoUrl } from "../lib/photoUrl";

const [folder, keys, ...named] = process.argv.slice(2);
if (!keys) throw new Error("Give the folder of the originals and the file with the keys");
const env = Object.fromEntries(readFileSync(keys, "utf8").split(/\r?\n/).filter((line) => line.includes("=")).map((line) => [line.slice(0, line.indexOf("=")).trim(), line.slice(line.indexOf("=") + 1).trim().replace(/^(["'])(.*)\1$/, "$2")]));
if (env.CLOUDINARY_CLOUD_NAME !== PHOTO_CLOUD) throw new Error("These keys are for another cloud than lib/photoUrl.ts");

const files = photos.map(({ file }) => file);
const unknown = named.filter((name) => !files.includes(name));
if (unknown.length) throw new Error(`Not in lib/data/photos.ts: ${unknown}`);

/** Eight at a time; tries again when the connection or Cloudinary has a bad moment. */
async function each<T>(items: T[], work: (item: T) => Promise<void>) {
  const left = [...items];
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let item = left.shift(); item !== undefined; item = left.shift()) {
      for (let attempt = 1; ; attempt++) {
        try {
          await work(item);
          break;
        } catch (error) {
          if (attempt === 4) throw error;
          await new Promise((next) => setTimeout(next, attempt * 2000));
        }
      }
    }
  }));
}

let size = 0;
await each(named.length ? named : files, async (file) => {
  const data = readFileSync(join(folder, "ready", photoFolder(file), `${file}.webp`));
  const fields: Record<string, string> = {
    asset_folder: `portfolio/travel/${photoFolder(file)}`,
    invalidate: "true",
    overwrite: "true",
    public_id: photoId(file),
    timestamp: `${Math.floor(Date.now() / 1000)}`,
  };
  // Signed as Cloudinary asks: the fields by name, then the secret.
  const signature = createHash("sha1").update(Object.entries(fields).map(([name, value]) => `${name}=${value}`).join("&") + env.CLOUDINARY_API_SECRET).digest("hex");
  const form = new FormData();
  for (const [name, value] of Object.entries({ ...fields, api_key: env.CLOUDINARY_API_KEY, signature })) form.set(name, value);
  form.set("file", new Blob([data], { type: "image/webp" }), `${file}.webp`);
  const answer = await fetch(`https://api.cloudinary.com/v1_1/${PHOTO_CLOUD}/image/upload`, { method: "POST", body: form });
  if (!answer.ok) throw new Error(`${file}: ${answer.status}`); // its text can hold the key
  if ((await answer.json()).public_id !== photoId(file)) throw new Error(`${file} got another name`);
  size += data.length;
});
console.log(`${named.length || files.length} sent, ${(size / 1e6).toFixed(1)} MB`);

const urls = files.flatMap((file) => [photoUrl(file, "square"), photoUrl(file, "full")]).concat([...boardPhotos.map(({ file }) => file), ...hobbies.flatMap(({ photo }) => photo ?? [])].map((file) => photoUrl(file, "card")));
await each(urls, async (url) => {
  const { status } = await fetch(url, { headers: { Accept: "image/avif,image/webp,*/*" } });
  if (status !== 200) throw new Error(`${status} ${url}`);
});
console.log(`${urls.length} addresses: 200`);
