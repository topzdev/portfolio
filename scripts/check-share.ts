// Run with: bun scripts/check-share.ts
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { SHARE_PAGES, SHARED, wayToShare } from "../lib/share";

const share = async () => {};
const takes = (files: boolean) => (data?: ShareData) => files || !data?.files;

assert.equal(wayToShare({ share, canShare: takes(true) }, true), "video", "a phone that can share files");
assert.equal(wayToShare({ share, canShare: takes(false) }, true), "link", "a phone that can only share links");
assert.equal(wayToShare({ share }, true), "link", "an old phone that cannot say what it can share");
assert.equal(wayToShare({}, true), "menu", "a phone without a share menu, such as inside some apps");
assert.equal(wayToShare({ share, canShare: takes(true) }, false), "menu", "a computer, also when it has a share menu");

assert.equal(SHARED, "https://topz.dev");
for (const page of Object.values(SHARE_PAGES)) assert.equal(new URL(page).searchParams.get("u") ?? new URL(page).searchParams.get("url"), SHARED);
assert.ok(existsSync("public/share-video.mp4"), "the video is there");
console.log("share ok");
