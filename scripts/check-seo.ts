// Run with: bun scripts/check-seo.ts (after a build)
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { sideProjects, workProjects } from "../lib/data/projects";
import { hobbies } from "../lib/data/hobbies";
import { nextTrips, now, story, tripNumbers } from "../lib/data/me";
import { SECTIONS } from "../lib/data/sections";

const SITE = "https://topz.dev";
const root = join(import.meta.dirname, "..");
const app = join(root, ".next/server/app");
const read = (file: string) => readFileSync(join(app, file), "utf8");
// So "https://topz.dev/" and "https://topz.dev" count as the same home page
const bare = (url: string) => url.replace(/\/$/, "");

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (text: string) =>
  text.replace(/&(#x?[0-9a-f]+|\w+);/gi, (all, name: string) => {
    if (name[0] !== "#") return ENTITIES[name] ?? all;
    return String.fromCodePoint(Number(name[1].toLowerCase() === "x" ? `0${name.slice(1)}` : name.slice(1)));
  });
const flat = (text: string) => decode(text).replace(/\s+/g, " ");

// shortcut: regexes only cope with React's own output, use a real parser if raw third-party HTML is ever embedded
const tags = (html: string, name: string) =>
  [...html.matchAll(new RegExp(`<${name}(?=[\\s/>])[^>]*>`, "gi"))].map(([tag]) =>
    Object.fromEntries(
      [...tag.slice(name.length + 1).matchAll(/([^\s=/>]+)(?:="([^"]*)")?/g)].map(([, key, value]) => [key.toLowerCase(), decode(value ?? "")]),
    ),
  );

function jpegSize(file: string) {
  const data = readFileSync(file);
  if (data.readUInt16BE(0) !== 0xffd8) return null;
  for (let at = 2; at + 9 < data.length; at += 2 + data.readUInt16BE(at + 2)) {
    const marker = data[at + 1];
    // Any start-of-frame marker; C4, C8 and CC share the range but are not frames
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
      return { width: data.readUInt16BE(at + 7), height: data.readUInt16BE(at + 5) };
  }
  return null;
}

type Node = Record<string, unknown>;
const nodesIn = (value: unknown): Node[] => {
  if (!value || typeof value !== "object") return [];
  const inner = Object.values(value).flatMap(nodesIn);
  return Array.isArray(value) ? inner : [value as Node, ...inner];
};
const isType = (node: Node | undefined, type: string) => [node?.["@type"]].flat().includes(type);

const files = readdirSync(app, { recursive: true, encoding: "utf8" })
  .map((file) => file.replaceAll("\\", "/"))
  .filter((file) => file.endsWith(".html") && !file.startsWith("_not-found"));
for (const file of ["index.html", "hire.html", "chat.html", "me.html", "work.html", "setup.html"])
  assert.ok(files.includes(file), `${file}: page was not built`);

const robots = read("robots.txt.body");
const blocked = [...robots.matchAll(/^Disallow:[ \t]*(\S+)/gim)].map(([, path]) => path);
const sitemap = [...read("sitemap.xml.body").matchAll(/<loc>([^<]*)<\/loc>/g)].map(([, url]) => bare(decode(url.trim())));
assert.ok(sitemap.length, "sitemap.xml: no addresses");

const titles = new Map<string, string>(), descriptions = new Map<string, string>();
const built = new Set<string>();

for (const file of files) {
  const page = file === "index.html" ? "/" : `/${file.slice(0, -".html".length)}`;
  const address = bare(SITE + page);
  built.add(address);

  const html = read(file);
  // Scripts and inline SVG carry their own titles and text, which are not the page's
  const markup = html.replace(/<!--[\s\S]*?-->/g, "").replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi, "");
  const metas = tags(markup, "meta");
  const meta = (key: string) => {
    const found = metas.filter((m) => m.name === key || m.property === key);
    assert.equal(found.length, 1, `${page}: expected one ${key}, found ${found.length}`);
    assert.ok(found[0].content, `${page}: ${key} is empty`);
    return found[0].content;
  };

  const title = [...markup.matchAll(/<title[^>]*>([\s\S]*?)<\/title>/gi)];
  assert.equal(title.length, 1, `${page}: expected one title, found ${title.length}`);
  assert.ok(title[0][1].trim(), `${page}: title is empty`);
  for (const [seen, text, what] of [[titles, decode(title[0][1]), "title"], [descriptions, meta("description"), "description"]] as const) {
    assert.ok(!seen.has(text), `${page}: same ${what} as ${seen.get(text)}`);
    seen.set(text, page);
  }
  const h1 = tags(markup, "h1").length;
  assert.equal(h1, 1, `${page}: expected one h1, found ${h1}`);

  const canonical = tags(markup, "link").filter((link) => link.rel === "canonical");
  assert.equal(canonical.length, 1, `${page}: expected one canonical, found ${canonical.length}`);
  assert.equal(bare(canonical[0].href), address, `${page}: canonical is not the page's own address`);
  assert.equal(bare(meta("og:url")), bare(canonical[0].href), `${page}: og:url differs from canonical`);

  meta("og:title");
  meta("twitter:card");
  meta("twitter:image");
  const image = new URL(meta("og:image"), SITE);
  const imageFile = join(root, "public", decodeURIComponent(image.pathname));
  assert.ok(image.origin === SITE && existsSync(imageFile), `${page}: og:image ${image.href} is not a file in public/`);
  assert.deepEqual(
    jpegSize(imageFile),
    { width: Number(meta("og:image:width")), height: Number(meta("og:image:height")) },
    `${page}: og:image:width/height do not match the JPEG ${image.pathname}`,
  );

  const noindex = metas.some((m) => m.name === "robots" && /noindex|none/i.test(m.content));
  if (["/work", "/setup"].includes(page)) {
    assert.ok(noindex, `${page}: unfinished page is not noindex`);
    assert.ok(!sitemap.includes(address), `${page}: unfinished page is in the sitemap`);
  } else {
    // Blog pages stay hidden until there is text to read.
    if (!page.startsWith("/blog")) assert.ok(!noindex, `${page}: public page is noindex`);
    assert.equal(sitemap.includes(address), !noindex, `${page}: the sitemap must list exactly the pages that may be indexed`);
    assert.ok(!blocked.some((path) => page.startsWith(path)), `${page}: public page is blocked by robots.txt`);
  }

  for (const img of tags(markup, "img")) assert.ok("alt" in img, `${page}: img without alt (${img.src})`);

  const nodes = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)].flatMap(([, json]) => {
    try {
      return nodesIn(JSON.parse(json));
    } catch (error) {
      assert.fail(`${page}: ld+json does not parse (${error})`);
    }
  });
  // Follows { "@id" } references to the node that holds the facts
  const resolve = (value: unknown) => {
    const node = value as Node | undefined;
    return nodes.find((other) => node?.["@id"] && other["@id"] === node["@id"] && other["@type"]) ?? node;
  };
  for (const node of nodes)
    assert.ok(!isType(node, "Review") && !isType(node, "AggregateRating"), `${page}: ld+json has a Review or AggregateRating`);
  for (const post of nodes.filter((node) => isType(node, "BlogPosting"))) {
    assert.ok(post.headline && post.datePublished, `${page}: BlogPosting needs headline and datePublished`);
    assert.ok([post.author].flat().every((author) => resolve(author)?.name), `${page}: BlogPosting needs author.name`);
    assert.equal(post.image, image.href, `${page}: the post's share picture is not its cover`);
  }

  if (page === "/me") {
    const text = flat(markup.replace(/<[^>]*>/g, " "));
    for (const fact of [...now, ...nextTrips.map(({ place }) => place), ...hobbies.flatMap(({ name, note }) => [name, note]), ...story.flatMap(({ when, title, at }) => [when, title, at])]) assert.ok(text.includes(flat(fact)), `${page}: missing "${fact}"`);
    for (const { label, count } of tripNumbers) assert.ok(new RegExp(`${label}\\s+${count}\\b`).test(text), `${page}: missing ${count} ${label}`);
    assert.ok(story.every(({ year }, i) => !i || year >= story[i - 1].year), `${page}: the story is out of order`);
  }

  if (page !== "/") continue;
  assert.ok(nodes.some((node) => isType(node, "WebSite")), `${page}: no WebSite in ld+json`);
  const person = resolve(nodes.find((node) => isType(node, "ProfilePage"))?.mainEntity);
  assert.ok(isType(person, "Person") && person?.name, `${page}: needs a ProfilePage whose mainEntity is a named Person`);

  for (const id of Object.keys(SECTIONS)) assert.ok(markup.includes(` id="${id}"`), `${page}: no #${id} for the menu and chat links`);

  const text = flat(markup.replace(/<[^>]*>/g, " "));
  for (const project of [...workProjects, ...sideProjects])
    for (const fact of [project.title, project.description])
      assert.ok(text.includes(flat(fact)), `${page}: missing "${fact}" from project ${project.id}`);
}

for (const url of sitemap) assert.ok(built.has(url), `sitemap.xml: ${url} has no built page`);
console.log(`seo ok (${files.length} pages)`);
