/** Names browsers give to 3D drawn by the processor. An unknown or hidden name counts as a graphics card. */
export const isSoftware = (renderer: string) => /swiftshader|basic render|llvmpipe|softpipe|software/i.test(renderer);

let fast: boolean | undefined;

/** False without WebGL 2 or a graphics card: the 3D would then freeze the page. Not `failIfMajorPerformanceCaveat`: Chrome's SwiftShader passes it. */
export function drawsFast(): boolean {
  if (fast !== undefined) return fast;
  // A spare canvas, so three.js neither logs nor throws where there is no WebGL.
  const gl = document.createElement("canvas").getContext("webgl2");
  if (!gl) return (fast = false);
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  fast = !isSoftware(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return fast;
}
