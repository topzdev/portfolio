// Run with: bun scripts/check-slow.ts
import assert from "node:assert/strict";
import { how3D, watchStutter } from "../lib/slow";

const fast = { graphics: "card", saveData: false, connection: "4g", cores: 8, memory: 8, stuttered: false } as const;
assert.equal(how3D(fast), "auto");
assert.equal(how3D({ graphics: "card", cores: 2 }), "auto", "Safari and Firefox hide the memory, and may give a false number of cores");
assert.equal(how3D({ ...fast, cores: 4, memory: 4 }), "auto", "an ordinary phone or old laptop");
for (const slow of [{ saveData: true }, { connection: "3g" }, { connection: "slow-2g" }, { cores: 2 }, { memory: 2 }, { stuttered: true }]) assert.equal(how3D({ ...fast, ...slow }), "ask", JSON.stringify(slow));
assert.equal(how3D({ ...fast, graphics: "software", stuttered: true }), "warn");
assert.equal(how3D({ ...fast, graphics: "none", saveData: true }), "never");

let kept = 0; // how often it was remembered
/** How often it tells, for groups of 60 pictures that each take so many ms. */
const told = (...groups: number[]) => {
  kept = 0;
  const watch = watchStutter(() => { kept++; });
  let time = 0, times = 0;
  watch.reset(0);
  for (const ms of groups) for (let i = 0; i < 60; i++) if (watch.stutters(time += ms, 1000 / 60)) times++;
  return times;
};
assert.equal(told(16.7, 16.7, 20, 16.7), 0);
assert.equal(told(60, 16.7, 60, 16.7), 0, "a hiccup is no slow device");
assert.equal(told(33.4, 33.4, 33.4), 0, "saving the battery is no slow device");
assert.equal(told(16.7, 40, 40, 40, 40, 40), 1, "only once");
assert.equal(kept, 1);
assert.equal(told(...Array<number>(10).fill(16.7), 40, 40), 1);
assert.equal(kept, 0, "later on it can be another program");
console.log("slow ok");
