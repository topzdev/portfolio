// The card pictures of the hobby projects that have only single screenshots: six of them in two
// staggered columns, laid out like the older projects' cards. Run: node scripts/render-collage.mjs
import sharp from "sharp";

const cards = { "tup-voting": [5, 2, 4, 1, 3, 7], "viewport-grid": [4, 6, 7, 1, 3, 5], "agent-status-lights": [3, 0, 2, 4, 1, 5] };
const spots = [[0, 190], [0, 627], [0, 1063], [736, 0], [736, 447], [736, 894]];

for (const [id, shots] of Object.entries(cards)) {
  const layers = await Promise.all(
    shots.map(async (n, i) => ({
      // the toolbar popup is tall, so it is shown whole on its own dark background
      // 0 is the drawing of the lights themselves
      input: await sharp(`public/projects/${id}${n ? `-${n}.webp` : ".svg"}`)
        .resize(660, 385, id === "viewport-grid" && n === 5 ? { fit: "contain", background: "#121317" } : { fit: "cover", position: n ? "top" : "centre" })
        .toBuffer(),
      left: spots[i][0],
      top: spots[i][1],
    })),
  );
  // the empty parts stay see-through, so the card's own colour shows there
  const full = await sharp({ create: { width: 1400, height: 1448, channels: 4, background: "#0000" } })
    .composite(layers)
    .png()
    .toBuffer();
  // a card is 304px wide; resized on its own, because sharp would do it before the composite
  await sharp(full).resize(800).webp({ quality: 82 }).toFile(`public/projects/${id}.webp`);
  // a card shows the middle 4:5 of it: SideProjectsSection.tsx
  for (const width of [304, 532, 608])
    await sharp(full)
      .resize(width, width * 1.25)
      .webp({ quality: 82 })
      .toFile(`public/projects/${id}-${width}.webp`);
}
