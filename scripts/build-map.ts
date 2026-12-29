// Run with: bun scripts/build-map.ts <folder to keep the downloaded tiles in>
// Draws the paper map of /me from real heights: public/map-asia.webp and public/map-philippines.webp.
// Heights: Terrain Tiles on AWS (Mapzen; SRTM, GMTED2010 and ETOPO1, from USGS, NASA and NOAA). Coasts: the svg files in public.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { DETAIL, MAP } from "../lib/photoMap";

const cache = process.argv[2];
if (!cache) throw new Error("Which folder may keep the tiles?");
mkdirSync(cache, { recursive: true });

type Box = { left: number; top: number; width: number; height: number };
type Color = [number, number, number];
const mix = (a: Color, b: Color, part: number) => a.map((value, i) => value + (b[i] - value) * Math.min(1, Math.max(0, part))) as Color;

async function heights(box: Box, scale: number, zoom: number) {
  const [w, h] = [Math.round(box.width * scale), Math.round(box.height * scale)];
  const size = 256 * 2 ** zoom;
  // The other way round from projectPH, then to the tiles' own projection.
  const column = (x: number) => (((box.left + (x + 0.5) / scale) / 30 + 116.5 + 180) / 360) * size;
  const row = (y: number) => {
    const lat = ((21.3 - (box.top + (y + 0.5) / scale) / 31) * Math.PI) / 180;
    return ((1 - Math.asinh(Math.tan(lat)) / Math.PI) / 2) * size;
  };
  const tiles = new Map<string, Buffer>();
  const names: [number, number][] = [];
  for (let x = Math.floor((column(0) - 1) / 256); x <= Math.floor((column(w) + 1) / 256); x++) for (let y = Math.floor((row(0) - 1) / 256); y <= Math.floor((row(h) + 1) / 256); y++) names.push([x, y]);
  for (let i = 0; i < names.length; i += 8)
    await Promise.all(names.slice(i, i + 8).map(async ([x, y]) => {
      const file = `${cache}/${zoom}-${x}-${y}.png`;
      if (!existsSync(file)) {
        const got = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${zoom}/${x}/${y}.png`);
        if (!got.ok) throw new Error(`Tile ${zoom}/${x}/${y}: ${got.status}`);
        writeFileSync(file, Buffer.from(await got.arrayBuffer()));
      }
      tiles.set(`${x}/${y}`, await sharp(file).removeAlpha().raw().toBuffer());
    }));
  const at = (x: number, y: number) => {
    const tile = tiles.get(`${x >> 8}/${y >> 8}`)!;
    const i = ((y & 255) * 256 + (x & 255)) * 3;
    return tile[i] * 256 + tile[i + 1] + tile[i + 2] / 256 - 32768;
  };
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [cx, cy] = [column(x) - 0.5, row(y) - 0.5];
      const [x0, y0] = [Math.floor(cx), Math.floor(cy)];
      const [fx, fy] = [cx - x0, cy - y0];
      out[y * w + x] = (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy;
    }
  return { out, w, h };
}

async function draw(file: string, box: Box, scale: number, zoom: number, step: number, relief: number, quality: number) {
  const { out, w, h } = await heights(box, scale, zoom);
  const [other, mine] = await Promise.all(["south-east-asia", "philippines"].map(async (name) => {
    const path = readFileSync(`public/${name}.svg`, "utf8").match(/ d="([^"]+)"/)![1];
    return sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${box.left} ${box.top} ${box.width} ${box.height}"><rect x="-9999" y="-9999" width="29999" height="29999"/><path fill="#fff" d="${path}"/></svg>`))
      .extractChannel(0).raw().toBuffer();
  }));
  const ink = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const [right, below] = [x < w - 1 ? i + 1 : i, y < h - 1 ? i + w : i];
      const [left, above] = [x ? i - 1 : i, y ? i - w : i];
      // The light comes from the top left.
      const slope = ((out[right] - out[left]) + (out[below] - out[above])) * relief;
      const line = (every: number) => [right, below].some((next) => Math.floor(out[i] / every) !== Math.floor(out[next] / every));

      // As on an old school map: my country in greens, the others in the color of the paper, the sea turquoise.
      const high = Math.max(0, out[i]);
      let green = mix([164, 186, 92], [196, 190, 110], high / 1500);
      let sand = mix([238, 222, 184], [222, 194, 146], high / 1900);
      green = slope > 0 ? mix(green, [84, 104, 40], Math.min(0.75, slope)) : mix(green, [226, 230, 158], Math.min(0.7, -slope));
      sand = slope > 0 ? mix(sand, [150, 108, 66], Math.min(0.6, slope * 0.7)) : mix(sand, [252, 243, 218], Math.min(0.6, -slope));
      if (high > 20 && line(step)) green = mix(green, [96, 104, 40], 0.3);

      const deep = Math.max(0, -out[i]);
      let sea = mix([150, 208, 200], [88, 172, 176], deep / 4500);
      sea = slope > 0 ? mix(sea, [50, 122, 132], Math.min(0.25, slope * 0.15)) : mix(sea, [190, 228, 218], Math.min(0.25, -slope * 0.15));
      if (deep > 100 && line(1000)) sea = mix(sea, [48, 126, 136], 0.22);

      mix(mix(sea, sand, other[i] / 255), green, mine[i] / 255).forEach((value, c) => (ink[i * 3 + c] = value));
    }
  const { size } = await sharp(ink, { raw: { width: w, height: h, channels: 3 } }).webp({ quality, effort: 6 }).toFile(file);
  console.log(file, `${w}x${h}`, `${Math.round(size / 1024)} KB`);
}

await Promise.all([draw("public/map-asia.webp", MAP, 1.25, 6, 500, 0.001, 45), draw("public/map-philippines.webp", DETAIL, 4, 8, 250, 0.0024, 50)]);
