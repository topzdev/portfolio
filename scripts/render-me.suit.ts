// The suit he wears in `web` (render-me.scenes.ts): red and blue with dark piping, his logo on the chest, and the hood pulled up off his face.
import { CanvasTexture, CatmullRomCurve3, Color, Group, Mesh, MeshStandardMaterial, SkinnedMesh, SphereGeometry, TubeGeometry, Vector3, type BufferGeometry, type Material, type Object3D } from "three";

const [RED, BLUE, DARK] = ["#d3201c", "#0f52d6", "#171a24"];
/** public/topzdev-logo.svg, 576 by 576. */
const LOGO = ["M111 68h109v183h76v73h-76v53a20 20 0 0 0 20 20h60v109h-80a109 109 0 0 1-109-109v-73H38v-73h73z", "M306 118h110v110H306z", "M306 251h117l109 119q9 9 0 18L423 506H306l118-127z"];

/* Which colour a spot has, from where it is while he stands with his arms out, in metres. */
const ARM = `
    float side = abs(p.x);
    float arm = max(0.27 - side, 1.5 - p.y - 0.5 * (p.z - 0.01)); // above 0 his arm is red: his shoulder, and the side that is outside in this pose
    float cuff = side - 0.52;
    c = arm > 0.0 || cuff > 0.0 ? red : blue;
    c = mix(c, dark, cuff < 0.0 ? line(arm, 0.004) : 0.0);
    c = mix(c, dark, arm < 0.004 ? line(cuff, 0.004) : 0.0);
    c = mix(c, dark, line(side - 0.7, 0.003));`;
const PAINT = {
  cloth_black: `${ARM}
    if (side < 0.24) {
      float panel = side - mix(0.06, 0.2, smoothstep(1.02, 1.4, p.y)); // narrow at his waist
      float open = p.y - 1.4;
      c = panel < 0.0 || open > 0.0 || p.y < 0.965 ? red : blue;
      if (open < 0.0 && p.y > 0.965) c = mix(c, dark, line(panel, 0.004));
      if (panel > 0.0) c = mix(c, dark, max(line(open, 0.004), line(p.y - 0.965, 0.004)));
      // Only a few seams: down the middle under his logo, and two that slant down from it.
      if (p.z > 0.0 && panel < 0.0) {
        float down = 1.235 - p.y;
        if (down > 0.0) c = mix(c, dark, line(p.x, 0.0025));
        c = mix(c, dark, max(line(down - side * 0.5, 0.0025), line(down - 0.12 - side * 0.5, 0.0025)));
      }
      vec2 at = vec2(p.x, p.y - 1.325) / 0.15 + 0.5;
      if (p.z > 0.0 && at.x > 0.0 && at.x < 1.0 && at.y > 0.0 && at.y < 1.0) c = mix(c, dark, texture2D(logo, at).a);
    }`,
  skin: ARM,
  cloth_dark: `
    c = p.y < 0.34 ? red : blue;
    c = mix(c, dark, max(line(p.y - 0.34, 0.006), line(p.y - 0.2, 0.003)));`,
} as const;
const TIGHT: Record<string, string> = {
  cloth_black: "0.016 * smoothstep(0.26, 0.42, abs(position.x)) + 0.012 * (1.0 - smoothstep(0.92, 1.1, position.y))",
  cloth_dark: "0.012 * (1.0 - smoothstep(0.1, 0.6, position.y))",
};

/** Returns what puts it on him for picture `i`, after his pose is set and before it is drawn, or takes it off again (null). */
export function createSuit(me: Object3D) {
  const canvas = new OffscreenCanvas(576, 576);
  const pen = canvas.getContext("2d")!;
  for (const path of LOGO) pen.fill(new Path2D(path));
  const logo = new CanvasTexture(canvas);
  const colours = Object.fromEntries(Object.entries({ red: RED, blue: BLUE, dark: DARK }).map(([name, colour]) => [name, { value: new Color(colour) }]));
  /** A cloth that is painted by the GLSL in `paint`, on top of the colours of `base`. */
  const cloth = (paint: string, tight = "0.0", vertexColors = false) => {
    const made = new MeshStandardMaterial({ roughness: 0.6, vertexColors });
    made.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, colours, { logo: { value: logo } });
      shader.vertexShader = `varying vec3 vRest;\n${shader.vertexShader}`.replace("#include <begin_vertex>", `#include <begin_vertex>\nvRest = position;\ntransformed -= normal * (${tight});`);
      shader.fragmentShader = `varying vec3 vRest;\nuniform vec3 red, blue, dark;\nuniform sampler2D logo;\nfloat line(float far, float wide) { return 1.0 - smoothstep(wide * 0.7, wide * 1.3, abs(far)); }\n${shader.fragmentShader}`.replace("#include <color_fragment>", `#include <color_fragment>\n{ vec3 p = vRest; vec3 c = diffuseColor.rgb;\n${paint}\ndiffuseColor.rgb = c; }`);
    };
    made.customProgramCacheKey = () => paint + tight;
    return made;
  };
  const plain = (color: string) => new MeshStandardMaterial({ color, roughness: 0.6 });

  const changes = new Map<Mesh, [off: Material, on: Material]>();
  me.traverse((part) => {
    if (!(part instanceof SkinnedMesh)) return;
    const { name } = part.material as Material;
    const on = name in PAINT ? cloth(PAINT[name as keyof typeof PAINT], TIGHT[name])
      : name === "rubber" ? plain(DARK)
      : name === "leather" || name === "lace" ? plain(RED)
      // His face and neck in one: a collar up to under his jaw. In the units of his head.
      : cloth("float up = p.y + 0.45 * p.z + 0.335; c = mix(up < 0.0 ? red : c, dark, line(up, 0.007));", "-0.008 * step(position.y + 0.45 * position.z, -0.335)", true);
    changes.set(part, [part.material as Material, on]);
  });

  /* The hood, in the units of his head: a skin close round his hair, from over his forehead behind his ears to his neck, and bunched up along its edge. */
  const hair = me.getObjectByName("hair") as Mesh;
  const head = hair.parent!;
  const hood = new Group();
  hood.position.set(0, 0.1, 0.2);
  hood.rotation.x = -0.92; // so that +y is up and back, through the middle of it
  hair.updateMatrix();
  hood.updateMatrix();
  const into = hood.matrix.clone().invert().multiply(hair.matrix);
  const strands = Array.from({ length: hair.geometry.attributes.position.count }, (_, k) => new Vector3().fromBufferAttribute(hair.geometry.attributes.position, k).applyMatrix4(into)).map((spot) => ({ far: spot.length(), way: spot.normalize() }));
  const [ROUND, DEEP] = [96, 28];
  /** The way to a spot of it: `u` goes round, from his left, and `v` from the middle of it to its edge, 0 to 1. */
  const way = (u: number, v: number) => {
    const [turn, tip] = [u * Math.PI * 2, v * (Math.PI / 2 - 0.36 * Math.cos(u * Math.PI * 2) ** 2)]; // its edge goes back at his ears
    return new Vector3(Math.cos(turn) * Math.sin(tip), Math.cos(tip), Math.sin(turn) * Math.sin(tip));
  };
  let far = Array.from({ length: DEEP + 1 }, (_, j) => Array.from({ length: ROUND }, (_, i) => {
    const to = way(i / ROUND, j / DEEP);
    return strands.reduce((most, one) => (one.far > most && one.way.dot(to) > 0.985 ? one.far : most), 0.8);
  }));
  for (let k = 0; k < 6; k++) far = far.map((row, j) => row.map((r, i) => Math.max(r - 0.01, (row[(i + 1) % ROUND] + row[(i + ROUND - 1) % ROUND] + (far[j - 1] ?? row)[i] + (far[j + 1] ?? row)[i]) / 4)));
  const spot = (u: number, v: number, off: number) => way(u, v).multiplyScalar(far[Math.round(v * DEEP)][Math.round(u * ROUND) % ROUND] + off);
  const add = (shape: BufferGeometry, material: Material) => {
    const mesh = new Mesh(shape, material);
    mesh.castShadow = mesh.receiveShadow = true;
    hood.add(mesh);
  };
  const shell = new SphereGeometry(1, ROUND, DEEP);
  for (let j = 0, k = 0; j <= DEEP; j++) for (let i = 0; i <= ROUND; i++, k++) shell.attributes.position.setXYZ(k, ...spot(1 - i / ROUND, j / DEEP, 0.05 + 0.02 * Math.sin(j * 1.1 + Math.sin(i / 7)) * (j / DEEP) ** 2).toArray());
  shell.computeVertexNormals();
  add(shell, cloth("c = mix(red, dark, line(p.x, 0.018));"));
  for (const [v, thick, wave] of [[1, 0.1, 0], [0.9, 0.075, 2]]) add(new TubeGeometry(new CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => spot(i / 24, v, 0.03 - 0.13 * Math.cos((i / 12) * Math.PI) ** 2 + 0.025 * Math.sin(i * 1.9 + wave))), true), 160, thick, 14, true), plain(RED));
  hood.visible = false;
  head.add(hood);

  return (i: number | null) => {
    hood.visible = i !== null;
    // His arms are too short to reach past his hips.
    for (const bone of ["upperArmL", "upperArmR"]) me.getObjectByName(bone)!.scale.setScalar(i === null ? 1 : 1.24);
    for (const [part, [off, on]] of changes) part.material = i === null ? off : on;
  };
}
