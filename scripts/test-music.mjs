// The music plays on across pages, scrolling and tabs, and the small player stays in sight.
// Run: bun run build && bunx next start -p 3107, then: bun add --no-save playwright-core && node scripts/test-music.mjs
// YouTube is faked, so this proves the site's side only. REAL=1 uses the real player and checks that its clock moves.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:3107";
const REAL = Boolean(process.env.REAL);
const SHOTS = process.env.SHOTS;

const FAKE = `window.calls = [];
window.YT = { Player: class {
  constructor(frame, { events }) { this.on = events; this.playing = false; setTimeout(() => events.onReady({ target: this }), 50); }
  set(on) { this.playing = on; this.on.onStateChange({ target: this, data: on ? 1 : 2 }); }
  playVideo() { calls.push("play"); this.set(true); }
  pauseVideo() { calls.push("pause"); this.set(false); }
  destroy() { calls.push("destroy"); }
  nextVideo() {} previousVideo() {} playVideoAt() { this.playVideo(); } seekTo() {} setLoop() {} setShuffle() {}
  getPlaylist() { return ["a", "b"]; } getPlaylistIndex() { return 0; } getCurrentTime() { return 1; } getDuration() { return 100; }
  getVideoData() { return { video_id: "a", title: "A fairly long song title to truncate", author: "Someone" }; }
} };
window.onYouTubeIframeAPIReady();`;

// The real player gets no autoplay flag: only the key presses below may start it.
const browser = await chromium.launch({ channel: "chrome", args: REAL ? [] : ["--autoplay-policy=no-user-gesture-required"] });
const dock = "[data-dock]";
const covered = [];

for (const [width, height] of REAL ? [[1280, 800]] : [[390, 740], [768, 900], [1280, 800], [1440, 900]]) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: "no-preference" });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  if (!REAL) {
    await context.route("https://www.youtube.com/iframe_api", (route) => route.fulfill({ contentType: "text/javascript", body: FAKE }));
    await context.route("https://www.youtube-nocookie.com/**", (route) => route.fulfill({ contentType: "text/html", body: "" }));
    await context.route("https://www.youtube.com/oembed**", (route) => route.fulfill({ json: {} }));
  }
  const calls = () => page.evaluate(() => window.calls?.join() ?? "");
  const frames = () => page.locator('iframe[src*="youtube-nocookie.com/embed?"]' /* YouTube renames its title */);
  // These buttons are only for the keyboard, so they are pressed with it, which the browser counts as the visitor's own.
  const press = async (selector) => {
    await page.locator(selector).first().focus();
    await page.keyboard.press("Enter");
  };
  const still = async (where) => {
    assert.equal(await frames().evaluate((frame) => frame.dataset.mine), "yes", `same player ${where}`);
    if (!REAL) assert.equal(await calls(), "play", `never paused or destroyed ${where}`);
  };
  const shot = (name) => SHOTS && page.screenshot({ path: `${SHOTS}/${width}-${name}.png` });
  const box = async (selector) => (await page.locator(selector).first().boundingBox());
  const apart = async (a, b, where) => {
    const [one, two] = [await box(a), await box(b)];
    if (!one || !two) return;
    const over = one.x < two.x + two.width && two.x < one.x + one.width && one.y < two.y + two.height && two.y < one.y + one.height;
    assert.ok(!over, `${a} covers ${b} ${where} at ${width}`);
  };
  // Nothing that takes a click may be under the small player where the page ends, as it can't be scrolled clear there.
  const clearAtEnd = async (where) => {
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(900);
    if (where !== "/chat") await clearOfHim(where);
    const under = await page.evaluate(() => {
      const dock = document.querySelector("[data-dock]").getBoundingClientRect();
      return [...document.querySelectorAll("a[href], button, input, textarea, select, summary")]
        .filter((other) => !other.closest('[data-dock], [aria-label^="Ask me"], [inert]') && other.checkVisibility({ visibilityProperty: true, opacityProperty: true }))
        .filter((other) => {
          const box = other.getBoundingClientRect();
          // Points where the two overlap, kept when a click there would be its: his button in the footer is cut to his shape.
          const [left, right] = [Math.max(box.left, dock.left), Math.min(box.right, dock.right)];
          const [top, bottom] = [Math.max(box.top, dock.top), Math.min(box.bottom, dock.bottom)];
          if (box.width <= 1 || right - left < 1 || bottom - top < 1) return false;
          const steps = [0.05, 0.25, 0.5, 0.75, 0.95];
          return steps.some((x) => steps.some((y) => document.elementsFromPoint(left + (right - left) * x, top + (bottom - top) * y).includes(other)));
        })
        .map((other) => other.textContent.trim() || other.getAttribute("aria-label"));
    });
    if (under.length) covered.push(`${width} ${where}: ${under.join(", ")}`);
  };
  // "Ask me" is always on the right. He, his bubble and the back-to-top button are clear of the small player and of each other.
  const clearOfHim = async (where) => {
    await page.waitForTimeout(1500);
    // On the Me and Blog pages he first does a pose, wider than him.
    await page.waitForFunction(() => document.querySelector('button[aria-label^="Ask me"]').dataset.at !== "teleport");
    const under = await page.evaluate(() => {
      const guy = document.querySelector('button[aria-label^="Ask me"]');
      if (!guy.checkVisibility({ visibilityProperty: true }) || guy.dataset.at || guy.dataset.away !== undefined) return []; // at a section he is where its picture is, and ducked he covers nothing
      if (document.querySelector('button[aria-label="Back to top"]')?.hasAttribute("data-alone")) return []; // ducked away: the arrow has his place
      const dock = document.querySelector("[data-dock]").getBoundingClientRect();
      const top = document.querySelector('button[aria-label="Back to top"]');
      const box = guy.getBoundingClientRect(), bubble = guy.lastElementChild;
      const found = box.left + box.width / 2 > innerWidth / 2 && !guy.dataset.place?.startsWith("left") ? [] : ["he is on the left"];
      const [x, y] = [box.left + bubble.offsetLeft - bubble.offsetWidth / 2, box.top + bubble.offsetTop];
      // His picture goes on behind the player, so only his bubble and the button can be in the way. His head has to show.
      const parts = { bubble: [x, y, x + bubble.offsetWidth, y + bubble.offsetHeight] };
      if (top.checkVisibility({ visibilityProperty: true, opacityProperty: true })) {
        const r = top.getBoundingClientRect();
        parts.arrow = [r.left, r.top, r.right, r.bottom];
        if (r.left < x + bubble.offsetWidth && x < r.right && r.top < y + bubble.offsetHeight && y < r.bottom) found.push("the arrow is on his bubble");
      }
      for (const [name, [left, above, right, below]] of Object.entries(parts)) {
        if (left < dock.right && dock.left < right && above < dock.bottom && dock.top < below - 1) found.push(name);
      }
      const head = box.top + box.height * 0.08;
      if (box.left < dock.right && dock.left < box.right && head > dock.top - 16) found.push("his head is hidden");
      return found;
    });
    if (under.length) covered.push(`${width} ${where}: ${under.join(", ")}`);
  };
  // Every line he says, in each of his places: all of it on the screen and clear of the card.
  const linesFit = async () => {
    const lines = [...readFileSync("components/fx/scenes.ts", "utf8").matchAll(/line: "([^"]+)"/g)].map((found) => found[1]);
    assert.ok(lines.length > 4, "his lines were found");
    const out = await page.evaluate((lines) => {
      const guy = document.querySelector('button[aria-label^="Ask me"]'), bubble = guy.lastElementChild;
      const was = [guy.dataset.place ?? "", bubble.textContent, guy.hasAttribute("data-says")];
      const card = document.querySelector("[data-dock]").getBoundingClientRect();
      const found = [];
      for (const place of ["", "small"]) for (const line of lines) {
        guy.dataset.place = place;
        bubble.textContent = line;
        guy.toggleAttribute("data-says", line !== "Ask me");
        const box = guy.getBoundingClientRect(), wide = bubble.offsetWidth;
        // ChatGuy.tsx nudges a long line back onto the screen, so it only has to be narrower than that.
        const left = Math.min(box.left + bubble.offsetLeft - wide / 2, document.documentElement.clientWidth - wide - 10);
        const top = box.top + bubble.offsetTop;
        if (left < 0) found.push(`"${line}" at "${place}" is wider than the screen`);
        if (top + bubble.offsetHeight > card.top + 1 && left < card.right && card.left < left + wide) found.push(`"${line}" at "${place}" is under the card`);
      }
      [guy.dataset.place, bubble.textContent] = was;
      guy.toggleAttribute("data-says", was[2]);
      return found;
    }, ["Ask me", ...lines]);
    assert.deepEqual(out, [], `his lines fit at ${width}`);
  };
  // A real link where the page has one, so that a plain <a> that loads the page again is caught.
  const go = async (path) => {
    const link = page.locator(`a[href="${path}"]`).first();
    if (await link.count()) await link.evaluate((a) => a.click());
    else await page.evaluate((href) => window.next.router.push(href), path);
    await page.waitForURL(BASE + path);
    // The small player, or on the home page the desk's own, which it makes way for.
    await page.locator('[aria-label="Music player"]:visible').first().waitFor();
    await page.waitForTimeout(700);
    assert.ok(await page.evaluate(() => window.sameLoad), `no full page load to ${path}`);
    await still(path);
  };
  // A section link in one of the chat's ready answers, which costs nothing.
  const sectionLink = async (from) => {
    const launcher = page.locator('button[aria-label^="Ask me"]');
    if (from !== "/chat") await launcher.evaluate((button) => button.click());
    const question = page.locator('input[placeholder="Ask a question…"]:visible, input[placeholder="Ask a question..."]:visible').first();
    await question.fill("work experience");
    await question.press("Enter");
    await page.getByRole("button", { name: "See experience" }).last().click({ timeout: 30_000 });
    await page.waitForURL(`${BASE}/#about`);
    await page.waitForTimeout(2000);
    assert.ok(await page.evaluate(() => window.sameLoad), `no full page load from the chat on ${from}`);
    await still(`after a chat link on ${from}`);
    const { top, bottom } = await page.locator("#about").evaluate((section) => section.getBoundingClientRect().toJSON());
    assert.ok(top < height && bottom > 64, `#about is in the window from ${from}, top ${top}`);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(500);
  };

  await page.goto(BASE, { waitUntil: "load", timeout: 90_000 });
  await page.evaluate(() => { window.sameLoad = true; });
  await press('[data-thing="speakers"], [data-thing="headphones"]');
  if (!(await frames().count())) await press('[data-thing="headphones"]');
  // The big player comes in with a fade, and the small one must not show for that first moment.
  const flashed = await page.evaluate(() => new Promise((done) => {
    let seen = false;
    const until = performance.now() + 800;
    const look = () => {
      seen ||= Boolean(document.querySelector("[data-dock]"));
      if (performance.now() < until) requestAnimationFrame(look);
      else done(seen);
    };
    look();
  }));
  assert.ok(!flashed, `no small player flashes as the music starts at ${width}`);
  await frames().evaluate((frame) => { frame.dataset.mine = "yes"; });
  const playing = page.locator('[aria-label="Music player"] button[aria-label="Pause"]').first();
  await playing.waitFor({ state: "attached", timeout: 30_000 });
  await shot("home-top");

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
  await page.locator(dock).waitFor();
  await still("after scrolling");
  // The desk's own card, small: the disc with the cover turns while it plays and stands still when paused.
  const turning = async (state) => {
    await page.locator(`${dock} [data-playing="${state === "running"}"]`).waitFor(); // the click takes a moment to reach the disc
    return page.locator(`${dock} [data-playing] span`).evaluate((span) => getComputedStyle(span).animationPlayState);
  };
  assert.equal(await turning("running"), "running", "the disc turns");
  await page.locator(`${dock} button[aria-label="Pause"]`).click();
  assert.equal(await turning("paused"), "paused", "the disc stands still");
  await page.locator(`${dock} button[aria-label="Play"]`).click();
  if (!REAL) await page.evaluate(() => { window.calls.length = 1; }); // that pause was the check's own
  for (const name of ["Previous song", "Next song", "Stop the music"]) assert.ok(await page.locator(`${dock} button[aria-label="${name}"]`).isVisible(), name);
  assert.ok(await page.locator(`${dock} [aria-label="Position in song"]`).isVisible(), "seek bar");
  const height_ = (await box(dock)).height;
  assert.ok(height_ <= 92, `the card fits under the back-to-top button, ${height_}px at ${width}`);
  await page.waitForTimeout(600);
  await shot("home-scrolled");
  await apart(dock, "header", "scrolled");
  await clearOfHim("half way down");
  await linesFit();
  const card = await box(dock);
  const gap = height - card.y - card.height;
  assert.ok(gap > 4 && gap <= 16, `the card floats just off the bottom at ${width}, ${gap}px`);
  if (width < 640) assert.deepEqual([card.x, card.width], [12, width - 24], "and from side to side on a phone");
  await shot("on-the-card");
  // The buttons keep their shape wherever the card is squeezed.
  const round = async (where) => {
    const { width: across, height: tall } = await box(`${dock} button[aria-label="Pause"]`);
    assert.ok(Math.abs(across - tall) < 1, `play is round ${where} at ${width}: ${across} by ${tall}`);
  };
  for (const narrow of [320, 360, width]) {
    await page.setViewportSize({ width: narrow, height });
    await page.locator(dock).waitFor();
    await round(`at ${narrow} wide`);
  }

  // Another tab comes to the front.
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.waitForTimeout(500);
  await still("in a hidden tab");
  await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event("visibilitychange")); });

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(800);
  await shot("home-bottom");

  await page.locator('button[aria-label^="Ask me"]').evaluate((button) => button.click());
  await page.waitForTimeout(800);
  await still("with the chat open");
  await shot("home-chat");
  if (width >= 640) await round("beside the chat");
  if (width >= 640) await apart(dock, '[aria-label="AI assistant"]', "with the chat open");
  await page.keyboard.press("Escape");

  await clearAtEnd("/");
  for (const path of ["/blog", "/blog/real-desk-3d-portfolio", "/hire", "/setup", "/work", "/chat"]) {
    await go(path);
    await shot(path.replaceAll("/", "_").slice(1));
    if (path === "/chat") {
      await apart(dock, "main form", "on the chat page");
      await apart(dock, "header", "on the chat page");
    }
    await clearAtEnd(path);
    if (path === "/hire" || path === "/chat") await sectionLink(path);
  }
  await go("/");
  if (REAL) {
    const at = async () => (await page.locator('[aria-label="Position in song"]').first().inputValue());
    const before = await at();
    await page.waitForTimeout(4000);
    assert.notEqual(await at(), before, "the real song's clock moves");
  }

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
  await page.locator(`${dock} button[aria-label="Pause"]`).click();
  await page.locator(`${dock} button[aria-label="Play"]`).click();
  await page.locator(`${dock} button[aria-label="Stop the music"]`).click();
  await frames().waitFor({ state: "detached" });
  assert.equal(await page.locator(dock).count(), 0, "closed");
  if (!REAL) assert.ok((await calls()).endsWith("destroy"));
  assert.deepEqual(errors, [], "no page errors");
  console.log(`music ok at ${width}x${height}${REAL ? " (real YouTube)" : ""}`);
  await context.close();
}
await browser.close();
assert.deepEqual(covered, [], "nothing to click under the small player at the end of a page");
