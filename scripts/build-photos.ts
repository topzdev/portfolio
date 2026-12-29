// Run with the folder of the originals: bun scripts/build-photos.ts <folder>
// Makes public/photos from them: without metadata, with plates and names blurred, at two sizes. The originals never go in the repo.
import { join } from "node:path";
import sharp from "sharp";

type Box = [left: number, top: number, width: number, height: number];
/** Each photo's original, what must not be readable on it, in pixels of that original, and how far to turn one that lies on its side. */
const PHOTOS: Record<string, [original: string, hide?: Box[], turn?: number]> = {
  "coron-1": ["highlights/06-coron.jpg", [[0, 1924, 182, 28], [194, 1918, 94, 28], [850, 1958, 84, 46], [1056, 1856, 36, 20], [768, 1765, 36, 21], [1054, 1814, 46, 38]]], // boat numbers, a swimmer
  "coron-2": ["highlights/12-coron.jpg"],
  "coron-3": ["highlights/14-coron.jpg"],
  "coron-4": ["highlights/01-coron.jpg", [[1262, 394, 28, 30], [142, 527, 34, 26], [50, 2083, 46, 22], [290, 2101, 46, 23]]], // numbers on the plane and carts
  "coron-5": ["highlights/02-coron.jpg", [[534, 1739, 20, 15]]], // name badge
  "coron-6": ["highlights/03-coron.jpg", [[1094, 1872, 196, 50]]], // phone screen
  "coron-7": ["highlights/04-coron.jpg"],
  "coron-8": ["highlights/05-coron.jpg"],
  "coron-9": ["highlights/07-coron.jpg", [[88, 930, 112, 140], [750, 965, 56, 56], [862, 955, 66, 100]]], // children’s faces
  "coron-10": ["highlights/08-coron.jpg"],
  "coron-11": ["highlights/09-coron.jpg"],
  "coron-12": ["highlights/10-coron.jpg", [[1210, 1759, 62, 20]]], // name on a boat
  "coron-13": ["highlights/11-coron.jpg", [[0, 1266, 112, 48], [0, 1606, 106, 106]]], // boat numbers
  "coron-14": ["highlights/13-coron.jpg", [[172, 2217, 42, 30], [1146, 2284, 46, 9]]], // marks on boats
  "coron-15": ["highlights/15-coron.jpg", [[924, 1178, 96, 122]]], // label with barcodes
  "el-nido-2": ["highlights/51-el-nido.jpg"],
  "el-nido-1": ["insta-2.jpg", [[195, 555, 21, 13], [476, 620, 25, 20], [371, 627, 21, 13], [61, 534, 24, 13]]], // car plates
  "el-nido-3": ["highlights/59-el-nido.jpg", [[917, 1293, 38, 31]]], // room number
  "el-nido-4": ["highlights/48-el-nido.jpg", [[736, 1138, 30, 36], [388, 1114, 52, 34]]], // lock digits, number on a shirt
  "el-nido-5": ["highlights/49-el-nido.jpg"],
  "el-nido-6": ["highlights/50-el-nido.jpg"],
  "el-nido-7": ["highlights/52-el-nido.jpg"],
  "el-nido-8": ["highlights/53-el-nido.jpg", [], 270],
  "el-nido-9": ["highlights/54-el-nido.jpg"],
  "el-nido-10": ["highlights/55-el-nido.jpg", [[308, 1260, 66, 122], [402, 1252, 62, 80], [476, 1272, 44, 68]]], // permits on the wall
  "el-nido-11": ["highlights/56-el-nido.jpg"],
  "el-nido-12": ["highlights/57-el-nido.jpg"],
  "el-nido-13": ["highlights/58-el-nido.jpg"],
  "el-nido-14": ["highlights/60-el-nido.jpg"],
  "el-nido-15": ["highlights/61-el-nido.jpg"],
  "puerto-princesa-1": ["highlights/68-puerto-princesa.jpg"],
  "puerto-princesa-2": ["highlights/62-puerto-princesa.jpg"],
  "puerto-princesa-3": ["highlights/63-puerto-princesa.jpg"],
  "puerto-princesa-4": ["highlights/64-puerto-princesa.jpg"],
  "puerto-princesa-5": ["highlights/66-puerto-princesa.jpg"],
  "puerto-princesa-6": ["highlights/67-puerto-princesa.jpg"],
  "puerto-princesa-7": ["highlights/65-puerto-princesa.jpg", [[900, 486, 92, 134], [893, 698, 100, 124], [918, 1247, 106, 140], [995, 1380, 106, 135], [908, 1768, 80, 95], [882, 1951, 124, 75], [1010, 1558, 90, 38], [100, 1012, 146, 196]]], // faces, a name, a phone number
  "cebu-2": ["highlights/76-cebu.jpg"],
  "cebu-1": ["highlights/73-cebu.jpg"],
  "cebu-3": ["highlights/77-cebu.jpg", [[1105, 2222, 64, 71]]], // a boy’s face
  "cebu-4": ["highlights/80-cebu.jpg", [[497, 1419, 68, 61]]], // code on a wristband
  "cebu-5": ["insta-4.jpg"],
  "cebu-6": ["highlights/69-cebu.jpg", [[750, 1618, 98, 66]]], // lock digits
  "cebu-7": ["highlights/70-cebu.jpg"],
  "cebu-8": ["highlights/71-cebu.jpg"],
  "cebu-9": ["highlights/72-cebu.jpg"],
  "cebu-10": ["highlights/74-cebu.jpg"],
  "cebu-11": ["highlights/75-cebu.jpg"],
  "cebu-12": ["highlights/78-cebu.jpg"],
  "cebu-13": ["highlights/79-cebu.jpg"],
  "camiguin-1": ["highlights/39-camiguin.jpg"],
  "camiguin-2": ["highlights/40-camiguin.jpg"],
  "camiguin-3": ["highlights/37-camiguin.jpg"],
  "camiguin-4": ["highlights/38-camiguin.jpg"],
  "camiguin-5": ["highlights/41-camiguin.jpg"],
  "camiguin-6": ["highlights/43-camiguin.jpg"],
  "camiguin-7": ["highlights/44-camiguin.jpg"],
  "camiguin-8": ["highlights/42-camiguin.jpg"],
  "bukidnon-1": ["highlights/26-bukidnon.jpg"],
  "bukidnon-2": ["highlights/21-bukidnon.jpg", [[828, 1698, 80, 32], [692, 1655, 34, 22]]], // van plates
  "bukidnon-3": ["highlights/22-bukidnon.jpg"],
  "bukidnon-4": ["highlights/23-bukidnon.jpg", [[758, 1160, 284, 82], [680, 1238, 336, 110], [678, 1344, 296, 98], [796, 1438, 142, 116]]], // ticket codes
  "bukidnon-5": ["highlights/24-bukidnon.jpg"],
  "bukidnon-6": ["highlights/25-bukidnon.jpg", [[128, 1281, 126, 52], [128, 1329, 92, 48]]], // stickers on the windshield
  "bukidnon-7": ["highlights/27-bukidnon.jpg"],
  "bukidnon-8": ["highlights/28-bukidnon.jpg"],
  "cdo-1": ["highlights/36-cdo.jpg"],
  "cdo-2": ["highlights/29-cdo.jpg"],
  "cdo-3": ["highlights/30-cdo.jpg"],
  "cdo-4": ["highlights/31-cdo.jpg"],
  "cdo-5": ["highlights/32-cdo.jpg", [[306, 942, 106, 36], [540, 962, 104, 36], [758, 1162, 76, 24]]], // phone numbers on billboards
  "cdo-6": ["highlights/33-cdo.jpg"],
  "cdo-7": ["highlights/34-cdo.jpg"],
  "cdo-8": ["highlights/35-cdo.jpg"],
  "iloilo-1": ["insta-3.jpg"],
  "boracay-1": ["insta-7.jpg"],
  "puerto-galera-1": ["insta-5.jpg"],
  "batangas-1": ["insta-1.jpg"],
  "laguna-1": ["highlights/18-laguna.jpg"],
  "laguna-2": ["highlights/16-laguna.jpg"],
  "laguna-3": ["highlights/17-laguna.jpg"],
  "laguna-4": ["highlights/19-laguna.jpg"],
  "laguna-5": ["highlights/20-laguna.jpg"],
  "rizal-2": ["highlights/46-rizal.jpg"],
  "rizal-1": ["highlights/45-rizal.jpg", [[358, 1154, 26, 42], [600, 1094, 34, 28], [740, 1134, 42, 42], [140, 2030, 382, 66]]], // motorcycle plates, the village in the caption
  "rizal-3": ["highlights/47-rizal.jpg"],
  "baguio-1": ["insta-6.jpg", [[374, 228, 122, 62], [496, 218, 42, 48], [210, 278, 74, 34]]], // names and small print on the stalls
};

const folder = process.argv[2];
if (!folder) throw new Error("Give the folder of the originals");
// All at once: sharp has its own queue.
await Promise.all(Object.entries(PHOTOS).map(async ([name, [original, hide = [], turn = 0]]) => {
  const source = join(folder, original);
  // Made of a few pixels only, so nothing can be read back out of it.
  const covers = await Promise.all(hide.map(async ([left, top, width, height]) => {
    const dot = Math.max(16, Math.min(width, height) / 3); // larger for large letters and faces
    const few = await sharp(source).extract({ left, top, width, height }).resize(Math.ceil(width / dot), Math.ceil(height / dot), { fit: "fill", kernel: "cubic" }).png().toBuffer();
    return { input: await sharp(few).resize(width, height, { fit: "fill", kernel: "cubic" }).png().toBuffer(), left, top };
  }));
  // First the whole picture: in one go sharp would shrink it before it covers anything. sharp writes no metadata unless told to.
  const clean = await sharp(source).composite(covers).png().toBuffer();
  const turned = () => sharp(clean).rotate(turn);
  await turned().resize(1080, null, { withoutEnlargement: true }).webp({ quality: 62, effort: 6 }).toFile(`public/photos/${name}.webp`);
  await turned().resize(240, 240, { position: "attention" }).webp({ quality: 70, effort: 6 }).toFile(`public/photos/${name}-small.webp`);
}));
