// Run with: bun scripts/check-graphics.ts
import assert from "node:assert/strict";
import { isSoftware } from "../lib/graphics";

for (const name of [
  "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)",
  "ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0, D3D11)",
  "llvmpipe, or similar",
  "Apple Software Renderer",
]) assert.ok(isSoftware(name), name);
for (const name of [
  "ANGLE (NVIDIA, NVIDIA GeForce RTX 3070 Ti (0x00002482) Direct3D11 vs_5_0 ps_5_0, D3D11)",
  "ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00005917) Direct3D11 vs_5_0 ps_5_0, D3D11)",
  "Apple GPU",
  "Adreno (TM) 740",
  "WebKit WebGL",
  "",
]) assert.ok(!isSoftware(name), name);
console.log("graphics ok");
