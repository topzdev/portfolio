// Run with: bun scripts/check-type-game.ts
import assert from "node:assert/strict";
import { LINES, lineAt, newTypeGame, typeIn, typeScore } from "../components/draft/typeRules";

for (const line of LINES) assert.match(line, /^[a-z, ]{10,32}$/, line);

const fresh = newTypeGame(), line = lineAt(fresh);
assert.deepEqual([...fresh.lines].sort(), [...LINES].sort(), "shuffling keeps every line");
assert.deepEqual(typeScore(fresh), { words: 0, right: 0 });
assert.deepEqual(typeScore(typeIn(fresh, line.slice(0, 5))), { words: 2, right: 100 }, "five right letters in 30 seconds");
assert.equal(typeIn(typeIn(fresh, line.slice(0, 5)), line.slice(0, 4)).typed, line.slice(0, 4), "backspace works");
assert.equal(typeIn(fresh, line[0].toUpperCase()).typed, line[0], "a capital letter counts");
assert.equal(typeIn(fresh, " ").typed, "", "a space before the line is ignored");

const next = typeIn(fresh, line);
assert.deepEqual([next.at, next.typed, next.right, next.all], [1, "", line.length, line.length], "a full line brings the next");
assert.equal(typeIn(fresh, line.slice(0, -1) + "?").right, line.length - 1, "a wrong last letter is not counted");

let game = fresh;
for (let i = 0; i < 50; i++) game = typeIn(game, lineAt(game));
assert.ok(lineAt(game), "lines never run out");
console.log("type game ok");
