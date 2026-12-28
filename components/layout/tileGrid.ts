/** The fewest rows, so the biggest tiles, with which `count` square tiles fit in a box `ratio` times as wide as it is high. On tall phones it stops at 14 rows, and the oldest tiles are cut off, or they would be tiny. */
export function tileGrid(ratio: number, count: number): { rows: number; columns: number } {
  let rows = 1;
  while (rows < 14 && Math.floor(rows * ratio) * rows < count) rows++;
  return { rows, columns: Math.ceil(rows * ratio) };
}
