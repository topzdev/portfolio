// Run with: bun scripts/check-tiles.ts
import assert from "node:assert/strict";
import { tileGrid } from "../components/layout/tileGrid";

for (const width of [1440, 1920, 2560, 3440, 4560, 5120]) {
  const { rows, columns } = tileGrid(width / 560, 371);
  assert.ok(Math.floor((rows * width) / 560) * rows >= 371, `a whole year shows at ${width}`);
  assert.ok(columns >= (rows * width) / 560, `no gap at the side at ${width}`);
}
assert.equal(tileGrid(375 / 603, 371).rows, 14);
console.log("tiles ok");
