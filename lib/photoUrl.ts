/** My photos are on Cloudinary, not in this repo: portfolio/travel/<place>/<place>-<date>-<number>. This name is in every photo's address, it is no secret. */
export const PHOTO_CLOUD = "topzdev";
export const PHOTO_HOST = "https://res.cloudinary.com";

/** The only sizes asked for: every other one would cost credits. Square for grids and pins, top for the two at the top of the page (the first thing a phone waits for) and small for them on less sharp screens, card for the board, full for one photo over the whole page. */
const SIZES = { square: "c_fill,g_auto,h_240,w_240", top: "c_fill,h_480,w_480", small: "c_fill,h_320,w_320", card: "c_limit,w_640", full: "c_limit,w_1080" };
/** Browsers keep a photo for 30 days. Raise the number when one was changed. */
const VERSION = "v2";
/** The two at the top of /me. scripts/get-top-photos.ts puts them on the site itself before a build. */
export const TOP_PHOTOS = ["bukidnon-2025-11-02-6", "el-nido-2025-05-17-4"];
export const topPhoto = (file: string, size: "top" | "small") => `/travel/${VERSION}/${size}/${file}.webp`;
export type PhotoSize = keyof typeof SIZES;

/** "el-nido-2025-05-17-1" is in the folder "el-nido". */
export const photoFolder = (file: string) => file.replace(/-\d{4}-\d\d-\d\d-\d+$/, "");
export const photoId = (file: string) => `portfolio/travel/${photoFolder(file)}/${file}`;

export const photoUrl = (file: string, size: PhotoSize) =>
  `${PHOTO_HOST}/${PHOTO_CLOUD}/image/upload/${SIZES[size]}/f_auto,q_auto/${VERSION}/${photoId(file)}`;
