// Run with: bun scripts/render-me.mjs, or with the names of scenes to draw only those: bun scripts/render-me.mjs corner
// "heads" as a name only measures where his head is in every scene (components/fx/heads.json) and draws nothing.
// Draws the pictures of him in public/desk again: portrait.webp, face.webp (the chat), walk.webp and peek-*.webp, and his outlines for clicks in components/fx/outlines.json. Where his head is goes in heads.json, next to it. Needed after any change to how he looks.
// Uses Chrome or Edge on this computer: set CHROME to its path if it is not found.
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp"; // comes with next

const browser = [
  process.env.CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium",
].find((path) => path && existsSync(path));
if (!browser) throw new Error("No Chrome or Edge found: set CHROME to its path");

const root = join(import.meta.dir, "..");
const built = await Bun.build({ entrypoints: [join(import.meta.dir, "render-me.page.ts")], target: "browser", define: { "process.env.NODE_ENV": '"development"', "process.env.NEXT_PUBLIC_PICTURES": '""' } });
if (!built.success) throw new AggregateError(built.logs, "The page did not build");
const code = await built.outputs[0].text();

const finished = Promise.withResolvers();
const packing = [];
const save = async (pathname, packed) => {
  const body = await packed;
  await Bun.write(join(root, pathname.endsWith(".json") ? "components/fx" : "public/desk", pathname), body);
  console.log(`${pathname.slice(1)}  ${Math.round(body.byteLength / 1024)} KB`);
};
const server = Bun.serve({
  port: 0,
  hostname: "127.0.0.1",
  async fetch(request) {
    const { pathname } = new URL(request.url);
    if (request.method === "POST") {
      const body = await request.arrayBuffer();
      const quality = Number(request.headers.get("quality"));
      if (pathname === "/failed") finished.reject(new Error(new TextDecoder().decode(body)));
      else if (pathname === "/finished") finished.resolve();
      else packing.push(save(pathname, quality ? sharp(body).webp({ quality, effort: 6 }).toBuffer() : body)); // the page draws on meanwhile
      return new Response();
    }
    if (pathname === "/") return new Response("<!doctype html><script type=module src=/page.js></script>", { headers: { "content-type": "text/html" } });
    if (pathname === "/page.js") return new Response(code, { headers: { "content-type": "text/javascript" } });
    const file = Bun.file(join(root, "public", pathname));
    return (await file.exists()) ? new Response(file) : new Response("", { status: 404 });
  },
});
const chrome = Bun.spawn([browser, "--headless=new", "--no-first-run", `--user-data-dir=${mkdtempSync(join(tmpdir(), "render-me-"))}`, `${server.url.href}?only=${process.argv.slice(2).join()}`], { stdout: "ignore", stderr: "ignore" });
const late = setTimeout(() => finished.reject(new Error("Took longer than a minute")), 60_000);
try {
  await finished.promise;
  await Promise.all(packing);
} finally {
  clearTimeout(late);
  chrome.kill();
  server.stop(true);
}
process.exit(); // a browser that is slow to go would keep this waiting
