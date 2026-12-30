// Run with: bun scripts/render-covers.mjs [names of pictures]
// Draws the blog covers (1200 x 630) and the desk pictures inside the posts, all from the 3D desk, into public/blog, and the link preview public/seo-cover.jpg.
// "home-setup" draws only the stills of /setup, "home" those and the ones of the home page.
// "home" draws the stills that show while the home page loads its 3D, in every size, into public/desk. Run it again when the desk looks different.
// "share-video" draws the tall video for sharing, public/share-video.mp4. It needs ffmpeg.
// Uses Chrome or Edge on this computer: set CHROME to its path if it is not found.
import { copyFileSync, existsSync, mkdtempSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { SETUP_STILLS, STILLS, stillFile } from "../components/draft/stills";

const browser = [
  process.env.CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium",
].find((path) => path && existsSync(path));
if (!browser) throw new Error("No Chrome or Edge found: set CHROME to its path");

const root = join(import.meta.dir, "..");
const built = await Bun.build({ entrypoints: [join(import.meta.dir, "render-covers.page.ts")], target: "browser", define: { "process.env.NODE_ENV": '"development"', "process.env.NEXT_PUBLIC_PICTURES": '""' } });
if (!built.success) throw new AggregateError(built.logs, "The page did not build");
const code = await built.outputs[0].text();

// The page sends the pictures of the video one by one, in order. The old video stays until the new one is whole.
const film = join(mkdtempSync(join(tmpdir(), "share-video-")), "film.mp4");
const ffmpeg = process.argv.includes("share-video") && Bun.spawn(["ffmpeg", "-v", "error", "-f", "image2pipe", "-framerate", "30", "-c:v", "png", "-i", "-",
  "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
  "-c:v", "libx264", "-profile:v", "high", "-level:v", "4.0", "-preset", "slow", "-crf", "22", "-aq-mode", "3", "-movflags", "+faststart", film], { stdin: "pipe", stderr: "inherit" });

const finished = Promise.withResolvers();
const server = Bun.serve({
  port: 0,
  hostname: "127.0.0.1",
  async fetch(request) {
    const { pathname } = new URL(request.url);
    if (request.method === "POST") {
      const body = await request.arrayBuffer();
      if (pathname === "/failed") finished.reject(new Error(new TextDecoder().decode(body)));
      else if (pathname === "/finished") finished.resolve();
      else if (pathname === "/share-video") {
        ffmpeg.stdin.write(body);
        await ffmpeg.stdin.flush();
      } else if (pathname.startsWith("/home-")) {
        const [, look, name] = pathname.slice(1).split("-");
        const { shape, widths } = (look === "setup" ? SETUP_STILLS : STILLS).find((still) => still.name === name);
        await Promise.all(widths.map(async (width) => {
          const file = stillFile(look, name, width);
          // The big ones are for screens with small dots, which hide more.
          const coarse = width > (look === "setup" && shape < 1 ? 540 : shape < 1 ? 816 : 3440); // shown with small dots, or shrunk
          const picture = sharp(body).resize(width, Math.round(width / shape), { fit: "fill" }).removeAlpha();
          const webp = await picture.clone().webp({ quality: coarse ? 68 : 80, effort: 6 }).toFile(join(root, "public", file));
          const avif = await picture.avif({ quality: coarse ? 45 : 58, effort: 6 }).toFile(join(root, "public", file.replace("webp", "avif")));
          console.log(`${file}  ${Math.round(webp.size / 1024)} KB, avif ${Math.round(avif.size / 1024)} KB`);
        }));
      } else {
        // Link previews need a JPEG. The page draws at twice the size, so shrinking it smooths the edges.
        const { size } = await sharp(body).resize(1200, 630).jpeg({ quality: 80, mozjpeg: true }).toFile(join(root, pathname === "/seo-cover.jpg" ? "public" : "public/blog", pathname));
        console.log(`${pathname.slice(1)}  ${Math.round(size / 1024)} KB`);
      }
      return new Response();
    }
    if (pathname === "/") return new Response('<!doctype html><link rel=stylesheet href="https://fonts.googleapis.com/css2?family=Figtree:wght@600;800&display=block"><script type=module src=/page.js></script>', { headers: { "content-type": "text/html" } });
    if (pathname === "/page.js") return new Response(code, { headers: { "content-type": "text/javascript" } });
    const file = Bun.file(join(root, "public", pathname));
    return (await file.exists()) ? new Response(file) : new Response("", { status: 404 });
  },
});
const chrome = Bun.spawn([browser, "--headless=new", "--no-first-run", `--user-data-dir=${mkdtempSync(join(tmpdir(), "render-covers-"))}`, `${server.url.href}?only=${process.argv.slice(2).join()}`], { stdout: "ignore", stderr: "ignore" });
const late = setTimeout(() => finished.reject(new Error("Took longer than five minutes")), 300_000);
try {
  await finished.promise;
  if (ffmpeg) {
    ffmpeg.stdin.end();
    if (await ffmpeg.exited) throw new Error("ffmpeg could not make the video");
    copyFileSync(film, join(root, "public/share-video.mp4"));
    console.log(`share-video.mp4  ${Math.round(statSync(film).size / 1024)} KB`);
  }
} finally {
  clearTimeout(late);
  chrome.kill();
  server.stop(true);
}
process.exit(); // a browser that is slow to go would keep this waiting
