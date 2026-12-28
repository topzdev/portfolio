// Run with: bun scripts/check-alexa.ts
import assert from "node:assert/strict";
import { understand } from "../lib/alexa";

const orders: [string, ReturnType<typeof understand>][] = [
  ["Alexa, turn on the light", { room: "on" }],
  ["turn off the lights", { room: "off" }],
  ["turn off the blue lights", { room: "off" }],
  ["Set lights to red", { light: "Red" }],
  ["set lights to read", { light: "Red" }],
  ["Alexa turn on the green light", { light: "Green" }],
  ["set the lights to rainbow", { light: "RGB" }],
  ["play musics", { music: "play" }],
  ["Play some music.", { music: "play" }],
  ["turn on the music", { music: "play" }],
  ["turn off the music", { music: "stop" }],
  ["Alexa, stop", { music: "stop" }],
  ["turn off the bedroom lights", { room: "off" }],
  ["turn on my bedroom light", { room: "on" }],
  ["Alexa, turn on the fan", { cool: ["fan"], to: "on" }],
  ["stop the fan", { cool: ["fan"], to: "off" }],
  ["turn the aircon off", { cool: ["aircon"], to: "off" }],
  ["Turn on the air conditioner.", { cool: ["aircon"], to: "on" }],
  ["turn off the AC", { cool: ["aircon"], to: "off" }],
  ["turn on the A/C", { cool: ["aircon"], to: "on" }],
  ["turn off the fan and the air con", { cool: ["fan", "aircon"], to: "off" }],
  ["play Fantasy", { music: "play" }],
  ["next song", { music: "next" }],
  ["order me a pizza", null],
  ["", null],
];
for (const [said, order] of orders) assert.deepEqual(understand(said), order, said);
console.log(`${orders.length} orders understood`);
