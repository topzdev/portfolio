// Run with: bun scripts/check-blog.ts
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { coverOf, posts, readPost, splitBlocks } from "../lib/blog";
import { WORK_NOTE } from "../lib/data/projects";

for (const post of posts) assert.equal(typeof readPost(post.slug), "string", `${post.slug}.md exists`);
assert.equal("\uFEFF \r\n\n".trim(), "", "a blank file counts as not written");
assert.deepEqual(splitBlocks("Intro\n\n## Part one\nText #1\n![A desk](/a.svg)"), [
  { heading: false, text: "Intro" },
  { heading: true, text: "Part one" },
  { heading: false, text: "Text #1" },
  { image: "/a.svg", text: "A desk" },
]);
assert.deepEqual(splitBlocks("a > b\n\n> One\n> two\n\n= 60 fps | On a phone\n= 2 MB | Download\n\nEnd"), [
  { heading: false, text: "a > b" },
  { note: true, text: "One\ntwo" },
  { stats: [{ value: "60 fps", label: "On a phone" }, { value: "2 MB", label: "Download" }], text: "" },
  { heading: false, text: "End" },
]);
assert.deepEqual(splitBlocks(""), []);
const cloud = "https://res.cloudinary.com/topzdev/image/upload/v1/a";
assert.deepEqual(splitBlocks(`![Me](${cloud})`), [{ image: cloud, text: "Me" }]);
assert.equal(splitBlocks("![x](https://example.com/a.jpg)")[0].image, undefined, "only my own Cloudinary");
assert.deepEqual(splitBlocks("Above\n\n{work-note}")[1], { small: true, text: WORK_NOTE });
assert.ok(readFileSync("docs/resume.html", "utf8").includes(WORK_NOTE), "the line under the résumé's projects differs from the site's");
for (const post of posts) {
  assert.ok(post.cover, `${post.slug}: the cover needs words that say what it shows`);
  assert.ok(existsSync(`public${coverOf(post.slug)}`), `${post.slug}: public${coverOf(post.slug)} is missing`);
  for (const id of Object.values(post.video ?? {})) assert.match(id, /^([\w-]{11})?$/, `${post.slug}: "${id}" is not a YouTube ID (the 11 characters, not the whole link)`);
  const blocks = splitBlocks(readPost(post.slug));
  const headings = blocks.filter((block) => block.heading).map((block) => block.text);
  assert.equal(new Set(headings).size, headings.length, `${post.slug}: two headings are the same, so the contents list cannot link to both`);
  for (const { image, text, stats } of blocks) {
    for (const { value, label } of stats ?? []) assert.ok(value && label, `${post.slug}: a big number needs a value and a label, as in "= 60 fps | On a phone"`);
    if (!image) continue;
    assert.ok(text, `${post.slug}: ${image} needs words that say what it shows`);
    if (image.startsWith("/")) assert.ok(existsSync(`public${image}`), `${post.slug}: public${image} is missing`);
  }
}
console.log("blog ok");
