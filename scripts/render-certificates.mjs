// Run with a built site running: bun scripts/render-certificates.mjs http://localhost:3861
// Draws public/desk/certificates.webp (the three certificates side by side, for the desk) from the ones in the Awards list.
// Needed after any change to a certificate. Uses Chrome or Edge on this computer: set CHROME to its path if it is not found.
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";

const site = process.argv[2];
if (!site) throw new Error("Give the address of the running site");
const browser = [
  process.env.CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium",
].find((path) => path && existsSync(path));
if (!browser) throw new Error("No Chrome or Edge found: set CHROME to its path");

const html = await (await fetch(site)).text();
const styles = html.match(/<link rel="stylesheet"[^>]*>/g) ?? [];
// Each is in the page twice: the thumbnail and the preview.
const papers = [...new Set((html.match(/<svg viewBox="0 0 850 1100"[\s\S]*?<\/svg>/g) ?? []).map((svg) => svg.replace(/ class="[^"]*"/, "")))];
if (papers.length !== 3) throw new Error(`Expected 3 certificates, found ${papers.length}`);
const page = `<!doctype html>${styles.join("")}<style>body{margin:0;display:flex;width:2550px}svg{width:850px;height:1100px;flex:none}</style>${papers.join("")}<img src="/wait">`;

// Same address for the page and the fonts, or the browser refuses the fonts.
const server = Bun.serve({
  port: 0,
  hostname: "127.0.0.1",
  async fetch(request) {
    const { pathname, search } = new URL(request.url);
    // Holds the page's load, and so the picture, until the fonts have had time to arrive.
    if (pathname === "/wait") return Bun.sleep(3000).then(() => new Response());
    if (pathname === "/") return new Response(page, { headers: { "content-type": "text/html; charset=utf-8" } });
    // Only the type is passed on: the body arrives here already unzipped.
    const file = await fetch(new URL(pathname + search, site));
    return new Response(await file.arrayBuffer(), { status: file.status, headers: { "content-type": file.headers.get("content-type") ?? "" } });
  },
});
const shot = join(mkdtempSync(join(tmpdir(), "certificates-")), "shot.png");
await Bun.spawn([browser, "--headless=new", "--no-first-run", `--user-data-dir=${join(shot, "..", "profile")}`, "--hide-scrollbars",
  "--force-device-scale-factor=1", "--window-size=2550,1100", "--virtual-time-budget=10000", `--screenshot=${shot}`, server.url.href], { stdout: "ignore", stderr: "ignore" }).exited;
server.stop(true);
const { size } = await sharp(shot).resize(1701).webp({ quality: 75 }).toFile(join(import.meta.dir, "../public/desk/certificates.webp"));
console.log(`certificates.webp  ${Math.round(size / 1024)} KB`);
process.exit();
