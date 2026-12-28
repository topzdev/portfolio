// Run with: bun run build && bun scripts/lighthouse.mjs [port] [page ...]
// Speed, accessibility, best practices and SEO of the built site, on a phone and on a desktop, as a table.
// Starts its own `next start` (port 3417 unless one is given) and needs Chrome. Full reports go to .lighthouse/.
// Times are from this computer with Lighthouse's simulated slow phone, so compare runs on the same machine.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const [port = "3417", ...only] = process.argv.slice(2);
const pages = only.length ? only : ["/", "/hire", "/setup", "/blog", "/blog/real-desk-3d-portfolio"];
const base = `http://localhost:${port}`;
const out = join(root, ".lighthouse");
mkdirSync(out, { recursive: true });

if (await fetch(base).catch(() => null)) throw new Error(`Something already answers on port ${port}: give a free one`);
const server = spawn(process.execPath, [join(root, "node_modules/next/dist/bin/next"), "start", "-p", port], { cwd: root, stdio: "ignore" });
try {
  for (let i = 0; !(await fetch(base).catch(() => null)); i++) {
    if (i > 60) throw new Error("next start did not answer: run `bun run build` first");
    await new Promise((done) => setTimeout(done, 500));
  }
  const rows = [];
  for (const page of pages)
    for (const device of ["mobile", "desktop"]) {
      const file = join(out, `${device}${page.replaceAll("/", "_") || "_"}.json`);
      rmSync(file, { force: true });
      // On Windows Lighthouse can fail while deleting its Chrome profile, after the report is written: the file is what counts.
      const run = spawnSync(
        `bunx lighthouse@13 "${base}${page}" --quiet --output=json --output-path="${file}" --chrome-flags="--headless=new" ${device === "desktop" ? "--preset=desktop" : ""}`,
        { shell: true, encoding: "utf8" },
      );
      if (!existsSync(file)) throw new Error(`Lighthouse failed on ${page} (${device}):\n${run.stderr}`);
      const { categories, audits, runtimeError } = JSON.parse(readFileSync(file, "utf8"));
      if (runtimeError) throw new Error(`${page} (${device}): ${runtimeError.message}`);
      const score = (name) => Math.round(categories[name].score * 100);
      const value = (id) => audits[id].numericValue;
      const images = audits["network-requests"].details.items.filter((item) => item.resourceType === "Image");
      rows.push({
        page, device,
        perf: score("performance"), a11y: score("accessibility"), best: score("best-practices"), seo: score("seo"),
        "LCP s": +(value("largest-contentful-paint") / 1000).toFixed(1),
        CLS: +value("cumulative-layout-shift").toFixed(3),
        "TBT ms": Math.round(value("total-blocking-time")),
        "total KB": Math.round(value("total-byte-weight") / 1024),
        "image KB": Math.round(images.reduce((sum, item) => sum + item.transferSize, 0) / 1024),
      });
      const failed = Object.values(categories)
        .flatMap(({ auditRefs }) => auditRefs.filter((ref) => ref.weight).map((ref) => audits[ref.id]))
        .filter((audit) => audit.score !== null && audit.score < 0.9);
      console.log(`${device.padEnd(8)}${page}  ${failed.map((audit) => audit.id).join(", ") || "all pass"}`);
    }
  console.table(rows);
} finally {
  server.kill();
}
