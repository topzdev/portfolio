// The page that scripts/render-me.mjs opens.
import { createPortrait, FULL } from "../components/draft/createPortrait";
import { SHEET } from "../components/draft/walk";
import before from "../components/fx/outlines.json";
import headsBefore from "../components/fx/heads.json";
import { all, SCENES } from "../components/fx/scenes";
import { createScenes } from "./render-me.scenes";

/** With a `quality` the picture comes without loss, and render-me.mjs packs it: smaller than the browser does. */
const send = (name: string, body: BodyInit, quality = "") => fetch(`/${name}`, { method: "POST", body, headers: { quality } });

async function draw() {
  const canvas = document.createElement("canvas");
  const portrait = await createPortrait(canvas);
  const { devicePixelRatio: ratio } = window;
  /** A row of pictures, each `width` by `height`, that `shoot` leaves on the canvas. `crop` is the part of it to keep: left, top and size, in shares of its width. */
  const row = async (name: string, count: number, width: number, height: number, shoot: (index: number) => void, crop?: [number, number, number], below = 1) => {
    const sheet = new OffscreenCanvas(width * count, height);
    const pen = sheet.getContext("2d")!;
    pen.imageSmoothingQuality = "high";
    portrait.resize(1080 / ratio, 1200 / ratio, below);
    for (let i = 0; i < count; i++) {
      shoot(i);
      const [x, y, size] = (crop ?? [0, 0, 1]).map((share) => share * canvas.width);
      pen.drawImage(canvas, x, y, size, crop ? size : canvas.height, i * width, 0, width, height);
    }
    await send(name, await sheet.convertToBlob({ type: "image/webp", quality: name === "walk.webp" ? 0.7 : 0.86 }));
  };

  const only = new URLSearchParams(location.search).get("only")?.split(",").filter(Boolean) ?? [];
  if (!only.length) await row("portrait.webp", 1, 900, 1000, () => portrait.render(0, true));
  if (!only.length || only.includes("face")) await row("face.webp", 1, 132, 132, () => portrait.render(0, true), [0.26, 0.068, 0.48]);
  if (!only.length || only.includes("walk")) await row("walk.webp", SHEET.length, 468, 520 * FULL, (i) => {
    portrait.walk(SHEET[i]);
    portrait.render(0, true);
  }, undefined, FULL);
  portrait.walk({ stride: 0, turn: 0 });

  /** His outline, for clicks: the left and right end of what is there in a number of rows, in all the pictures that `shoot` draws. In percent, for clip-path. */
  const outline = (pictures: number[], shoot: (index: number) => void) => {
    const small = new OffscreenCanvas(100, 100);
    const pen = small.getContext("2d")!;
    for (const i of pictures) {
      shoot(i);
      pen.drawImage(canvas, 0, 0, 100, 100);
    }
    const { data } = pen.getImageData(0, 0, 100, 100);
    const [left, right]: [string[], string[]] = [[], []];
    for (let y = 0; y < 100; y += 4) {
      const filled = Array.from({ length: 400 }, (_, i) => i).filter((i) => data[(y * 100 + i) * 4 + 3] > 60).map((i) => i % 100);
      if (!filled.length) continue;
      const [from, to] = [Math.min(...filled), Math.max(...filled) + 1];
      left.push(`${from}% ${y}%`, `${from}% ${y + 4}%`);
      right.push(`${to}% ${y}%`, `${to}% ${y + 4}%`);
    }
    return `polygon(${[...left, ...right.reverse()].join(",")})`;
  };
  const outlines: Record<string, string> = only.length ? { ...before } : { portrait: outline([0], () => portrait.render(0, true)) };

  /** Pixels in a metre: about one and a half times what the page shows at most. */
  const DETAIL = { projects: 270, skills: 300, music: 200, testimonials: 270, contact: 180, corner: 200, lift: 240, gaze: 200, antics: 200, fly: 200, teleport: 200, dance: 200, doze: 200, rope: 200, web: 200, armor: 200 };
  const draw = createScenes(portrait);
  /** Where his head is in every picture: see `draw` in render-me.scenes.ts. */
  const heads: Record<string, number[][]> = { ...headsBefore };
  for (const name of Object.keys(SCENES) as (keyof typeof SCENES)[]) {
    const { size, still } = SCENES[name];
    const count = all(SCENES[name]);
    if (only.length && !only.includes(name)) {
      if (only.includes("heads")) heads[name] = Array.from({ length: count }, (_, i) => draw(name, i));
      continue;
    }
    const [width, height] = [size.width, size.above + size.below].map((metres) => Math.round(metres * DETAIL[name]));
    const sheet = new OffscreenCanvas(width * count, height);
    const pen = sheet.getContext("2d")!;
    pen.imageSmoothingQuality = "high";
    portrait.resize((width * 2) / ratio, (height * 2) / ratio);
    heads[name] = [];
    for (let i = 0; i < count; i++) {
      heads[name].push(draw(name, i));
      pen.drawImage(canvas, 0, 0, canvas.width, canvas.height, i * width, 0, width, height);
    }
    // Whatever he does in the corner, a click only counts where he stands.
    if (!["gaze", "antics", "dance", "doze"].includes(name)) outlines[name] = outline(name === "corner" ? [still, ...Array.from({ length: SCENES[name].count - 8 }, (_, i) => i + 8)] : [still], (i) => draw(name, i));
    await send(`peek-${name}.webp`, await sheet.convertToBlob({ type: "image/png" }), name === "armor" ? "66" : name === "gaze" || name === "lift" ? "70" : "76");
  }
  await send("outlines.json", JSON.stringify(outlines, null, 2) + "\n");
  await send("heads.json", `{\n${Object.keys(SCENES).filter((name) => heads[name]).map((name) => `  "${name}": ${JSON.stringify(heads[name])}`).join(",\n")}\n}\n`);
}

draw().then(() => send("finished", ""), (error) => send("failed", String(error?.stack ?? error)));
