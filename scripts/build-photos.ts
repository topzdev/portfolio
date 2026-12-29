// Run with the folder of the originals: bun scripts/build-photos.ts <folder>
// Makes public/photos from them: without metadata, with plates and names blurred, at two sizes. The originals never go in the repo.
import { join } from "node:path";
import sharp from "sharp";

type Box = [left: number, top: number, width: number, height: number];
/** Each photo's original, and what must not be readable on it, in pixels of that original. */
const PHOTOS: Record<string, [original: string, hide?: Box[]]> = {
  "coron-1": ["highlights/06-coron.jpg", [[68, 710, 36, 16]]], // number on a boat
  "coron-2": ["highlights/12-coron.jpg"],
  "coron-3": ["highlights/14-coron.jpg"],
  "el-nido-1": ["insta-2.jpg", [[195, 555, 21, 13], [476, 620, 25, 20], [371, 627, 21, 13], [61, 534, 24, 13]]], // car plates
  "el-nido-2": ["highlights/51-el-nido.jpg"],
  "el-nido-3": ["highlights/59-el-nido.jpg"],
  "puerto-princesa-1": ["highlights/68-puerto-princesa.jpg"],
  "cebu-1": ["highlights/73-cebu.jpg"],
  "cebu-2": ["highlights/76-cebu.jpg"],
  "cebu-3": ["highlights/77-cebu.jpg"],
  "cebu-4": ["highlights/80-cebu.jpg", [[187, 529, 22, 20]]], // wristband
  "camiguin-1": ["highlights/39-camiguin.jpg"],
  "camiguin-2": ["highlights/40-camiguin.jpg"],
  "bukidnon-1": ["highlights/26-bukidnon.jpg"],
  "cdo-1": ["highlights/36-cdo.jpg"],
  "iloilo-1": ["insta-3.jpg"],
  "puerto-galera-1": ["insta-5.jpg"],
  "laguna-1": ["highlights/18-laguna.jpg"],
  "batangas-1": ["insta-1.jpg"],
  "cebu-5": ["insta-4.jpg"],
  "baguio-1": ["insta-6.jpg", [[374, 228, 122, 62], [496, 218, 42, 48], [210, 278, 74, 34]]], // names and small print on the stalls
  "boracay-1": ["insta-7.jpg"],
};

const folder = process.argv[2];
if (!folder) throw new Error("Give the folder of the originals");
for (const [name, [original, hide = []]] of Object.entries(PHOTOS)) {
  const source = join(folder, original);
  // Made of a few pixels only, so nothing can be read back out of it.
  const covers = await Promise.all(hide.map(async ([left, top, width, height]) => {
    const few = await sharp(source).extract({ left, top, width, height }).resize(Math.ceil(width / 12), Math.ceil(height / 12), { fit: "fill", kernel: "cubic" }).png().toBuffer();
    return { input: await sharp(few).resize(width, height, { fit: "fill", kernel: "cubic" }).png().toBuffer(), left, top };
  }));
  // First the whole picture: in one go sharp would shrink it before it covers anything. sharp writes no metadata unless told to.
  const clean = await sharp(source).composite(covers).png().toBuffer();
  await sharp(clean).webp({ quality: 80, effort: 6 }).toFile(`public/photos/${name}.webp`);
  await sharp(clean).resize(240, 240, { position: "attention" }).webp({ quality: 70, effort: 6 }).toFile(`public/photos/${name}-small.webp`);
}
