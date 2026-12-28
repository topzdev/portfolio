import { AdditiveBlending, Color, Mesh, MeshBasicMaterial, ShaderMaterial, Vector2, WebGLRenderTarget, type Material, type Object3D, type PerspectiveCamera, type Scene, type WebGLRenderer } from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

/** Drawing layers for the mask. Everything stays in layer 0 too, so the picture itself doesn't change. */
const [SOLID, LIT] = [1, 2];
const paints = (part: Mesh) => [part.material as Material | Material[]].flat();

/**
 * A soft light line around the thing under the mouse. The thing is drawn in white and all that stands in front of it in black;
 * the line goes where white ends. It costs nothing while nothing is lit.
 */
export function createHighlight(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera) {
  const target = new WebGLRenderTarget(1, 1, { samples: 4 });
  const black = new MeshBasicMaterial({ color: "#000000", toneMapped: false });
  const white = new MeshBasicMaterial({ color: "#ffffff", toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const line = new ShaderMaterial({
    uniforms: { mask: { value: target.texture }, pixel: { value: new Vector2() }, strength: { value: 0 }, color: { value: new Color() } },
    vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `
      uniform sampler2D mask; uniform vec2 pixel; uniform float strength; uniform vec3 color; varying vec2 at;
      void main() {
        float inside = texture2D(mask, at).r, near = 0.0, far = 0.0;
        for (int i = 0; i < 16; i++) {
          vec2 way = vec2(cos(float(i) * 0.3927), sin(float(i) * 0.3927)) * pixel;
          near = max(near, texture2D(mask, at + way * 2.2).r);
          far += texture2D(mask, at + way * 4.5).r + texture2D(mask, at + way * 7.0).r;
        }
        float glow = max(near, far / 32.0) * (1.0 - inside);
        gl_FragColor = vec4(mix(color, vec3(1.0), inside), (glow + inside * 0.1) * strength);
      }`,
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
  });
  const quad = new FullScreenQuad(line);
  const size = new Vector2();
  const clear = new Color();
  let lit: Object3D[] = [];
  let since = 0;

  return {
    set(parts: Object3D[]) {
      if (parts.length === lit.length && parts.every((part, i) => part === lit[i])) return;
      lit = parts;
      since = performance.now();
      if (!lit.length) return;
      scene.traverse((part) => {
        part.layers.disable(LIT);
        if (part instanceof Mesh && !paints(part).some((paint) => paint.transparent)) part.layers.enable(SOLID);
      });
      for (const thing of lit) {
        thing.traverse((part) => { if (part instanceof Mesh && !paints(part).some((paint) => paint.blending === AdditiveBlending)) part.layers.enable(LIT); }); // a glow has no edge
      }
    },
    /** Warm white in the dark, blue against the pale wall by day. */
    night: (dark: boolean) => { line.uniforms.color.value.setRGB(...(dark ? [1, 0.95, 0.84] : [0.02, 0.44, 0.9]) as [number, number, number]); },
    /** Goes over the finished picture. */
    render() {
      if (!lit.length) return;
      renderer.getDrawingBufferSize(size);
      if (target.width !== size.x || target.height !== size.y) target.setSize(size.x, size.y);
      const { background } = scene;
      const { autoClear } = renderer;
      const { mask } = camera.layers;
      const alpha = renderer.getClearAlpha();
      renderer.getClearColor(clear);

      scene.background = null;
      renderer.setClearColor("#000000", 1);
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.autoClear = false;
      camera.layers.set(SOLID);
      scene.overrideMaterial = black;
      renderer.render(scene, camera);
      camera.layers.set(LIT);
      scene.overrideMaterial = white;
      renderer.render(scene, camera);

      scene.overrideMaterial = null;
      scene.background = background;
      camera.layers.mask = mask;
      renderer.setRenderTarget(null);
      renderer.setClearColor(clear, alpha);
      line.uniforms.pixel.value.set(1, 1).divide(size).multiplyScalar(renderer.getPixelRatio());
      line.uniforms.strength.value = Math.min(1, (performance.now() - since) / 140);
      quad.render(renderer);
      renderer.autoClear = autoClear;
    },
    dispose() {
      target.dispose();
      for (const paint of [black, white, line]) paint.dispose();
      quad.dispose();
    },
  };
}
