/**
 * Reads public/music and writes lib/data/tracks.generated.json.
 * Name files "Artist - Title.mp3". Add "Artist - Title.jpg" for cover art.
 * Runs automatically before `dev` and `build`.
 */
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const musicDir = join(root, "public", "music");
const AUDIO = new Set([".mp3", ".m4a", ".ogg", ".wav", ".flac", ".aac"]);
const IMAGE = [".jpg", ".jpeg", ".png", ".webp"];

mkdirSync(musicDir, { recursive: true });
const files = readdirSync(musicDir);
const url = (file) => `/music/${encodeURIComponent(file)}`;

const tracks = files
  .filter((file) => AUDIO.has(extname(file).toLowerCase()))
  .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
  .map((file) => {
    const base = file.slice(0, -extname(file).length);
    // A leading "01 " or "01. " sets the order and is not shown.
    const name = base.replace(/^\d{1,2}[.\s_-]+(?=\S)/, "");
    const [artist, ...rest] = name.split(" - ");
    const cover = files.find((f) =>
      IMAGE.some((ext) => f.toLowerCase() === `${base}${ext}`.toLowerCase()),
    );
    return {
      title: (rest.length ? rest.join(" - ") : name).trim(),
      artist: rest.length ? artist.trim() : "",
      src: url(file),
      cover: cover ? url(cover) : null,
    };
  });

writeFileSync(
  join(root, "lib", "data", "tracks.generated.json"),
  `${JSON.stringify(tracks, null, 2)}\n`,
);
console.log(`Music: ${tracks.length} track(s) found in public/music`);
