// Run with the folder of the originals: bun scripts/build-photos.ts <folder>
// Makes <folder>/ready/<place>/ from them, the files that scripts/upload-photos.ts sends to Cloudinary: without metadata, with children's faces, plates and names blurred. Look at them before that.
// Neither the originals nor the ready ones go in the repo.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { photoFolder } from "../lib/photoUrl";

type Box = [left: number, top: number, width: number, height: number];
/** Each photo's original, what must not be readable on it, in pixels of that original, how far to turn one that lies on its side, and the part to keep of one with bars around it. */
const PHOTOS: Record<string, [original: string, hide?: Box[], turn?: number, keep?: Box]> = {
  "coron-2026-05-11-1": ["highlights/06-coron.jpg", [[0, 1924, 182, 28], [194, 1918, 94, 28], [850, 1958, 84, 46], [1056, 1856, 36, 20], [768, 1765, 36, 21], [1054, 1814, 46, 38]]], // boat numbers, a swimmer
  "coron-2026-05-13-1": ["highlights/12-coron.jpg"],
  "coron-2026-05-14-1": ["highlights/14-coron.jpg"],
  "coron-2026-05-09-1": ["highlights/01-coron.jpg", [[1262, 394, 28, 30], [142, 527, 34, 26], [50, 2083, 46, 22], [290, 2101, 46, 23]]], // numbers on the plane and carts
  "coron-2026-05-09-2": ["highlights/02-coron.jpg", [[534, 1739, 20, 15]]], // name badge
  "coron-2026-05-09-3": ["highlights/03-coron.jpg", [[1094, 1872, 196, 50]]], // phone screen
  "coron-2026-05-10-1": ["highlights/04-coron.jpg"],
  "coron-2026-05-11-2": ["highlights/05-coron.jpg"],
  "coron-2026-05-11-3": ["highlights/07-coron.jpg", [[88, 930, 112, 140], [750, 965, 56, 56], [862, 955, 66, 100]]], // children’s faces
  "coron-2026-05-12-1": ["highlights/08-coron.jpg"],
  "coron-2026-05-13-2": ["highlights/09-coron.jpg"],
  "coron-2026-05-13-3": ["highlights/10-coron.jpg", [[1210, 1759, 62, 20]]], // name on a boat
  "coron-2026-05-13-4": ["highlights/11-coron.jpg", [[0, 1266, 112, 48], [0, 1606, 106, 106]]], // boat numbers
  "coron-2026-05-13-5": ["highlights/13-coron.jpg", [[172, 2217, 42, 30], [1146, 2284, 46, 9]]], // marks on boats
  "coron-2026-05-14-2": ["highlights/15-coron.jpg", [[924, 1178, 96, 122]]], // label with barcodes
  "el-nido-2025-05-18-1": ["highlights/51-el-nido.jpg"],
  "el-nido-2025-05-31-1": ["insta-2.jpg", [[195, 555, 21, 13], [476, 620, 25, 20], [371, 627, 21, 13], [61, 534, 24, 13]]], // car plates
  "el-nido-2025-05-20-1": ["highlights/59-el-nido.jpg", [[917, 1293, 38, 31]]], // room number
  "el-nido-2025-05-17-1": ["highlights/48-el-nido.jpg", [[736, 1138, 30, 36], [388, 1114, 52, 34]]], // lock digits, number on a shirt
  "el-nido-2025-05-17-2": ["highlights/49-el-nido.jpg"],
  "el-nido-2025-05-17-3": ["highlights/50-el-nido.jpg"],
  "el-nido-2025-05-18-2": ["highlights/52-el-nido.jpg"],
  "el-nido-2025-05-18-3": ["highlights/53-el-nido.jpg", [], 270],
  "el-nido-2025-05-19-1": ["highlights/54-el-nido.jpg"],
  "el-nido-2025-05-19-2": ["highlights/55-el-nido.jpg", [[308, 1260, 66, 122], [402, 1252, 62, 80], [476, 1272, 44, 68]]], // permits on the wall
  "el-nido-2025-05-19-3": ["highlights/56-el-nido.jpg"],
  "el-nido-2025-05-19-4": ["highlights/57-el-nido.jpg"],
  "el-nido-2025-05-19-5": ["highlights/58-el-nido.jpg"],
  "el-nido-2025-05-20-2": ["highlights/60-el-nido.jpg"],
  "el-nido-2025-05-20-3": ["highlights/61-el-nido.jpg"],
  "puerto-princesa-2025-05-22-1": ["highlights/68-puerto-princesa.jpg"],
  "puerto-princesa-2025-05-21-1": ["highlights/62-puerto-princesa.jpg"],
  "puerto-princesa-2025-05-21-2": ["highlights/63-puerto-princesa.jpg"],
  "puerto-princesa-2025-05-21-3": ["highlights/64-puerto-princesa.jpg"],
  "puerto-princesa-2025-05-22-2": ["highlights/66-puerto-princesa.jpg"],
  "puerto-princesa-2025-05-22-3": ["highlights/67-puerto-princesa.jpg"],
  "puerto-princesa-2025-05-21-4": ["highlights/65-puerto-princesa.jpg", [[900, 486, 92, 134], [893, 698, 100, 124], [918, 1247, 106, 140], [995, 1380, 106, 135], [908, 1768, 80, 95], [882, 1951, 124, 75], [1010, 1558, 90, 38], [100, 1012, 146, 196]]], // faces, a name, a phone number
  "cebu-2024-11-02-1": ["highlights/76-cebu.jpg"],
  "cebu-2024-10-31-1": ["highlights/73-cebu.jpg"],
  "cebu-2024-11-02-2": ["highlights/77-cebu.jpg", [[1105, 2222, 64, 71]]], // a boy’s face
  "cebu-2024-11-03-1": ["highlights/80-cebu.jpg", [[497, 1419, 68, 61]]], // code on a wristband
  "cebu-2024-11-09-1": ["insta-4.jpg"],
  "cebu-2024-10-31-2": ["highlights/69-cebu.jpg", [[750, 1618, 98, 66]]], // lock digits
  "cebu-2024-10-31-3": ["highlights/70-cebu.jpg"],
  "cebu-2024-10-31-4": ["highlights/71-cebu.jpg"],
  "cebu-2024-10-31-5": ["highlights/72-cebu.jpg"],
  "cebu-2024-11-01-1": ["highlights/74-cebu.jpg"],
  "cebu-2024-11-02-3": ["highlights/75-cebu.jpg"],
  "cebu-2024-11-02-4": ["highlights/78-cebu.jpg"],
  "cebu-2024-11-03-2": ["highlights/79-cebu.jpg"],
  "camiguin-2025-11-04-1": ["highlights/39-camiguin.jpg"],
  "camiguin-2025-11-04-2": ["highlights/40-camiguin.jpg"],
  "camiguin-2025-11-04-3": ["highlights/37-camiguin.jpg"],
  "camiguin-2025-11-04-4": ["highlights/38-camiguin.jpg"],
  "camiguin-2025-11-04-5": ["highlights/41-camiguin.jpg"],
  "camiguin-2025-11-05-1": ["highlights/43-camiguin.jpg"],
  "camiguin-2025-11-05-2": ["highlights/44-camiguin.jpg"],
  "camiguin-2025-11-05-3": ["highlights/42-camiguin.jpg"],
  "bukidnon-2025-11-02-1": ["highlights/26-bukidnon.jpg"],
  "bukidnon-2025-11-01-1": ["highlights/21-bukidnon.jpg", [[828, 1698, 80, 32], [692, 1655, 34, 22]]], // van plates
  "bukidnon-2025-11-01-2": ["highlights/22-bukidnon.jpg"],
  "bukidnon-2025-11-01-3": ["highlights/23-bukidnon.jpg", [[758, 1160, 284, 82], [680, 1238, 336, 110], [678, 1344, 296, 98], [796, 1438, 142, 116]]], // ticket codes
  "bukidnon-2025-11-01-4": ["highlights/24-bukidnon.jpg"],
  "bukidnon-2025-11-02-2": ["highlights/25-bukidnon.jpg", [[128, 1281, 126, 52], [128, 1329, 92, 48]]], // stickers on the windshield
  "bukidnon-2025-11-02-3": ["highlights/27-bukidnon.jpg"],
  "bukidnon-2025-11-02-4": ["highlights/28-bukidnon.jpg"],
  "cagayan-de-oro-2025-11-06-1": ["highlights/36-cdo.jpg"],
  "cagayan-de-oro-2025-10-31-1": ["highlights/29-cdo.jpg"],
  "cagayan-de-oro-2025-10-31-2": ["highlights/30-cdo.jpg"],
  "cagayan-de-oro-2025-10-31-3": ["highlights/31-cdo.jpg"],
  "cagayan-de-oro-2025-10-31-4": ["highlights/32-cdo.jpg", [[306, 942, 106, 36], [540, 962, 104, 36], [758, 1162, 76, 24]]], // phone numbers on billboards
  "cagayan-de-oro-2025-11-06-2": ["highlights/33-cdo.jpg"],
  "cagayan-de-oro-2025-11-06-3": ["highlights/34-cdo.jpg"],
  "cagayan-de-oro-2025-11-06-4": ["highlights/35-cdo.jpg"],
  "iloilo-2025-02-09-1": ["insta-3.jpg"],
  "boracay-2023-05-12-1": ["insta-7.jpg"],
  "puerto-galera-2024-06-18-1": ["insta-5.jpg"],
  "batangas-2025-07-06-1": ["insta-1.jpg"],
  "laguna-2026-02-22-1": ["highlights/18-laguna.jpg"],
  "laguna-2026-02-21-1": ["highlights/16-laguna.jpg"],
  "laguna-2026-02-21-2": ["highlights/17-laguna.jpg"],
  "laguna-2026-02-22-2": ["highlights/19-laguna.jpg"],
  "laguna-2026-02-22-3": ["highlights/20-laguna.jpg"],
  "rizal-2025-06-14-1": ["highlights/46-rizal.jpg"],
  "rizal-2025-06-14-2": ["highlights/45-rizal.jpg", [[358, 1154, 26, 42], [600, 1094, 34, 28], [740, 1134, 42, 42], [140, 2030, 382, 66]]], // motorcycle plates, the village in the caption
  "rizal-2025-06-15-1": ["highlights/47-rizal.jpg"],
  "baguio-2023-11-28-1": ["insta-6.jpg", [[374, 228, 122, 62], [496, 218, 42, 48], [210, 278, 74, 34]]], // names and small print on the stalls
  "boracay-2023-04-15-1": ["archive/photos/001-boracay-2023-04-15-archive.jpg"],
  "boracay-2023-04-16-1": ["archive/photos/002-boracay-2023-04-16-archive.jpg", [[657, 343, 36, 41], [518, 1715, 462, 84]], 0, [0, 0, 1067, 1920]], // a child’s or young person’s face, usernames
  "boracay-2023-04-16-2": ["archive/photos/003-boracay-2023-04-16-archive.jpg", [[274, 1062, 38, 42], [362, 1084, 36, 38]]], // a child’s or young person’s face
  "boracay-2023-04-17-1": ["archive/photos/004-boracay-2023-04-17-archive.jpg", [[168, 520, 36, 40], [252, 556, 24, 28], [333, 579, 18, 19], [477, 599, 15, 22], [563, 611, 26, 30], [601, 581, 30, 21], [816, 511, 33, 19], [848, 507, 20, 19], [865, 490, 20, 16], [987, 575, 20, 15], [1008, 554, 22, 22], [1045, 543, 22, 25], [1002, 632, 78, 26]]], // a child’s or young person’s face, boat registration number
  "boracay-2023-04-17-2": ["archive/photos/005-boracay-2023-04-17-archive.jpg", [[374, 1276, 17, 17], [602, 1270, 30, 31], [584, 1241, 16, 19], [1034, 1180, 24, 17]]], // a child’s or young person’s face
  "boracay-2023-04-17-3": ["archive/photos/006-boracay-2023-04-17-archive.jpg"],
  "boracay-2023-05-12-2": ["archive/photos/007-boracay-2023-05-12-post.jpg"],
  "boracay-2023-05-12-3": ["archive/photos/008-boracay-2023-05-12-post.jpg", [[926, 584, 98, 96]]], // a child’s or young person’s face
  "boracay-2023-05-12-4": ["archive/photos/009-boracay-2023-05-12-post.jpg", [[208, 349, 26, 29], [415, 424, 29, 36]]], // a child’s or young person’s face
  "boracay-2023-05-12-5": ["archive/photos/010-boracay-2023-05-12-post.jpg", [[105, 553, 42, 66]]], // id badge
  "boracay-2023-05-12-6": ["archive/photos/011-boracay-2023-05-12-post.jpg", [[1062, 610, 64, 98], [1318, 748, 98, 46]]], // a child’s or young person’s face, phone number
  "boracay-2023-05-12-7": ["archive/photos/012-boracay-2023-05-12-post.jpg"],
  "boracay-2023-05-12-8": ["archive/photos/013-boracay-2023-05-12-post.jpg"],
  "boracay-2023-05-12-9": ["archive/photos/014-boracay-2023-05-12-post.jpg"],
  "cebu-2024-11-01-2": ["archive/photos/015-cebu-2024-11-01-archive.jpg", [[251, 580, 21, 22], [1066, 1866, 22, 24], [964, 1873, 26, 20]], 0, [0, 0, 1290, 2289]], // a child’s or young person’s face
  "cebu-2024-11-01-3": ["archive/photos/016-cebu-2024-11-01-archive.jpg", [[389, 657, 26, 25], [504, 697, 21, 20], [254, 652, 22, 18]]], // a child’s or young person’s face
  "cebu-2024-11-01-4": ["archive/photos/017-cebu-2024-11-01-archive.jpg"],
  "cebu-2024-11-01-5": ["archive/photos/018-cebu-2024-11-01-archive.jpg"],
  "cebu-2024-11-01-6": ["archive/photos/019-cebu-2024-11-01-archive.jpg", [[647, 1093, 52, 53], [828, 1082, 18, 21], [1227, 1104, 42, 42], [406, 1873, 24, 26]], 0, [0, 0, 1290, 2289]], // a child’s or young person’s face
  "cebu-2024-11-01-7": ["archive/photos/020-cebu-2024-11-01-archive.jpg"],
  "cebu-2024-11-01-8": ["archive/photos/021-cebu-2024-11-01-archive.jpg", [[234, 1083, 22, 20], [107, 1075, 24, 22], [172, 1069, 24, 22], [565, 1080, 20, 18], [517, 1074, 24, 20], [971, 880, 20, 18], [428, 1066, 20, 20], [600, 1075, 22, 20], [941, 1058, 28, 24]], 0, [0, 0, 1290, 2230]], // a child’s or young person’s face
  "cebu-2024-11-02-5": ["archive/photos/022-cebu-2024-11-02-archive.jpg", [[452, 850, 33, 16]], 0, [0, 0, 1290, 2289]], // a child’s or young person’s face
  "cebu-2024-11-02-6": ["archive/photos/023-cebu-2024-11-02-archive.jpg"],
  "cebu-2024-11-03-3": ["archive/photos/024-cebu-2024-11-03-archive.jpg"],
  "cebu-2024-11-03-4": ["archive/photos/025-cebu-2024-11-03-archive.jpg"],
  "cebu-2024-11-04-1": ["archive/photos/026-cebu-2024-11-04-archive.jpg", [[262, 1366, 48, 54], [306, 1350, 42, 60], [337, 1407, 56, 58], [249, 1304, 20, 24], [351, 1240, 32, 36], [377, 1259, 30, 30], [420, 1272, 28, 28], [681, 1280, 28, 28], [533, 1257, 26, 30], [569, 1252, 28, 36], [984, 1275, 24, 16]]], // a child’s or young person’s face
  "cebu-2024-11-04-2": ["archive/photos/027-cebu-2024-11-04-archive.jpg"],
  "cebu-2024-11-04-3": ["archive/photos/028-cebu-2024-11-04-archive.jpg"],
  "cebu-2024-11-09-2": ["archive/photos/029-cebu-2024-11-09-post.jpg"],
  "cebu-2024-11-09-3": ["archive/photos/030-cebu-2024-11-09-post.jpg", [[1048, 1130, 76, 96], [180, 1096, 28, 32], [34, 1090, 64, 32], [206, 1092, 16, 18], [641, 1096, 26, 32]]], // a child’s or young person’s face
  "cebu-2024-11-09-4": ["archive/photos/031-cebu-2024-11-09-post.jpg"],
  "cebu-2024-11-09-5": ["archive/photos/032-cebu-2024-11-09-post.jpg"],
  "cebu-2024-11-09-6": ["archive/photos/033-cebu-2024-11-09-post.jpg"],
  "cebu-2024-11-09-7": ["archive/photos/034-cebu-2024-11-09-post.jpg"],
  "cebu-2024-11-09-8": ["archive/photos/035-cebu-2024-11-09-post.jpg"],
  "cebu-2024-11-09-9": ["archive/photos/036-cebu-2024-11-09-post.jpg"],
  "cebu-2024-11-09-10": ["archive/photos/037-cebu-2024-11-09-post.jpg"],
  "cebu-2024-11-09-11": ["archive/photos/038-cebu-2024-11-09-post.jpg"],
  "cebu-2024-11-09-12": ["archive/photos/039-cebu-2024-11-09-post.jpg", [[102, 1238, 24, 28], [560, 1276, 46, 34], [636, 1318, 22, 24], [632, 1360, 40, 24], [951, 1172, 26, 18]]], // a child’s or young person’s face
  "cebu-2024-11-09-13": ["archive/photos/040-cebu-2024-11-09-post.jpg"],
  "cebu-2024-11-09-14": ["archive/photos/041-cebu-2024-11-09-post.jpg"],
  "bohol-2024-02-21-1": ["archive/photos/044-bohol-2024-02-21-archive.jpg", [], 0, [3, 244, 1074, 1086]],
  "bohol-2024-02-18-1": ["archive/photos/042-bohol-2024-02-18-archive.jpg", [[106, 1294, 40, 32], [20, 1279, 48, 23], [1048, 1183, 32, 24], [754, 1250, 29, 37], [436, 1172, 20, 20]]], // a child’s or young person’s face, plate, tricycle number, windscreen number sticker
  "bohol-2024-02-21-2": ["archive/photos/043-bohol-2024-02-21-archive.jpg", [[300, 910, 68, 76], [360, 890, 62, 78], [810, 880, 74, 78], [888, 866, 72, 78]], 0, [20, 598, 1057, 876]], // a child’s or young person’s face
  "bohol-2024-02-21-3": ["archive/photos/045-bohol-2024-02-21-archive.jpg", [[68, 855, 58, 66], [150, 842, 60, 70], [380, 796, 66, 76], [616, 794, 76, 80]], 0, [3, 244, 1074, 1431]], // a child’s or young person’s face
  "bohol-2024-02-21-4": ["archive/photos/046-bohol-2024-02-21-archive.jpg", [], 0, [3, 244, 1074, 1431]],
  "bohol-2024-02-21-5": ["archive/photos/047-bohol-2024-02-21-archive.jpg", [[345, 625, 72, 88], [112, 696, 60, 58], [576, 672, 30, 44], [864, 716, 40, 58], [505, 856, 78, 90], [598, 876, 60, 70], [696, 873, 70, 78], [0, 655, 36, 100]]], // a child’s or young person’s face
  "bohol-2024-02-21-6": ["archive/photos/048-bohol-2024-02-21-archive.jpg", [], 0, [3, 244, 1074, 1452]],
  "bohol-2024-02-22-1": ["archive/photos/049-bohol-2024-02-22-archive.jpg", [], 0, [3, 244, 1074, 1431]],
  "bohol-2024-02-23-1": ["archive/photos/050-bohol-2024-02-23-archive.jpg", [], 0, [3, 244, 1074, 1431]],
  "bohol-2024-02-23-2": ["archive/photos/051-bohol-2024-02-23-archive.jpg", [], 0, [3, 244, 1074, 1431]],
  "bohol-2024-02-23-3": ["archive/photos/052-bohol-2024-02-23-archive.jpg", [[472, 928, 66, 80], [596, 900, 72, 84], [752, 898, 94, 110]], 0, [3, 244, 1074, 1431]], // a child’s or young person’s face
  "bohol-2024-02-23-4": ["archive/photos/053-bohol-2024-02-23-archive.jpg"],
  "iloilo-2025-01-30-1": ["archive/photos/054-iloilo-2025-01-30-archive.jpg", [[1168, 1141, 24, 30], [1136, 1158, 26, 26], [1276, 1142, 14, 30]]], // a child’s or young person’s face
  "iloilo-2025-01-31-1": ["archive/photos/055-iloilo-2025-01-31-archive.jpg", [[658, 1242, 18, 18]]], // a child’s or young person’s face
  "iloilo-2025-01-31-2": ["archive/photos/056-iloilo-2025-01-31-archive.jpg"],
  "iloilo-2025-01-31-3": ["archive/photos/057-iloilo-2025-01-31-archive.jpg"],
  "iloilo-2025-01-31-4": ["archive/photos/058-iloilo-2025-01-31-archive.jpg"],
  "iloilo-2025-01-31-5": ["archive/photos/059-iloilo-2025-01-31-archive.jpg"],
  "iloilo-2025-01-31-6": ["archive/photos/060-iloilo-2025-01-31-archive.jpg"],
  "iloilo-2025-01-31-7": ["archive/photos/061-iloilo-2025-01-31-archive.jpg"],
  "iloilo-2025-02-01-1": ["archive/photos/062-iloilo-2025-02-01-archive.jpg", [], 0, [0, 0, 1290, 2289]],
  "iloilo-2025-02-01-2": ["archive/photos/063-iloilo-2025-02-01-archive.jpg", [[195, 441, 46, 36], [22, 1384, 32, 36]]], // a child’s or young person’s face
  "iloilo-2025-02-02-1": ["archive/photos/064-iloilo-2025-02-02-archive.jpg"],
  "iloilo-2025-02-02-2": ["archive/photos/065-iloilo-2025-02-02-archive.jpg", [[150, 1792, 42, 48], [42, 1788, 36, 32], [674, 1764, 34, 34], [755, 1795, 45, 38], [886, 1802, 32, 42], [948, 1876, 62, 62], [1018, 1910, 56, 62], [798, 1926, 28, 32]], 0, [2, 2, 1286, 2278]], // a child’s or young person’s face, phone screen, a child’s or young person’s face
  "iloilo-2025-02-03-1": ["archive/photos/066-iloilo-2025-02-03-archive.jpg", [], 0, [2, 2, 1286, 2250]],
  "iloilo-2025-02-09-2": ["archive/photos/067-iloilo-2025-02-09-post.jpg"],
  "iloilo-2025-02-09-3": ["archive/photos/068-iloilo-2025-02-09-post.jpg"],
  "iloilo-2025-02-09-4": ["archive/photos/069-iloilo-2025-02-09-post.jpg"],
  "iloilo-2025-02-09-5": ["archive/photos/070-iloilo-2025-02-09-post.jpg"],
  "iloilo-2025-02-09-6": ["archive/photos/071-iloilo-2025-02-09-post.jpg", [[1350, 1118, 32, 36]]], // a child’s or young person’s face
  "iloilo-2025-02-09-7": ["archive/photos/072-iloilo-2025-02-09-post.jpg", [[1322, 1533, 50, 34], [922, 1498, 36, 24]]], // jeepney markings, possible plate number, taxi number
  "iloilo-2025-02-09-8": ["archive/photos/073-iloilo-2025-02-09-post.jpg"],
  "iloilo-2025-02-09-9": ["archive/photos/074-iloilo-2025-02-09-post.jpg"],
  "iloilo-2025-02-09-10": ["archive/photos/075-iloilo-2025-02-09-post.jpg", [[806, 1536, 32, 22], [943, 1541, 32, 22], [1049, 1546, 33, 22], [1226, 1541, 36, 24], [1413, 1560, 27, 22], [626, 1522, 32, 24]]], // plate
  "iloilo-2025-02-09-11": ["archive/photos/076-iloilo-2025-02-09-post.jpg", [[346, 1524, 30, 34], [528, 1554, 36, 42], [868, 1536, 40, 36], [914, 1522, 32, 34], [982, 1530, 26, 28], [982, 1588, 40, 48], [1062, 1606, 40, 46], [628, 1494, 30, 30], [892, 1618, 22, 24]]], // a child’s or young person’s face, phone screen, a child’s or young person’s face
  "iloilo-2025-02-09-12": ["archive/photos/077-iloilo-2025-02-09-post.jpg", [[1266, 1728, 34, 44], [1210, 1606, 32, 30], [912, 1566, 28, 34]]], // a child’s or young person’s face, a child’s or young person’s face
  "iloilo-2025-02-09-13": ["archive/photos/078-iloilo-2025-02-09-post.jpg"],
  "iloilo-2025-02-09-14": ["archive/photos/079-iloilo-2025-02-09-post.jpg"],
  "iloilo-2025-02-09-15": ["archive/photos/080-iloilo-2025-02-09-post.jpg", [[198, 1124, 34, 32]]], // a child’s or young person’s face
  "iloilo-2025-02-09-16": ["archive/photos/081-iloilo-2025-02-09-post.jpg", [[902, 1146, 42, 30]]], // a child’s or young person’s face
  "guimaras-2025-01-30-1": ["archive/photos/083-guimaras-2025-01-30-archive.jpg"],
  "guimaras-2025-01-30-2": ["archive/photos/082-guimaras-2025-01-30-archive.jpg"],
  "guimaras-2025-02-09-1": ["archive/photos/084-guimaras-2025-02-09-post.jpg"],
  "guimaras-2025-02-09-2": ["archive/photos/085-guimaras-2025-02-09-post.jpg", [], 0, [0, 4, 1440, 1796]],
  "guimaras-2025-02-09-3": ["archive/photos/086-guimaras-2025-02-09-post.jpg"],
  "davao-2024-05-13-1": ["archive/photos/096-davao-and-samal-2024-05-13-archive.jpg"],
  "davao-2024-05-11-1": ["archive/photos/087-davao-and-samal-2024-05-11-archive.jpg", [], 0, [0, 243, 1080, 1431]],
  "davao-2024-05-11-2": ["archive/photos/220-place-not-known-2024-05-11-archive.jpg", [[62, 1552, 140, 114]], 0, [0, 234, 1080, 1514]], // account names
  "davao-2024-05-13-2": ["archive/photos/093-davao-and-samal-2024-05-13-archive.jpg"],
  "davao-2024-05-13-3": ["archive/photos/094-davao-and-samal-2024-05-13-archive.jpg"],
  "davao-2024-05-13-4": ["archive/photos/095-davao-and-samal-2024-05-13-archive.jpg", [[734, 1618, 14, 10]]], // plate
  "davao-2024-05-13-5": ["archive/photos/097-davao-and-samal-2024-05-13-archive.jpg", [[500, 1360, 26, 30], [569, 1426, 26, 27]]], // possible qr code, a child’s or young person’s face
  "davao-2024-05-13-6": ["archive/photos/098-davao-and-samal-2024-05-13-archive.jpg", [[184, 1612, 30, 30], [300, 1611, 28, 34], [748, 1600, 30, 20]]], // a child’s or young person’s face
  "samal-2024-05-12-1": ["archive/photos/092-davao-and-samal-2024-05-12-archive.jpg"],
  "samal-2024-05-11-1": ["archive/photos/088-davao-and-samal-2024-05-11-archive.jpg", [[151, 1538, 26, 29], [728, 1576, 24, 28], [783, 1577, 26, 31], [845, 1600, 32, 37], [863, 1644, 40, 47], [702, 1619, 42, 42]]], // a child’s or young person’s face
  "samal-2024-05-11-2": ["archive/photos/089-davao-and-samal-2024-05-11-archive.jpg", [[204, 1456, 30, 25], [253, 1436, 28, 34], [282, 1452, 27, 34], [314, 1452, 26, 29], [279, 1419, 20, 22]]], // a child’s or young person’s face
  "samal-2024-05-12-2": ["archive/photos/090-davao-and-samal-2024-05-12-archive.jpg", [], 0, [0, 243, 1080, 1431]],
  "samal-2024-05-12-3": ["archive/photos/091-davao-and-samal-2024-05-12-archive.jpg"],
  "puerto-galera-2024-06-14-1": ["archive/photos/099-puerto-galera-and-mindoro-2024-06-14-archive.jpg", [[1058, 602, 66, 44], [196, 316, 33, 20], [85, 1868, 390, 80]]], // plate, usernames
  "puerto-galera-2024-06-14-2": ["archive/photos/100-puerto-galera-and-mindoro-2024-06-14-archive.jpg", [[0, 1066, 12, 11], [353, 1060, 12, 10], [393, 1060, 13, 10]]], // plate
  "puerto-galera-2024-06-14-3": ["archive/photos/101-puerto-galera-and-mindoro-2024-06-14-archive.jpg", [[985, 850, 20, 19], [1094, 863, 22, 23], [194, 888, 28, 24]]], // a child’s or young person’s face
  "puerto-galera-2024-06-14-4": ["archive/photos/102-puerto-galera-and-mindoro-2024-06-14-archive.jpg", [[115, 1805, 562, 105]]], // usernames
  "puerto-galera-2024-06-15-1": ["archive/photos/103-puerto-galera-and-mindoro-2024-06-15-archive.jpg"],
  "puerto-galera-2024-06-15-2": ["archive/photos/104-puerto-galera-and-mindoro-2024-06-15-archive.jpg"],
  "puerto-galera-2024-06-15-3": ["archive/photos/105-puerto-galera-and-mindoro-2024-06-15-archive.jpg"],
  "puerto-galera-2024-06-16-1": ["archive/photos/106-puerto-galera-and-mindoro-2024-06-16-archive.jpg"],
  "puerto-galera-2024-06-16-2": ["archive/photos/107-puerto-galera-and-mindoro-2024-06-16-archive.jpg"],
  "puerto-galera-2024-06-16-3": ["archive/photos/108-puerto-galera-and-mindoro-2024-06-16-archive.jpg"],
  "puerto-galera-2024-06-17-1": ["archive/photos/109-puerto-galera-and-mindoro-2024-06-17-archive.jpg"],
  "puerto-galera-2024-06-17-2": ["archive/photos/110-puerto-galera-and-mindoro-2024-06-17-archive.jpg"],
  "puerto-galera-2024-06-18-2": ["archive/photos/111-puerto-galera-and-mindoro-2024-06-18-post.jpg", [[952, 707, 24, 19], [242, 929, 54, 36], [464, 715, 25, 25], [0, 940, 13, 34]]], // plate, plate number sticker, possible plate, registration sticker
  "puerto-galera-2024-06-18-3": ["archive/photos/112-puerto-galera-and-mindoro-2024-06-18-post.jpg", [[34, 420, 28, 31]]], // registration sticker
  "puerto-galera-2024-06-18-4": ["archive/photos/113-puerto-galera-and-mindoro-2024-06-18-post.jpg"],
  "puerto-galera-2024-06-18-5": ["archive/photos/114-puerto-galera-and-mindoro-2024-06-18-post.jpg", [], 0, [2, 2, 1436, 1436]],
  "puerto-galera-2024-06-18-6": ["archive/photos/115-puerto-galera-and-mindoro-2024-06-18-post.jpg", [[743, 911, 16, 18]]], // a child’s or young person’s face
  "puerto-galera-2024-06-18-7": ["archive/photos/116-puerto-galera-and-mindoro-2024-06-18-post.jpg"],
  "puerto-galera-2024-06-18-8": ["archive/photos/117-puerto-galera-and-mindoro-2024-06-18-post.jpg"],
  "el-nido-2025-05-17-4": ["archive/photos/118-el-nido-2025-05-17-archive.jpg"],
  "el-nido-2025-05-19-6": ["archive/photos/119-el-nido-2025-05-19-archive.jpg"],
  "el-nido-2025-05-19-7": ["archive/photos/120-el-nido-2025-05-19-archive.jpg"],
  "el-nido-2025-05-20-4": ["archive/photos/121-el-nido-2025-05-20-archive.jpg"],
  "el-nido-2025-05-31-2": ["archive/photos/122-el-nido-2025-05-31-post.jpg", [[274, 1771, 38, 18], [190, 1766, 20, 16], [614, 1764, 118, 36], [758, 1713, 31, 31], [450, 1719, 17, 17]]], // plate, a child’s or young person’s face, private names on vehicle
  "el-nido-2025-05-31-3": ["archive/photos/123-el-nido-2025-05-31-post.jpg", [[936, 986, 58, 38]]], // name written on life vest
  "el-nido-2025-05-31-4": ["archive/photos/124-el-nido-2025-05-31-post.jpg", [[115, 1270, 92, 54], [507, 1005, 26, 17]]], // a child’s or young person’s face, name written on life vest
  "el-nido-2025-05-31-5": ["archive/photos/125-el-nido-2025-05-31-post.jpg"],
  "el-nido-2025-05-31-6": ["archive/photos/126-el-nido-2025-05-31-post.jpg", [], 0, [2, 2, 1436, 1796]],
  "el-nido-2025-05-31-7": ["archive/photos/127-el-nido-2025-05-31-post.jpg"],
  "el-nido-2025-05-31-8": ["archive/photos/128-el-nido-2025-05-31-post.jpg"],
  "el-nido-2025-05-31-9": ["archive/photos/129-el-nido-2025-05-31-post.jpg"],
  "el-nido-2025-05-31-10": ["archive/photos/130-el-nido-2025-05-31-post.jpg", [], 0, [2, 2, 1436, 1796]],
  "el-nido-2025-05-31-11": ["archive/photos/131-el-nido-2025-05-31-post.jpg", [], 0, [2, 4, 1436, 1794]],
  "el-nido-2025-05-31-12": ["archive/photos/132-el-nido-2025-05-31-post.jpg", [[155, 1148, 122, 232]], 0, [2, 2, 1436, 1796]], // document with qr code
  "el-nido-2025-05-31-13": ["archive/photos/133-el-nido-2025-05-31-post.jpg"],
  "el-nido-2025-05-31-14": ["archive/photos/134-el-nido-2025-05-31-post.jpg"],
  "puerto-princesa-2025-05-21-5": ["archive/photos/135-puerto-princesa-2025-05-21-archive.jpg"],
  "puerto-princesa-2025-05-22-4": ["archive/photos/136-puerto-princesa-2025-05-22-archive.jpg", [], 0, [2, 2, 1286, 2289]],
  "coron-2026-05-09-4": ["archive/photos/137-coron-2026-05-09-archive.jpg"],
  "coron-2026-05-11-4": ["archive/photos/138-coron-2026-05-11-archive.jpg"],
  "coron-2026-05-11-5": ["archive/photos/139-coron-2026-05-11-archive.jpg"],
  "coron-2026-05-12-2": ["archive/photos/140-coron-2026-05-12-archive.jpg", [], 0, [2, 8, 1286, 2283]],
  "coron-2026-05-12-3": ["archive/photos/141-coron-2026-05-12-archive.jpg"],
  "coron-2026-05-13-6": ["archive/photos/142-coron-2026-05-13-archive.jpg"],
  "coron-2026-05-14-3": ["archive/photos/143-coron-2026-05-14-archive.jpg"],
  "coron-2026-05-14-4": ["archive/photos/144-coron-2026-05-14-archive.jpg"],
  "baguio-2023-11-25-1": ["archive/photos/145-baguio-and-benguet-2023-11-25-archive.jpg", [], 0, [0, 243, 1080, 1433]],
  "baguio-2023-11-25-2": ["archive/photos/146-baguio-and-benguet-2023-11-25-archive.jpg", [[236, 1457, 34, 30], [316, 1566, 40, 44], [460, 1167, 26, 22]], 0, [0, 243, 1080, 1433]], // a child’s or young person’s face
  "baguio-2023-11-26-1": ["archive/photos/147-baguio-and-benguet-2023-11-26-archive.jpg", [[93, 1285, 34, 33], [198, 1259, 34, 42], [0, 1410, 48, 36]], 0, [0, 243, 1080, 1433]], // a child’s or young person’s face, part of a phone number
  "baguio-2023-11-26-2": ["archive/photos/148-baguio-and-benguet-2023-11-26-archive.jpg", [[396, 773, 30, 50], [203, 817, 27, 42], [221, 792, 38, 23]], 0, [144, 446, 808, 1080]], // a child’s or young person’s face
  "baguio-2023-11-26-3": ["archive/photos/149-baguio-and-benguet-2023-11-26-archive.jpg", [[101, 976, 50, 54], [74, 950, 46, 48], [112, 880, 46, 48], [150, 896, 34, 44], [26, 886, 50, 52], [54, 844, 28, 34], [102, 848, 46, 42]]], // a child’s or young person’s face
  "baguio-2023-11-26-4": ["archive/photos/150-baguio-and-benguet-2023-11-26-archive.jpg", [], 0, [0, 243, 1080, 1433]],
  "baguio-2023-11-26-5": ["archive/photos/151-baguio-and-benguet-2023-11-26-archive.jpg"],
  "baguio-2023-11-26-6": ["archive/photos/152-baguio-and-benguet-2023-11-26-archive.jpg", [[699, 1010, 250, 50], [404, 1126, 284, 50], [822, 1128, 206, 54]], 0, [0, 194, 1080, 1554]], // username
  "baguio-2023-11-28-2": ["archive/photos/153-baguio-and-benguet-2023-11-28-post.jpg"],
  "baguio-2023-11-28-3": ["archive/photos/154-baguio-and-benguet-2023-11-28-post.jpg"],
  "baguio-2023-11-28-4": ["archive/photos/155-baguio-and-benguet-2023-11-28-post.jpg"],
  "la-union-2023-11-28-1": ["archive/photos/161-la-union-2023-11-28-post.jpg", [[621, 640, 18, 18], [667, 644, 18, 18]]], // a child’s or young person’s face
  "la-union-2023-11-24-1": ["archive/photos/156-la-union-2023-11-24-archive.jpg", [[813, 1158, 70, 46], [810, 1246, 78, 56], [452, 1482, 186, 160], [796, 968, 28, 20], [724, 966, 28, 18]], 0, [0, 243, 1080, 1433]], // number panel on tricycle, plate
  "la-union-2023-11-25-1": ["archive/photos/157-la-union-2023-11-25-archive.jpg", [[866, 1370, 100, 94], [876, 1556, 148, 140], [988, 1200, 56, 48]]], // plate
  "la-union-2023-11-27-1": ["archive/photos/158-la-union-2023-11-27-archive.jpg", [[0, 760, 54, 62], [174, 714, 50, 56]], 0, [0, 558, 1080, 804]], // a child’s or young person’s face
  "la-union-2023-11-28-2": ["archive/photos/159-la-union-2023-11-28-post.jpg", [[580, 628, 38, 32], [1038, 418, 34, 26]]], // plate
  "la-union-2023-11-28-3": ["archive/photos/160-la-union-2023-11-28-post.jpg"],
  "la-union-2023-11-28-4": ["archive/photos/162-la-union-2023-11-28-post.jpg"],
  "la-union-2023-11-28-5": ["archive/photos/163-la-union-2023-11-28-post.jpg"],
  "pangasinan-2022-05-02-1": ["archive/photos/165-pangasinan-2022-05-02-archive.jpg", [[279, 981, 41, 31]], 0, [0, 714, 1080, 492]], // boat registration sign
  "pangasinan-2022-04-30-1": ["archive/photos/164-pangasinan-2022-04-30-archive.jpg", [], 0, [0, 558, 1080, 804]],
  "pangasinan-2022-05-02-2": ["archive/photos/166-pangasinan-2022-05-02-archive.jpg", [], 0, [0, 243, 1080, 1433]],
  "zambales-2023-04-08-1": ["archive/photos/170-zambales-2023-04-08-archive.jpg"],
  "zambales-2023-04-06-1": ["archive/photos/167-zambales-2023-04-06-archive.jpg", [], 0, [87, 0, 898, 1920]],
  "zambales-2023-04-06-2": ["archive/photos/168-zambales-2023-04-06-archive.jpg", [[470, 476, 36, 18]]], // plate
  "zambales-2023-04-07-1": ["archive/photos/169-zambales-2023-04-07-archive.jpg", [[942, 662, 44, 40]]], // a child’s or young person’s face
  "zambales-2023-04-08-2": ["archive/photos/171-zambales-2023-04-08-archive.jpg", [[964, 1410, 24, 22], [978, 1443, 24, 22], [1007, 1489, 28, 24]], 270, [0, 0, 1080, 1715]], // a child’s or young person’s face
  "zambales-2023-04-08-3": ["archive/photos/172-zambales-2023-04-08-archive.jpg", [[527, 884, 16, 14]], 0, [0, 0, 1080, 1715]], // a child’s or young person’s face
  "zambales-2023-04-08-4": ["archive/photos/173-zambales-2023-04-08-archive.jpg", [[722, 98, 26, 28]]], // a child’s or young person’s face
  "aurora-2023-08-19-1": ["archive/photos/176-aurora-2023-08-19-archive.jpg"],
  "aurora-2023-08-19-2": ["archive/photos/174-aurora-2023-08-19-archive.jpg", [[394, 1612, 72, 142]], 0, [3, 234, 1074, 1548]], // plate
  "aurora-2023-08-19-3": ["archive/photos/175-aurora-2023-08-19-archive.jpg"],
  "aurora-2023-08-19-4": ["archive/photos/177-aurora-2023-08-19-archive.jpg", [], 0, [3, 283, 1074, 1459]],
  "aurora-2023-08-19-5": ["archive/photos/178-aurora-2023-08-19-archive.jpg", [], 0, [3, 558, 1074, 803]],
  "aurora-2023-08-19-6": ["archive/photos/179-aurora-2023-08-19-archive.jpg"],
  "aurora-2023-08-20-1": ["archive/photos/180-aurora-2023-08-20-archive.jpg", [[464, 1355, 142, 132]]], // plate
  "aurora-2023-08-20-2": ["archive/photos/181-aurora-2023-08-20-archive.jpg"],
  "aurora-2023-08-20-3": ["archive/photos/182-aurora-2023-08-20-archive.jpg"],
  "quezon-2023-03-25-1": ["archive/photos/185-quezon-2023-03-25-archive.jpg"],
  "quezon-2023-03-25-2": ["archive/photos/183-quezon-2023-03-25-archive.jpg", [], 0, [70, 3, 932, 1914]],
  "quezon-2023-03-25-3": ["archive/photos/184-quezon-2023-03-25-archive.jpg", [], 0, [62, 3, 940, 1914]],
  "nueva-ecija-2023-08-19-1": ["archive/photos/187-nueva-ecija-2023-08-19-archive.jpg", [[0, 985, 34, 60]]], // plate
  "nueva-ecija-2023-08-19-2": ["archive/photos/186-nueva-ecija-2023-08-19-archive.jpg", [[446, 764, 28, 24]], 0, [3, 558, 1074, 803]], // a child’s or young person’s face
  "nueva-ecija-2023-08-19-3": ["archive/photos/188-nueva-ecija-2023-08-19-archive.jpg", [[4, 910, 24, 34], [44, 978, 20, 22]], 0, [3, 558, 1074, 803]], // a child’s or young person’s face
  "nueva-ecija-2023-08-21-1": ["archive/photos/189-nueva-ecija-2023-08-21-archive.jpg"],
  "nueva-ecija-2023-08-21-2": ["archive/photos/190-nueva-ecija-2023-08-21-archive.jpg", [], 0, [3, 238, 1074, 1483]],
  "pampanga-2023-11-28-1": ["archive/photos/193-pampanga-and-tarlac-2023-11-28-post.jpg", [[64, 381, 18, 12]]], // plate
  "pampanga-2023-11-24-1": ["archive/photos/191-pampanga-and-tarlac-2023-11-24-archive.jpg", [[812, 1066, 24, 14]], 0, [3, 290, 1074, 1461]], // plate
  "tarlac-2023-11-24-1": ["archive/photos/192-pampanga-and-tarlac-2023-11-24-archive.jpg", [[284, 870, 30, 16]], 0, [3, 558, 1074, 803]], // plate
  "cavite-2023-04-30-1": ["archive/photos/196-tagaytay-and-cavite-2023-04-30-archive.jpg"],
  "cavite-2023-04-30-2": ["archive/photos/194-tagaytay-and-cavite-2023-04-30-archive.jpg"],
  "cavite-2023-04-30-3": ["archive/photos/195-tagaytay-and-cavite-2023-04-30-archive.jpg", [[962, 586, 30, 34], [925, 592, 24, 26], [546, 673, 24, 24], [484, 680, 40, 30], [664, 648, 22, 24], [861, 719, 32, 24], [848, 685, 20, 14], [756, 684, 20, 36]]], // a child’s or young person’s face, plate
  "cavite-2023-04-30-4": ["archive/photos/197-tagaytay-and-cavite-2023-04-30-archive.jpg"],
  "cavite-2024-01-28-1": ["archive/photos/198-tagaytay-and-cavite-2024-01-28-archive.jpg", [], 0, [0, 243, 1080, 1478]],
  "cavite-2024-03-31-1": ["archive/photos/199-tagaytay-and-cavite-2024-03-31-archive.jpg", [], 0, [0, 557, 1080, 805]],
  "cavite-2024-03-31-2": ["archive/photos/200-tagaytay-and-cavite-2024-03-31-archive.jpg", [[556, 650, 48, 38], [728, 663, 37, 48], [0, 1058, 24, 32], [540, 1560, 455, 170]]], // license plate, possible license plate, usernames
  "laguna-2026-02-22-4": ["archive/photos/201-laguna-2026-02-22-archive.jpg"],
  "laguna-2026-02-22-5": ["archive/photos/202-laguna-2026-02-22-archive.jpg"],
  "laguna-2026-05-16-1": ["archive/photos/203-laguna-2026-05-16-archive.jpg", [[403, 897, 62, 54], [376, 915, 36, 34], [483, 920, 56, 53], [565, 944, 64, 58], [886, 1193, 60, 62], [937, 1272, 57, 62], [952, 1350, 46, 54], [962, 1412, 58, 78], [170, 2206, 88, 87], [176, 2030, 45, 42], [333, 2026, 36, 40], [646, 2050, 30, 32]]], // a child’s or young person’s face
  "laguna-2026-05-16-2": ["archive/photos/204-laguna-2026-05-16-archive.jpg", [[888, 1745, 85, 92], [16, 1740, 52, 24]], 0, [0, 39, 1290, 2254]], // a child’s or young person’s face, unclear text, possible license plate
  "laguna-2026-05-16-3": ["archive/photos/205-laguna-2026-05-16-archive.jpg"],
  "rizal-2023-03-19-1": ["archive/photos/206-rizal-2023-03-19-archive.jpg", [[829, 1586, 46, 34], [453, 1360, 36, 52]]], // barcode, sticker
  "rizal-2023-03-19-2": ["archive/photos/207-rizal-2023-03-19-archive.jpg"],
  "rizal-2025-06-15-2": ["archive/photos/208-rizal-2025-06-15-archive.jpg"],
  "batangas-2024-06-14-1": ["archive/photos/209-batangas-2024-06-14-archive.jpg", [[45, 902, 45, 31], [752, 865, 41, 31], [1120, 813, 32, 26], [846, 920, 32, 36]]], // license plate, sticker with possible code
  "batangas-2025-07-06-2": ["archive/photos/210-batangas-2025-07-06-post.jpg"],
  "batangas-2025-07-06-3": ["archive/photos/211-batangas-2025-07-06-post.jpg", [], 270],
  "batangas-2025-07-06-4": ["archive/photos/212-batangas-2025-07-06-post.jpg"],
  "bukidnon-2025-11-01-5": ["archive/photos/213-bukidnon-2025-11-01-archive.jpg"],
  "bukidnon-2025-11-01-6": ["archive/photos/214-bukidnon-2025-11-01-archive.jpg", [], 0, [0, 0, 1263, 2293]],
  "bukidnon-2025-11-02-5": ["archive/photos/215-bukidnon-2025-11-02-archive.jpg"],
  "bukidnon-2025-11-02-6": ["archive/photos/216-bukidnon-2025-11-02-archive.jpg"],
  "camiguin-2025-11-04-6": ["archive/photos/217-camiguin-2025-11-04-archive.jpg"],
  "rizal-2023-03-19-3": ["archive/photos/218-place-not-known-2023-03-19-archive.jpg"],
  "rizal-2024-08-03-1": ["archive/photos/221-place-not-known-2024-08-03-archive.jpg"],
  "rizal-2026-10-18-1": ["archive/photos/227-place-not-known-2026-10-18-archive.jpg"],
  "cavite-2024-04-14-1": ["archive/photos/219-place-not-known-2024-04-14-archive.jpg", [[322, 655, 42, 26]], 0, [21, 266, 1059, 1452]], // plate
  "batangas-2025-10-04-1": ["archive/photos/222-place-not-known-2025-10-04-archive.jpg"],
  "batangas-2025-10-05-1": ["archive/photos/223-place-not-known-2025-10-05-archive.jpg", [], 0, [0, 0, 1290, 2085]], // an account name is cut off
  "batangas-2025-10-05-2": ["archive/photos/224-place-not-known-2025-10-05-archive.jpg", [], 0, [26, 0, 1264, 2293]],
  "batangas-2025-10-05-3": ["archive/photos/225-place-not-known-2025-10-05-archive.jpg", [[48, 1186, 536, 58]]], // account names
  "laguna-2026-02-23-1": ["archive/photos/226-place-not-known-2026-02-23-archive.jpg", [[1248, 282, 42, 54]]], // possible plate
  "pasay-2026-11-08-1": ["archive/photos/228-place-not-known-2026-11-08-archive.jpg", [[109, 1818, 22, 22], [42, 1861, 22, 22], [10, 1856, 22, 22], [176, 1730, 22, 22], [363, 1669, 22, 22], [566, 1541, 22, 22]]], // swimmers, may be children
};

const folder = process.argv[2];
if (!folder) throw new Error("Give the folder of the originals");
const ready = join(folder, "ready");
// All at once: sharp has its own queue.
await Promise.all(Object.entries(PHOTOS).map(async ([name, [original, hide = [], turn = 0, keep]]) => {
  const source = join(folder, original);
  // Made of a few pixels only, so nothing can be read back out of it.
  const covers = await Promise.all(hide.map(async ([left, top, width, height]) => {
    const dot = Math.max(16, Math.min(width, height) / 3); // larger for large letters and faces
    const few = await sharp(source).extract({ left, top, width, height }).resize(Math.ceil(width / dot), Math.ceil(height / dot), { fit: "fill", kernel: "cubic" }).png().toBuffer();
    return { input: await sharp(few).resize(width, height, { fit: "fill", kernel: "cubic" }).png().toBuffer(), left, top };
  }));
  // First the whole picture: in one go sharp would shrink it before it covers anything. sharp writes no metadata unless told to.
  const clean = await sharp(source).composite(covers).png().toBuffer();
  // A step of its own: in one go sharp would turn it before it cuts.
  const cut = keep ? await sharp(clean).extract({ left: keep[0], top: keep[1], width: keep[2], height: keep[3] }).png().toBuffer() : clean;
  const place = join(ready, photoFolder(name));
  mkdirSync(place, { recursive: true });
  // A little better than what visitors get: Cloudinary makes it smaller again.
  await sharp(cut).rotate(turn).resize(1080, null, { withoutEnlargement: true }).webp({ quality: 85, effort: 5 }).toFile(join(place, `${name}.webp`));
}));
