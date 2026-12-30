import {
  BackSide, DoubleSide, FrontSide, InstancedMesh, Mesh, MeshDepthMaterial, MeshDistanceMaterial, SkinnedMesh, WebGLRenderTarget,
  type MeshStandardMaterial, type PerspectiveCamera, type Scene, type WebGLRenderer,
} from "three";
import { breathe } from "../breathe";

/** How many parts are drawn at once: every draw walks through the whole scene, so one by one takes longer in all. */
const TOGETHER = 3;

/** The other side of a shape throws its shadow, as in three's WebGLShadowMap. */
const SHADOW_SIDE = { [FrontSide]: BackSide, [BackSide]: FrontSide, [DoubleSide]: DoubleSide };

/** The shaders of the shadows, which `compileAsync` leaves out: a stand-in for every kind of part, with the material three will give it. */
function* shadowShaders(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, parts: Mesh[]) {
  const seen = new Set<string>();
  const target = new WebGLRenderTarget(1, 1); // shaders for a picture differ from those for the page
  for (const part of parts) {
    if (!part.castShadow) continue;
    for (const { side, shadowSide, map, alphaMap, alphaTest } of [part.material].flat() as MeshStandardMaterial[]) {
      const look = { side: shadowSide ?? SHADOW_SIDE[side], map: map ?? null, alphaMap: alphaMap ?? null, alphaTest };
      const { normal } = part.geometry.attributes, { position: morphs } = part.geometry.morphAttributes;
      const kind = [look.side, map?.channel, alphaMap?.channel, alphaTest > 0, !!normal, morphs?.length, part instanceof SkinnedMesh, part instanceof InstancedMesh && !!part.instanceColor, part instanceof InstancedMesh].join();
      if (seen.has(kind)) continue;
      seen.add(kind);
      // For the sun and for the lamp. Never disposed: the shaders of parts that are still hidden would go too.
      for (const material of [new MeshDepthMaterial(look), new MeshDistanceMaterial(look)]) {
        renderer.setRenderTarget(target);
        const made = renderer.compileAsync(Object.assign(Object.create(part), { material, children: [] }), camera, scene);
        renderer.setRenderTarget(null);
        yield made;
      }
    }
  }
  target.dispose();
}

/** Waits until the graphics card has done all it was given. Not between the pieces of warmUp: the desk would come seconds later. */
export async function caughtUp(renderer: WebGLRenderer) {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const mark = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (!mark) return; // the context is lost
  gl.flush();
  while (gl.clientWaitSync(mark, 0, 0) === gl.TIMEOUT_EXPIRED) await new Promise((done) => setTimeout(done, 4));
  gl.deleteSync(mark);
}

/** Makes the shaders and sends the shapes and pictures to the graphics card bit by bit, or the first draw would hold up the page. Nothing shows on the canvas yet. */
export async function warmUp(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, signal: AbortSignal) {
  let until = performance.now() + 8;
  const rest = async () => {
    if (performance.now() < until) return;
    await breathe();
    until = performance.now() + 8;
  };

  // Hidden parts too, so they don't stutter when they are first shown.
  const all: Mesh[] = [];
  scene.traverse((part) => { if (part instanceof Mesh) all.push(part); });
  const shaders: Promise<unknown>[] = [];
  for (const part of all) {
    shaders.push(renderer.compileAsync(part, camera, scene));
    await rest();
    if (signal.aborted) return;
  }
  for (const made of shadowShaders(renderer, scene, camera, all)) {
    shaders.push(made);
    await rest();
    if (signal.aborted) return;
  }
  await Promise.all(shaders);
  if (signal.aborted) return;

  // Drawn a few at a time with the real camera, but on no pixels. By layer and not by `visible`, which would take the parts inside along.
  const parts: Mesh[] = [];
  scene.traverseVisible((part) => { if (part instanceof Mesh) parts.push(part); });
  const masks = parts.map((part) => part.layers.mask);
  for (const part of parts) part.layers.mask = 0;
  renderer.setScissor(0, 0, 0, 0);
  renderer.setScissorTest(true);
  for (let i = 0; i < parts.length; i += TOGETHER) {
    const now = parts.slice(i, i + TOGETHER);
    now.forEach((part, n) => { part.layers.mask = masks[i + n]; });
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
    for (const part of now) part.layers.mask = 0;
    await rest();
    if (signal.aborted) return;
  }
  parts.forEach((part, i) => { part.layers.mask = masks[i]; });
  await breathe();
  if (signal.aborted) return;
  renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera); // the shadows of everything, which stay
  await breathe();
  renderer.setScissorTest(false);
}
